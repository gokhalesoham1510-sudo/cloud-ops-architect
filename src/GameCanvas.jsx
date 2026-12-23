import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import DynamicNode from './components/DynamicNode';
import { getLevelById } from './data/presetLevels';
import { stripForExport } from './utils/levelValidator';

const nodeTypes = { dynamicNode: DynamicNode };

const THEORY_TABS = [
  { id: 'analogy', label: 'Analogy', icon: '💡', subtitle: 'Real-World Intuition' },
  { id: 'coreConcept', label: 'Core Concept', icon: '🧠', subtitle: 'System Deep-Dive' },
  { id: 'componentsGuide', label: 'Components Guide', icon: '🧩', subtitle: 'Roles & Trade-offs' },
  { id: 'bottleneckRule', label: 'Bottleneck Rule', icon: '🚨', subtitle: 'Failure Threshold' },
];

const TIER_EDGE_COLORS = {
  1: '#22d3ee',
  2: '#a855f7',
  3: '#f59e0b',
};

const evaluateArchitecture = (nodes, edges, levelConfig, traffic, phase) => {
  const unit = levelConfig.trafficUnit || 'RPS';
  const nodeTypeMap = new Map(levelConfig.nodeTypes.map((nt) => [nt.typeId, nt]));
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const allTiers = [...new Set(levelConfig.nodeTypes.map((nt) => nt.tier))].sort((a, b) => a - b);
  const minTier = allTiers[0] ?? 1;
  const maxTier = allTiers[allTiers.length - 1] ?? 1;

  // Keep only strictly tier-to-tier edges (tier N -> tier N+1)
  const validOutgoing = new Map();
  const validIncoming = new Map();
  nodes.forEach((n) => {
    validOutgoing.set(n.id, []);
    validIncoming.set(n.id, []);
  });

  edges.forEach((e) => {
    const src = nodeById.get(e.source);
    const tgt = nodeById.get(e.target);
    if (!src || !tgt) return;
    const srcCfg = nodeTypeMap.get(src.data.typeId);
    const tgtCfg = nodeTypeMap.get(tgt.data.typeId);
    if (!srcCfg || !tgtCfg) return;
    if (tgtCfg.tier === srcCfg.tier + 1) {
      validOutgoing.get(src.id).push(e);
      validIncoming.get(tgt.id).push(e);
    }
  });

  // Reachability top-down (from minTier)
  const reachableFromTop = new Set();
  const topQueue = nodes
    .filter((n) => nodeTypeMap.get(n.data.typeId)?.tier === minTier)
    .map((n) => n.id);
  topQueue.forEach((id) => reachableFromTop.add(id));
  for (let i = 0; i < topQueue.length; i++) {
    const curr = topQueue[i];
    for (const e of validOutgoing.get(curr) || []) {
      if (!reachableFromTop.has(e.target)) {
        reachableFromTop.add(e.target);
        topQueue.push(e.target);
      }
    }
  }

  // Reachability bottom-up (from maxTier)
  const reachableFromBottom = new Set();
  const bottomQueue = nodes
    .filter((n) => nodeTypeMap.get(n.data.typeId)?.tier === maxTier)
    .map((n) => n.id);
  bottomQueue.forEach((id) => reachableFromBottom.add(id));
  for (let i = 0; i < bottomQueue.length; i++) {
    const curr = bottomQueue[i];
    for (const e of validIncoming.get(curr) || []) {
      if (!reachableFromBottom.has(e.source)) {
        reachableFromBottom.add(e.source);
        bottomQueue.push(e.source);
      }
    }
  }

  // Active nodes lie on a complete minTier -> ... -> maxTier path
  const activeNodeIds = new Set();
  let totalCapacity = 0;
  nodes.forEach((n) => {
    const cfg = nodeTypeMap.get(n.data.typeId);
    if (!cfg) return;
    if (reachableFromTop.has(n.id) && reachableFromBottom.has(n.id)) {
      activeNodeIds.add(n.id);
      totalCapacity += cfg.capacity;
    }
  });

  // Calculate per-node load & maxLoadLimit bottleneck checks
  const nodeLoads = {};
  const overloadedNodeIds = new Set();
  const bottleneckMessages = [];
  const utilizationRatio = totalCapacity > 0 ? traffic / totalCapacity : 0;

  nodes.forEach((n) => {
    const cfg = nodeTypeMap.get(n.data.typeId);
    if (!cfg) return;

    if (typeof cfg.maxLoadLimit === 'number' && cfg.maxLoadLimit > 0) {
      // Exact structural wired load fed by incoming valid edges (splits evenly if feeder has multiple outputs)
      let wiredLoad = 0;
      for (const e of validIncoming.get(n.id) || []) {
        const src = nodeById.get(e.source);
        const srcCfg = src ? nodeTypeMap.get(src.data.typeId) : null;
        if (!srcCfg) continue;
        const srcOutCount = (validOutgoing.get(src.id) || []).length || 1;
        wiredLoad += srcCfg.capacity / srcOutCount;
      }
      const roundedLoad = Math.round(wiredLoad);
      nodeLoads[n.id] = roundedLoad;

      if (roundedLoad > cfg.maxLoadLimit) {
        overloadedNodeIds.add(n.id);
        bottleneckMessages.push(
          `${cfg.label} overloaded: ${roundedLoad} / ${cfg.maxLoadLimit} ${cfg.unit || unit}`
        );
      }
    } else if (phase === 'LIVE' || phase === 'FAILED' || phase === 'WON' || phase === 'REVIEW') {
      if (activeNodeIds.has(n.id)) {
        const scaled = Math.round(cfg.capacity * utilizationRatio);
        nodeLoads[n.id] = scaled;
        if (scaled > cfg.capacity) {
          overloadedNodeIds.add(n.id);
        }
      } else {
        nodeLoads[n.id] = 0;
      }
    } else {
      // BUILD phase: show downstream count-based preview or 0
      nodeLoads[n.id] = 0;
    }
  });

  return {
    totalCapacity,
    activeNodeIds,
    nodeLoads,
    overloadedNodeIds,
    bottleneckMessages,
    hasBottleneckOverload: bottleneckMessages.length > 0,
    minTier,
    maxTier,
  };
};

const formatTime = (seconds) => {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60).toString().padStart(2, '0');
  const s = (safe % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const GameCanvas = ({ level, onExit, onNextLevel, hasNextLevel = false }) => {
  const levelConfig = useMemo(
    () => (typeof level === 'object' && level !== null ? level : getLevelById(level)),
    [level]
  );

  const unit = levelConfig.trafficUnit || 'RPS';

  const nodeTypeMap = useMemo(
    () => new Map(levelConfig.nodeTypes.map((nt) => [nt.typeId, nt])),
    [levelConfig]
  );

  const sortedNodeTypes = useMemo(
    () => [...levelConfig.nodeTypes].sort((a, b) => a.tier - b.tier || b.cost - a.cost),
    [levelConfig]
  );

  const tiers = useMemo(
    () => [...new Set(levelConfig.nodeTypes.map((nt) => nt.tier))].sort((a, b) => a - b),
    [levelConfig]
  );

  const [phase, setPhase] = useState('BUILD');
  const [budget, setBudget] = useState(levelConfig.budget);
  const [timeLeft, setTimeLeft] = useState(levelConfig.durationSeconds);
  const [traffic, setTraffic] = useState(0);
  const [peakSeen, setPeakSeen] = useState(0);
  const [latency, setLatency] = useState(0);
  const [overloadTime, setOverloadTime] = useState(0);
  const [failureReason, setFailureReason] = useState('');
  const [showHint, setShowHint] = useState(false);

  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);

  // Modals — Theory Deck opens BEFORE simulation starts
  const [isTheoryOpen, setIsTheoryOpen] = useState(true);
  const [activeTheoryTab, setActiveTheoryTab] = useState('analogy');
  const [visitedTabs, setVisitedTabs] = useState(() => new Set(['analogy']));
  const [isMissionOpen, setIsMissionOpen] = useState(false);
  const [isOutcomesOpen, setIsOutcomesOpen] = useState(false);

  // Toast feedback for invalid connections / actions
  const [toast, setToast] = useState(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, tone = 'error') => {
    setToast({ message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const handleExportLevelJson = useCallback(async () => {
    const formatted = JSON.stringify(stripForExport(levelConfig), null, 2);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(formatted);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = formatted;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedJson(true);
      showToast('Lab JSON copied to clipboard — ready to paste into presetLevels.js!', 'info');
      setTimeout(() => setCopiedJson(false), 2200);
    } catch {
      showToast('Clipboard access blocked. Try exporting from the Lab Hub.', 'error');
    }
  }, [levelConfig, showToast]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const resetLevel = useCallback(
    (openTheory = false) => {
      setPhase('BUILD');
      setBudget(levelConfig.budget);
      setTimeLeft(levelConfig.durationSeconds);
      setTraffic(0);
      setPeakSeen(0);
      setLatency(0);
      setOverloadTime(0);
      setFailureReason('');
      setNodes([]);
      setEdges([]);
      setShowHint(false);
      setToast(null);
      if (openTheory) {
        setIsTheoryOpen(true);
        setActiveTheoryTab('analogy');
        setVisitedTabs(new Set(['analogy']));
      }
    },
    [levelConfig]
  );

  const selectTheoryTab = useCallback((tabId) => {
    setActiveTheoryTab(tabId);
    setVisitedTabs((prev) => {
      if (prev.has(tabId)) return prev;
      const next = new Set(prev);
      next.add(tabId);
      return next;
    });
  }, []);

  // --- Deletion & Refund Engine ---
  const requestDelete = useCallback(
    (id, _typeId, cost) => {
      if (phase !== 'BUILD' && phase !== 'LIVE') return;
      const refund = phase === 'BUILD' ? cost : Math.floor(cost / 2);

      setNodes((nds) => nds.filter((n) => n.id !== id));
      setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
      setBudget((prev) => prev + refund);
      showToast(
        phase === 'BUILD'
          ? `Removed node — 100% refund (+$${refund}).`
          : `Removed node live — 50% refund (+$${refund}).`,
        'info'
      );
    },
    [phase, showToast]
  );

  const onNodesChange = useCallback((changes) => setNodes((nds) => applyNodeChanges(changes, nds)), []);
  const onEdgesChange = useCallback((changes) => setEdges((eds) => applyEdgeChanges(changes, eds)), []);

  // Strict tier-to-tier connection enforcement (tier 1 -> tier 2 -> tier 3)
  const onConnect = useCallback(
    (params) => {
      if (phase === 'WON' || phase === 'FAILED' || phase === 'REVIEW') return;
      if (params.source === params.target) {
        showToast('A node cannot connect to itself.', 'error');
        return;
      }

      const sourceNode = nodes.find((n) => n.id === params.source);
      const targetNode = nodes.find((n) => n.id === params.target);
      if (!sourceNode || !targetNode) return;

      const sourceCfg = nodeTypeMap.get(sourceNode.data.typeId);
      const targetCfg = nodeTypeMap.get(targetNode.data.typeId);
      if (!sourceCfg || !targetCfg) return;

      const highestTier = Math.max(...tiers);

      if (sourceCfg.maxOutputs === 0 || sourceCfg.tier === highestTier) {
        showToast(
          `Tier ${sourceCfg.tier} (${sourceCfg.label}) is the final tier — nothing connects below it.`,
          'error'
        );
        return;
      }

      if (targetCfg.tier !== sourceCfg.tier + 1) {
        const expectedTier = sourceCfg.tier + 1;
        const expectedNames = levelConfig.nodeTypes
          .filter((nt) => nt.tier === expectedTier)
          .map((nt) => nt.label)
          .join(' / ');
        showToast(
          `Invalid cable: Tier ${sourceCfg.tier} (${sourceCfg.label}) can only connect down to Tier ${expectedTier} (${expectedNames}).`,
          'error'
        );
        return;
      }

      setEdges((eds) => {
        const isDuplicatePair = eds.some(
          (e) => e.source === params.source && e.target === params.target
        );
        if (isDuplicatePair) {
          showToast('These two nodes are already connected.', 'warning');
          return eds;
        }

        const isPortBusy = eds.some(
          (e) => e.source === params.source && e.sourceHandle === params.sourceHandle
        );
        if (isPortBusy) {
          showToast(
            `${sourceCfg.label} output port is already occupied. Use another bottom port!`,
            'warning'
          );
          return eds;
        }

        const strokeColor = TIER_EDGE_COLORS[sourceCfg.tier] ?? '#22d3ee';
        return addEdge(
          {
            ...params,
            animated: true,
            style: { stroke: strokeColor, strokeWidth: 2.5 },
            markerEnd: { type: MarkerType.ArrowClosed, color: strokeColor, width: 16, height: 16 },
          },
          eds
        );
      });
    },
    [nodes, nodeTypeMap, tiers, levelConfig.nodeTypes, phase, showToast]
  );

  const onEdgeDoubleClick = useCallback(
    (_event, edge) => {
      if (phase !== 'BUILD' && phase !== 'LIVE') return;
      setEdges((eds) => eds.filter((e) => e.id !== edge.id));
      showToast('Cable disconnected.', 'info');
    },
    [phase, showToast]
  );

  // Live graph evaluation
  const evaluation = useMemo(
    () => evaluateArchitecture(nodes, edges, levelConfig, traffic, phase),
    [nodes, edges, levelConfig, traffic, phase]
  );

  const capacity = evaluation.totalCapacity;
  const isPaused = isTheoryOpen || isMissionOpen || isOutcomesOpen;

  // Inject live metrics & callbacks into React Flow node data without setNodes loops
  const nodesWithMetrics = useMemo(() => {
    const canDelete = phase === 'BUILD' || phase === 'LIVE';
    const refundLabel = phase === 'BUILD' ? 'Refund 100%' : 'Refund 50%';
    return nodes.map((node) => {
      const cfg = nodeTypeMap.get(node.data.typeId);
      if (!cfg) return node;
      const refundAmount = phase === 'BUILD' ? cfg.cost : Math.floor(cfg.cost / 2);
      return {
        ...node,
        data: {
          ...node.data,
          ...cfg,
          currentLoad: evaluation.nodeLoads[node.id] ?? 0,
          isActive: evaluation.activeNodeIds.has(node.id),
          isOverloaded: evaluation.overloadedNodeIds.has(node.id),
          refundAmount,
          refundLabel,
          canDelete,
          onDelete: requestDelete,
        },
      };
    });
  }, [nodes, nodeTypeMap, evaluation, phase, requestDelete]);

  // Simulation loop
  useEffect(() => {
    if (phase !== 'LIVE' || isPaused) return;

    const loop = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('WON');
          return 0;
        }
        return prev - 1;
      });

      const elapsed = levelConfig.durationSeconds - timeLeft;
      const progress = Math.min(1, Math.max(0, elapsed / Math.max(1, levelConfig.durationSeconds)));
      const span = levelConfig.peakTraffic - levelConfig.baseTraffic;
      const jitterRange = Math.max(8, Math.round(levelConfig.peakTraffic * 0.03));
      const jitter = Math.floor(Math.random() * jitterRange) - Math.floor(jitterRange / 2);
      const rawTraffic = Math.round(levelConfig.baseTraffic + span * progress + jitter);
      const newTraffic = Math.max(levelConfig.baseTraffic, Math.min(levelConfig.peakTraffic, rawTraffic));

      setTraffic(newTraffic);
      setPeakSeen((prev) => Math.max(prev, newTraffic));

      const capacityExceeded = newTraffic > capacity && newTraffic > 0;
      const bottleneckHit = evaluation.hasBottleneckOverload;

      if (capacity === 0 && newTraffic > 0) {
        setLatency(999);
        setFailureReason(
          `No complete Tier ${evaluation.minTier} → Tier ${evaluation.maxTier} path was wired, leaving 0 ${unit} active capacity.`
        );
        setPhase('FAILED');
      } else if (capacityExceeded || bottleneckHit) {
        setLatency(999);
        setOverloadTime((prev) => {
          if (prev >= 5) {
            setFailureReason(
              bottleneckHit
                ? `Bottleneck limit breached: ${evaluation.bottleneckMessages[0]}`
                : `Demand (${newTraffic} ${unit}) exceeded active capacity (${capacity} ${unit}).`
            );
            setPhase('FAILED');
            return prev;
          }
          return prev + 1;
        });
      } else {
        setOverloadTime(0);
        const loadRatio = newTraffic / Math.max(1, capacity);
        setLatency(
          loadRatio > 0.85
            ? Math.floor(180 + Math.random() * 90)
            : Math.floor(18 + Math.random() * 28)
        );
      }
    }, 1000);

    return () => clearInterval(loop);
  }, [phase, isPaused, timeLeft, capacity, evaluation, levelConfig, unit]);

  // Spawn node in a clean row by tier
  const buyNode = useCallback(
    (nodeType) => {
      if (phase !== 'BUILD' && phase !== 'LIVE') return;
      if (budget < nodeType.cost) return;

      setBudget((prev) => prev - nodeType.cost);

      const tierIndex = tiers.indexOf(nodeType.tier);
      const existingInTier = nodes.filter(
        (n) => nodeTypeMap.get(n.data.typeId)?.tier === nodeType.tier
      ).length;

      const newNode = {
        id: `${nodeType.typeId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: 'dynamicNode',
        position: {
          x: 80 + existingInTier * 245,
          y: 40 + tierIndex * 220,
        },
        data: {
          typeId: nodeType.typeId,
        },
      };
      setNodes((nds) => [...nds, newNode]);
    },
    [phase, budget, tiers, nodes, nodeTypeMap]
  );

  const activeTabIndex = THEORY_TABS.findIndex((t) => t.id === activeTheoryTab);
  const visitedCount = visitedTabs.size;
  const theory = levelConfig.theory;

  const startLiveSimulation = () => {
    setFailureReason('');
    setOverloadTime(0);
    setPeakSeen(0);
    setPhase('LIVE');
  };

  return (
    <div className="flex flex-col h-screen w-full bg-gray-950 text-white font-mono relative overflow-hidden">
      {/* Overload Countdown Banner */}
      {overloadTime > 0 && phase === 'LIVE' && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 bg-red-600/95 border-2 border-red-300 text-white px-6 py-2.5 rounded-full font-black uppercase tracking-wider text-xs sm:text-sm animate-bounce shadow-[0_0_30px_rgba(220,38,38,0.85)] backdrop-blur-sm flex items-center gap-3">
          <span className="text-lg">⚠️</span>
          <span>
            {evaluation.hasBottleneckOverload
              ? evaluation.bottleneckMessages[0]
              : `SYSTEM OVERLOADED! (${traffic} > ${capacity} ${unit})`}
            {' — '}
            {6 - overloadTime}s UNTIL CRASH
          </span>
        </div>
      )}

      {/* Build-time Bottleneck Warning Pill */}
      {phase === 'BUILD' && evaluation.hasBottleneckOverload && !isPaused && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 bg-amber-950/95 border border-amber-400 text-amber-200 px-5 py-2 rounded-full text-xs font-bold shadow-[0_0_20px_rgba(245,158,11,0.45)] flex items-center gap-2">
          <span>🚨</span>
          <span>{evaluation.bottleneckMessages[0]}</span>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`absolute top-24 right-5 z-40 px-4 py-2.5 rounded-lg border text-xs font-bold shadow-xl backdrop-blur-sm max-w-sm transition-all ${
            toast.tone === 'error'
              ? 'bg-red-950/95 border-red-500 text-red-200'
              : toast.tone === 'warning'
                ? 'bg-amber-950/95 border-amber-500 text-amber-200'
                : 'bg-cyan-950/95 border-cyan-500 text-cyan-200'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Header Bar */}
      <header className="flex flex-wrap justify-between items-center gap-3 px-4 py-3 border-b border-gray-800 bg-gray-900/95 shadow-md z-10 relative">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="text-xs font-bold text-gray-400 hover:text-white transition-colors px-2 py-1 rounded border border-gray-800 hover:border-gray-600 cursor-pointer flex-shrink-0"
          >
            ← Lab Hub
          </button>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-widest text-purple-400 truncate">
              {levelConfig.topic} · {levelConfig.difficulty}
            </div>
            <div className="text-sm sm:text-base font-black text-cyan-400 tracking-wide truncate">
              {levelConfig.title}
            </div>
          </div>
        </div>

        {/* Learning Modals Bar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsTheoryOpen(true)}
            className="px-3 py-1.5 bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/50 rounded text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
          >
            📖 Theory Deck
          </button>
          <button
            type="button"
            onClick={() => setIsMissionOpen(true)}
            className="px-3 py-1.5 bg-amber-950/70 hover:bg-amber-900/80 text-amber-300 border border-amber-500/40 rounded text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
          >
            📋 Mission
          </button>
          <button
            type="button"
            onClick={() => setIsOutcomesOpen(true)}
            className="px-3 py-1.5 bg-purple-950/80 hover:bg-purple-900 text-purple-300 border border-purple-500/40 rounded text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
          >
            🎯 Outcomes
          </button>
          {levelConfig.isCustom && (
            <button
              type="button"
              onClick={handleExportLevelJson}
              className={`px-3 py-1.5 rounded border text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                copiedJson
                  ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                  : 'bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border-emerald-500/40'
              }`}
            >
              {copiedJson ? '✓ Copied' : '📋 Export JSON'}
            </button>
          )}
        </div>

        {/* Live Telemetry & Phase Control */}
        <div className="flex items-center gap-4">
          {phase === 'BUILD' ? (
            <button
              type="button"
              onClick={startLiveSimulation}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black tracking-widest uppercase rounded-lg shadow-[0_0_16px_rgba(16,185,129,0.45)] transition-all cursor-pointer"
            >
              ▶ Initiate Traffic
            </button>
          ) : phase === 'REVIEW' ? (
            <span className="text-xs text-blue-400 font-bold uppercase tracking-widest px-3 py-1.5 rounded border border-blue-500/40 bg-blue-950/50">
              Post-Incident Review
            </span>
          ) : (
            <div className="flex flex-col items-center bg-gray-950 px-3 py-1 rounded border border-gray-700 min-w-[76px]">
              <span className="text-[9px] text-gray-500 tracking-widest uppercase">
                {isPaused ? 'PAUSED' : 'TIMER'}
              </span>
              <span className={`text-base font-black ${timeLeft <= 10 ? 'text-red-400 animate-pulse' : 'text-cyan-300'}`}>
                {formatTime(timeLeft)}
              </span>
            </div>
          )}

          <div className="hidden sm:flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[9px] text-gray-500 tracking-widest">BUDGET</span>
              <span className="text-base text-emerald-400 font-black">${budget}</span>
            </div>
            <div className="flex flex-col items-end min-w-[78px]">
              <span className="text-[9px] text-gray-500 tracking-widest">
                LOAD ({levelConfig.peakTraffic} PK)
              </span>
              <span className={`text-base font-black ${overloadTime > 0 ? 'text-red-400 animate-pulse' : 'text-purple-400'}`}>
                {traffic} <span className="text-[10px]">{unit}</span>
              </span>
            </div>
            <div className="flex flex-col items-end min-w-[68px]">
              <span className="text-[9px] text-gray-500 tracking-widest">CAPACITY</span>
              <span
                className={`text-base font-black ${
                  capacity >= levelConfig.peakTraffic
                    ? 'text-cyan-300'
                    : capacity > 0
                      ? 'text-amber-300'
                      : 'text-gray-500'
                }`}
              >
                {capacity}
              </span>
            </div>
            <div className="flex flex-col items-end min-w-[54px]">
              <span className="text-[9px] text-gray-500 tracking-widest">LATENCY</span>
              <span
                className={`text-base font-black ${
                  latency >= 500 ? 'text-red-400' : latency >= 150 ? 'text-amber-300' : 'text-gray-300'
                }`}
              >
                {phase === 'BUILD' ? '--' : `${latency}ms`}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Canvas Area */}
      <div className="flex-1 relative bg-black">
        <ReactFlow
          nodes={nodesWithMetrics}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgeDoubleClick={onEdgeDoubleClick}
          nodeTypes={nodeTypes}
          deleteKeyCode={null}
          fitView
          fitViewOptions={{ padding: 0.25 }}
        >
          <Background color="#1f2937" gap={28} size={1} />
          <Controls className="bg-gray-900 border border-gray-700 fill-white" />
        </ReactFlow>

        {/* Empty Canvas Guidance */}
        {nodes.length === 0 && !isPaused && phase === 'BUILD' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
            <div className="bg-gray-900/90 border border-dashed border-cyan-500/40 rounded-2xl px-8 py-6 text-center max-w-md shadow-2xl backdrop-blur-sm">
              <div className="text-3xl mb-2">🛠️</div>
              <h3 className="text-sm font-black uppercase tracking-widest text-cyan-300 mb-2">
                Canvas Ready — Start Deploying
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-3">
                Use the dock below to deploy nodes, then drag from a <strong className="text-white">bottom dot</strong> to the <strong className="text-white">top dot</strong> of the next tier:
              </p>
              <div className="flex items-center justify-center gap-1.5 flex-wrap text-[11px] font-bold">
                {sortedNodeTypes.map((nt, idx) => (
                  <React.Fragment key={nt.typeId}>
                    <span className="px-2 py-1 rounded bg-gray-950 border border-gray-700 text-gray-200">
                      {nt.icon} T{nt.tier} {nt.label}
                    </span>
                    {idx < sortedNodeTypes.length - 1 && (
                      <span className="text-cyan-400">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Subtle Tier Flow Legend */}
        {nodes.length > 0 && (
          <div className="pointer-events-none absolute bottom-3 left-14 z-10 hidden md:flex items-center gap-2 bg-gray-950/85 border border-gray-800 rounded-lg px-3 py-1.5 text-[10px] text-gray-400 backdrop-blur-sm">
            <span className="text-cyan-400 font-bold">Flow:</span>
            {sortedNodeTypes.map((nt, idx) => (
              <React.Fragment key={nt.typeId}>
                <span className="text-gray-200">
                  T{nt.tier} {nt.icon} {nt.label}
                </span>
                {idx < sortedNodeTypes.length - 1 && <span className="text-gray-600">→</span>}
              </React.Fragment>
            ))}
            <span className="text-gray-600 mx-1">|</span>
            <span>Click node to refund · Double-click cable to unplug</span>
          </div>
        )}

        {/* SLA FAILED Overlay */}
        {phase === 'FAILED' && (
          <div className="absolute inset-0 z-20 bg-red-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <h1 className="text-5xl sm:text-6xl font-black text-red-400 mb-3 drop-shadow-[0_0_24px_rgba(239,68,68,0.8)]">
              SLA FAILED
            </h1>
            <p className="text-red-100 text-base sm:text-lg max-w-xl mb-6">
              {failureReason || `System overloaded: demand exceeded capacity (${capacity} ${unit}).`}
            </p>
            {showHint && (
              <div className="mb-6 p-4 bg-gray-900/95 border border-amber-500 text-amber-200 rounded-xl max-w-lg text-sm shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                <strong className="text-amber-400">HINT: </strong>
                {levelConfig.hint || theory.bottleneckRule.prevention}
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-4">
              <button
                type="button"
                onClick={() => resetLevel(false)}
                className="px-7 py-3 bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
              >
                Retry Lab
              </button>
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="px-7 py-3 bg-amber-600 hover:bg-amber-500 text-white font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
              >
                Show Hint
              </button>
              <button
                type="button"
                onClick={() => setIsTheoryOpen(true)}
                className="px-7 py-3 bg-cyan-700 hover:bg-cyan-600 text-white font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
              >
                Review Theory
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-7 py-3 bg-gray-800 hover:bg-gray-700 text-white font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
              >
                Lab Hub
              </button>
            </div>
          </div>
        )}

        {/* MISSION ACCOMPLISHED Overlay */}
        {phase === 'WON' && (
          <div className="absolute inset-0 z-20 bg-emerald-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <h1 className="text-5xl sm:text-6xl font-black text-emerald-400 mb-3 drop-shadow-[0_0_24px_rgba(16,185,129,0.75)]">
              LAB MASTERED
            </h1>
            <p className="text-emerald-100 text-base sm:text-lg mb-6 max-w-xl">
              Your {levelConfig.topic} architecture survived the {levelConfig.durationSeconds}-second surge with zero SLA crashes!
            </p>
            <div className="grid grid-cols-3 gap-4 mb-8 w-full max-w-md">
              <div className="bg-gray-950/80 border border-emerald-500/40 rounded-xl p-3">
                <div className="text-[10px] text-gray-400 uppercase">Budget Left</div>
                <div className="text-xl font-black text-emerald-400">${budget}</div>
              </div>
              <div className="bg-gray-950/80 border border-cyan-500/40 rounded-xl p-3">
                <div className="text-[10px] text-gray-400 uppercase">Peak Handled</div>
                <div className="text-xl font-black text-cyan-300">
                  {peakSeen || levelConfig.peakTraffic} {unit}
                </div>
              </div>
              <div className="bg-gray-950/80 border border-purple-500/40 rounded-xl p-3">
                <div className="text-[10px] text-gray-400 uppercase">Active Cap</div>
                <div className="text-xl font-black text-purple-300">
                  {capacity} {unit}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-4">
              {hasNextLevel && (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="px-7 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
                >
                  Next Lab →
                </button>
              )}
              <button
                type="button"
                onClick={() => setPhase('REVIEW')}
                className="px-7 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
              >
                Inspect Topology
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-7 py-3 bg-gray-800 hover:bg-gray-700 text-white font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
              >
                Lab Hub
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Dynamic Deployment Dock */}
      <footer className="min-h-24 border-t border-gray-800 bg-gray-900 flex flex-wrap items-center justify-center gap-3 p-3 z-10 relative">
        {phase === 'REVIEW' ? (
          <button
            type="button"
            onClick={() => setPhase('WON')}
            className="px-10 py-3 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
          >
            Back to Summary
          </button>
        ) : (
          <>
            {sortedNodeTypes.map((nt) => {
              const affordable = budget >= nt.cost && (phase === 'BUILD' || phase === 'LIVE');
              return (
                <button
                  key={nt.typeId}
                  type="button"
                  onClick={() => buyNode(nt)}
                  disabled={!affordable}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border text-left transition-all ${
                    affordable
                      ? 'bg-gray-800 hover:bg-gray-750 border-gray-600 hover:border-cyan-400 text-white hover:shadow-[0_0_15px_rgba(6,182,212,0.28)] cursor-pointer'
                      : 'bg-gray-950 border-gray-800 text-gray-600 cursor-not-allowed opacity-60'
                  }`}
                >
                  <span className="text-2xl leading-none">{nt.icon}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase tracking-wider">
                        + {nt.label}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-900 border border-gray-700 text-cyan-300">
                        T{nt.tier}
                      </span>
                    </div>
                    <div className="text-[10px] text-gray-400 flex items-center gap-2 mt-0.5">
                      <span className={affordable ? 'text-emerald-400 font-bold' : ''}>
                        ${nt.cost}
                      </span>
                      <span>· {nt.capacity} {nt.unit || unit}</span>
                      {nt.maxLoadLimit && (
                        <span className="text-amber-300 font-bold">· Max {nt.maxLoadLimit}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {phase === 'BUILD' && nodes.length > 0 && (
              <button
                type="button"
                onClick={() => resetLevel(false)}
                className="px-4 py-2.5 rounded-xl border border-gray-700 bg-gray-950 hover:bg-gray-800 text-gray-400 hover:text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                ↺ Reset
              </button>
            )}
          </>
        )}
      </footer>

      {/* --- 4-TAB THEORY DECK MODAL --- */}
      {isTheoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/95 backdrop-blur-md">
          <div className="w-full max-w-5xl max-h-[88vh] h-[680px] flex flex-col rounded-2xl border border-cyan-500/50 bg-gray-900 shadow-[0_0_55px_rgba(6,182,212,0.28)] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-cyan-500/20 bg-gray-950 flex-shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-purple-950 border border-purple-500/40 text-purple-300">
                    {levelConfig.topic}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-gray-900 border border-gray-700 text-gray-300">
                    {levelConfig.difficulty}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-cyan-300 truncate">
                  {levelConfig.title} — Theory Deck
                </h2>
              </div>

              <div className="flex items-center gap-4 flex-shrink-0">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-[10px] text-gray-400 uppercase tracking-widest">
                    Mastery Progress
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-24 h-2 rounded-full bg-gray-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-purple-400 transition-all duration-300"
                        style={{ width: `${(visitedCount / THEORY_TABS.length) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-cyan-300">
                      {visitedCount}/{THEORY_TABS.length}
                    </span>
                  </div>
                </div>
                {phase === 'LIVE' && (
                  <span className="text-[10px] uppercase text-amber-300 border border-amber-500/40 bg-amber-950/60 px-3 py-1 rounded-full">
                    Paused
                  </span>
                )}
              </div>
            </div>

            {/* Body: 4-Tab Sidebar + Content */}
            <div className="flex flex-col md:flex-row flex-1 min-h-0">
              <nav className="md:w-64 border-b md:border-b-0 md:border-r border-gray-800 bg-gray-950/70 p-3 flex md:flex-col gap-2 overflow-x-auto flex-shrink-0">
                {THEORY_TABS.map((tab, idx) => {
                  const isActive = activeTheoryTab === tab.id;
                  const isVisited = visitedTabs.has(tab.id);
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => selectTheoryTab(tab.id)}
                      className={`flex items-center justify-between gap-2 text-left px-3.5 py-3 rounded-xl border transition-all cursor-pointer min-w-[160px] md:min-w-0 ${
                        isActive
                          ? 'bg-cyan-950/80 border-cyan-400 text-cyan-100 shadow-[0_0_16px_rgba(6,182,212,0.2)]'
                          : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:border-gray-600 hover:text-gray-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg">{tab.icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-black uppercase tracking-wider truncate">
                            {idx + 1}. {tab.label}
                          </div>
                          <div className="text-[10px] text-gray-400 truncate">
                            {tab.subtitle}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0 border ${
                          isVisited
                            ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                            : 'bg-gray-950 border-gray-700 text-gray-600'
                        }`}
                      >
                        {isVisited ? '✓' : idx + 1}
                      </span>
                    </button>
                  );
                })}

                {/* Quick Mission Snapshot in Sidebar */}
                <div className="hidden md:block mt-auto p-3.5 rounded-xl bg-gray-900/70 border border-gray-800 text-[11px] space-y-2">
                  <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Lab Parameters
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Budget</span>
                    <span className="text-emerald-400 font-bold">${levelConfig.budget}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Duration</span>
                    <span className="text-cyan-300 font-bold">{levelConfig.durationSeconds}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Traffic Ramp</span>
                    <span className="text-purple-300 font-bold">
                      {levelConfig.baseTraffic}→{levelConfig.peakTraffic} {unit}
                    </span>
                  </div>
                </div>
              </nav>

              {/* Tab Content Panel */}
              <div className="flex-1 overflow-y-auto p-6 sm:p-8">
                {activeTheoryTab === 'analogy' && (
                  <div className="space-y-5 max-w-3xl">
                    <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 px-3 py-1 rounded-full">
                      💡 Tab 1 · Real-World Intuition
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white">
                      {theory.analogy.title}
                    </h3>
                    <p className="text-cyan-100 text-base leading-relaxed bg-cyan-950/25 border border-cyan-500/30 p-4 rounded-xl">
                      {theory.analogy.summary}
                    </p>
                    <div className="space-y-3">
                      {theory.analogy.details.map((paragraph, idx) => (
                        <div
                          key={idx}
                          className="flex gap-3 p-4 rounded-xl bg-gray-950/70 border border-gray-800 text-sm text-gray-300 leading-relaxed"
                        >
                          <span className="text-cyan-400 font-black flex-shrink-0">0{idx + 1}</span>
                          <p>{paragraph}</p>
                        </div>
                      ))}
                    </div>
                    <div className="p-4 rounded-xl border-l-4 border-cyan-400 bg-gray-950 text-sm text-cyan-200">
                      <strong className="uppercase tracking-wider text-xs block text-cyan-400 mb-1">
                        Key Takeaway
                      </strong>
                      {theory.analogy.keyTakeaway}
                    </div>
                  </div>
                )}

                {activeTheoryTab === 'coreConcept' && (
                  <div className="space-y-5 max-w-3xl">
                    <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-purple-400 bg-purple-950/60 border border-purple-500/30 px-3 py-1 rounded-full">
                      🧠 Tab 2 · Core Concept
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white">
                      {theory.coreConcept.title}
                    </h3>
                    <p className="text-purple-100 text-base leading-relaxed bg-purple-950/25 border border-purple-500/30 p-4 rounded-xl">
                      {theory.coreConcept.summary}
                    </p>

                    {/* Visual Tier Routing Strip */}
                    <div className="p-4 rounded-xl bg-gray-950 border border-gray-800">
                      <div className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-3">
                        Required Cable Routing Order (Enforced on Canvas)
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {sortedNodeTypes.map((nt, idx) => (
                          <React.Fragment key={nt.typeId}>
                            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-900 border border-gray-700">
                              <span className="text-xl">{nt.icon}</span>
                              <div>
                                <div className="text-[9px] text-cyan-400 font-bold uppercase">
                                  Tier {nt.tier}
                                </div>
                                <div className="text-xs font-bold text-white">{nt.label}</div>
                              </div>
                            </div>
                            {idx < sortedNodeTypes.length - 1 && (
                              <span className="text-purple-400 font-black text-lg">→</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {theory.coreConcept.details.map((paragraph, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-gray-950/70 border border-gray-800 text-sm text-gray-300 leading-relaxed"
                        >
                          {paragraph}
                        </div>
                      ))}
                    </div>

                    <div className="p-4 rounded-xl border-l-4 border-purple-400 bg-gray-950 text-sm text-purple-200">
                      <strong className="uppercase tracking-wider text-xs block text-purple-400 mb-1">
                        Architecture Rule
                      </strong>
                      {theory.coreConcept.keyTakeaway}
                    </div>
                  </div>
                )}

                {activeTheoryTab === 'componentsGuide' && (
                  <div className="space-y-5 max-w-3xl">
                    <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 rounded-full">
                      🧩 Tab 3 · Components Guide
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white">
                      {theory.componentsGuide.title}
                    </h3>
                    <p className="text-gray-300 text-sm leading-relaxed">
                      {theory.componentsGuide.summary}
                    </p>

                    <div className="grid sm:grid-cols-2 gap-4">
                      {theory.componentsGuide.items.map((item) => {
                        const cfg = nodeTypeMap.get(item.typeId);
                        if (!cfg) return null;
                        const capPerDollar = cfg.cost > 0 ? (cfg.capacity / cfg.cost).toFixed(1) : '—';
                        return (
                          <div
                            key={item.typeId}
                            className="p-4 rounded-xl bg-gray-950/85 border border-gray-700 flex flex-col gap-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span className="text-3xl">{cfg.icon}</span>
                                <div>
                                  <div className="text-[10px] uppercase tracking-widest text-cyan-400 font-bold">
                                    Tier {cfg.tier}
                                  </div>
                                  <h4 className="text-base font-black text-white">{cfg.label}</h4>
                                </div>
                              </div>
                              <span className="text-sm font-black text-emerald-400 bg-emerald-950/70 border border-emerald-500/40 px-2 py-0.5 rounded">
                                ${cfg.cost}
                              </span>
                            </div>

                            <div className="text-xs font-bold text-purple-300">{item.role}</div>

                            <div className="flex flex-wrap gap-1.5 text-[10px]">
                              <span className="px-2 py-0.5 rounded bg-gray-900 border border-gray-700 text-gray-200">
                                Cap: {cfg.capacity} {cfg.unit || unit}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-gray-900 border border-gray-700 text-cyan-300">
                                {capPerDollar} {cfg.unit || unit}/$
                              </span>
                              {cfg.maxLoadLimit && (
                                <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/50 text-amber-300 font-bold">
                                  Limit: {cfg.maxLoadLimit} {cfg.unit || unit}
                                </span>
                              )}
                              {cfg.maxOutputs > 0 && (
                                <span className="px-2 py-0.5 rounded bg-gray-900 border border-gray-700 text-purple-300">
                                  {cfg.maxOutputs} out port{cfg.maxOutputs > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-gray-400 leading-relaxed">{item.tradeoff}</p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-4 rounded-xl border-l-4 border-emerald-400 bg-gray-950 text-sm text-emerald-200">
                      <strong className="uppercase tracking-wider text-xs block text-emerald-400 mb-1">
                        Optimal Sizing Tip
                      </strong>
                      {theory.componentsGuide.keyTakeaway}
                    </div>
                  </div>
                )}

                {activeTheoryTab === 'bottleneckRule' && (
                  <div className="space-y-5 max-w-3xl">
                    <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-red-400 bg-red-950/60 border border-red-500/30 px-3 py-1 rounded-full">
                      🚨 Tab 4 · Bottleneck Rule
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white">
                      {theory.bottleneckRule.title}
                    </h3>

                    <div className="p-4 rounded-xl bg-red-950/40 border-2 border-red-500/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-widest text-red-300">
                        Exact Failure Threshold
                      </span>
                      <span className="text-sm font-black text-white bg-red-900/70 px-3 py-1 rounded-lg border border-red-400/50">
                        {theory.bottleneckRule.threshold}
                      </span>
                    </div>

                    <p className="text-gray-300 text-sm leading-relaxed">
                      {theory.bottleneckRule.summary}
                    </p>

                    <div className="space-y-2.5">
                      <div className="text-xs font-black uppercase tracking-widest text-gray-400">
                        Why It Happens
                      </div>
                      {theory.bottleneckRule.whyItHappens.map((point, idx) => (
                        <div
                          key={idx}
                          className="flex gap-3 p-3.5 rounded-xl bg-gray-950/70 border border-gray-800 text-sm text-gray-300 leading-relaxed"
                        >
                          <span className="text-red-400 font-black flex-shrink-0">!</span>
                          <p>{point}</p>
                        </div>
                      ))}
                    </div>

                    {/* Load Bar Color Key */}
                    <div className="grid grid-cols-3 gap-3 text-center text-[11px]">
                      <div className="p-3 rounded-xl bg-gray-950 border border-emerald-500/40">
                        <div className="h-2 rounded-full bg-emerald-400 mb-2" />
                        <div className="font-bold text-emerald-300">0 – 74%</div>
                        <div className="text-gray-500">Healthy</div>
                      </div>
                      <div className="p-3 rounded-xl bg-gray-950 border border-amber-500/40">
                        <div className="h-2 rounded-full bg-amber-400 mb-2" />
                        <div className="font-bold text-amber-300">75 – 100%</div>
                        <div className="text-gray-500">High Load</div>
                      </div>
                      <div className="p-3 rounded-xl bg-gray-950 border border-red-500/60">
                        <div className="h-2 rounded-full bg-red-500 animate-pulse mb-2" />
                        <div className="font-bold text-red-400">&gt; 100%</div>
                        <div className="text-gray-500">SLA Crash (5s)</div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border-l-4 border-amber-400 bg-gray-950 text-sm text-amber-200">
                      <strong className="uppercase tracking-wider text-xs block text-amber-400 mb-1">
                        How To Prevent It
                      </strong>
                      {theory.bottleneckRule.prevention}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-gray-800 bg-gray-950 flex-shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeTabIndex <= 0}
                  onClick={() => selectTheoryTab(THEORY_TABS[activeTabIndex - 1].id)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all ${
                    activeTabIndex > 0
                      ? 'bg-gray-900 border-gray-700 text-gray-200 hover:border-cyan-500 cursor-pointer'
                      : 'bg-gray-950 border-gray-800 text-gray-600 cursor-not-allowed'
                  }`}
                >
                  ← Prev Tab
                </button>
                <button
                  type="button"
                  disabled={activeTabIndex >= THEORY_TABS.length - 1}
                  onClick={() => selectTheoryTab(THEORY_TABS[activeTabIndex + 1].id)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all ${
                    activeTabIndex < THEORY_TABS.length - 1
                      ? 'bg-gray-900 border-cyan-500/60 text-cyan-300 hover:bg-cyan-950 cursor-pointer'
                      : 'bg-gray-950 border-gray-800 text-gray-600 cursor-not-allowed'
                  }`}
                >
                  Next Tab →
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsTheoryOpen(false)}
                className="px-7 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(6,182,212,0.45)] transition-all cursor-pointer"
              >
                {phase === 'LIVE' ? 'Resume Simulation →' : 'Start Building on Canvas →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MISSION BRIEFING MODAL --- */}
      {isMissionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/95 backdrop-blur-md">
          <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-amber-500/50 bg-gray-900 shadow-[0_0_50px_rgba(245,158,11,0.25)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-gray-950">
              <h2 className="text-lg font-black text-amber-300 uppercase tracking-wider">
                📋 Mission Briefing
              </h2>
              <button
                type="button"
                onClick={() => setIsMissionOpen(false)}
                className="w-8 h-8 bg-gray-800 hover:bg-red-600 text-white rounded-full flex items-center justify-center font-bold transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-7 space-y-5 overflow-y-auto flex-1">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-purple-400 mb-1">
                  {levelConfig.topic}
                </div>
                <h3 className="text-2xl font-black text-white">{levelConfig.title}</h3>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed bg-gray-950/70 p-4 rounded-xl border border-gray-800">
                {levelConfig.storyBriefing}
              </p>
              <div className="bg-cyan-950/30 border-l-4 border-cyan-400 p-4 rounded-lg text-sm text-cyan-100">
                <strong className="text-cyan-300">Objective: </strong>
                {levelConfig.objective}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-800 bg-gray-950 flex justify-end">
              <button
                type="button"
                onClick={() => setIsMissionOpen(false)}
                className="px-7 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-widest cursor-pointer"
              >
                Back to Canvas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- LEARNING OUTCOMES MODAL --- */}
      {isOutcomesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/95 backdrop-blur-md">
          <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-purple-500/50 bg-gray-900 shadow-[0_0_50px_rgba(168,85,247,0.28)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-purple-500/20 bg-gray-950">
              <h2 className="text-lg font-black text-purple-300 uppercase tracking-wider">
                🎯 Learning Outcomes
              </h2>
              <button
                type="button"
                onClick={() => setIsOutcomesOpen(false)}
                className="w-8 h-8 bg-gray-800 hover:bg-red-600 text-white rounded-full flex items-center justify-center font-bold transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-7 space-y-4 overflow-y-auto flex-1">
              <h3 className="text-xl font-black text-white">
                What You Will Master in {levelConfig.title}:
              </h3>
              <ul className="space-y-3">
                {levelConfig.learningOutcomes.map((outcome, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 bg-gray-950/70 p-4 rounded-xl border border-gray-800"
                  >
                    <span className="text-purple-400 font-black text-base flex-shrink-0">✦</span>
                    <span className="text-gray-300 text-sm leading-relaxed">{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="px-6 py-4 border-t border-gray-800 bg-gray-950 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOutcomesOpen(false)}
                className="px-7 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-widest cursor-pointer"
              >
                Back to Canvas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameCanvas;

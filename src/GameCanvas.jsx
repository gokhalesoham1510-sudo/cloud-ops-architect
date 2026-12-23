import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';
import ReactFlow, { 
  addEdge, 
  Background, 
  Controls, 
  applyNodeChanges, 
  applyEdgeChanges,
  Handle, 
  Position 
} from 'reactflow';
import 'reactflow/dist/style.css';
import DatabaseNode from './DatabaseNode';

// --- Global Context for Deletion ---
const GameContext = createContext(null);

// --- Custom Nodes (Now with Selection UI) ---
const VMNode = ({ id, selected }) => {
  const { requestDelete } = useContext(GameContext);
  return (
    <div className={`w-32 h-32 border-2 rounded-lg flex flex-col items-center justify-center bg-cyan-950/80 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.6)] relative transition-all ${selected ? 'border-white ring-4 ring-cyan-500/50' : 'border-cyan-500'}`}>
      {selected && (
        <button 
          onClick={(e) => { e.stopPropagation(); requestDelete(id, 'VM', 50); }}
          className="absolute -top-3 -right-3 w-7 h-7 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-sm border-2 border-gray-900 z-50 shadow-[0_0_10px_rgba(220,38,38,0.8)] transition-transform hover:scale-110"
        >
          ✕
        </button>
      )}
      <Handle type="target" position={Position.Top} className="w-3 h-3 bg-cyan-400 border-none" />
      <span className="text-2xl mb-2">🖥️</span>
      <span className="text-xs font-bold uppercase">VM</span>
      <span className="text-[10px] text-gray-400 mt-1">100 RPS</span>
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-orange-400 border-none" />
    </div>
  );
};

const LBNode = ({ id, selected }) => {
  const { requestDelete } = useContext(GameContext);
  return (
    <div className={`w-32 h-32 border-2 rounded-lg flex flex-col items-center justify-center bg-purple-950/80 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.6)] relative transition-all ${selected ? 'border-white ring-4 ring-purple-500/50' : 'border-purple-500'}`}>
      {selected && (
        <button 
          onClick={(e) => { e.stopPropagation(); requestDelete(id, 'LB', 100); }}
          className="absolute -top-3 -right-3 w-7 h-7 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-sm border-2 border-gray-900 z-50 shadow-[0_0_10px_rgba(220,38,38,0.8)] transition-transform hover:scale-110"
        >
          ✕
        </button>
      )}
      <Handle type="target" position={Position.Top} id="in" className="w-3 h-3 bg-purple-400 border-none" />
      <span className="text-2xl mb-2">⚖️</span>
      <span className="text-xs font-bold uppercase">LB</span>
      <span className="text-[10px] text-gray-400 mt-1">400 RPS</span>
      <Handle type="source" position={Position.Bottom} id="out1" style={{ left: '25%' }} className="w-3 h-3 bg-purple-400 border-none" />
      <Handle type="source" position={Position.Bottom} id="out2" style={{ left: '50%' }} className="w-3 h-3 bg-purple-400 border-none" />
      <Handle type="source" position={Position.Bottom} id="out3" style={{ left: '75%' }} className="w-3 h-3 bg-purple-400 border-none" />
    </div>
  );
};

const nodeTypes = { vmNode: VMNode, lbNode: LBNode, dbNode: DatabaseNode };

const GameCanvas = ({ level, onExit, onNextLevel }) => {
  const [phase, setPhase] = useState('BUILD');
  const [budget, setBudget] = useState(level === 'TUTORIAL' ? 500 : level === '2' ? 1100 : 300);
  const [timeLeft, setTimeLeft] = useState(60);
  const [traffic, setTraffic] = useState(0);
  const [capacity, setCapacity] = useState(0);
  const [latency, setLatency] = useState(0);
  const [overloadTime, setOverloadTime] = useState(0);
  const [isGuideOpen, setIsGuideOpen] = useState(level === 'TUTORIAL');
  const [activePage, setActivePage] = useState(1);
  const [showHint, setShowHint] = useState(false);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [isDbOverloaded, setIsDbOverloaded] = useState(false);

  // New modal states for What To Do and Learning Outcomes
  const [isWhatToDoOpen, setIsWhatToDoOpen] = useState(false);
  const [isOutcomesOpen, setIsOutcomesOpen] = useState(false);

  // Dynamic Manual Tabs based on current Level
  const MANUAL_TABS = [
    { id: 1, label: 'Introduction', locked: false },
    { id: 2, label: 'Core Hardware', locked: false },
    { id: 3, label: 'Database Scaling', locked: level !== '2', unlockHint: 'Unlocks in Level 2: Data Persistence.' },
    { id: 4, label: 'Cyber Security', locked: true, unlockHint: 'Unlocks in Level 3: DDoS Mitigation.' },
  ];

  const resetLevel = useCallback(() => {
    setPhase('BUILD');
    setBudget(level === 'TUTORIAL' ? 500 : level === '2' ? 1100 : 300);
    setTimeLeft(60);
    setTraffic(0);
    setCapacity(0);
    setLatency(0);
    setOverloadTime(0);
    setIsDbOverloaded(false);
    setNodes([]);
    setEdges([]);
    setShowHint(false);
  }, [level]);

  useEffect(() => { resetLevel(); }, [level, resetLevel]);

  // --- Deletion & Refund Engine ---
  const requestDelete = useCallback((id, type, cost) => {
    if (phase !== 'BUILD' && phase !== 'LIVE') return;
    
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
    
    setBudget((prev) => {
      if (phase === 'BUILD') return prev + cost;
      if (phase === 'LIVE') return prev + (cost / 2);
      return prev;
    });
  }, [phase]);

  const onNodesChange = useCallback((changes) => setNodes((nds) => applyNodeChanges(changes, nds)), []);
  const onEdgesChange = useCallback((changes) => setEdges((eds) => applyEdgeChanges(changes, eds)), []);
  
  const onConnect = useCallback((params) => {
    setEdges((eds) => {
      const isPortBusy = eds.some(e => e.source === params.source && e.sourceHandle === params.sourceHandle);
      if (isPortBusy) return eds;
      return addEdge({ ...params, animated: true, style: { stroke: '#06b6d4', strokeWidth: 2 } }, eds);
    });
  }, []);

  // --- MASTER GRAPH TRAVERSAL & CAPACITY LOGIC ---
  useEffect(() => {
    let activeCapacity = 0;
    const dbLoads = {};
    let dbBottleneckDetected = false;

    const activeVMs = new Set();
    edges.forEach(edge => {
      const source = nodes.find(n => n.id === edge.source);
      const target = nodes.find(n => n.id === edge.target);
      if (source?.type === 'lbNode' && target?.type === 'vmNode') {
        activeVMs.add(target.id);
      }
    });

    activeVMs.forEach(vmId => {
      const vmToDbEdge = edges.find(e => e.source === vmId);
      const targetDb = vmToDbEdge ? nodes.find(n => n.id === vmToDbEdge.target) : null;

      if (level === '2') {
        if (targetDb && targetDb.type === 'dbNode') {
          activeCapacity += 100;
          dbLoads[targetDb.id] = (dbLoads[targetDb.id] || 0) + 100;
          
          if (dbLoads[targetDb.id] > 250) {
            dbBottleneckDetected = true;
          }
        }
      } else {
        activeCapacity += 100; 
      }
    });

    const connectedLbs = new Set(edges.map(e => e.source).filter(id => nodes.find(n => n.id === id)?.type === 'lbNode'));
    activeCapacity += (connectedLbs.size * 400);

    setCapacity(activeCapacity);
    setIsDbOverloaded(dbBottleneckDetected);

    setNodes(nds => {
      let hasChanged = false;
      const updated = nds.map(node => {
        if (node.type === 'dbNode') {
          const newLoad = dbLoads[node.id] || 0;
          if (node.data?.currentLoad !== newLoad) {
            hasChanged = true;
            return { ...node, data: { ...node.data, currentLoad: newLoad } };
          }
        }
        return node;
      });
      return hasChanged ? updated : nds;
    });
  }, [edges, level]);

  useEffect(() => {
    let loop;
    if (phase === 'LIVE' && !isGuideOpen && !isWhatToDoOpen && !isOutcomesOpen) {
      loop = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) { setPhase('WON'); return 0; }
          return prev - 1;
        });

        const timeElapsed = 60 - timeLeft;
        const newTraffic = level === 'TUTORIAL' 
          ? Math.floor(Math.random() * 20) + Math.floor(timeElapsed * 9.6)
          : Math.floor(Math.random() * 50) + Math.floor(timeElapsed * 18.0);
          
        setTraffic(newTraffic);

        if ((newTraffic > capacity && newTraffic > 0) || isDbOverloaded) {
          setLatency(999);
          setOverloadTime((prev) => {
            if (prev >= 5) { setPhase('FAILED'); return prev; }
            return prev + 1;
          });
        } else if (capacity > 0) {
          setOverloadTime(0);
          const loadRatio = newTraffic / capacity;
          setLatency(loadRatio > 0.8 ? Math.floor(200 + Math.random() * 100) : Math.floor(20 + Math.random() * 30));
        } else if (newTraffic > 0 && capacity === 0) {
          setLatency(999);
          setPhase('FAILED');
        }
      }, 1000);
    }
    return () => clearInterval(loop);
  }, [phase, timeLeft, capacity, isGuideOpen, isWhatToDoOpen, isOutcomesOpen, level]);

  const buyNode = (type, cost) => {
    if (budget >= cost && (phase === 'BUILD' || phase === 'LIVE')) {
      setBudget(budget - cost);
      
      let nodeTypeStr = 'vmNode';
      if (type === 'LB') nodeTypeStr = 'lbNode';
      if (type === 'DB') nodeTypeStr = 'dbNode';

      const newNode = {
        id: `${type}-${Date.now()}`,
        type: nodeTypeStr,
        position: { x: Math.random() * 200 + 200, y: Math.random() * 100 + 50 },
        data: { 
          label: type,
          currentLoad: 0,
          onDelete: (id) => requestDelete(id, type, cost)
        }
      };
      setNodes((nds) => [...nds, newNode]);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const activeTab = MANUAL_TABS.find((tab) => tab.id === activePage) ?? MANUAL_TABS[0];

  // Level-specific Content Generators with Unique Objectives
  const getLevelStory = () => {
    if (level === 'TUTORIAL') {
      return {
        title: "Level 0: The First Digital Rush",
        story: "Agent, welcome to your first major crisis! A sudden, massive wave of eager visitors has just flooded our brand-new startup website. Our servers are currently blinking red, angry error logs are scrolling across executive monitors, and management is staring directly at you for answers. Your mission is simple yet critical: deploy a Load Balancer to direct the incoming digital traffic and hook up Virtual Machines (VMs) to process the workload. Keep your system capacity safely above the incoming traffic spike for 60 seconds, or prepare to explain to a very upset CEO why the site crashed!",
        objective: "Deploy 1 Load Balancer, connect at least 2 Virtual Machines from its bottom ports to the VMs' top ports, stay within your $500 budget, and survive the 60-second traffic surge!"
      };
    } else if (level === '2') {
      return {
        title: "Level 2: The Data Persistence Challenge",
        story: "We survived the basic traffic waves, but now our users are creating accounts, uploading files, and making purchases, which means our architecture requires persistent data storage. Enter PostgreSQL databases! However, there is a sinister catch: single databases have a strict processing limit and will choke if overloaded. You must deploy multiple databases, carefully distribute your Virtual Machines across them, and ensure no single database exceeds its threshold. Architect a bulletproof, split-database system to survive this ultimate operational test!",
        objective: "Manage your $1100 budget, deploy multiple PostgreSQL databases ($400 each), route VM output cables into their top handles, and keep every database load at or below 250 RPS for 60 seconds."
      };
    } else {
      return {
        title: "Level 1: Scaling the Infrastructure",
        story: "The word is out, and our traffic numbers are multiplying faster than our engineering team can blink! A single Load Balancer and a couple of VMs simply won't cut it against these heavy corporate traffic surges. You need to expand your network topology by deploying multiple Load Balancers and an interconnected grid of Virtual Machines. Manage your budget carefully, route your cables from bottom handles to top handles cleanly, and survive the aggressive traffic spikes without going completely broke!",
        objective: "Utilize your $300 starting budget to deploy multiple Load Balancers and an expanded grid of Virtual Machines, matching total system capacity to fast-climbing corporate traffic spikes."
      };
    }
  };

  const getLevelOutcomes = () => {
    if (level === 'TUTORIAL') {
      return [
        "Understand how web traffic (Requests Per Second) fluctuates and impacts server stability.",
        "Learn the foundational role of Load Balancers in routing and distributing incoming digital traffic.",
        "Discover how Virtual Machines (VMs) provide the processing capacity needed to keep a web service alive."
      ];
    } else if (level === '2') {
      return [
        "Comprehend database bottlenecks, I/O limits, and the critical 250 RPS processing constraint.",
        "Learn how to partition and split traffic loads across multiple database instances to prevent crashes.",
        "Master system-wide resilience by designing multi-tier architectures that handle data persistence."
      ];
    } else {
      return [
        "Master multi-tier hardware deployment and strict cable routing rules in distributed networks.",
        "Learn how to scale horizontal architecture efficiently when traffic outgrows single-node limits.",
        "Balance strict budget constraints against performance demands under high-pressure scenarios."
      ];
    }
  };

  const storyData = getLevelStory();
  const outcomesList = getLevelOutcomes();

  return (
    <div className="flex flex-col h-screen w-full bg-gray-950 text-white font-mono relative overflow-hidden">
      
      {overloadTime > 0 && phase === 'LIVE' && (
        <div className="absolute top-24 left-1/2 transform -translate-x-1/2 z-40 bg-red-600/90 border-2 border-red-400 text-white px-8 py-3 rounded-full font-black uppercase tracking-widest animate-bounce shadow-[0_0_30px_rgba(220,38,38,0.8)] backdrop-blur-sm flex items-center gap-4">
          <span className="text-2xl">⚠️</span>SYSTEM OVERLOADED! {6 - overloadTime} SECONDS UNTIL CRASH<span className="text-2xl">⚠️</span>
        </div>
      )}

      <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-900/90 shadow-md z-10 relative">
        <div className="flex items-center gap-4">
          <button onClick={onExit} className="text-gray-500 hover:text-white transition-colors">== LEVEL SELECT</button>
          <div className="text-xl font-bold text-cyan-400 tracking-widest uppercase">Level: {level}</div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsWhatToDoOpen(true)}
            className="px-3 py-1.5 bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/40 rounded text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_10px_rgba(6,182,212,0.2)] cursor-pointer"
          >
            📋 What To Do
          </button>
          <button 
            onClick={() => setIsOutcomesOpen(true)}
            className="px-3 py-1.5 bg-purple-950/80 hover:bg-purple-900 text-purple-300 border border-purple-500/40 rounded text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_10px_rgba(168,85,247,0.2)] cursor-pointer"
          >
            🎯 Learning Outcomes
          </button>
        </div>
        
        <div className="flex gap-6 items-center">
          {phase === 'BUILD' ? (
            <div className="flex items-center gap-4">
              <span className="text-yellow-400 font-bold uppercase tracking-widest animate-pulse">PRE-DEPLOYMENT PHASE</span>
              <button onClick={() => setPhase('LIVE')} className="px-6 py-2 bg-green-600 hover:bg-green-500 text-white font-bold tracking-widest uppercase rounded shadow-[0_0_15px_rgba(34,197,94,0.5)] transition-all cursor-pointer">
                Initiate Traffic 
              </button>
            </div>
          ) : phase === 'REVIEW' ? (
             <span className="text-blue-400 font-bold uppercase tracking-widest animate-pulse">POST-INCIDENT REVIEW</span>
          ) : (
            <div className="flex flex-col items-center bg-gray-950 px-4 py-1 rounded border border-gray-700">
              <span className="text-[10px] text-gray-500 tracking-widest">{(isGuideOpen || isWhatToDoOpen || isOutcomesOpen) ? 'SIMULATION PAUSED' : 'TIME REMAINING'}</span>
              <span className={`text-xl font-bold ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-cyan-300'}`}>{formatTime(timeLeft)}</span>
            </div>
          )}

          <div className="flex flex-col items-end"><span className="text-[10px] text-gray-500 tracking-widest">BUDGET</span><span className="text-xl text-green-400 font-bold">${budget}</span></div>
          <div className="flex flex-col items-end w-24"><span className="text-[10px] text-gray-500 tracking-widest">TRAFFIC</span><span className={`text-xl font-bold ${overloadTime > 0 ? 'text-red-500 animate-pulse' : 'text-purple-400'}`}>{traffic} <span className="text-xs">req/s</span></span></div>
          <div className="flex flex-col items-end w-24"><span className="text-[10px] text-gray-500 tracking-widest">CAPACITY</span><span className="text-xl text-blue-400 font-bold">{capacity}</span></div>
          <button onClick={() => setIsGuideOpen(true)} className="w-9 h-9 rounded-full border border-cyan-400/70 bg-cyan-950/60 text-cyan-300 text-lg font-black flex items-center justify-center hover:border-purple-400 hover:text-purple-200 transition-all animate-pulse cursor-pointer">?</button>
        </div>
      </div>

      <div className="flex-1 relative bg-black">
         <GameContext.Provider value={{ requestDelete }}>
           <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} nodeTypes={nodeTypes} deleteKeyCode={null} fitView>
              <Background color="#1f2937" gap={30} size={1} />
              <Controls className="bg-gray-800 fill-white" />
           </ReactFlow>
         </GameContext.Provider>

         {phase === 'FAILED' && (
           <div className="absolute inset-0 z-20 bg-red-950/90 backdrop-blur-sm flex flex-col items-center justify-center">
              <h1 className="text-6xl font-black text-red-500 mb-4 drop-shadow-[0_0_20px_rgba(239,68,68,0.8)]">SLA FAILED</h1>
              <p className="text-red-200 text-xl tracking-wider mb-8">System Overload: Traffic Exceeded Server Capacity</p>
              {showHint && (
                <div className="mb-8 p-4 bg-gray-900 border border-yellow-500 text-yellow-300 rounded max-w-md text-center shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                  <strong>HINT:</strong> {
                    level === 'TUTORIAL' 
                      ? "You need at least 2 VMs connected to 1 Load Balancer to survive the final spike!" 
                      : level === '2'
                      ? "Databases max out at 250 RPS! Buy at least 2 Databases and split your VMs between them to avoid crashing."
                      : "Don't just spam VMs! You will need to deploy at least 2 Load Balancers to survive this spike."
                  }
                </div>
              )}
              <div className="flex gap-6">
                <button onClick={resetLevel} className="px-8 py-3 bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-widest rounded transition-all cursor-pointer">Retry</button>
                <button onClick={() => setShowHint(true)} className="px-8 py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold uppercase tracking-widest rounded transition-all cursor-pointer">Hints</button>
                <button onClick={onExit} className="px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold uppercase tracking-widest rounded transition-all cursor-pointer">Level Selection</button>
              </div>
           </div>
         )}

         {phase === 'WON' && (
           <div className="absolute inset-0 z-20 bg-green-950/90 backdrop-blur-sm flex flex-col items-center justify-center">
              <h1 className="text-6xl font-black text-green-500 mb-4 drop-shadow-[0_0_20px_rgba(34,197,94,0.8)]">MISSION ACCOMPLISHED</h1>
              <p className="text-green-200 text-xl tracking-wider mb-8">Infrastructure successfully handled the traffic spike.</p>
              <div className="flex gap-6">
                {level === 'TUTORIAL' && (
                  <button onClick={onNextLevel} className="px-8 py-3 bg-green-600 hover:bg-green-500 text-white font-bold uppercase tracking-widest rounded transition-all cursor-pointer">Go To Next Level</button>
                )}
                <button onClick={() => setPhase('REVIEW')} className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase tracking-widest rounded transition-all cursor-pointer">Review Your Work</button>
                <button onClick={onExit} className="px-8 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold uppercase tracking-widest rounded transition-all cursor-pointer">Level Selection</button>
              </div>
           </div>
         )}
      </div>

      <div className="h-24 border-t border-gray-800 bg-gray-900 flex items-center justify-center gap-6 p-4 z-10 relative">
        {phase === 'REVIEW' ? (
          <button onClick={() => setPhase('WON')} className="px-12 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-widest rounded transition-all shadow-[0_0_15px_rgba(59,130,246,0.5)] cursor-pointer">
            End Review
          </button>
        ) : (
          <>
            <button onClick={() => buyNode('VM', 50)} disabled={budget < 50 || phase === 'FAILED' || phase === 'WON'} className={`px-8 py-3 rounded-md text-sm font-bold uppercase tracking-widest transition-all ${budget >= 50 && (phase === 'BUILD' || phase === 'LIVE') ? 'bg-gray-800 hover:bg-gray-700 border border-cyan-500/50 text-cyan-400 hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] cursor-pointer' : 'bg-gray-900 border border-gray-800 text-gray-600 cursor-not-allowed'}`}>
              + Deploy VM ($50)
            </button>
            <button onClick={() => buyNode('LB', 100)} disabled={budget < 100 || phase === 'FAILED' || phase === 'WON'} className={`px-8 py-3 rounded-md text-sm font-bold uppercase tracking-widest transition-all ${budget >= 100 && (phase === 'BUILD' || phase === 'LIVE') ? 'bg-gray-800 hover:bg-gray-700 border border-purple-500/50 text-purple-400 hover:shadow-[0_0_15px_rgba(168,85,247,0.4)] cursor-pointer' : 'bg-gray-900 border border-gray-800 text-gray-600 cursor-not-allowed'}`}>
              + Deploy Load Balancer ($100)
            </button>
            {level === '2' && (
              <button onClick={() => buyNode('DB', 400)} disabled={budget < 400 || phase === 'FAILED' || phase === 'WON'} className={`px-8 py-3 rounded-md text-sm font-bold uppercase tracking-widest transition-all ${budget >= 400 && (phase === 'BUILD' || phase === 'LIVE') ? 'bg-gray-800 hover:bg-gray-700 border border-orange-500/50 text-orange-400 hover:shadow-[0_0_15px_rgba(249,115,22,0.4)] cursor-pointer' : 'bg-gray-900 border border-gray-800 text-gray-600 cursor-not-allowed'}`}>
                + Deploy Database ($400)
              </button>
            )}
          </>
        )}
      </div>

      {/* --- WHAT TO DO MODAL --- */}
      {isWhatToDoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/95 backdrop-blur-md">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-cyan-500/50 bg-gray-900 shadow-[0_0_50px_rgba(6,182,212,0.3)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-cyan-500/20 bg-gray-950 flex-shrink-0">
              <h2 className="text-xl font-black text-cyan-300">📋 MISSION BRIEFING: WHAT TO DO</h2>
              <div className="flex items-center gap-3">
                <span className="text-[10px] uppercase text-cyan-400 border border-cyan-500/30 px-3 py-1 rounded-full">Story Mode</span>
                <button 
                  onClick={() => setIsWhatToDoOpen(false)}
                  className="w-8 h-8 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-base transition-all shadow-md cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="p-8 space-y-6 overflow-y-auto flex-1">
              <h3 className="text-2xl font-bold text-yellow-400">{storyData.title}</h3>
              <p className="text-gray-300 text-base leading-relaxed bg-gray-950/50 p-5 rounded-lg border border-gray-800">
                {storyData.story}
              </p>
              <div className="bg-cyan-950/20 border-l-4 border-cyan-400 p-4 rounded text-sm text-cyan-200">
                💡 <strong>Objective:</strong> {storyData.objective}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-800 bg-gray-950 flex justify-end flex-shrink-0">
              <button onClick={() => setIsWhatToDoOpen(false)} className="px-8 py-2.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-black font-black uppercase tracking-widest transition-all cursor-pointer">Got It, Let's Build</button>
            </div>
          </div>
        </div>
      )}

      {/* --- LEARNING OUTCOMES MODAL --- */}
      {isOutcomesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/95 backdrop-blur-md">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-purple-500/50 bg-gray-900 shadow-[0_0_50px_rgba(168,85,247,0.3)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-purple-500/20 bg-gray-950 flex-shrink-0">
              <h2 className="text-xl font-black text-purple-300">🎯 LEVEL LEARNING OUTCOMES</h2>
              <div className="flex items-center gap-3">
                <span className="text-[10px] uppercase text-purple-400 border border-purple-500/30 px-3 py-1 rounded-full">Core Takeaways</span>
                <button 
                  onClick={() => setIsOutcomesOpen(false)}
                  className="w-8 h-8 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-base transition-all shadow-md cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="p-8 space-y-5 overflow-y-auto flex-1">
              <h3 className="text-xl font-bold text-white">What You Will Master in This Level:</h3>
              <ul className="space-y-3">
                {outcomesList.map((outcome, idx) => (
                  <li key={idx} className="flex items-start gap-3 bg-gray-950/60 p-4 rounded-lg border border-gray-800">
                    <span className="text-purple-400 font-bold text-lg">✦</span>
                    <span className="text-gray-300 text-sm leading-relaxed">{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="px-6 py-4 border-t border-gray-800 bg-gray-950 flex justify-end flex-shrink-0">
              <button onClick={() => setIsOutcomesOpen(false)} className="px-8 py-2.5 rounded-md bg-purple-600 hover:bg-purple-500 text-white font-black uppercase tracking-widest transition-all cursor-pointer">Back to Game</button>
            </div>
          </div>
        </div>
      )}

      {/* --- CLOUD OPERATOR MANUAL MODAL --- */}
      {isGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/95 backdrop-blur-md">
          <div className="w-full max-w-5xl h-[78vh] flex flex-col rounded-2xl border border-cyan-500/40 bg-gray-900/80 shadow-[0_0_40px_rgba(6,182,212,0.25)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-cyan-500/20 bg-gray-950/70">
              <h2 className="text-2xl font-black text-cyan-300">CLOUD OPERATOR'S MANUAL</h2>
              <span className="text-[10px] uppercase text-cyan-500/80 border border-cyan-500/30 px-3 py-1 rounded-full">Simulation Paused</span>
            </div>
            <div className="flex flex-1 min-h-0">
              <nav className="w-56 border-r border-purple-500/20 bg-gray-950/60 p-3 flex flex-col gap-2">
                {MANUAL_TABS.map((tab) => (
                  <button key={tab.id} onClick={() => setActivePage(tab.id)} className={`text-left px-3 py-3 rounded-lg text-xs uppercase border cursor-pointer ${activePage === tab.id ? 'bg-cyan-950/70 border-cyan-400 text-cyan-200' : 'bg-gray-900/40 border-gray-800 text-gray-400'}`}>
                    <span className="flex justify-between">{tab.label} {tab.locked && '🔒'}</span>
                  </button>
                ))}
              </nav>
              <div className="flex-1 overflow-y-auto p-8">
                {activeTab.locked ? (
                  <div className="text-center mt-20">
                    <div className="text-6xl mb-4">🔒</div>
                    <p className="text-lg text-purple-200">{activeTab.unlockHint}</p>
                    <p className="mt-2 text-xs uppercase tracking-widest text-gray-500">Classified until next review</p>
                  </div>
                ) : activePage === 1 ? (
                  <div className="space-y-5 max-w-3xl">
                    <h3 className="text-3xl font-black text-cyan-300">How to Play: The Basics</h3>
                    <p className="text-gray-300 text-sm leading-relaxed mb-6">Welcome to Cloud Ops. You are the Chief Systems Architect. A massive wave of users is about to visit your website. If you don't build a strong enough server network, the website will crash.</p>
                    <div className="space-y-4">
                      <div className="bg-gray-900/80 p-4 border-l-4 border-cyan-500 rounded shadow-md"><h4 className="text-cyan-400 font-bold uppercase tracking-widest text-sm mb-1">Step 1: Buy Hardware</h4><p className="text-gray-400 text-sm">Use your starting budget to purchase Virtual Machines and Load Balancers.</p></div>
                      <div className="bg-gray-900/80 p-4 border-l-4 border-purple-500 rounded shadow-md"><h4 className="text-purple-400 font-bold uppercase tracking-widest text-sm mb-1">Step 2: Connect the Cables</h4><p className="text-gray-400 text-sm">Hardware is useless if not routed! <strong>Click a dot at the bottom of a Load Balancer, and drag it to the top of a Virtual Machine.</strong> Watch your "Capacity" rise.</p></div>
                      <div className="bg-gray-900/80 p-4 border-l-4 border-green-500 rounded shadow-md"><h4 className="text-green-400 font-bold uppercase tracking-widest text-sm mb-1">Step 3: Survive the Spike</h4><p className="text-gray-400 text-sm">Click 'Initiate Traffic'. If your Traffic exceeds Capacity, you get <strong>5 seconds</strong> to deploy a new server before the system crashes!</p></div>
                    </div>
                  </div>
                ) : activePage === 3 ? (
                  <div className="space-y-5 max-w-3xl">
                    <h3 className="text-3xl font-black text-orange-300">Database Scaling & I/O Limits</h3>
                    <p className="text-gray-300 text-sm leading-relaxed mb-6">In Level 2, databases handle data persistence. However, they come with strict processing constraints.</p>
                    <div className="space-y-4">
                      <div className="bg-gray-900/80 p-4 border-l-4 border-orange-500 rounded shadow-md"><h4 className="text-orange-400 font-bold uppercase tracking-widest text-sm mb-1">The 250 RPS Bottleneck</h4><p className="text-gray-400 text-sm">PostgreSQL Databases max out at <strong>250 RPS</strong>. Exceeding this limit causes immediate system overload and failure.</p></div>
                      <div className="bg-gray-900/80 p-4 border-l-4 border-cyan-500 rounded shadow-md"><h4 className="text-cyan-400 font-bold uppercase tracking-widest text-sm mb-1">Splitting Your Traffic</h4><p className="text-gray-400 text-sm">Deploy multiple databases and distribute your Virtual Machines across them so no single database crosses the 250 RPS threshold.</p></div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6 max-w-3xl">
                    <h3 className="text-3xl font-black text-white">The Restaurant Analogy</h3>
                    <p className="text-gray-300 text-sm leading-relaxed mb-6">Think of incoming web traffic as a massive crowd of hungry customers rushing into a restaurant. Your job is to staff the kitchen so nobody waits too long.</p>
                    <div className="grid sm:grid-cols-2 gap-6">
                      <div className="bg-cyan-950/20 border border-cyan-500/30 p-5 rounded-lg"><div className="text-3xl mb-3">🖥️</div><h4 className="text-xl font-bold text-cyan-300 mb-1">Virtual Machine (VM)</h4><p className="text-xs uppercase tracking-widest text-cyan-500 mb-3">"The Chef"</p><p className="text-sm text-gray-400 leading-relaxed">The VM processes the data. Each VM gives you exactly <strong>100 RPS</strong> of capacity. Unlinked VMs do nothing!</p></div>
                      <div className="bg-purple-950/20 border border-purple-500/30 p-5 rounded-lg"><div className="text-3xl mb-3">⚖️</div><h4 className="text-xl font-bold text-purple-300 mb-1">Load Balancer (LB)</h4><p className="text-xs uppercase tracking-widest text-purple-500 mb-3">"The Host"</p><p className="text-sm text-gray-400 leading-relaxed">The LB directs traffic. Each LB routes <strong>400 RPS</strong>, meaning one LB can perfectly manage up to 4 fully wired VMs.</p></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-cyan-500/20 bg-gray-950/70 flex justify-end">
              <button onClick={() => setIsGuideOpen(false)} className="px-8 py-3 rounded-md bg-cyan-500 hover:bg-cyan-400 text-black font-black uppercase tracking-widest transition-all cursor-pointer">Close Manual</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameCanvas;
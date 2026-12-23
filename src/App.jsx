import React, { useState, useMemo, useEffect, useCallback } from 'react';
import GameCanvas from './GameCanvas';
import { presetLevels, getUniqueTopics } from './data/presetLevels';
import { generateCustomLab } from './services/geminiGenerator';
import { validateAndFixLevel, stripForExport } from './utils/levelValidator';

const STORAGE_KEY = 'systems-lab-custom-levels-v1';
const CUSTOM_FILTER = '__CUSTOM_AI__';

const TOPIC_SUGGESTIONS = [
  'Compiler Lexical & Syntax Pipeline',
  'TCP Congestion Control',
  'Distributed Consensus & Raft',
  'GPU Render Pipeline',
];

const ACCENT_STYLES = {
  cyan: {
    border: 'border-cyan-500/60 hover:border-cyan-400',
    glow: 'hover:shadow-[0_0_28px_rgba(6,182,212,0.28)]',
    topic: 'text-cyan-300 bg-cyan-950/70 border-cyan-500/40',
    cta: 'text-cyan-400 group-hover:text-cyan-200',
  },
  purple: {
    border: 'border-purple-500/60 hover:border-purple-400',
    glow: 'hover:shadow-[0_0_28px_rgba(168,85,247,0.28)]',
    topic: 'text-purple-300 bg-purple-950/70 border-purple-500/40',
    cta: 'text-purple-400 group-hover:text-purple-200',
  },
  amber: {
    border: 'border-amber-500/60 hover:border-amber-400',
    glow: 'hover:shadow-[0_0_28px_rgba(245,158,11,0.28)]',
    topic: 'text-amber-300 bg-amber-950/70 border-amber-500/40',
    cta: 'text-amber-400 group-hover:text-amber-200',
  },
  emerald: {
    border: 'border-emerald-500/60 hover:border-emerald-400',
    glow: 'hover:shadow-[0_0_28px_rgba(16,185,129,0.28)]',
    topic: 'text-emerald-300 bg-emerald-950/70 border-emerald-500/40',
    cta: 'text-emerald-400 group-hover:text-emerald-200',
  },
  indigo: {
    border: 'border-indigo-500/60 hover:border-indigo-400',
    glow: 'hover:shadow-[0_0_28px_rgba(99,102,241,0.28)]',
    topic: 'text-indigo-300 bg-indigo-950/70 border-indigo-500/40',
    cta: 'text-indigo-400 group-hover:text-indigo-200',
  },
  orange: {
    border: 'border-orange-500/60 hover:border-orange-400',
    glow: 'hover:shadow-[0_0_28px_rgba(249,115,22,0.28)]',
    topic: 'text-orange-300 bg-orange-950/70 border-orange-500/40',
    cta: 'text-orange-400 group-hover:text-orange-200',
  },
  rose: {
    border: 'border-rose-500/60 hover:border-rose-400',
    glow: 'hover:shadow-[0_0_28px_rgba(244,63,94,0.28)]',
    topic: 'text-rose-300 bg-rose-950/70 border-rose-500/40',
    cta: 'text-rose-400 group-hover:text-rose-200',
  },
  blue: {
    border: 'border-blue-500/60 hover:border-blue-400',
    glow: 'hover:shadow-[0_0_28px_rgba(59,130,246,0.28)]',
    topic: 'text-blue-300 bg-blue-950/70 border-blue-500/40',
    cta: 'text-blue-400 group-hover:text-blue-200',
  },
};

const DIFFICULTY_BADGE = {
  Beginner: 'text-emerald-300 bg-emerald-950/70 border-emerald-500/40',
  Intermediate: 'text-amber-300 bg-amber-950/70 border-amber-500/40',
  Advanced: 'text-rose-300 bg-rose-950/70 border-rose-500/40',
};

const loadSavedCustomLevels = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = [];
    for (const entry of parsed) {
      try {
        const result = validateAndFixLevel({ ...entry, isCustom: true });
        valid.push(result.level);
      } catch {
        // Skip corrupt saved entry
      }
    }
    return valid;
  } catch {
    return [];
  }
};

const copyTextToClipboard = async (text) => {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
};

const App = () => {
  const [currentScreen, setCurrentScreen] = useState('MENU');
  const [activeLevelId, setActiveLevelId] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState('ALL');

  // Custom AI-generated labs persisted in localStorage
  const [customLevels, setCustomLevels] = useState(() => loadSavedCustomLevels());
  const [promptInput, setPromptInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [genSuccess, setGenSuccess] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customLevels));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [customLevels]);

  const allLevels = useMemo(
    () => [...presetLevels, ...customLevels],
    [customLevels]
  );

  const presetTopics = useMemo(() => getUniqueTopics(presetLevels), []);

  const filteredLevels = useMemo(() => {
    if (selectedTopic === 'ALL') return allLevels;
    if (selectedTopic === CUSTOM_FILTER) return customLevels;
    return allLevels.filter((lvl) => lvl.topic === selectedTopic);
  }, [selectedTopic, allLevels, customLevels]);

  const activeIndex = allLevels.findIndex((lvl) => lvl.id === activeLevelId);
  const activeLevel = activeIndex >= 0 ? allLevels[activeIndex] : null;
  const hasNextLevel = activeIndex >= 0 && activeIndex < allLevels.length - 1;

  const launchLevel = useCallback((levelId) => {
    setActiveLevelId(levelId);
    setCurrentScreen('PLAYING');
  }, []);

  const handleGenerateLab = useCallback(
    async (explicitPrompt) => {
      const query = String(explicitPrompt ?? promptInput).trim();
      if (!query || isGenerating) return;

      setPromptInput(query);
      setIsGenerating(true);
      setGenError('');
      setGenSuccess(null);

      try {
        const result = await generateCustomLab(query);
        setCustomLevels((prev) => [result.level, ...prev]);
        setSelectedTopic(CUSTOM_FILTER);
        setGenSuccess(result);
        setPromptInput('');
      } catch (err) {
        setGenError(err?.message || 'Failed to generate lab. Please try again.');
      } finally {
        setIsGenerating(false);
      }
    },
    [promptInput, isGenerating]
  );

  const handleDeleteCustomLab = useCallback((event, levelId) => {
    event.stopPropagation();
    setCustomLevels((prev) => prev.filter((lvl) => lvl.id !== levelId));
    setGenSuccess((prev) => (prev?.level?.id === levelId ? null : prev));
  }, []);

  const handleExportJson = useCallback(async (event, level) => {
    event.stopPropagation();
    const formatted = JSON.stringify(stripForExport(level), null, 2);
    try {
      await copyTextToClipboard(formatted);
      setCopiedId(level.id);
      setTimeout(() => {
        setCopiedId((current) => (current === level.id ? null : current));
      }, 2200);
    } catch {
      setGenError('Clipboard access was blocked by the browser. Try copying in a secure context.');
    }
  }, []);

  const renderMainMenu = () => (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full bg-gray-950 text-white relative overflow-hidden p-6 font-mono"
      style={{
        backgroundImage: 'radial-gradient(circle, #1f2937 1px, transparent 1px)',
        backgroundSize: '30px 30px',
      }}
    >
      <div className="text-center z-10 max-w-2xl mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-500/40 bg-cyan-950/60 text-cyan-300 text-[11px] font-bold uppercase tracking-widest mb-5">
          AI-Powered Interactive Systems Lab
        </div>
        <h1 className="text-5xl sm:text-6xl font-black text-cyan-400 tracking-wider mb-3 drop-shadow-[0_0_20px_rgba(6,182,212,0.45)]">
          SYSTEMS LAB
        </h1>
        <h2 className="text-lg sm:text-2xl font-bold text-purple-300 tracking-widest uppercase mb-5">
          Multi-Subject Architecture Simulator
        </h2>
        <p className="text-sm text-gray-400 leading-relaxed max-w-xl mx-auto">
          Master theory first with guided 4-tab concept decks, then build, wire, and stress-test real architectures across core CS subjects — or generate any new topic live with Gemini AI.
        </p>

        <div className="flex flex-wrap justify-center gap-2 mt-6">
          {presetTopics.map((topic) => (
            <span
              key={topic}
              className="px-3 py-1 rounded-lg bg-gray-900/90 border border-gray-700 text-xs text-gray-300 font-bold"
            >
              {topic}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 z-10 w-full max-w-md">
        <button
          type="button"
          onClick={() => setCurrentScreen('LEVEL_SELECT')}
          className="flex-1 px-8 py-4 bg-cyan-500 hover:bg-cyan-400 text-black font-black tracking-widest uppercase rounded-xl shadow-[0_0_24px_rgba(6,182,212,0.4)] transition-all cursor-pointer"
        >
          Enter Lab Hub
        </button>
        <button
          type="button"
          onClick={() => setCurrentScreen('ABOUT')}
          className="px-6 py-4 bg-gray-900 border border-gray-700 text-gray-300 font-bold tracking-widest uppercase rounded-xl hover:bg-gray-800 hover:text-white transition-all cursor-pointer"
        >
          How It Works
        </button>
      </div>
    </div>
  );

  const renderAboutScreen = () => (
    <div className="flex flex-col items-center justify-center min-h-screen w-full bg-gray-950 text-white p-6 font-mono">
      <div className="max-w-3xl w-full bg-gray-900 border border-gray-700 p-8 rounded-2xl shadow-2xl space-y-6">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-purple-400">
            Learning Methodology
          </span>
          <h2 className="text-3xl font-black text-cyan-400 tracking-wide mt-1">
            Learn Theory First. Build & Stress-Test Second.
          </h2>
        </div>

        <p className="text-gray-300 text-sm leading-relaxed">
          Every lab runs from a universal JSON schema covering any computer science subject. Components, tiers, capacities, bottleneck thresholds, traffic curves, and theory lessons are all generated dynamically on the same interactive canvas — and every AI-generated lab is automatically validated for tier continuity and budget solvability.
        </p>

        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-gray-950 border border-cyan-500/30">
            <div className="text-2xl mb-2">📖</div>
            <h3 className="font-black text-cyan-300 mb-1 uppercase text-xs tracking-wider">
              1. 4-Tab Theory Deck
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Study the analogy, core concept, component trade-offs, and exact bottleneck rule before deployment begins.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-gray-950 border border-purple-500/30">
            <div className="text-2xl mb-2">🔌</div>
            <h3 className="font-black text-purple-300 mb-1 uppercase text-xs tracking-wider">
              2. Tier-Enforced Canvas
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Wire nodes strictly across tiers (Tier 1 → Tier 2 → Tier 3) with live utilization bars and instant refund controls.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-gray-950 border border-emerald-500/30">
            <div className="text-2xl mb-2">✨</div>
            <h3 className="font-black text-emerald-300 mb-1 uppercase text-xs tracking-wider">
              3. Prompt-to-Simulation
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Generate new CS topics with Gemini AI, auto-validated for solvability, saved locally, and exportable straight to JSON.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => setCurrentScreen('MENU')}
            className="px-6 py-2.5 bg-gray-800 border border-cyan-500 text-cyan-300 font-bold tracking-widest uppercase rounded-lg hover:bg-cyan-950 transition-all cursor-pointer"
          >
            ← Return to Menu
          </button>
        </div>
      </div>
    </div>
  );

  const renderLevelSelect = () => (
    <div className="flex flex-col items-center min-h-screen w-full bg-gray-950 text-white p-6 sm:p-10 font-mono">
      <div className="w-full max-w-6xl space-y-7">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => setCurrentScreen('MENU')}
              className="text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-white mb-2 cursor-pointer"
            >
              ← Back to Title
            </button>
            <h2 className="text-3xl sm:text-4xl font-black text-cyan-400 tracking-wide uppercase drop-shadow-[0_0_12px_rgba(6,182,212,0.35)]">
              Select Interactive Lab
            </h2>
          </div>
          <div className="text-xs text-gray-400">
            {presetLevels.length} Core Labs · {customLevels.length} Saved AI Labs
          </div>
        </div>

        {/* Generate Custom Lab with AI Bar */}
        <section className="rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-gray-900 via-gray-900 to-cyan-950/30 p-5 shadow-[0_0_30px_rgba(6,182,212,0.12)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-black text-cyan-300 uppercase tracking-wider flex items-center gap-2">
                <span>✨</span> Generate Custom Lab with AI
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Enter any CS concept — Gemini builds a 4-tab Theory Deck, 2–3 node tiers, and auto-validates solvability.
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-gray-950 border border-gray-700 text-purple-300">
              Saved to LocalStorage
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleGenerateLab();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              disabled={isGenerating}
              placeholder='e.g. "TCP Congestion Control" or "Kubernetes Pod Autoscaling"'
              className="flex-1 px-4 py-3 rounded-xl bg-gray-950 border border-gray-700 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder-gray-500 transition-colors disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isGenerating || !promptInput.trim()}
              className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all min-w-[180px] ${
                isGenerating || !promptInput.trim()
                  ? 'bg-gray-800 border border-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-[0_0_20px_rgba(6,182,212,0.35)] cursor-pointer'
              }`}
            >
              {isGenerating ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-gray-500 border-t-cyan-300 animate-spin" />
                  Generating...
                </>
              ) : (
                <>⚡ Generate Lab</>
              )}
            </button>
          </form>

          {/* Quick-Click Topic Suggestions */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mr-1">
              Try:
            </span>
            {TOPIC_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={isGenerating}
                onClick={() => handleGenerateLab(suggestion)}
                className="px-3 py-1 rounded-full bg-gray-950/80 hover:bg-cyan-950/70 border border-gray-700 hover:border-cyan-500/60 text-[11px] text-gray-300 hover:text-cyan-200 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                + {suggestion}
              </button>
            ))}
          </div>

          {/* Error Feedback */}
          {genError && (
            <div className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-red-950/70 border border-red-500/60 text-xs text-red-200">
              <div className="leading-relaxed">
                <strong className="text-red-300 uppercase tracking-wider mr-1.5">
                  Generation Error:
                </strong>
                {genError}
              </div>
              <button
                type="button"
                onClick={() => setGenError('')}
                className="text-red-300 hover:text-white font-bold flex-shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Success Feedback */}
          {genSuccess && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs text-emerald-100">
              <div className="space-y-1">
                <div>
                  <strong className="text-emerald-300 uppercase tracking-wider mr-1.5">
                    ✓ Validated & Saved:
                  </strong>
                  <span className="font-bold text-white">{genSuccess.level.title}</span>
                  <span className="text-emerald-300/80 ml-2">
                    ({genSuccess.modelUsed} · min ${genSuccess.minSolvableCost} / budget ${genSuccess.level.budget})
                  </span>
                </div>
                {genSuccess.fixes.length > 0 && (
                  <div className="text-[11px] text-amber-200/90">
                    Auto-fixes applied: {genSuccess.fixes.join(' · ')}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => launchLevel(genSuccess.level.id)}
                  className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-wider text-[11px] cursor-pointer"
                >
                  Launch Now →
                </button>
                <button
                  type="button"
                  onClick={() => setGenSuccess(null)}
                  className="text-emerald-300 hover:text-white font-bold px-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Subject & Custom AI Filter Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedTopic('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
              selectedTopic === 'ALL'
                ? 'bg-cyan-500 border-cyan-400 text-black'
                : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-white'
            }`}
          >
            All Subjects ({allLevels.length})
          </button>
          {presetTopics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                selectedTopic === topic
                  ? 'bg-purple-500 border-purple-400 text-white'
                  : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-white'
              }`}
            >
              {topic}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelectedTopic(CUSTOM_FILTER)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
              selectedTopic === CUSTOM_FILTER
                ? 'bg-emerald-500 border-emerald-400 text-black'
                : 'bg-gray-900 border-emerald-500/40 text-emerald-300 hover:border-emerald-400'
            }`}
          >
            ✨ Custom AI Labs ({customLevels.length})
          </button>
        </div>

        {/* Dynamic Lab Cards Grid */}
        {filteredLevels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-700 bg-gray-900/50 p-12 text-center space-y-3">
            <div className="text-4xl">✨</div>
            <h3 className="text-base font-black text-gray-200 uppercase tracking-wider">
              No Custom AI Labs Saved Yet
            </h3>
            <p className="text-xs text-gray-400 max-w-md mx-auto">
              Use the generator bar above or click one of the topic suggestions to create and save your first custom simulation lab.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredLevels.map((lvl) => {
              const accent = ACCENT_STYLES[lvl.accentColor] ?? ACCENT_STYLES.cyan;
              const diffBadge = DIFFICULTY_BADGE[lvl.difficulty] ?? DIFFICULTY_BADGE.Beginner;
              const orderedTypes = [...lvl.nodeTypes].sort((a, b) => a.tier - b.tier);
              const hasBottleneck = lvl.nodeTypes.some((nt) => typeof nt.maxLoadLimit === 'number');
              const isCopied = copiedId === lvl.id;

              return (
                <div
                  key={lvl.id}
                  onClick={() => launchLevel(lvl.id)}
                  className={`group bg-gray-900/90 border-2 ${accent.border} ${accent.glow} rounded-2xl p-6 flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-all`}
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${accent.topic}`}>
                          {lvl.topic}
                        </span>
                        {lvl.isCustom && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-emerald-500/50 bg-emerald-950/80 text-emerald-300">
                            ✨ AI Custom
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {hasBottleneck && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-orange-500/40 bg-orange-950/70 text-orange-300">
                            Bottleneck
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${diffBadge}`}>
                          {lvl.difficulty}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-2xl font-black text-white mb-2">{lvl.title}</h3>
                      <p className="text-gray-400 text-xs leading-relaxed line-clamp-3">
                        {lvl.objective}
                      </p>
                    </div>

                    {/* Architecture Tier Strip */}
                    <div className="flex flex-wrap items-center gap-1.5 bg-gray-950/80 border border-gray-800 rounded-xl px-3 py-2">
                      {orderedTypes.map((nt, idx) => (
                        <React.Fragment key={nt.typeId}>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-200">
                            <span>{nt.icon}</span>
                            <span>{nt.label}</span>
                          </span>
                          {idx < orderedTypes.length - 1 && (
                            <span className="text-gray-600 font-black">→</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    {/* Metrics Row */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-gray-950/70 border border-gray-800 rounded-lg p-2">
                        <div className="text-[9px] text-gray-500 uppercase">Budget</div>
                        <div className="text-sm font-black text-emerald-400">${lvl.budget}</div>
                      </div>
                      <div className="bg-gray-950/70 border border-gray-800 rounded-lg p-2">
                        <div className="text-[9px] text-gray-500 uppercase">Peak Load</div>
                        <div className="text-sm font-black text-purple-300">
                          {lvl.peakTraffic} {lvl.trafficUnit || 'RPS'}
                        </div>
                      </div>
                      <div className="bg-gray-950/70 border border-gray-800 rounded-lg p-2">
                        <div className="text-[9px] text-gray-500 uppercase">Duration</div>
                        <div className="text-sm font-black text-cyan-300">{lvl.durationSeconds}s</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-5 mt-5 border-t border-gray-800">
                    <div className="flex items-center gap-2">
                      {lvl.isCustom ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => handleExportJson(e, lvl)}
                            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                              isCopied
                                ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                                : 'bg-gray-950 border-gray-700 text-gray-300 hover:border-cyan-400 hover:text-cyan-200'
                            }`}
                          >
                            {isCopied ? 'Copied ✓' : '📋 Export JSON'}
                          </button>
                          <button
                            type="button"
                            title="Delete saved custom lab"
                            onClick={(e) => handleDeleteCustomLab(e, lvl.id)}
                            className="px-2 py-1 rounded-lg border border-gray-800 bg-gray-950 text-gray-500 hover:border-red-500/60 hover:text-red-400 text-[10px] font-bold transition-all cursor-pointer"
                          >
                            🗑
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] text-gray-400">
                          📖 4-Tab Theory · 🎯 {lvl.learningOutcomes.length} Outcomes
                        </span>
                      )}
                    </div>
                    <span className={`text-xs font-black uppercase tracking-widest ${accent.cta}`}>
                      Launch Lab →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {currentScreen === 'MENU' && renderMainMenu()}
      {currentScreen === 'ABOUT' && renderAboutScreen()}
      {currentScreen === 'LEVEL_SELECT' && renderLevelSelect()}
      {currentScreen === 'PLAYING' && activeLevel && (
        <GameCanvas
          key={activeLevel.id}
          level={activeLevel}
          hasNextLevel={hasNextLevel}
          onExit={() => setCurrentScreen('LEVEL_SELECT')}
          onNextLevel={() => {
            if (hasNextLevel) {
              setActiveLevelId(allLevels[activeIndex + 1].id);
            } else {
              setCurrentScreen('LEVEL_SELECT');
            }
          }}
        />
      )}
    </>
  );
};

export default App;

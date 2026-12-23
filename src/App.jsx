import React, { useState, useMemo, useEffect, useCallback } from 'react';
import GameCanvas from './GameCanvas';
import { presetTracks } from './data/presetLevels';
import { generateCustomTrack } from './services/geminiGenerator';
import { validateAndFixTrack, stripTrackForExport } from './utils/levelValidator';

const CUSTOM_TRACKS_KEY = 'systems-lab-custom-tracks-v1';
const PROGRESS_KEY = 'systems-lab-progress-v1';

const TOPIC_SUGGESTIONS = [
  'Compiler Design',
  'Distributed Systems',
  'TCP/IP Networking',
  'Blockchain & Consensus',
];

const ACCENT_STYLES = {
  cyan: {
    border: 'border-cyan-500/60 hover:border-cyan-400',
    glow: 'hover:shadow-[0_0_28px_rgba(6,182,212,0.28)]',
    pill: 'text-cyan-300 bg-cyan-950/70 border-cyan-500/40',
    bar: 'bg-cyan-400',
    cta: 'text-cyan-400 group-hover:text-cyan-200',
  },
  purple: {
    border: 'border-purple-500/60 hover:border-purple-400',
    glow: 'hover:shadow-[0_0_28px_rgba(168,85,247,0.28)]',
    pill: 'text-purple-300 bg-purple-950/70 border-purple-500/40',
    bar: 'bg-purple-400',
    cta: 'text-purple-400 group-hover:text-purple-200',
  },
  amber: {
    border: 'border-amber-500/60 hover:border-amber-400',
    glow: 'hover:shadow-[0_0_28px_rgba(245,158,11,0.28)]',
    pill: 'text-amber-300 bg-amber-950/70 border-amber-500/40',
    bar: 'bg-amber-400',
    cta: 'text-amber-400 group-hover:text-amber-200',
  },
  emerald: {
    border: 'border-emerald-500/60 hover:border-emerald-400',
    glow: 'hover:shadow-[0_0_28px_rgba(16,185,129,0.28)]',
    pill: 'text-emerald-300 bg-emerald-950/70 border-emerald-500/40',
    bar: 'bg-emerald-400',
    cta: 'text-emerald-400 group-hover:text-emerald-200',
  },
  indigo: {
    border: 'border-indigo-500/60 hover:border-indigo-400',
    glow: 'hover:shadow-[0_0_28px_rgba(99,102,241,0.28)]',
    pill: 'text-indigo-300 bg-indigo-950/70 border-indigo-500/40',
    bar: 'bg-indigo-400',
    cta: 'text-indigo-400 group-hover:text-indigo-200',
  },
  orange: {
    border: 'border-orange-500/60 hover:border-orange-400',
    glow: 'hover:shadow-[0_0_28px_rgba(249,115,22,0.28)]',
    pill: 'text-orange-300 bg-orange-950/70 border-orange-500/40',
    bar: 'bg-orange-400',
    cta: 'text-orange-400 group-hover:text-orange-200',
  },
  rose: {
    border: 'border-rose-500/60 hover:border-rose-400',
    glow: 'hover:shadow-[0_0_28px_rgba(244,63,94,0.28)]',
    pill: 'text-rose-300 bg-rose-950/70 border-rose-500/40',
    bar: 'bg-rose-400',
    cta: 'text-rose-400 group-hover:text-rose-200',
  },
  blue: {
    border: 'border-blue-500/60 hover:border-blue-400',
    glow: 'hover:shadow-[0_0_28px_rgba(59,130,246,0.28)]',
    pill: 'text-blue-300 bg-blue-950/70 border-blue-500/40',
    bar: 'bg-blue-400',
    cta: 'text-blue-400 group-hover:text-blue-200',
  },
};

const DIFFICULTY_BADGE = {
  Beginner: 'text-emerald-300 bg-emerald-950/70 border-emerald-500/40',
  Intermediate: 'text-amber-300 bg-amber-950/70 border-amber-500/40',
  Advanced: 'text-rose-300 bg-rose-950/70 border-rose-500/40',
};

const loadCustomTracks = () => {
  try {
    const raw = localStorage.getItem(CUSTOM_TRACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = [];
    for (const item of parsed) {
      try {
        valid.push(validateAndFixTrack({ ...item, isCustom: true }).track);
      } catch {
        // Ignore invalid saved track
      }
    }
    return valid;
  } catch {
    return [];
  }
};

const loadCompletedStageIds = () => {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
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
  const [currentScreen, setCurrentScreen] = useState('MENU'); // 'MENU' | 'ABOUT' | 'TRACK_HUB' | 'TRACK_ROADMAP' | 'PLAYING'
  const [activeTrackId, setActiveTrackId] = useState(null);
  const [activeStageId, setActiveStageId] = useState(null);
  const [trackFilter, setTrackFilter] = useState('ALL'); // 'ALL' | 'CORE' | 'CUSTOM'
  const [demoUnlockAll, setDemoUnlockAll] = useState(false);

  const [customTracks, setCustomTracks] = useState(() => loadCustomTracks());
  const [completedStageIds, setCompletedStageIds] = useState(() => loadCompletedStageIds());

  const [promptInput, setPromptInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [genSuccess, setGenSuccess] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TRACKS_KEY, JSON.stringify(customTracks));
    } catch {
      // Ignore storage quota errors
    }
  }, [customTracks]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify([...completedStageIds]));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedStageIds]);

  const allTracks = useMemo(
    () => [...presetTracks, ...customTracks],
    [customTracks]
  );

  const visibleTracks = useMemo(() => {
    if (trackFilter === 'CORE') return presetTracks;
    if (trackFilter === 'CUSTOM') return customTracks;
    return allTracks;
  }, [trackFilter, allTracks, customTracks]);

  const activeTrack = useMemo(
    () => allTracks.find((t) => t.id === activeTrackId) ?? null,
    [allTracks, activeTrackId]
  );

  const activeStageIndex = useMemo(() => {
    if (!activeTrack) return -1;
    return activeTrack.stages.findIndex((s) => s.id === activeStageId);
  }, [activeTrack, activeStageId]);

  const activeStage = activeTrack && activeStageIndex >= 0 ? activeTrack.stages[activeStageIndex] : null;
  const hasNextStage = activeTrack && activeStageIndex >= 0 && activeStageIndex < activeTrack.stages.length - 1;

  const openTrackRoadmap = useCallback((trackId) => {
    setActiveTrackId(trackId);
    setCurrentScreen('TRACK_ROADMAP');
  }, []);

  const launchStage = useCallback((trackId, stageId) => {
    setActiveTrackId(trackId);
    setActiveStageId(stageId);
    setCurrentScreen('PLAYING');
  }, []);

  const handleStageComplete = useCallback((stageId) => {
    setCompletedStageIds((prev) => {
      if (prev.has(stageId)) return prev;
      const next = new Set(prev);
      next.add(stageId);
      return next;
    });
  }, []);

  const handleGenerateTrack = useCallback(
    async (explicitPrompt) => {
      const query = String(explicitPrompt ?? promptInput).trim();
      if (!query || isGenerating) return;

      setPromptInput(query);
      setIsGenerating(true);
      setGenError('');
      setGenSuccess(null);

      try {
        const result = await generateCustomTrack(query);
        setCustomTracks((prev) => [result.track, ...prev]);
        setTrackFilter('CUSTOM');
        setGenSuccess(result);
        setPromptInput('');
      } catch (err) {
        setGenError(err?.message || 'Could not generate a 5-stage track. Please try again.');
      } finally {
        setIsGenerating(false);
      }
    },
    [promptInput, isGenerating]
  );

  const handleDeleteCustomTrack = useCallback((event, trackId) => {
    event.stopPropagation();
    setCustomTracks((prev) => prev.filter((t) => t.id !== trackId));
    setGenSuccess((prev) => (prev?.track?.id === trackId ? null : prev));
    if (activeTrackId === trackId) {
      setActiveTrackId(null);
      setCurrentScreen('TRACK_HUB');
    }
  }, [activeTrackId]);

  const handleExportTrackJson = useCallback(async (event, track) => {
    event.stopPropagation();
    const formatted = JSON.stringify(stripTrackForExport(track), null, 2);
    try {
      await copyTextToClipboard(formatted);
      setCopiedId(track.id);
      setTimeout(() => {
        setCopiedId((current) => (current === track.id ? null : current));
      }, 2200);
    } catch {
      setGenError('Clipboard access was blocked by the browser.');
    }
  }, []);

  const totalPresetStages = presetTracks.reduce((sum, t) => sum + t.stages.length, 0);
  const completedCountAll = allTracks.reduce(
    (sum, t) => sum + t.stages.filter((s) => completedStageIds.has(s.id)).length,
    0
  );

  const renderMainMenu = () => (
    <div
      className="flex flex-col items-center justify-center min-h-screen w-full bg-gray-950 text-white relative overflow-hidden p-6 font-mono"
      style={{
        backgroundImage: 'radial-gradient(circle, #1f2937 1px, transparent 1px)',
        backgroundSize: '30px 30px',
      }}
    >
      <div className="text-center z-10 max-w-3xl mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-500/40 bg-cyan-950/60 text-cyan-300 text-[11px] font-bold uppercase tracking-widest mb-5">
          5-Stage Guided Course &amp; AI Lab Platform
        </div>
        <h1 className="text-5xl sm:text-6xl font-black text-cyan-400 tracking-wider mb-3 drop-shadow-[0_0_20px_rgba(6,182,212,0.45)]">
          SYSTEMS LAB
        </h1>
        <h2 className="text-lg sm:text-2xl font-bold text-purple-300 tracking-widest uppercase mb-5">
          Interactive CS Architecture Courses
        </h2>
        <p className="text-sm text-gray-400 leading-relaxed max-w-xl mx-auto">
          Progress through structured 5-stage syllabi with 4-tab Theory Decks, Checkpoint Quizzes, live tier-enforced simulation canvases, and a context-aware AI Study Mentor.
        </p>

        <div className="flex flex-wrap justify-center gap-2 mt-6">
          {presetTracks.map((t) => (
            <span
              key={t.id}
              className="px-3 py-1 rounded-lg bg-gray-900/90 border border-gray-700 text-xs text-gray-200 font-bold"
            >
              {t.icon} {t.title} · 5 Stages
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 z-10 w-full max-w-md">
        <button
          type="button"
          onClick={() => setCurrentScreen('TRACK_HUB')}
          className="flex-1 px-8 py-4 bg-cyan-500 hover:bg-cyan-400 text-black font-black tracking-widest uppercase rounded-xl shadow-[0_0_24px_rgba(6,182,212,0.4)] transition-all cursor-pointer"
        >
          Browse Courses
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
      <div className="max-w-4xl w-full bg-gray-900 border border-gray-700 p-8 rounded-2xl shadow-2xl space-y-6">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-purple-400">
            Course Architecture
          </span>
          <h2 className="text-3xl font-black text-cyan-400 tracking-wide mt-1">
            Learn → Check → Build → Stress-Test
          </h2>
        </div>

        <p className="text-gray-300 text-sm leading-relaxed">
          Every subject track teaches systems engineering step-by-step across 5 progressive stages — starting from a simple 2-tier pipeline and graduating to full multi-tier capstone surges with hard bottleneck limits.
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-gray-950 border border-cyan-500/30">
            <div className="text-2xl mb-2">📖</div>
            <h3 className="font-black text-cyan-300 mb-1 uppercase text-xs tracking-wider">1. 4-Tab Theory</h3>
            <p className="text-xs text-gray-400 leading-relaxed">Analogy, Core Concept, Components Guide, and Bottleneck Rule.</p>
          </div>
          <div className="p-4 rounded-xl bg-gray-950 border border-purple-500/30">
            <div className="text-2xl mb-2">✅</div>
            <h3 className="font-black text-purple-300 mb-1 uppercase text-xs tracking-wider">2. Checkpoint Quiz</h3>
            <p className="text-xs text-gray-400 leading-relaxed">3 instant-feedback MCQs. Score 2/3 to unlock the simulation canvas.</p>
          </div>
          <div className="p-4 rounded-xl bg-gray-950 border border-emerald-500/30">
            <div className="text-2xl mb-2">🔌</div>
            <h3 className="font-black text-emerald-300 mb-1 uppercase text-xs tracking-wider">3. Live Canvas</h3>
            <p className="text-xs text-gray-400 leading-relaxed">Enforced tier wiring, live load bars, and 5-second SLA countdowns.</p>
          </div>
          <div className="p-4 rounded-xl bg-gray-950 border border-amber-500/30">
            <div className="text-2xl mb-2">🤖</div>
            <h3 className="font-black text-amber-300 mb-1 uppercase text-xs tracking-wider">4. AI Study Mentor</h3>
            <p className="text-xs text-gray-400 leading-relaxed">Socratic tutor aware of your live nodes, cables, budget, and bottlenecks.</p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => setCurrentScreen('MENU')}
            className="px-6 py-2.5 bg-gray-800 border border-cyan-500 text-cyan-300 font-bold tracking-widest uppercase rounded-lg hover:bg-cyan-950 cursor-pointer"
          >
            ← Return to Menu
          </button>
        </div>
      </div>
    </div>
  );

  const renderTrackHub = () => (
    <div className="flex flex-col items-center min-h-screen w-full bg-gray-950 text-white p-6 sm:p-10 font-mono">
      <div className="w-full max-w-6xl space-y-7">
        {/* Header */}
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
              Subject Course Tracks
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-gray-400 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800">
              Progress: <strong className="text-emerald-400">{completedCountAll}</strong> / {totalPresetStages + customTracks.reduce((s, t) => s + t.stages.length, 0)} stages
            </span>
            <button
              type="button"
              onClick={() => setDemoUnlockAll((v) => !v)}
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                demoUnlockAll
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                  : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-white'
              }`}
            >
              {demoUnlockAll ? '🔓 Demo Unlock: ON' : '🔒 Demo Unlock All'}
            </button>
          </div>
        </div>

        {/* AI 5-Stage Track Generator Bar */}
        <section className="rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-gray-900 via-gray-900 to-cyan-950/30 p-5 shadow-[0_0_30px_rgba(6,182,212,0.12)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-black text-cyan-300 uppercase tracking-wider">
                ✨ Generate Custom 5-Stage Track with AI
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Enter any CS syllabus topic — Gemini creates all 5 progressive stages (Theory Deck + 3-Q Quiz + Validated Canvas) in one pass.
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-gray-950 border border-gray-700 text-purple-300">
              Saved to LocalStorage
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleGenerateTrack();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              disabled={isGenerating}
              placeholder='e.g. "Compiler Design" or "Distributed Systems"'
              className="flex-1 px-4 py-3 rounded-xl bg-gray-950 border border-gray-700 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder-gray-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isGenerating || !promptInput.trim()}
              className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 min-w-[210px] transition-all ${
                isGenerating || !promptInput.trim()
                  ? 'bg-gray-800 border border-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-[0_0_20px_rgba(6,182,212,0.35)] cursor-pointer'
              }`}
            >
              {isGenerating ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-gray-500 border-t-cyan-300 animate-spin" />
                  Building 5 Stages...
                </>
              ) : (
                <>⚡ Generate 5-Stage Track</>
              )}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mr-1">Try:</span>
            {TOPIC_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={isGenerating}
                onClick={() => handleGenerateTrack(suggestion)}
                className="px-3 py-1 rounded-full bg-gray-950/80 hover:bg-cyan-950/70 border border-gray-700 hover:border-cyan-500/60 text-[11px] text-gray-300 hover:text-cyan-200 cursor-pointer disabled:opacity-50"
              >
                + {suggestion}
              </button>
            ))}
          </div>

          {genError && (
            <div className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-red-950/70 border border-red-500/60 text-xs text-red-200">
              <div>
                <strong className="text-red-300 uppercase tracking-wider mr-1.5">Generation Error:</strong>
                {genError}
              </div>
              <button type="button" onClick={() => setGenError('')} className="text-red-300 hover:text-white font-bold cursor-pointer">
                ✕
              </button>
            </div>
          )}

          {genSuccess && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs text-emerald-100">
              <div className="space-y-1">
                <div>
                  <strong className="text-emerald-300 uppercase tracking-wider mr-1.5">✓ 5-Stage Track Saved:</strong>
                  <span className="font-bold text-white">{genSuccess.track.title}</span>
                  <span className="text-emerald-300/80 ml-2">
                    ({genSuccess.modelUsed} · {genSuccess.track.stages.length} stages validated)
                  </span>
                </div>
                {genSuccess.fixes.length > 0 && (
                  <div className="text-[11px] text-amber-200/90">
                    Auto-fixes applied: {genSuccess.fixes.length} adjustment(s) for solvability &amp; schema integrity.
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => openTrackRoadmap(genSuccess.track.id)}
                  className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-wider text-[11px] cursor-pointer"
                >
                  Open Roadmap →
                </button>
                <button type="button" onClick={() => setGenSuccess(null)} className="text-emerald-300 hover:text-white font-bold px-1 cursor-pointer">
                  ✕
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Track Filter Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTrackFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border cursor-pointer ${
              trackFilter === 'ALL'
                ? 'bg-cyan-500 border-cyan-400 text-black'
                : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-white'
            }`}
          >
            All Tracks ({allTracks.length})
          </button>
          <button
            type="button"
            onClick={() => setTrackFilter('CORE')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border cursor-pointer ${
              trackFilter === 'CORE'
                ? 'bg-purple-500 border-purple-400 text-white'
                : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-white'
            }`}
          >
            Core Tracks ({presetTracks.length})
          </button>
          <button
            type="button"
            onClick={() => setTrackFilter('CUSTOM')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border cursor-pointer ${
              trackFilter === 'CUSTOM'
                ? 'bg-emerald-500 border-emerald-400 text-black'
                : 'bg-gray-900 border-emerald-500/40 text-emerald-300 hover:border-emerald-400'
            }`}
          >
            ✨ Custom AI Tracks ({customTracks.length})
          </button>
        </div>

        {/* Subject Track Cards */}
        {visibleTracks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-700 bg-gray-900/50 p-12 text-center space-y-3">
            <div className="text-4xl">✨</div>
            <h3 className="text-base font-black text-gray-200 uppercase tracking-wider">
              No Custom AI Tracks Yet
            </h3>
            <p className="text-xs text-gray-400 max-w-md mx-auto">
              Generate a full 5-stage syllabus above using any topic prompt or quick-click suggestion.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleTracks.map((track) => {
              const accent = ACCENT_STYLES[track.accentColor] ?? ACCENT_STYLES.cyan;
              const doneCount = track.stages.filter((s) => completedStageIds.has(s.id)).length;
              const progressPct = Math.round((doneCount / Math.max(1, track.stages.length)) * 100);
              const isCopied = copiedId === track.id;

              return (
                <div
                  key={track.id}
                  onClick={() => openTrackRoadmap(track.id)}
                  className={`group bg-gray-900/90 border-2 ${accent.border} ${accent.glow} rounded-2xl p-6 flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-all`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="text-4xl leading-none">{track.icon}</span>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${accent.pill}`}>
                              {track.stages.length}-Stage Track
                            </span>
                            {track.isCustom && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-emerald-500/50 bg-emerald-950/80 text-emerald-300">
                                ✨ AI Track
                              </span>
                            )}
                          </div>
                          <h3 className="text-2xl font-black text-white mt-1">{track.title}</h3>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-gray-400 flex-shrink-0">
                        ~{track.estimatedMinutes}m
                      </span>
                    </div>

                    <p className="text-xs text-gray-400 leading-relaxed">{track.description}</p>

                    {/* Mini 5-Stage Syllabus Preview */}
                    <div className="space-y-1.5 bg-gray-950/75 border border-gray-800 rounded-xl p-3">
                      {track.stages.map((st) => {
                        const isDone = completedStageIds.has(st.id);
                        return (
                          <div key={st.id} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className={`truncate ${isDone ? 'text-emerald-300' : 'text-gray-300'}`}>
                              <strong className="text-gray-500 mr-1.5">S{st.stage}</strong>
                              {st.title}
                            </span>
                            <span className="flex-shrink-0 text-[10px] font-bold">
                              {isDone ? (
                                <span className="text-emerald-400">✓</span>
                              ) : (
                                <span className="text-gray-600">{st.peakTraffic} {st.trafficUnit}</span>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-gray-400 uppercase tracking-wider">Course Progress</span>
                        <span className={doneCount === track.stages.length ? 'text-emerald-400' : 'text-cyan-300'}>
                          {doneCount}/{track.stages.length} Complete ({progressPct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-950 border border-gray-800 overflow-hidden">
                        <div className={`h-full ${accent.bar} transition-all duration-300`} style={{ width: `${progressPct}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-4 mt-5 border-t border-gray-800">
                    <div className="flex items-center gap-2">
                      {track.isCustom ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => handleExportTrackJson(e, track)}
                            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold uppercase cursor-pointer ${
                              isCopied
                                ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                                : 'bg-gray-950 border-gray-700 text-gray-300 hover:border-cyan-400 hover:text-cyan-200'
                            }`}
                          >
                            {isCopied ? 'Copied ✓' : '📋 Export JSON'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteCustomTrack(e, track.id)}
                            className="px-2 py-1 rounded-lg border border-gray-800 bg-gray-950 text-gray-500 hover:border-red-500/60 hover:text-red-400 text-[10px] font-bold cursor-pointer"
                          >
                            🗑
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] text-gray-500">{track.difficultyRange}</span>
                      )}
                    </div>
                    <span className={`text-xs font-black uppercase tracking-widest ${accent.cta}`}>
                      Open Roadmap →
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

  const renderTrackRoadmap = () => {
    if (!activeTrack) return renderTrackHub();
    const accent = ACCENT_STYLES[activeTrack.accentColor] ?? ACCENT_STYLES.cyan;
    const doneCount = activeTrack.stages.filter((s) => completedStageIds.has(s.id)).length;
    const progressPct = Math.round((doneCount / Math.max(1, activeTrack.stages.length)) * 100);
    const isCopied = copiedId === activeTrack.id;

    return (
      <div className="flex flex-col items-center min-h-screen w-full bg-gray-950 text-white p-6 sm:p-10 font-mono">
        <div className="w-full max-w-5xl space-y-7">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-gray-800 pb-6">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setCurrentScreen('TRACK_HUB')}
                className="text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-white cursor-pointer"
              >
                ← All Subject Tracks
              </button>
              <div className="flex items-center gap-3">
                <span className="text-4xl">{activeTrack.icon}</span>
                <div>
                  <h2 className="text-3xl sm:text-4xl font-black text-white">{activeTrack.title}</h2>
                  <p className="text-xs text-gray-400 max-w-2xl mt-1 leading-relaxed">{activeTrack.description}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
              {activeTrack.isCustom && (
                <button
                  type="button"
                  onClick={(e) => handleExportTrackJson(e, activeTrack)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider cursor-pointer ${
                    isCopied
                      ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                      : 'bg-gray-900 border-gray-700 text-gray-200 hover:border-cyan-400'
                  }`}
                >
                  {isCopied ? 'Copied ✓' : '📋 Export Track JSON'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setDemoUnlockAll((v) => !v)}
                className={`px-4 py-2 rounded-lg border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  demoUnlockAll
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                    : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-white'
                }`}
              >
                {demoUnlockAll ? '🔓 Demo Unlock All: ON' : '🔒 Demo Unlock All'}
              </button>
            </div>
          </div>

          {/* Track Mastery Bar */}
          <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-gray-300 uppercase tracking-wider">5-Stage Syllabus Progress</span>
              <span className="text-emerald-400">{doneCount} / {activeTrack.stages.length} Completed ({progressPct}%)</span>
            </div>
            <div className="h-2.5 rounded-full bg-gray-950 border border-gray-800 overflow-hidden">
              <div className={`h-full ${accent.bar} transition-all duration-300`} style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          {/* 5-Stage Roadmap Steps */}
          <div className="space-y-4">
            {activeTrack.stages.map((stage, idx) => {
              const isCompleted = completedStageIds.has(stage.id);
              const prevCompleted = idx === 0 || completedStageIds.has(activeTrack.stages[idx - 1].id);
              const isUnlocked = prevCompleted || demoUnlockAll;
              const isDemoBypass = !prevCompleted && demoUnlockAll && !isCompleted;
              const diffBadge = DIFFICULTY_BADGE[stage.difficulty] ?? DIFFICULTY_BADGE.Intermediate;
              const orderedTypes = [...stage.nodeTypes].sort((a, b) => a.tier - b.tier);
              const hasBottleneck = stage.nodeTypes.some((nt) => typeof nt.maxLoadLimit === 'number');

              return (
                <div
                  key={stage.id}
                  onClick={() => {
                    if (isUnlocked) launchStage(activeTrack.id, stage.id);
                  }}
                  className={`relative rounded-2xl border-2 p-5 transition-all flex flex-col md:flex-row md:items-center justify-between gap-5 ${
                    !isUnlocked
                      ? 'bg-gray-950/60 border-gray-800 opacity-60 cursor-not-allowed'
                      : isCompleted
                        ? 'bg-emerald-950/15 border-emerald-500/60 hover:border-emerald-400 cursor-pointer'
                        : `bg-gray-900 ${accent.border} ${accent.glow} cursor-pointer`
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl border-2 flex flex-col items-center justify-center flex-shrink-0 font-black ${
                        isCompleted
                          ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                          : isUnlocked
                            ? 'bg-gray-950 border-cyan-500/70 text-cyan-300'
                            : 'bg-gray-950 border-gray-800 text-gray-600'
                      }`}
                    >
                      <span className="text-[9px] leading-none uppercase">STG</span>
                      <span className="text-lg leading-tight">{isCompleted ? '✓' : stage.stage}</span>
                    </div>

                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">
                          {stage.stageTheme}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${diffBadge}`}>
                          {stage.difficulty}
                        </span>
                        {hasBottleneck && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-orange-500/40 bg-orange-950/70 text-orange-300">
                            Bottleneck
                          </span>
                        )}
                        {isCompleted && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-emerald-500/50 bg-emerald-950/80 text-emerald-300">
                            Completed ✓
                          </span>
                        )}
                        {isDemoBypass && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-amber-500/50 bg-amber-950/70 text-amber-300">
                            Demo Unlocked
                          </span>
                        )}
                        {!isUnlocked && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-gray-700 bg-gray-900 text-gray-400">
                            🔒 Complete Stage {stage.stage - 1}
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl font-black text-white">{stage.title}</h3>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        {orderedTypes.map((nt, i) => (
                          <React.Fragment key={nt.typeId}>
                            <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-800 text-gray-200">
                              {nt.icon} {nt.label}
                            </span>
                            {i < orderedTypes.length - 1 && <span className="text-gray-600">→</span>}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                      <div className="px-2.5 py-1.5 rounded-lg bg-gray-950 border border-gray-800">
                        <div className="text-gray-500">BUD</div>
                        <div className="font-black text-emerald-400">${stage.budget}</div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-gray-950 border border-gray-800">
                        <div className="text-gray-500">PEAK</div>
                        <div className="font-black text-purple-300">{stage.peakTraffic}</div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-gray-950 border border-gray-800">
                        <div className="text-gray-500">QUIZ</div>
                        <div className="font-black text-cyan-300">{stage.quiz?.length || 3}Q</div>
                      </div>
                    </div>

                    <div
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider ${
                        !isUnlocked
                          ? 'bg-gray-900 text-gray-600 border border-gray-800'
                          : isCompleted
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/50'
                            : 'bg-cyan-500 text-black'
                      }`}
                    >
                      {!isUnlocked ? 'Locked' : isCompleted ? 'Replay' : 'Start →'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {currentScreen === 'MENU' && renderMainMenu()}
      {currentScreen === 'ABOUT' && renderAboutScreen()}
      {currentScreen === 'TRACK_HUB' && renderTrackHub()}
      {currentScreen === 'TRACK_ROADMAP' && renderTrackRoadmap()}
      {currentScreen === 'PLAYING' && activeStage && activeTrack && (
        <GameCanvas
          key={activeStage.id}
          level={activeStage}
          hasNextLevel={hasNextStage}
          onStageComplete={handleStageComplete}
          onExit={() => setCurrentScreen('TRACK_ROADMAP')}
          onNextLevel={() => {
            if (hasNextStage) {
              setActiveStageId(activeTrack.stages[activeStageIndex + 1].id);
            } else {
              setCurrentScreen('TRACK_ROADMAP');
            }
          }}
        />
      )}
    </>
  );
};

export default App;

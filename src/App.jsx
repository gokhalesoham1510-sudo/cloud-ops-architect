import React, { useState, useMemo } from 'react';
import GameCanvas from './GameCanvas';
import { presetLevels, getUniqueTopics } from './data/presetLevels';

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
};

const DIFFICULTY_BADGE = {
  Beginner: 'text-emerald-300 bg-emerald-950/70 border-emerald-500/40',
  Intermediate: 'text-amber-300 bg-amber-950/70 border-amber-500/40',
  Advanced: 'text-rose-300 bg-rose-950/70 border-rose-500/40',
};

const App = () => {
  const [currentScreen, setCurrentScreen] = useState('MENU');
  const [activeLevelId, setActiveLevelId] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState('ALL');

  const topics = useMemo(() => getUniqueTopics(), []);

  const filteredLevels = useMemo(() => {
    if (selectedTopic === 'ALL') return presetLevels;
    return presetLevels.filter((lvl) => lvl.topic === selectedTopic);
  }, [selectedTopic]);

  const activeIndex = presetLevels.findIndex((lvl) => lvl.id === activeLevelId);
  const activeLevel = activeIndex >= 0 ? presetLevels[activeIndex] : null;
  const hasNextLevel = activeIndex >= 0 && activeIndex < presetLevels.length - 1;

  const launchLevel = (levelId) => {
    setActiveLevelId(levelId);
    setCurrentScreen('PLAYING');
  };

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
          Interactive Systems Engineering Lab
        </div>
        <h1 className="text-5xl sm:text-6xl font-black text-cyan-400 tracking-wider mb-3 drop-shadow-[0_0_20px_rgba(6,182,212,0.45)]">
          SYSTEMS LAB
        </h1>
        <h2 className="text-lg sm:text-2xl font-bold text-purple-300 tracking-widest uppercase mb-5">
          Multi-Subject Architecture Simulator
        </h2>
        <p className="text-sm text-gray-400 leading-relaxed max-w-xl mx-auto">
          Master theory first with guided 4-tab concept decks, then build, wire, and stress-test real architectures across Cloud Computing, Operating Systems, and Computer Networks.
        </p>

        <div className="flex flex-wrap justify-center gap-2 mt-6">
          {topics.map((topic) => (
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
          Every lab runs from a universal JSON schema covering any computer science subject. Components, tiers, capacities, bottleneck thresholds, traffic curves, and theory lessons are all generated dynamically on the same interactive canvas.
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
            <div className="text-2xl mb-2">⚡</div>
            <h3 className="font-black text-emerald-300 mb-1 uppercase text-xs tracking-wider">
              3. Live Spike Test
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Launch simulated traffic ramps and respond to live bottlenecks or capacity shortfalls inside the 5-second SLA window.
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
      <div className="w-full max-w-6xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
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

          {/* Subject Filter Pills */}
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
              All Subjects ({presetLevels.length})
            </button>
            {topics.map((topic) => (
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
          </div>
        </div>

        {/* Dynamic Lab Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredLevels.map((lvl) => {
            const accent = ACCENT_STYLES[lvl.accentColor] ?? ACCENT_STYLES.cyan;
            const diffBadge = DIFFICULTY_BADGE[lvl.difficulty] ?? DIFFICULTY_BADGE.Beginner;
            const orderedTypes = [...lvl.nodeTypes].sort((a, b) => a.tier - b.tier);
            const hasBottleneck = lvl.nodeTypes.some((nt) => typeof nt.maxLoadLimit === 'number');

            return (
              <div
                key={lvl.id}
                onClick={() => launchLevel(lvl.id)}
                className={`group bg-gray-900/90 border-2 ${accent.border} ${accent.glow} rounded-2xl p-6 flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-all`}
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${accent.topic}`}>
                      {lvl.topic}
                    </span>
                    <div className="flex items-center gap-2">
                      {hasBottleneck && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border border-orange-500/40 bg-orange-950/70 text-orange-300">
                          Bottleneck Lab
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

                <div className="flex items-center justify-between pt-5 mt-5 border-t border-gray-800">
                  <span className="text-[11px] text-gray-400">
                    📖 4-Tab Theory Deck · 🎯 {lvl.learningOutcomes.length} Outcomes
                  </span>
                  <span className={`text-xs font-black uppercase tracking-widest ${accent.cta}`}>
                    Launch Lab →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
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
              setActiveLevelId(presetLevels[activeIndex + 1].id);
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

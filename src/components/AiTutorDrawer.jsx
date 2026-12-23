import { useState, useRef, useEffect } from 'react';
import { askAiTutor } from '../services/geminiGenerator';

const STARTER_CHIPS = [
  'Explain this concept simpler',
  'Give me a hint without spoiling',
  'Why is my system bottlenecking?',
  'Quiz me on this',
];

const AiTutorDrawer = ({ levelConfig, canvasSnapshot, isOpen, onToggle }) => {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'mentor',
      text: `Hi! I'm your Socratic Study Mentor for **${levelConfig.title}**. Ask me anything during Theory, Quiz, or Canvas building — I can see your live budget, nodes, cables, and bottlenecks.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastModel, setLastModel] = useState('');
  const endRef = useRef(null);
  const msgCounterRef = useRef(1);

  const nextId = (prefix) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  };

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  const sendMessage = async (textOverride) => {
    const query = String(textOverride ?? input).trim();
    if (!query || isLoading) return;

    const userMsg = { id: nextId('u'), role: 'user', text: query };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError('');
    setIsLoading(true);

    try {
      const { text, modelUsed } = await askAiTutor({
        levelConfig,
        canvasSnapshot,
        history: nextHistory,
        question: query,
      });
      setLastModel(modelUsed);
      setMessages((prev) => [
        ...prev,
        { id: nextId('m'), role: 'mentor', text },
      ]);
    } catch (err) {
      setError(err?.message || 'Could not reach the AI Study Mentor.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetChat = () => {
    setError('');
    setMessages([
      {
        id: nextId('welcome'),
        role: 'mentor',
        text: `Fresh start! Ask me about **${levelConfig.title}** or click a starter prompt below.`,
      },
    ]);
  };

  const renderFormattedText = (text) => {
    const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="text-white font-bold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const bottleneckCount = canvasSnapshot?.bottleneckAlerts?.length || 0;
  const activeCount = (canvasSnapshot?.nodes || []).filter((n) => n.isActive).length;
  const totalNodes = (canvasSnapshot?.nodes || []).length;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-2 font-mono">
      {/* Expanded Chat Drawer */}
      {isOpen && (
        <div className="w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[calc(100vh-6rem)] flex flex-col rounded-2xl border border-cyan-500/60 bg-gray-950/98 shadow-[0_0_45px_rgba(6,182,212,0.3)] backdrop-blur-md overflow-hidden">
          {/* Drawer Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-800 bg-gray-900 flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-base shadow">
                🤖
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black uppercase tracking-wider text-cyan-300 truncate">
                  AI Study Mentor
                </div>
                <div className="text-[10px] text-gray-400 truncate">
                  Socratic Tutor {lastModel ? `· ${lastModel}` : '· Live Context'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                title="Clear conversation"
                onClick={resetChat}
                className="px-2 py-1 rounded border border-gray-700 bg-gray-950 text-[10px] text-gray-400 hover:text-white cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                title="Minimize mentor"
                onClick={onToggle}
                className="w-7 h-7 rounded-full border border-gray-700 bg-gray-950 text-gray-300 hover:border-red-500 hover:text-red-300 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Live Context Strip */}
          <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 border-b border-gray-800 bg-gray-900/60 text-[10px] flex-shrink-0">
            <span className="px-2 py-0.5 rounded bg-purple-950/80 border border-purple-500/40 text-purple-200 font-bold">
              {canvasSnapshot?.uiMode || 'CANVAS'}
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-700 text-emerald-300 font-bold">
              ${canvasSnapshot?.budget ?? levelConfig.budget} left
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-700 text-cyan-300 font-bold">
              {activeCount}/{totalNodes} active
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-700 text-gray-300">
              {canvasSnapshot?.capacity ?? 0}/{levelConfig.peakTraffic} {levelConfig.trafficUnit || 'RPS'}
            </span>
            {bottleneckCount > 0 && (
              <span className="px-2 py-0.5 rounded bg-red-950/90 border border-red-500/60 text-red-300 font-bold animate-pulse">
                ⚠ {bottleneckCount} bottleneck
              </span>
            )}
          </div>

          {/* Message List */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-cyan-600 text-white rounded-br-sm'
                      : 'bg-gray-900 border border-gray-800 text-gray-200 rounded-bl-sm'
                  }`}
                >
                  {renderFormattedText(msg.text)}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-gray-900 border border-cyan-500/30 text-xs text-cyan-300 flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-cyan-500/30 border-t-cyan-300 animate-spin" />
                  Thinking with your canvas state...
                </div>
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-500/50 text-[11px] text-red-200 leading-relaxed">
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Starter Chips */}
          <div className="px-3 pt-2 pb-1.5 border-t border-gray-800 bg-gray-900/50 flex flex-wrap gap-1.5 flex-shrink-0">
            {STARTER_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isLoading}
                onClick={() => sendMessage(chip)}
                className="px-2.5 py-1 rounded-full bg-gray-950 hover:bg-cyan-950 border border-gray-700 hover:border-cyan-500/60 text-[10px] text-cyan-200 transition-all cursor-pointer disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Free-Text Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 p-3 border-t border-gray-800 bg-gray-900 flex-shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder="Ask about this stage or your wiring..."
              className="flex-1 px-3 py-2 rounded-xl bg-gray-950 border border-gray-700 focus:border-cyan-400 focus:outline-none text-xs text-white placeholder-gray-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                isLoading || !input.trim()
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-black cursor-pointer'
              }`}
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_25px_rgba(6,182,212,0.5)] border border-white/20 transition-all cursor-pointer"
      >
        <span className="text-base leading-none">🤖</span>
        <span>{isOpen ? 'Hide Mentor' : 'AI Study Mentor'}</span>
        {!isOpen && bottleneckCount > 0 && (
          <span className="w-2.5 h-2.5 rounded-full bg-red-400 animate-ping" />
        )}
      </button>
    </div>
  );
};

export default AiTutorDrawer;

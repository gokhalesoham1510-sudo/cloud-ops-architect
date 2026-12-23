import { memo } from 'react';
import { Handle, Position } from 'reactflow';

const COLOR_THEMES = {
  cyan: {
    border: 'border-cyan-500',
    bg: 'bg-cyan-950/85',
    text: 'text-cyan-300',
    badge: 'bg-cyan-900/70 text-cyan-200 border-cyan-500/40',
    ring: 'ring-cyan-400/60',
    handle: '#22d3ee',
    bar: 'bg-cyan-400',
    glow: 'shadow-[0_0_18px_rgba(6,182,212,0.35)]',
  },
  purple: {
    border: 'border-purple-500',
    bg: 'bg-purple-950/85',
    text: 'text-purple-300',
    badge: 'bg-purple-900/70 text-purple-200 border-purple-500/40',
    ring: 'ring-purple-400/60',
    handle: '#c084fc',
    bar: 'bg-purple-400',
    glow: 'shadow-[0_0_18px_rgba(168,85,247,0.35)]',
  },
  amber: {
    border: 'border-amber-500',
    bg: 'bg-amber-950/85',
    text: 'text-amber-300',
    badge: 'bg-amber-900/70 text-amber-200 border-amber-500/40',
    ring: 'ring-amber-400/60',
    handle: '#fbbf24',
    bar: 'bg-amber-400',
    glow: 'shadow-[0_0_18px_rgba(245,158,11,0.35)]',
  },
  orange: {
    border: 'border-orange-500',
    bg: 'bg-orange-950/85',
    text: 'text-orange-300',
    badge: 'bg-orange-900/70 text-orange-200 border-orange-500/40',
    ring: 'ring-orange-400/60',
    handle: '#fb923c',
    bar: 'bg-orange-400',
    glow: 'shadow-[0_0_18px_rgba(249,115,22,0.35)]',
  },
  emerald: {
    border: 'border-emerald-500',
    bg: 'bg-emerald-950/85',
    text: 'text-emerald-300',
    badge: 'bg-emerald-900/70 text-emerald-200 border-emerald-500/40',
    ring: 'ring-emerald-400/60',
    handle: '#34d399',
    bar: 'bg-emerald-400',
    glow: 'shadow-[0_0_18px_rgba(16,185,129,0.35)]',
  },
  blue: {
    border: 'border-blue-500',
    bg: 'bg-blue-950/85',
    text: 'text-blue-300',
    badge: 'bg-blue-900/70 text-blue-200 border-blue-500/40',
    ring: 'ring-blue-400/60',
    handle: '#60a5fa',
    bar: 'bg-blue-400',
    glow: 'shadow-[0_0_18px_rgba(59,130,246,0.35)]',
  },
  rose: {
    border: 'border-rose-500',
    bg: 'bg-rose-950/85',
    text: 'text-rose-300',
    badge: 'bg-rose-900/70 text-rose-200 border-rose-500/40',
    ring: 'ring-rose-400/60',
    handle: '#fb7185',
    bar: 'bg-rose-400',
    glow: 'shadow-[0_0_18px_rgba(244,63,94,0.35)]',
  },
  indigo: {
    border: 'border-indigo-500',
    bg: 'bg-indigo-950/85',
    text: 'text-indigo-300',
    badge: 'bg-indigo-900/70 text-indigo-200 border-indigo-500/40',
    ring: 'ring-indigo-400/60',
    handle: '#818cf8',
    bar: 'bg-indigo-400',
    glow: 'shadow-[0_0_18px_rgba(99,102,241,0.35)]',
  },
};

const getHandlePositions = (count) => {
  if (count <= 1) return ['50%'];
  if (count === 2) return ['33%', '67%'];
  if (count === 3) return ['24%', '50%', '76%'];
  return Array.from({ length: count }, (_, idx) => `${Math.round(((idx + 1) / (count + 1)) * 100)}%`);
};

const DynamicNode = ({ id, data, selected }) => {
  const {
    typeId,
    label = 'Node',
    icon = '📦',
    color = 'cyan',
    cost = 0,
    capacity = 100,
    tier = 1,
    maxLoadLimit,
    maxOutputs,
    unit = 'RPS',
    currentLoad = 0,
    isActive = false,
    isOverloaded = false,
    refundAmount,
    refundLabel = 'Refund',
    onDelete,
    canDelete = true,
  } = data || {};

  const isHexColor = typeof color === 'string' && color.startsWith('#');
  const theme = COLOR_THEMES[color] ?? COLOR_THEMES.cyan;

  const limit = typeof maxLoadLimit === 'number' && maxLoadLimit > 0 ? maxLoadLimit : capacity;
  const loadPct = limit > 0 ? Math.round((currentLoad / limit) * 100) : 0;
  const barWidth = Math.min(100, Math.max(0, loadPct));
  const overloaded = isOverloaded || currentLoad > limit;
  const highLoad = !overloaded && loadPct >= 75;

  const hasMaxLimit = typeof maxLoadLimit === 'number' && maxLoadLimit > 0;
  const isTerminal = maxOutputs === 0;
  const sourceCount = isTerminal ? 1 : (typeof maxOutputs === 'number' && maxOutputs > 0 ? maxOutputs : tier === 1 ? 3 : 1);
  const sourcePositions = getHandlePositions(sourceCount);

  const barColorClass = overloaded
    ? 'bg-red-500'
    : highLoad
      ? 'bg-amber-400'
      : isActive
        ? theme.bar
        : 'bg-gray-600';

  const statusText = overloaded
    ? 'OVERLOAD'
    : !isActive
      ? 'UNLINKED'
      : highLoad
        ? 'HIGH LOAD'
        : 'HEALTHY';

  const statusClass = overloaded
    ? 'text-red-300 bg-red-950/90 border-red-500/60'
    : !isActive
      ? 'text-gray-400 bg-gray-900 border-gray-700'
      : highLoad
        ? 'text-amber-300 bg-amber-950/80 border-amber-500/50'
        : 'text-emerald-300 bg-emerald-950/70 border-emerald-500/40';

  const cardClasses = overloaded
    ? 'border-red-500 bg-red-950/85 shadow-[0_0_24px_rgba(239,68,68,0.65)] animate-pulse'
    : `${isHexColor ? '' : `${theme.border} ${theme.bg} ${theme.glow}`} ${
        selected ? `border-white ring-4 ${theme.ring}` : ''
      }`;

  const hexStyle =
    !overloaded && isHexColor
      ? {
          borderColor: selected ? '#ffffff' : color,
          backgroundColor: `${color}22`,
          boxShadow: `0 0 18px ${color}55`,
        }
      : undefined;

  const handleColor = overloaded ? '#ef4444' : isHexColor ? color : theme.handle;

  return (
    <div
      style={hexStyle}
      className={`relative w-52 rounded-xl border-2 p-3 text-white font-mono transition-all select-none ${cardClasses}`}
    >
      {/* Selection Refund / Delete Control */}
      {selected && canDelete && onDelete && (
        <>
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-gray-950 border border-gray-700 text-[10px] font-bold text-green-400 shadow-lg z-40">
            {refundLabel}: +${refundAmount ?? cost}
          </div>
          <button
            type="button"
            title={`Remove ${label} (+$${refundAmount ?? cost})`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(id, typeId, cost);
            }}
            className="absolute -top-3 -right-3 w-7 h-7 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-sm border-2 border-gray-950 z-50 shadow-[0_0_12px_rgba(220,38,38,0.85)] transition-transform hover:scale-110 cursor-pointer"
          >
            ✕
          </button>
        </>
      )}

      {/* Top Target Handle */}
      <Handle
        type="target"
        position={Position.Top}
        id="in"
        style={{
          background: handleColor,
          width: 12,
          height: 12,
          border: '2px solid #030712',
          opacity: tier === 1 ? 0.55 : 1,
        }}
      />

      {/* Top Metadata Row */}
      <div className="flex items-center justify-between gap-1 mb-2">
        <span
          className={`px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded border ${
            isHexColor ? 'bg-gray-900/80 text-white border-gray-600' : theme.badge
          }`}
        >
          Tier {tier}
        </span>
        <span className="text-[10px] font-bold text-emerald-400">${cost}</span>
      </div>

      {/* Identity */}
      <div className="flex items-center gap-2.5 mb-2.5">
        <span className="text-2xl leading-none flex-shrink-0">{icon}</span>
        <div className="min-w-0">
          <div className={`text-xs font-black uppercase tracking-wide truncate ${overloaded ? 'text-red-200' : isHexColor ? 'text-white' : theme.text}`}>
            {label}
          </div>
          <div className="text-[10px] text-gray-300 flex items-center gap-1.5 flex-wrap">
            <span>Cap: {capacity} {unit}</span>
            {hasMaxLimit && (
              <span className="text-amber-300 font-bold">· Lim {maxLoadLimit}</span>
            )}
          </div>
        </div>
      </div>

      {/* Live Load Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[9px] font-bold">
          <span className={`px-1.5 py-0.5 rounded border uppercase tracking-wider ${statusClass}`}>
            {statusText}
          </span>
          <span className={overloaded ? 'text-red-300' : 'text-gray-300'}>
            {currentLoad} / {limit} {unit}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-gray-950/90 border border-gray-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
            style={{ width: `${barWidth}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[9px] text-gray-500">
          <span>{hasMaxLimit ? 'Bottleneck Limit' : 'Utilization'}</span>
          <span className={overloaded ? 'text-red-400 font-bold' : highLoad ? 'text-amber-300' : 'text-gray-400'}>
            {loadPct}%
          </span>
        </div>
      </div>

      {/* Bottom Source Handle(s) */}
      {sourcePositions.map((leftPos, idx) => (
        <Handle
          key={`out${idx + 1}`}
          type="source"
          position={Position.Bottom}
          id={`out${idx + 1}`}
          style={{
            left: leftPos,
            background: isTerminal ? '#4b5563' : handleColor,
            width: 12,
            height: 12,
            border: '2px solid #030712',
            opacity: isTerminal ? 0.45 : 1,
          }}
        />
      ))}
    </div>
  );
};

export default memo(DynamicNode);

import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';

const DatabaseNode = ({ data, id }) => {
  const currentLoad = data?.currentLoad || 0;
  const maxLoad = 250;
  const isOverloaded = currentLoad > maxLoad;

  return (
    <div
      className={`relative px-4 py-3 rounded-lg bg-gray-900 border-2 shadow-lg w-48 transition-all ${
        isOverloaded
          ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] animate-pulse'
          : 'border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
      }`}
    >
      {/* DELETE BUTTON */}
      {data?.onDelete && (
        <button
          onClick={() => data.onDelete(id, 'db')}
          className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold shadow transition-all z-10"
        >
          ✕
        </button>
      )}

      {/* INPUT HANDLE (Top) */}
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 bg-amber-400 border-2 border-gray-900"
      />

      <div className="flex flex-col items-center">
        <span className="text-xs font-black tracking-widest uppercase text-amber-400 mb-1">
          POSTGRES DB
        </span>
        <div className="text-xs font-mono text-gray-300">
          Load: <span className={isOverloaded ? 'text-red-400 font-bold' : 'text-amber-300'}>{currentLoad}</span> / {maxLoad} RPS
        </div>
      </div>
    </div>
  );
};

export default memo(DatabaseNode);
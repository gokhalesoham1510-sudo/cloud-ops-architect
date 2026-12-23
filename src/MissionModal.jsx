import React, { useState, useEffect } from 'react';

const MissionModal = ({ isOpen, onClose }) => {
  const [timeLeft, setTimeLeft] = useState(60); 
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    let timer;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isRunning, timeLeft]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.4)] rounded-xl p-6 max-w-md w-full text-white">
        
        {/* Mission Header */}
        <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-4">
          <span className="text-xs font-mono tracking-wider text-cyan-400 uppercase bg-cyan-950/60 px-2.5 py-1 rounded border border-cyan-800">
            Mission Briefing
          </span>
          <span className="text-xs font-mono text-gray-400">Level 01</span>
        </div>

        {/* Level Title & Objective */}
        <h2 className="text-xl font-bold text-white mb-2">Handle the Traffic Spike</h2>
        <p className="text-gray-300 text-sm mb-4 leading-relaxed">
          Deploy 1 Load Balancer and connect 2 VMs to distribute incoming traffic and keep latency below 200ms.
        </p>

        {/* Resource Constraints */}
        <div className="bg-gray-800/80 border border-gray-700 rounded-lg p-3.5 mb-5 grid grid-cols-2 gap-2 text-sm">
          <div>
            <p className="text-xs text-gray-400 uppercase font-mono">Budget Cap</p>
            <p className="text-green-400 font-bold font-mono">$300 / mo</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase font-mono">Target SLA</p>
            <p className="text-cyan-400 font-bold font-mono">99.9% Uptime</p>
          </div>
        </div>

        {/* Timer Display */}
        <div className="bg-gray-950 border border-gray-800 rounded-lg py-4 text-center mb-6">
          <p className="text-xs text-gray-400 uppercase tracking-widest font-mono mb-1">Time Remaining</p>
          {timeLeft > 0 ? (
            <p className="text-4xl font-mono font-bold tracking-widest text-cyan-300">
              {formatTime(timeLeft)}
            </p>
          ) : (
            <p className="text-xl font-bold text-red-500 animate-pulse">
              Time Expired — SLA Failed!
            </p>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between gap-3">
          <button 
            onClick={() => setIsRunning(!isRunning)}
            className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded-lg text-xs font-mono uppercase tracking-wider transition-colors"
          >
            {isRunning ? 'Pause Timer' : 'Resume Timer'}
          </button>
          
          <button 
            onClick={() => {
              setIsRunning(true);
              onClose();
            }}
            className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs font-mono uppercase tracking-wider rounded-lg shadow-[0_0_12px_rgba(6,182,212,0.6)] transition-all"
          >
            Start Architecture
          </button>
        </div>

      </div>
    </div>
  );
};

export default MissionModal;
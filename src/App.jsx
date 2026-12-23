import React, { useState } from 'react';
import GameCanvas from './GameCanvas';

const App = () => {
  const [currentScreen, setCurrentScreen] = useState('MENU');
  const [activeLevel, setActiveLevel] = useState(null);

  const renderMainMenu = () => (
    <div className="flex flex-col items-center justify-center h-screen w-full bg-gray-950 text-white relative overflow-hidden"
         style={{ backgroundImage: 'radial-gradient(circle, #1f2937 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
      <div className="text-center z-10 mb-12">
        <h1 className="text-6xl font-black text-cyan-400 tracking-widest mb-2 drop-shadow-[0_0_15px_rgba(6,182,212,0.5)]">CLOUD OPS</h1>
        <h2 className="text-2xl font-bold text-purple-400 tracking-widest uppercase">Architect</h2>
      </div>
      <div className="flex flex-col gap-6 z-10 w-80">
        <button onClick={() => setCurrentScreen('LEVEL_SELECT')} className="px-8 py-4 bg-gray-900 border-2 border-cyan-500 text-cyan-400 font-bold tracking-widest uppercase rounded hover:bg-cyan-950 hover:shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all">
          Deploy Infrastructure
        </button>
        <button onClick={() => setCurrentScreen('ABOUT')} className="px-8 py-4 bg-gray-900 border border-gray-700 text-gray-300 font-bold tracking-widest uppercase rounded hover:bg-gray-800 hover:text-white transition-all">
          What Is This About?
        </button>
      </div>
    </div>
  );

  const renderAboutScreen = () => (
    <div className="flex flex-col items-center justify-center h-screen w-full bg-gray-950 text-white p-8">
      <div className="max-w-2xl bg-gray-900 border border-gray-700 p-8 rounded-lg shadow-2xl">
        <h2 className="text-3xl font-bold text-cyan-400 mb-6 tracking-widest uppercase">Project Purpose</h2>
        <p className="text-gray-300 mb-4 leading-relaxed">Cloud Ops Architect teaches distributed systems, server capacity, and network architecture.</p>
        <button onClick={() => setCurrentScreen('MENU')} className="px-6 py-2 bg-gray-800 border border-cyan-500 text-cyan-400 font-bold tracking-widest uppercase rounded hover:bg-cyan-950 transition-all">
          Return to Menu
        </button>
      </div>
    </div>
  );

  const renderLevelSelect = () => (
    <div className="flex flex-col items-center justify-center h-screen w-full bg-gray-950 text-white">
      <h2 className="text-3xl font-bold text-cyan-400 mb-12 tracking-widest uppercase drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]">Select Deployment</h2>
      <div className="flex gap-8">
        <div onClick={() => { setActiveLevel('TUTORIAL'); setCurrentScreen('PLAYING'); }} className="w-64 h-80 bg-gray-900 border-2 border-cyan-500 rounded-lg p-6 flex flex-col justify-between cursor-pointer hover:scale-105 hover:shadow-[0_0_25px_rgba(6,182,212,0.3)] transition-all group">
          <div>
            <div className="text-cyan-400 text-sm font-bold tracking-widest mb-2">LEVEL 00</div>
            <h3 className="text-2xl font-black text-white mb-4 uppercase">Tutorial</h3>
            <p className="text-gray-400 text-sm">Learn the basics of infrastructure deployment and load balancing. $500 starting budget.</p>
          </div>
          <div className="text-right text-cyan-500 group-hover:text-cyan-300 font-bold">INITIATE ==</div>
        </div>
        <div onClick={() => { setActiveLevel('LEVEL_01'); setCurrentScreen('PLAYING'); }} className="w-64 h-80 bg-gray-900 border-2 border-purple-500 rounded-lg p-6 flex flex-col justify-between cursor-pointer hover:scale-105 hover:shadow-[0_0_25px_rgba(168,85,247,0.3)] transition-all group">
          <div>
            <div className="text-purple-400 text-sm font-bold tracking-widest mb-2">LEVEL 01</div>
            <h3 className="text-2xl font-black text-white mb-4 uppercase">Data Spike</h3>
            <p className="text-gray-400 text-sm">Traffic scales aggressively to 900 RPS. Standard budget of $300.</p>
          </div>
          <div className="text-right text-purple-500 group-hover:text-purple-300 font-bold">INITIATE ==</div>
        </div>
        {/* NEW LEVEL 02 CARD */}
        <div onClick={() => { setActiveLevel('2'); setCurrentScreen('PLAYING'); }} className="w-64 h-80 bg-gray-900 border-2 border-orange-500 rounded-lg p-6 flex flex-col justify-between cursor-pointer hover:scale-105 hover:shadow-[0_0_25px_rgba(249,115,22,0.3)] transition-all group">
          <div>
            <div className="text-orange-400 text-sm font-bold tracking-widest mb-2">LEVEL 02</div>
            <h3 className="text-2xl font-black text-white mb-4 uppercase">Data Persistence</h3>
            <p className="text-gray-400 text-sm">Route VMs into PostgreSQL databases while managing 250 RPS I/O limits. $1100 budget.</p>
          </div>
          <div className="text-right text-orange-500 group-hover:text-orange-300 font-bold">INITIATE ==</div>
        </div>
      </div>
      <button onClick={() => setCurrentScreen('MENU')} className="mt-12 px-6 py-2 bg-transparent text-gray-400 font-bold tracking-widest uppercase hover:text-white transition-all">
        Back to Title
      </button>
    </div>
  );

  return (
    <>
      {currentScreen === 'MENU' && renderMainMenu()}
      {currentScreen === 'ABOUT' && renderAboutScreen()}
      {currentScreen === 'LEVEL_SELECT' && renderLevelSelect()}
      {currentScreen === 'PLAYING' && (
        <GameCanvas 
          level={activeLevel} 
          onExit={() => setCurrentScreen('LEVEL_SELECT')} 
          onNextLevel={() => setActiveLevel(activeLevel === 'TUTORIAL' ? 'LEVEL_01' : '2')}
        />
      )}
    </>
  );
};

export default App;
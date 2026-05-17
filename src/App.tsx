/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useRef, useState, useEffect } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { useGame } from './hooks/useGame';
import { GameStatus, Direction, EntityType, PowerUpType } from './types';
import { COLORS, TILE_SIZE } from './constants';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, Heart, Zap, Play, Pause, RotateCcw, 
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight,
  Info, Settings, BarChart2
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const { gameState, update, startGame, nextLevel, setDirection } = useGame();
  const frameRef = useRef(0);
  const [showMenu, setShowMenu] = useState(true);
  const touchStart = useRef<{ x: number, y: number } | null>(null);

  // Main game loop trigger
  useEffect(() => {
    let timer: number;
    const loop = () => {
      update();
      timer = window.setTimeout(loop, 1000 / 60);
    };
    loop();
    return () => clearTimeout(timer);
  }, [update]);

  const handleStart = (mode: 'STORY' | 'ENDLESS') => {
    setShowMenu(false);
    startGame(mode);
  };

  const drawMaze = useCallback((ctx: CanvasRenderingContext2D) => {
    const { maze } = gameState;
    frameRef.current++;
    
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    for (let y = 0; y < maze.length; y++) {
      for (let x = 0; x < maze[y].length; x++) {
        const tile = maze[y][x];
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        if (tile === 1) { // Wall
          ctx.fillStyle = COLORS.WALL;
          ctx.shadowBlur = 10;
          ctx.shadowColor = COLORS.WALL_GLOW;
          
          // Draw cyber wall
          ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          
          // Outer glow line
          ctx.strokeStyle = COLORS.WALL_GLOW;
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          
          // Inner grid effect
          ctx.globalAlpha = 0.3;
          ctx.beginPath();
          ctx.moveTo(px + 2, py + TILE_SIZE / 2);
          ctx.lineTo(px + TILE_SIZE - 2, py + TILE_SIZE / 2);
          ctx.stroke();
          ctx.globalAlpha = 1.0;
          ctx.shadowBlur = 0;
        } else if (tile === 6) { // Gate
          ctx.strokeStyle = '#333';
          ctx.setLineDash([2, 2]);
          ctx.strokeRect(px + 2, py + TILE_SIZE / 2 - 2, TILE_SIZE - 4, 4);
          ctx.setLineDash([]);
        } else if (tile === 0) { // Cube
          const pulse = Math.sin(frameRef.current * 0.1) * 2;
          ctx.fillStyle = COLORS.CUBE;
          ctx.fillRect(px + TILE_SIZE / 2 - 2, py + TILE_SIZE / 2 - 2, 4 + pulse, 4 + pulse);
        } else if (tile === 2) { // Power-up
          const rotate = frameRef.current * 0.05;
          ctx.save();
          ctx.translate(px + TILE_SIZE / 2, py + TILE_SIZE / 2);
          ctx.rotate(rotate);
          ctx.fillStyle = COLORS.POWER_UP;
          ctx.shadowBlur = 15;
          ctx.shadowColor = COLORS.POWER_UP;
          ctx.fillRect(-6, -6, 12, 12);
          ctx.restore();
          ctx.shadowBlur = 0;
        }
      }
    }
  }, [gameState.maze]);

  const drawEntities = useCallback((ctx: CanvasRenderingContext2D) => {
    const { player, hunters } = gameState;

    // Draw Player (PacWorld Core)
    const px = player.pixelPosition.x + TILE_SIZE / 2;
    const py = player.pixelPosition.y + TILE_SIZE / 2;
    const pulse = Math.sin(frameRef.current * 0.2) * 2;
    
    // Trail
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = COLORS.PLAYER;
    ctx.beginPath();
    ctx.arc(px, py, TILE_SIZE / 2 + 4 + pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // Core
    ctx.shadowBlur = 20;
    ctx.shadowColor = COLORS.PLAYER;
    ctx.fillStyle = player.powerUp ? '#fff' : COLORS.PLAYER;
    ctx.beginPath();
    ctx.arc(px, py, TILE_SIZE / 2 - 4 + pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Facial expression (very simple)
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + 3, py - 2, 1, 0, Math.PI * 2);
    ctx.arc(px - 3, py - 2, 1, 0, Math.PI * 2);
    ctx.stroke();

    // Draw Hunters (Cyber Hunters)
    hunters.forEach(hunter => {
      const hx = hunter.pixelPosition.x + TILE_SIZE / 2;
      const hy = hunter.pixelPosition.y + TILE_SIZE / 2;
      const isFrightened = player.powerUp !== null;
      
      const hunterColor = isFrightened ? '#3333ff' : hunter.color;
      
      ctx.shadowBlur = 15;
      ctx.shadowColor = hunterColor;
      ctx.fillStyle = hunterColor;
      
      // Draw polygonal robotic shape
      ctx.beginPath();
      ctx.moveTo(hx, hy - TILE_SIZE / 2 + 2);
      ctx.lineTo(hx + TILE_SIZE / 2 - 2, hy + TILE_SIZE / 2 - 2);
      ctx.lineTo(hx - TILE_SIZE / 2 + 2, hy + TILE_SIZE / 2 - 2);
      ctx.closePath();
      ctx.fill();

      // Glowing eyes
      const eyeOffset = Math.sin(frameRef.current * 0.1) * 2;
      ctx.fillStyle = isFrightened ? '#fff' : '#fff';
      if (!isFrightened) {
        ctx.fillRect(hx - 4, hy - 4, 3, 3);
        ctx.fillRect(hx + 1, hy - 4, 3, 3);
      } else {
        // Scared eyes
        ctx.beginPath();
        ctx.arc(hx - 3, hy - 2, 2, 0, Math.PI * 2);
        ctx.arc(hx + 3, hy - 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      
      ctx.shadowBlur = 0;
    });
  }, [gameState.player, gameState.hunters]);

  const onFrame = useCallback((ctx: CanvasRenderingContext2D) => {
    drawMaze(ctx);
    drawEntities(ctx);
  }, [drawMaze, drawEntities]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    
    if (Math.abs(dx) > Math.abs(dy)) {
      if (Math.abs(dx) > 30) setDirection(dx > 0 ? Direction.RIGHT : Direction.LEFT);
    } else {
      if (Math.abs(dy) > 30) setDirection(dy > 0 ? Direction.DOWN : Direction.UP);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-black">
      <div className="w-[1024px] h-[768px] bg-brand-bg text-slate-200 font-sans flex flex-col overflow-hidden border-8 border-brand-border relative">
        <header className="h-20 border-b border-cyan-500/30 flex items-center justify-between px-10 bg-brand-header">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full border-2 border-brand-cyan shadow-[0_0_15px_rgba(34,211,238,0.5)] flex items-center justify-center">
              <div className="w-4 h-4 bg-brand-cyan rounded-full"></div>
            </div>
            <h1 className="text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-brand-cyan to-brand-purple">PACWORLD</h1>
          </div>
          
          <div className="flex gap-12 font-mono">
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase text-cyan-500/60 tracking-widest">Score</span>
              <span className="text-2xl font-bold">{gameState.player.score.toString().padStart(7, '0')}</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase text-purple-500/60 tracking-widest">Level</span>
              <span className="text-2xl font-bold">{gameState.level}</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase text-pink-500/60 tracking-widest">Lives</span>
              <div className="flex gap-1 mt-1">
                {[...Array(3)].map((_, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "w-3 h-3 rounded-full",
                      i < gameState.player.lives ? "bg-brand-pink" : "bg-slate-700"
                    )} 
                  />
                ))}
              </div>
            </div>
          </div>
          
          <button 
            onClick={() => setShowMenu(true)}
            className="px-6 py-2 border border-cyan-500/50 text-brand-cyan text-sm font-bold uppercase tracking-widest hover:bg-cyan-500/10 transition-all cursor-pointer"
          >
            System Menu
          </button>
        </header>

        <main className="flex-1 flex overflow-hidden">
          {/* Left Sidebar */}
          <aside className="w-64 border-r border-white/5 bg-brand-sidebar p-6 flex flex-col gap-8">
            <section>
              <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-4">Active Mission</h3>
              <div className="p-4 bg-white/5 border-l-2 border-brand-cyan rounded-r">
                <p className="text-sm text-cyan-100/90 leading-relaxed italic">
                  {gameState.player.powerUp ? 
                    "OVERDRIVE_ACTIVE: Neutralize Cyber Hunters immediately." : 
                    `Harvest ${gameState.energyCubesLeft} Neon Cubes to synchronize Sector ${gameState.level}.`
                  }
                </p>
                <div className="mt-3 w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                  <motion.div 
                    initial={false}
                    animate={{ width: `${(1 - gameState.energyCubesLeft / 244) * 100}%` }}
                    className="bg-brand-cyan h-full"
                  />
                </div>
                <p className="text-[10px] mt-2 text-slate-500 text-right uppercase font-mono">
                  {Math.round((1 - gameState.energyCubesLeft / 244) * 100)}% Synchronized
                </p>
              </div>
            </section>

            <section>
              <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-4">Core Resonance</h3>
              <ul className="space-y-3 font-mono text-xs">
                <li className="flex justify-between">
                  <span>Stability</span>
                  <span className="text-brand-purple">{(gameState.player.energy).toFixed(1)}%</span>
                </li>
                <li className="flex justify-between">
                  <span>Sync Rate</span>
                  <span className="text-brand-cyan">{(1 + gameState.level * 0.1).toFixed(1)}x</span>
                </li>
                <li className="flex justify-between">
                  <span>Grip Link</span>
                  <span className="text-brand-pink">STABLE</span>
                </li>
              </ul>
            </section>
          </aside>

          {/* Game Center Area */}
          <section className="flex-1 bg-black relative flex items-center justify-center p-8 bg-[radial-gradient(circle_at_center,_#0f172a_0%,_transparent_70%)]">
            <div className="relative w-full max-w-[500px] aspect-square rounded-sm overflow-hidden"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <GameCanvas gameState={gameState} onFrame={onFrame} />

              {/* Overlays */}
              <AnimatePresence>
                {gameState.status === GameStatus.GAME_OVER && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
                  >
                    <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-b from-brand-pink to-red-600 mb-2 italic">GRID COLLAPSE</h2>
                    <p className="text-white/60 font-mono tracking-widest mb-8 uppercase text-[10px]">Data corruption beyond recovery</p>
                    
                    <button 
                      onClick={() => handleStart('ENDLESS')}
                      className="group relative flex items-center justify-center gap-3 bg-brand-cyan hover:bg-cyan-400 text-black font-black uppercase tracking-tighter py-4 px-10 rounded-sm transition-all active:scale-95 w-full"
                    >
                      REBOOT CORE
                    </button>
                    <button 
                      onClick={() => setShowMenu(true)}
                      className="mt-4 text-xs font-mono text-white/40 hover:text-white uppercase tracking-widest"
                    >
                      [ EXIT_TO_MAIN ]
                    </button>
                  </motion.div>
                )}

                {gameState.status === GameStatus.LEVEL_COMPLETE && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 z-50 bg-brand-cyan/90 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center text-black"
                  >
                    <h2 className="text-5xl font-black mb-2 uppercase tracking-tighter italic">LEVEL SYNCED</h2>
                    <p className="text-black/60 font-mono tracking-widest mb-8 uppercase text-[10px] font-bold">Optimization complete</p>
                    <button 
                      onClick={nextLevel}
                      className="bg-black text-white font-black uppercase tracking-tighter py-4 px-10 rounded-sm transition-all active:scale-95 w-full flex items-center justify-center gap-4"
                    >
                      ACCESS NEXT GRID <ChevronRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 bg-black border border-cyan-900/40 text-[9px] font-mono text-brand-cyan tracking-widest uppercase">
              Zone: {gameState.level.toString().padStart(2, '0')}-Delta
            </div>
          </section>

          {/* Right Sidebar */}
          <aside className="w-64 border-l border-white/5 bg-brand-sidebar p-6 flex flex-col gap-8">
            <section>
              <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-4">Local Rankings</h3>
              <div className="space-y-4 font-mono">
                <div className="flex items-center gap-3">
                  <span className="text-brand-cyan text-xs">01</span>
                  <div className="flex-1 flex flex-col">
                    <span className="text-xs text-slate-300 uppercase leading-none">Hyper_Void</span>
                    <span className="text-[10px] text-slate-600">{Math.max(gameState.highScore, 982400).toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 text-xs">02</span>
                  <div className="flex-1 flex flex-col">
                    <span className="text-xs text-slate-300 uppercase leading-none">Neon_Ghost</span>
                    <span className="text-[10px] text-slate-600">745,100</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 text-xs">03</span>
                  <div className="flex-1 flex flex-col text-brand-cyan">
                    <span className="text-xs uppercase leading-none">PAC_USER</span>
                    <span className="text-[10px] text-brand-cyan/60">{gameState.player.score.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-auto">
              <div className="p-4 border border-dashed border-slate-700 rounded-lg text-center bg-white/5">
                <p className="text-[10px] text-slate-500 uppercase mb-2">Core Identity</p>
                <div className={cn(
                  "w-12 h-12 rounded-full mx-auto mb-2 shadow-inner transition-colors duration-300",
                  gameState.player.powerUp ? "bg-white shadow-[0_0_20px_white]" : "bg-gradient-to-br from-brand-cyan to-blue-600"
                )}></div>
                <p className="text-xs font-bold text-brand-cyan uppercase">AURORA V.2</p>
              </div>
            </section>
          </aside>
        </main>

        <footer className="h-12 bg-brand-header border-t border-white/5 px-10 flex items-center justify-between text-[10px] text-slate-500 font-mono uppercase tracking-[0.15em] shrink-0">
          <span>&copy; 2026 DIGITAL CHASE SYSTEMS // ALL CORES ENGAGED</span>
          <div className="flex gap-8">
            <span className="flex items-center gap-1.5"><Heart className="w-2.5 h-2.5" /> LIFE_SYNC: {gameState.player.lives}</span>
            <span>MEM: {(0.8 + gameState.level * 0.01).toFixed(2)}GB</span>
            <span className="text-green-500">System: Stable</span>
          </div>
        </footer>

        {/* Menu Overlay */}
        <AnimatePresence>
          {showMenu && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[100] flex flex-col items-center justify-center p-6 bg-brand-bg/95 backdrop-blur-xl"
            >
              <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
                <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] h-full">
                  {[...Array(400)].map((_, i) => (
                    <div key={i} className="border-[0.5px] border-white/20 aspect-square" />
                  ))}
                </div>
              </div>

              <motion.div className="relative text-center mb-16">
                <h1 className="text-8xl font-black tracking-tighter italic text-transparent bg-clip-text bg-gradient-to-b from-white to-white/40">
                  PACWORLD
                </h1>
                <p className="text-brand-cyan font-mono tracking-[0.5em] text-sm font-bold opacity-60">
                  DIGITAL_SURVIVAL_OS
                </p>
              </motion.div>

              <div className="grid grid-cols-2 gap-4 w-full max-w-2xl relative z-10">
                <button 
                  onClick={() => handleStart('STORY')}
                  className="group relative h-24 rounded-sm border border-white/10 bg-white/5 hover:bg-white/10 transition-all active:scale-95 text-left p-8"
                >
                  <span className="block text-[10px] font-mono text-white/40 mb-1">01_CORE_INIT</span>
                  <span className="text-2xl font-black uppercase italic group-hover:text-brand-cyan transition-colors font-sans">Story Mode</span>
                </button>

                <button 
                  onClick={() => handleStart('ENDLESS')}
                  className="group relative h-24 rounded-sm border border-white/10 bg-white/5 hover:bg-white/10 transition-all active:scale-95 text-left p-8"
                >
                  <span className="block text-[10px] font-mono text-white/40 mb-1">02_INFINITY_LOOP</span>
                  <span className="text-2xl font-black uppercase italic group-hover:text-brand-purple transition-colors font-sans">Endless Grid</span>
                </button>
              </div>

              <div className="mt-12 flex gap-12 text-[10px] items-center text-white/30 font-mono tracking-widest font-bold">
                 <div className="flex items-center gap-4 hover:text-white transition-colors cursor-pointer"><Settings className="w-3 h-3"/> SETTINGS</div>
                 <div className="flex items-center gap-4 hover:text-white transition-colors cursor-pointer"><BarChart2 className="w-3 h-3"/> DATA_STATS</div>
                 <div className="flex items-center gap-4 hover:text-white transition-colors cursor-pointer"><Info className="w-3 h-3"/> SYSTEM_INTEL</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}



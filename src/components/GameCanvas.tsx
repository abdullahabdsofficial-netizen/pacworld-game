/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { GameState, GameStatus, EntityType, Direction } from '../types';
import { COLORS, TILE_SIZE } from '../constants';

interface GameCanvasProps {
  gameState: GameState;
  onFrame: (ctx: CanvasRenderingContext2D) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, onFrame }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      onFrame(ctx);
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [onFrame]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden rounded-xl border border-white/10 shadow-2xl">
      <canvas
        ref={canvasRef}
        width={gameState.maze[0].length * TILE_SIZE}
        height={gameState.maze.length * TILE_SIZE}
        className="max-w-full max-h-full object-contain"
        style={{
          boxShadow: `0 0 40px ${COLORS.WALL_GLOW}22`,
          filter: gameState.status === GameStatus.PAUSED ? 'blur(4px) grayscale(50%)' : 'none'
        }}
      />
      
      {gameState.status === GameStatus.IDLE && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-10">
          <h2 className="text-4xl font-bold text-cyan-400 mb-8 animate-pulse tracking-widest font-mono">
             INITIALIZING PACWORLD...
          </h2>
          <p className="text-white/60 font-mono text-sm">PRESS ANY KEY TO START</p>
        </div>
      )}

      {gameState.status === GameStatus.PAUSED && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-10">
          <h2 className="text-5xl font-black text-white tracking-widest drop-shadow-lg">PAUSED</h2>
        </div>
      )}
    </div>
  );
};

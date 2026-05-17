/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  GameState, GameStatus, Direction, EntityType, PowerUpType, 
  Position, Player, Hunter 
} from '../types';
import { 
  INITIAL_MAZE, TILE_SIZE, COLORS, 
  PLAYER_SPEED, HUNTER_SPEED, POWER_UP_DURATION 
} from '../constants';
import { getNextPosition, isValidMove, getShortestPath, getOppositeDirection } from '../utils/pathfinding';
import confetti from 'canvas-confetti';

const INITIAL_PLAYER: Player = {
  id: 'player',
  type: EntityType.PLAYER,
  position: { x: 9, y: 16 },
  pixelPosition: { x: 9 * TILE_SIZE, y: 16 * TILE_SIZE },
  direction: Direction.NONE,
  nextDirection: Direction.NONE,
  speed: PLAYER_SPEED,
  lives: 3,
  score: 0,
  powerUp: null,
  powerUpTimer: 0,
  energy: 100,
};

const INITIAL_HUNTERS: Hunter[] = [
  {
    id: 'h1',
    type: EntityType.HUNTER,
    position: { x: 8, y: 10 },
    pixelPosition: { x: 8 * TILE_SIZE, y: 10 * TILE_SIZE },
    direction: Direction.UP,
    nextDirection: Direction.NONE,
    speed: HUNTER_SPEED,
    behavior: 'AGGRESSIVE',
    color: COLORS.HUNTER_RED,
    state: 'CHASE',
  },
  {
    id: 'h2',
    type: EntityType.HUNTER,
    position: { x: 9, y: 10 },
    pixelPosition: { x: 9 * TILE_SIZE, y: 10 * TILE_SIZE },
    direction: Direction.UP,
    nextDirection: Direction.NONE,
    speed: HUNTER_SPEED,
    behavior: 'RANDOM',
    color: COLORS.HUNTER_BLUE,
    state: 'CHASE',
  },
  {
    id: 'h3',
    type: EntityType.HUNTER,
    position: { x: 10, y: 10 },
    pixelPosition: { x: 10 * TILE_SIZE, y: 10 * TILE_SIZE },
    direction: Direction.UP,
    nextDirection: Direction.NONE,
    speed: HUNTER_SPEED,
    behavior: 'SPEED',
    color: COLORS.HUNTER_PINK,
    state: 'CHASE',
  },
  {
    id: 'h4',
    type: EntityType.HUNTER,
    position: { x: 11, y: 10 },
    pixelPosition: { x: 11 * TILE_SIZE, y: 10 * TILE_SIZE },
    direction: Direction.UP,
    nextDirection: Direction.NONE,
    speed: HUNTER_SPEED,
    behavior: 'BLOCKER',
    color: COLORS.HUNTER_ORANGE,
    state: 'CHASE',
  },
];

export const useGame = () => {
  const [gameState, setGameState] = useState<GameState>({
    status: GameStatus.IDLE,
    level: 1,
    maze: INITIAL_MAZE.map(row => [...row]),
    player: { ...INITIAL_PLAYER },
    hunters: [...INITIAL_HUNTERS.map(h => ({ ...h }))],
    energyCubesLeft: INITIAL_MAZE.flat().filter(t => t === 0).length,
    highScore: parseInt(localStorage.getItem('pacworld_high_score') || '0', 10),
  });

  const stateRef = useRef<GameState>(gameState);
  stateRef.current = gameState;

  const audioRefs = useRef<{
    collect: HTMLAudioElement | null;
    powerup: HTMLAudioElement | null;
    die: HTMLAudioElement | null;
    win: HTMLAudioElement | null;
    eat: HTMLAudioElement | null;
  }>({
    collect: null,
    powerup: null,
    die: null,
    win: null,
    eat: null
  });

  useEffect(() => {
    // We'll use synth tones for now to keep it asset-free
    const playTone = (freq: number, type: OscillatorType, dur: number) => {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    };

    (window as any).pworld_play = playTone;
  }, []);

  const moveEntity = useCallback((entity: any, delta: number, isPlayer: boolean): any => {
    const { pixelPosition, direction, nextDirection, speed } = entity;
    const x = pixelPosition.x;
    const y = pixelPosition.y;

    // Current grid position
    const gx = Math.round(x / TILE_SIZE);
    const gy = Math.round(y / TILE_SIZE);

    // Center of current tile
    const cx = gx * TILE_SIZE;
    const cy = gy * TILE_SIZE;

    // If at center of tile, can change direction
    const atCenter = Math.abs(x - cx) < speed && Math.abs(y - cy) < speed;
    
    let currentDir = direction;
    if (atCenter) {
      if (nextDirection !== Direction.NONE) {
        const nextPos = getNextPosition({ x: gx, y: gy }, nextDirection);
        if (isValidMove(stateRef.current.maze, nextPos)) {
          currentDir = nextDirection;
          entity.nextDirection = Direction.NONE;
          entity.pixelPosition = { x: cx, y: cy }; // Snap to center
        }
      }

      // Check if can continue in current direction
      const futurePos = getNextPosition({ x: gx, y: gy }, currentDir);
      if (!isValidMove(stateRef.current.maze, futurePos)) {
        currentDir = Direction.NONE;
        entity.pixelPosition = { x: cx, y: cy }; // Snap to center
      }
    }

    let nx = entity.pixelPosition.x;
    let ny = entity.pixelPosition.y;

    switch (currentDir) {
      case Direction.UP: ny -= speed; break;
      case Direction.DOWN: ny += speed; break;
      case Direction.LEFT: nx -= speed; break;
      case Direction.RIGHT: nx += speed; break;
    }

    // Wrap around for tunnels (left/right)
    const mazeWidth = stateRef.current.maze[0].length * TILE_SIZE;
    if (nx < -TILE_SIZE/2) nx = mazeWidth + TILE_SIZE/2;
    if (nx > mazeWidth + TILE_SIZE/2) nx = -TILE_SIZE/2;

    return {
      ...entity,
      pixelPosition: { x: nx, y: ny },
      position: { x: Math.round(nx / TILE_SIZE), y: Math.round(ny / TILE_SIZE) },
      direction: currentDir,
    };
  }, []);

  const update = useCallback(() => {
    if (stateRef.current.status !== GameStatus.PLAYING) return;

    setGameState(prev => {
      const newPlayer = moveEntity(prev.player, 0, true);
      
      // Collect items
      const { x: gx, y: gy } = newPlayer.position;
      const newMaze = prev.maze.map(row => [...row]);
      let newScore = newPlayer.score;
      let newCubes = prev.energyCubesLeft;
      let newPowerUp = newPlayer.powerUp;
      let newPowerUpTimer = newPlayer.powerUpTimer;

      if (gx >= 0 && gx < newMaze[0].length && gy >= 0 && gy < newMaze.length) {
        const tile = newMaze[gy][gx];
        if (tile === 0) { // Cube
          newMaze[gy][gx] = 3;
          newScore += 10;
          newCubes--;
          (window as any).pworld_play(440, 'sine', 0.05);
        } else if (tile === 2) { // Power-up
          newMaze[gy][gx] = 3;
          newScore += 50;
          newPowerUp = PowerUpType.MEGA;
          newPowerUpTimer = POWER_UP_DURATION / 16; // approx 10s at 60fps
          (window as any).pworld_play(880, 'square', 0.2);
        }
      }

      if (newPowerUpTimer > 0) {
        newPowerUpTimer--;
        if (newPowerUpTimer === 0) newPowerUp = null;
      }

      // Update hunters
      const newHunters = prev.hunters.map(hunter => {
        let h = { ...hunter };
        
        // Simple AI logic
        if (h.direction === Direction.NONE || (Math.abs(h.pixelPosition.x - h.position.x * TILE_SIZE) < h.speed && Math.abs(h.pixelPosition.y - h.position.y * TILE_SIZE) < h.speed)) {
          if (newPowerUp) {
            // Run away
            const possibleDirs = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT]
              .filter(d => isValidMove(newMaze, getNextPosition(h.position, d)) && d !== getOppositeDirection(h.direction));
            h.nextDirection = possibleDirs[Math.floor(Math.random() * possibleDirs.length)];
          } else {
            // Chase or random
            switch (h.behavior) {
              case 'AGGRESSIVE':
                h.nextDirection = getShortestPath(newMaze, h.position, newPlayer.position);
                break;
              case 'RANDOM':
                const possibleDirs = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT]
                  .filter(d => isValidMove(newMaze, getNextPosition(h.position, d)) && d !== getOppositeDirection(h.direction));
                h.nextDirection = possibleDirs[Math.floor(Math.random() * possibleDirs.length)];
                break;
              default:
                h.nextDirection = getShortestPath(newMaze, h.position, newPlayer.position);
            }
          }
        }

        const nextH = moveEntity(h, 0, false);
        return nextH;
      });

      // Check collision with hunters
      let status = prev.status;
      let lives = newPlayer.lives;
      
      for (const hunter of newHunters) {
        const dx = Math.abs(newPlayer.pixelPosition.x - hunter.pixelPosition.x);
        const dy = Math.abs(newPlayer.pixelPosition.y - hunter.pixelPosition.y);
        if (dx < TILE_SIZE * 0.8 && dy < TILE_SIZE * 0.8) {
          if (newPowerUp) {
            // Eat hunter
            hunter.pixelPosition = { x: 9 * TILE_SIZE, y: 10 * TILE_SIZE };
            hunter.position = { x: 9, y: 10 };
            newScore += 200;
            (window as any).pworld_play(220, 'sawtooth', 0.3);
          } else {
            // Lose life
            lives--;
            (window as any).pworld_play(110, 'sawtooth', 0.5);
            if (lives <= 0) {
              status = GameStatus.GAME_OVER;
              if (newScore > prev.highScore) {
                localStorage.setItem('pacworld_high_score', newScore.toString());
              }
            } else {
              // Reset positions
              return {
                ...prev,
                player: { ...INITIAL_PLAYER, lives, score: newScore, highScore: Math.max(newScore, prev.highScore) },
                hunters: INITIAL_HUNTERS.map(h => ({ ...h })),
              };
            }
          }
        }
      }

      if (newCubes === 0) {
        status = GameStatus.LEVEL_COMPLETE;
        confetti();
      }

      return {
        ...prev,
        status,
        maze: newMaze,
        energyCubesLeft: newCubes,
        player: { ...newPlayer, score: newScore, powerUp: newPowerUp, powerUpTimer: newPowerUpTimer, lives },
        hunters: newHunters,
      };
    });
  }, [moveEntity]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState.status === GameStatus.IDLE) {
        setGameState(prev => ({ ...prev, status: GameStatus.PLAYING }));
        return;
      }

      if (e.key === 'p' || e.key === 'Escape') {
        setGameState(prev => ({ 
          ...prev, 
          status: prev.status === GameStatus.PAUSED ? GameStatus.PLAYING : GameStatus.PAUSED 
        }));
        return;
      }

      let dir = Direction.NONE;
      switch (e.key.toLowerCase()) {
        case 'arrowup': case 'w': dir = Direction.UP; break;
        case 'arrowdown': case 's': dir = Direction.DOWN; break;
        case 'arrowleft': case 'a': dir = Direction.LEFT; break;
        case 'arrowright': case 'd': dir = Direction.RIGHT; break;
      }

      if (dir !== Direction.NONE) {
        setGameState(prev => ({
          ...prev,
          player: { ...prev.player, nextDirection: dir }
        }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState.status]);

  const startGame = useCallback((mode: 'STORY' | 'ENDLESS' = 'ENDLESS') => {
    setGameState({
      status: GameStatus.PLAYING,
      level: 1,
      maze: INITIAL_MAZE.map(row => [...row]),
      player: { ...INITIAL_PLAYER },
      hunters: INITIAL_HUNTERS.map(h => ({ ...h })),
      energyCubesLeft: INITIAL_MAZE.flat().filter(t => t === 0).length,
      highScore: parseInt(localStorage.getItem('pacworld_high_score') || '0', 10),
    });
  }, []);

  const nextLevel = useCallback(() => {
    setGameState(prev => {
      const nextLevel = prev.level + 1;
      const speedBoost = nextLevel * 0.2;
      return {
        ...prev,
        status: GameStatus.PLAYING,
        level: nextLevel,
        maze: INITIAL_MAZE.map(row => [...row]),
        player: { 
          ...INITIAL_PLAYER, 
          score: prev.player.score, 
          lives: prev.player.lives,
          speed: PLAYER_SPEED + speedBoost 
        },
        hunters: INITIAL_HUNTERS.map((h, i) => ({ 
          ...h, 
          speed: HUNTER_SPEED + speedBoost + (i * 0.1) 
        })),
        energyCubesLeft: INITIAL_MAZE.flat().filter(t => t === 0).length,
      };
    });
  }, []);

  return { 
    gameState, 
    update,
    startGame,
    nextLevel,
    setDirection: (dir: Direction) => setGameState(prev => ({
      ...prev,
      player: { ...prev.player, nextDirection: dir }
    }))
  };
}

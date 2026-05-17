/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum EntityType {
  PLAYER = 'PLAYER',
  HUNTER = 'HUNTER',
  CUBE = 'CUBE',
  POWER_UP = 'POWER_UP',
  CRYSTAL = 'CRYSTAL',
}

export enum GameStatus {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
}

export enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
  NONE = 'NONE',
}

export enum PowerUpType {
  SPEED = 'SPEED',
  SHIELD = 'SHIELD',
  FREEZE = 'FREEZE',
  MEGA = 'MEGA',
}

export interface Position {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  type: EntityType;
  position: Position; // Grid coordinates (integers)
  pixelPosition: Position; // For smooth rendering
  direction: Direction;
  nextDirection: Direction;
  speed: number;
}

export interface Hunter extends Entity {
  behavior: 'AGGRESSIVE' | 'RANDOM' | 'SPEED' | 'BLOCKER';
  color: string;
  state: 'CHASE' | 'FRIGHTENED' | 'EATEN';
}

export interface Player extends Entity {
  lives: number;
  score: number;
  powerUp: PowerUpType | null;
  powerUpTimer: number;
  energy: number; // 0-100
}

export interface GameState {
  status: GameStatus;
  level: number;
  maze: number[][];
  player: Player;
  hunters: Hunter[];
  energyCubesLeft: number;
  highScore: number;
}

export interface ScoreEntry {
  name: string;
  score: number;
  date: string;
}

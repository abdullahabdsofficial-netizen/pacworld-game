/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Direction, Position } from '../types';

export function getNextPosition(pos: Position, dir: Direction): Position {
  switch (dir) {
    case Direction.UP: return { x: pos.x, y: pos.y - 1 };
    case Direction.DOWN: return { x: pos.x, y: pos.y + 1 };
    case Direction.LEFT: return { x: pos.x - 1, y: pos.y };
    case Direction.RIGHT: return { x: pos.x + 1, y: pos.y };
    default: return pos;
  }
}

export function isValidMove(maze: number[][], pos: Position): boolean {
  if (pos.y < 0 || pos.y >= maze.length || pos.x < 0 || pos.x >= maze[0].length) return false;
  const tile = maze[pos.y][pos.x];
  return tile !== 1 && tile !== 6; // 1: Wall, 6: Gate (only for hunters maybe?)
}

// Simple BFS for shortest path
export function getShortestPath(maze: number[][], start: Position, end: Position): Direction {
  const queue: { pos: Position; firstDir: Direction }[] = [];
  const visited = new Set<string>();
  
  const directions = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
  
  for (const dir of directions) {
    const next = getNextPosition(start, dir);
    if (isValidMove(maze, next)) {
      queue.push({ pos: next, firstDir: dir });
      visited.add(`${next.x},${next.y}`);
    }
  }

  while (queue.length > 0) {
    const { pos, firstDir } = queue.shift()!;
    if (pos.x === end.x && pos.y === end.y) return firstDir;

    for (const dir of directions) {
      const next = getNextPosition(pos, dir);
      if (isValidMove(maze, next) && !visited.has(`${next.x},${next.y}`)) {
        queue.push({ pos: next, firstDir });
        visited.add(`${next.x},${next.y}`);
      }
    }
  }

  return Direction.NONE;
}

export function getOppositeDirection(dir: Direction): Direction {
  switch (dir) {
    case Direction.UP: return Direction.DOWN;
    case Direction.DOWN: return Direction.UP;
    case Direction.LEFT: return Direction.RIGHT;
    case Direction.RIGHT: return Direction.LEFT;
    default: return Direction.NONE;
  }
}

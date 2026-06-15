export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 兩個矩形是否重疊（AABB）。 */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export const TILE = 32;
export const GRAVITY = 2200; // px/s^2
export const VIEW_W = 960;
export const VIEW_H = 576;

export enum DifficultyTier {
  Easy = "easy",
  Normal = "normal",
  Hard = "hard",
}

export enum GameStateName {
  Menu = "menu",
  Playing = "playing",
  Paused = "paused",
  LevelComplete = "levelComplete",
  GameOver = "gameOver",
  GameWon = "gameWon",
}

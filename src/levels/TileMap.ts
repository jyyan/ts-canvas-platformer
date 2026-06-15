import { TILE, Rect, Vec2 } from "../core/types";
import { LevelSpec } from "./LevelData";

export enum Tile {
  Empty = 0,
  Ground,
  Brick,
  Question,
  Platform,
}

const SOLID = new Set([Tile.Ground, Tile.Brick, Tile.Question, Tile.Platform]);

export interface ParsedLevel {
  name: string;
  cols: number;
  rows: number;
  pixelWidth: number;
  pixelHeight: number;
  tiles: Tile[][];
  playerStart: Vec2;
  coinSpawns: Vec2[];
  enemySpawns: Vec2[];
  checkpoints: Vec2[];
  goal: Vec2;
}

function charToTile(c: string): Tile {
  switch (c) {
    case "#":
      return Tile.Ground;
    case "B":
      return Tile.Brick;
    case "?":
      return Tile.Question;
    case "=":
      return Tile.Platform;
    default:
      return Tile.Empty;
  }
}

/** 把 ASCII 關卡解析成磚塊網格 + 實體生成點。 */
export function parseLevel(spec: LevelSpec): ParsedLevel {
  const rows = spec.rows.length;
  const cols = spec.rows.reduce((m, r) => Math.max(m, r.length), 0);

  const tiles: Tile[][] = [];
  const coinSpawns: Vec2[] = [];
  const enemySpawns: Vec2[] = [];
  const checkpoints: Vec2[] = [];
  let playerStart: Vec2 | null = null;
  let goal: Vec2 = { x: (cols - 1) * TILE, y: 0 };

  for (let r = 0; r < rows; r++) {
    const row: Tile[] = new Array(cols).fill(Tile.Empty);
    const line = spec.rows[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c] ?? " ";
      const px = c * TILE;
      const py = r * TILE;
      switch (ch) {
        case "o":
          coinSpawns.push({ x: px, y: py });
          break;
        case "E":
          enemySpawns.push({ x: px, y: py });
          break;
        case "P":
          playerStart = { x: px, y: py };
          break;
        case "C":
          checkpoints.push({ x: px, y: py });
          break;
        case "F":
          goal = { x: px, y: py };
          break;
        default:
          row[c] = charToTile(ch);
      }
    }
    tiles.push(row);
  }

  // 沒有顯式 'P' 時，於第 2 欄找最上方的實心格，放在其正上方一格。
  if (!playerStart) {
    const col = 2;
    let groundRow = rows - 1;
    for (let r = 0; r < rows; r++) {
      if (SOLID.has(tiles[r][col])) {
        groundRow = r;
        break;
      }
    }
    playerStart = { x: col * TILE, y: Math.max(0, (groundRow - 1) * TILE) };
  }

  return {
    name: spec.name,
    cols,
    rows,
    pixelWidth: cols * TILE,
    pixelHeight: rows * TILE,
    tiles,
    playerStart,
    coinSpawns,
    enemySpawns,
    checkpoints,
    goal,
  };
}

/** 指定格是否為實心（含越界判定：左右下視為實心牆/底，上方視為開放）。 */
export function isSolidCell(level: ParsedLevel, col: number, row: number): boolean {
  if (col < 0 || col >= level.cols) return true; // 左右邊界當作牆
  if (row < 0) return false; // 上方開放
  if (row >= level.rows) return false; // 下方開放（坑洞 → 掉出地圖）
  return SOLID.has(level.tiles[row][col]);
}

/** 把世界座標的矩形換算成覆蓋的格範圍。 */
export function cellRangeForRect(rect: Rect) {
  return {
    minCol: Math.floor(rect.x / TILE),
    maxCol: Math.floor((rect.x + rect.w - 1) / TILE),
    minRow: Math.floor(rect.y / TILE),
    maxRow: Math.floor((rect.y + rect.h - 1) / TILE),
  };
}

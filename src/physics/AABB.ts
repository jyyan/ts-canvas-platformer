import { TILE } from "../core/types";
import { ParsedLevel, isSolidCell } from "../levels/TileMap";

export interface Body {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
}

export interface CollisionFlags {
  onGround: boolean;
  hitCeiling: boolean;
  hitLeft: boolean;
  hitRight: boolean;
  /** 撞到下方的格列（用於問號磚頂出金幣）。 */
  ceilingCell: { col: number; row: number } | null;
}

/**
 * 將 body 依速度移動 dt 秒，並與磚塊網格做逐軸碰撞解算。
 * 先解水平、再解垂直，避免角落卡牆。直接修改 body 的位置與速度。
 */
export function moveAndCollide(
  body: Body,
  level: ParsedLevel,
  dt: number,
): CollisionFlags {
  const flags: CollisionFlags = {
    onGround: false,
    hitCeiling: false,
    hitLeft: false,
    hitRight: false,
    ceilingCell: null,
  };

  // ---- 水平 ----
  body.x += body.vx * dt;
  {
    const minRow = Math.floor(body.y / TILE);
    const maxRow = Math.floor((body.y + body.h - 1) / TILE);
    if (body.vx > 0) {
      const col = Math.floor((body.x + body.w - 1) / TILE);
      for (let row = minRow; row <= maxRow; row++) {
        if (isSolidCell(level, col, row)) {
          body.x = col * TILE - body.w;
          body.vx = 0;
          flags.hitRight = true;
          break;
        }
      }
    } else if (body.vx < 0) {
      const col = Math.floor(body.x / TILE);
      for (let row = minRow; row <= maxRow; row++) {
        if (isSolidCell(level, col, row)) {
          body.x = (col + 1) * TILE;
          body.vx = 0;
          flags.hitLeft = true;
          break;
        }
      }
    }
  }

  // ---- 垂直 ----
  body.y += body.vy * dt;
  {
    const minCol = Math.floor(body.x / TILE);
    const maxCol = Math.floor((body.x + body.w - 1) / TILE);
    if (body.vy > 0) {
      const row = Math.floor((body.y + body.h - 1) / TILE);
      for (let col = minCol; col <= maxCol; col++) {
        if (isSolidCell(level, col, row)) {
          body.y = row * TILE - body.h;
          body.vy = 0;
          flags.onGround = true;
          break;
        }
      }
    } else if (body.vy < 0) {
      const row = Math.floor(body.y / TILE);
      for (let col = minCol; col <= maxCol; col++) {
        if (isSolidCell(level, col, row)) {
          body.y = (row + 1) * TILE;
          body.vy = 0;
          flags.hitCeiling = true;
          flags.ceilingCell = { col, row };
          break;
        }
      }
    }
  }

  return flags;
}

/** 純查詢：body 正下方一點點是否為實心地面（用於敵人邊緣偵測）。 */
export function hasGroundBelow(
  level: ParsedLevel,
  x: number,
  w: number,
  bottomY: number,
): boolean {
  const row = Math.floor((bottomY + 1) / TILE);
  const leftCol = Math.floor(x / TILE);
  const rightCol = Math.floor((x + w - 1) / TILE);
  return (
    isSolidCell(level, leftCol, row) || isSolidCell(level, rightCol, row)
  );
}

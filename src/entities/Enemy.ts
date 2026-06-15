import { Body, moveAndCollide, hasGroundBelow } from "../physics/AABB";
import { ParsedLevel } from "../levels/TileMap";
import { GRAVITY, Rect, TILE } from "../core/types";

const WIDTH = 26;
const HEIGHT = 26;
const BASE_SPEED = 60;

/** 巡邏型敵人（栗寶寶）：左右走、遇牆或懸崖轉向、可被踩死。 */
export class Enemy implements Body {
  x: number;
  y: number;
  w = WIDTH;
  h = HEIGHT;
  vx: number;
  vy = 0;
  alive = true;
  /** 被踩扁後的殘留動畫計時。 */
  squashTimer = 0;

  constructor(px: number, py: number, speedMul: number) {
    this.x = px + (TILE - WIDTH) / 2;
    this.y = py + (TILE - HEIGHT);
    this.vx = -BASE_SPEED * speedMul;
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  /** 被玩家踩扁。 */
  squash() {
    this.alive = false;
    this.squashTimer = 0.3;
  }

  update(level: ParsedLevel, dt: number) {
    if (!this.alive) {
      this.squashTimer -= dt;
      return;
    }

    this.vy += GRAVITY * dt;
    if (this.vy > 1200) this.vy = 1200;

    const flags = moveAndCollide(this, level, dt);

    // 遇牆轉向
    if (flags.hitLeft) this.vx = Math.abs(this.vx);
    else if (flags.hitRight) this.vx = -Math.abs(this.vx);

    // 在地面上時，偵測前方是否為懸崖，是則轉向
    if (flags.onGround) {
      const aheadX = this.vx > 0 ? this.x + this.w + 2 : this.x - 2;
      if (!hasGroundBelow(level, aheadX, 2, this.y + this.h)) {
        this.vx = -this.vx;
      }
    }
  }
}

import { Body, moveAndCollide, CollisionFlags } from "../physics/AABB";
import { ParsedLevel } from "../levels/TileMap";
import { Input } from "../engine/Input";
import { GRAVITY, Rect, TILE } from "../core/types";

const WIDTH = 22;
const HEIGHT = 28;
const MAX_SPEED = 260;
const ACCEL = 2000;
const FRICTION = 1600;
const JUMP_VELOCITY = 790;
const MIN_JUMP_VELOCITY = 300; // 放開跳躍鍵時的最小上升速度（變高跳）
const COYOTE_TIME = 0.08; // 離開地面後仍可跳的寬限秒數
const JUMP_BUFFER = 0.1; // 提前按跳的緩衝秒數

export class Player implements Body {
  x = 0;
  y = 0;
  w = WIDTH;
  h = HEIGHT;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  onGround = false;
  alive = true;
  invincibleTimer = 0;
  private coyote = 0;
  private jumpBuffer = 0;

  spawnAt(px: number, py: number) {
    // px,py 為該格左上角；讓玩家貼齊格底站立。
    this.x = px + (TILE - WIDTH) / 2;
    this.y = py + (TILE - HEIGHT);
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.alive = true;
    this.invincibleTimer = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  get isInvincible(): boolean {
    return this.invincibleTimer > 0;
  }

  /** 受傷：進入無敵並擊退。回傳是否真的受傷（無敵時無效）。 */
  takeHit(invincibleTime: number): boolean {
    if (this.isInvincible) return false;
    this.invincibleTimer = invincibleTime;
    this.vy = -350;
    return true;
  }

  /** 踩到敵人後的小彈跳。 */
  bounce() {
    this.vy = -380;
  }

  update(input: Input, level: ParsedLevel, dt: number): CollisionFlags {
    if (this.invincibleTimer > 0) this.invincibleTimer -= dt;

    const left = input.isDown("left");
    const right = input.isDown("right");
    const dir = (right ? 1 : 0) - (left ? 1 : 0);

    // 水平加速 / 摩擦
    if (dir !== 0) {
      this.vx += dir * ACCEL * dt;
      this.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, this.vx));
      this.facing = dir > 0 ? 1 : -1;
    } else {
      const sign = Math.sign(this.vx);
      this.vx -= sign * FRICTION * dt;
      if (Math.sign(this.vx) !== sign) this.vx = 0;
    }

    // 跳躍緩衝與土狼時間
    this.jumpBuffer -= dt;
    this.coyote -= dt;
    if (input.justPressed("jump")) this.jumpBuffer = JUMP_BUFFER;
    if (this.onGround) this.coyote = COYOTE_TIME;

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = -JUMP_VELOCITY;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.onGround = false;
    }
    // 放開跳躍鍵 → 截斷上升（變高跳）
    if (!input.isDown("jump") && this.vy < -MIN_JUMP_VELOCITY) {
      this.vy = -MIN_JUMP_VELOCITY;
    }

    // 重力
    this.vy += GRAVITY * dt;
    if (this.vy > 1200) this.vy = 1200;

    const flags = moveAndCollide(this, level, dt);
    this.onGround = flags.onGround;
    return flags;
  }
}

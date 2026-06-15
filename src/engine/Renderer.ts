import { Camera } from "./Camera";
import { World } from "../levels/World";
import { Tile } from "../levels/TileMap";
import { TILE, VIEW_W, VIEW_H } from "../core/types";

/** 把整個遊戲世界畫到 canvas 上（含相機位移）。 */
export class Renderer {
  constructor(private ctx: CanvasRenderingContext2D) {}

  draw(world: World, camera: Camera, time: number) {
    const ctx = this.ctx;
    this.drawSky();
    this.drawClouds(camera);

    ctx.save();
    ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

    this.drawTiles(world, camera);
    this.drawCoins(world, time);
    this.drawCheckpoints(world);
    this.drawGoal(world);
    this.drawEnemies(world);
    this.drawPlayer(world, time);

    ctx.restore();
  }

  private drawSky() {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#5c94fc");
    g.addColorStop(1, "#9fd0ff");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  private drawClouds(camera: Camera) {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 8; i++) {
      // 視差：雲移動速度為相機的一半
      const baseX = i * 360 + 120;
      const x = ((baseX - camera.x * 0.5) % (VIEW_W + 200)) - 100;
      const y = 60 + ((i * 53) % 120);
      this.cloud(x, y);
    }
  }

  private cloud(x: number, y: number) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.arc(x + 24, y + 6, 26, 0, Math.PI * 2);
    ctx.arc(x + 52, y, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawTiles(world: World, camera: Camera) {
    const level = world.level;
    const minCol = Math.max(0, Math.floor(camera.x / TILE));
    const maxCol = Math.min(level.cols - 1, Math.ceil((camera.x + VIEW_W) / TILE));
    const minRow = Math.max(0, Math.floor(camera.y / TILE));
    const maxRow = Math.min(level.rows - 1, Math.ceil((camera.y + VIEW_H) / TILE));

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const t = level.tiles[r][c];
        if (t === Tile.Empty) continue;
        this.drawTile(t, c * TILE, r * TILE);
      }
    }
  }

  private drawTile(t: Tile, x: number, y: number) {
    const ctx = this.ctx;
    switch (t) {
      case Tile.Ground:
        ctx.fillStyle = "#8b5a2b";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#5fae3a";
        ctx.fillRect(x, y, TILE, 8);
        ctx.fillStyle = "rgba(0,0,0,0.15)";
        ctx.fillRect(x, y + TILE - 4, TILE, 4);
        break;
      case Tile.Brick:
        ctx.fillStyle = "#c0622d";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE / 2 - 1);
        ctx.strokeRect(x + 1, y + TILE / 2, TILE - 2, TILE / 2 - 1);
        break;
      case Tile.Question:
        ctx.fillStyle = "#e6b800";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#a37b00";
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 20px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", x + TILE / 2, y + TILE / 2 + 1);
        break;
      case Tile.Platform:
        ctx.fillStyle = "#3a8a3a";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#6fd06f";
        ctx.fillRect(x, y, TILE, 6);
        break;
      default:
        break;
    }
  }

  private drawCoins(world: World, time: number) {
    const ctx = this.ctx;
    for (const c of world.coins) {
      if (c.collected) continue;
      const cx = c.x + TILE / 2;
      const cy = c.y + TILE / 2;
      // 旋轉：以寬度縮放模擬硬幣轉動
      const wob = Math.abs(Math.cos(time * 4 + c.phase * Math.PI * 2));
      const rw = 5 + wob * 7;
      ctx.fillStyle = "#ffd700";
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#b8860b";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private drawCheckpoints(world: World) {
    const ctx = this.ctx;
    for (const cp of world.checkpoints) {
      const poleX = cp.x + TILE / 2;
      const topY = cp.y - TILE;
      ctx.strokeStyle = "#444";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(poleX, topY);
      ctx.lineTo(poleX, cp.y + TILE);
      ctx.stroke();
      ctx.fillStyle = cp.active ? "#2ecc40" : "#aaaaaa";
      ctx.beginPath();
      ctx.moveTo(poleX, topY);
      ctx.lineTo(poleX + 22, topY + 8);
      ctx.lineTo(poleX, topY + 16);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawGoal(world: World) {
    const ctx = this.ctx;
    const g = world.goal;
    const poleX = g.x + TILE / 2;
    const topY = g.y - TILE * 3;
    ctx.strokeStyle = "#2c3e50";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(poleX, topY);
    ctx.lineTo(poleX, g.y + TILE);
    ctx.stroke();
    ctx.fillStyle = "#ffd700";
    ctx.beginPath();
    ctx.arc(poleX, topY, 7, 0, Math.PI * 2);
    ctx.fill();
    // 旗子
    ctx.fillStyle = "#e74c3c";
    ctx.beginPath();
    ctx.moveTo(poleX, topY + 6);
    ctx.lineTo(poleX - 40, topY + 20);
    ctx.lineTo(poleX, topY + 34);
    ctx.closePath();
    ctx.fill();
  }

  private drawEnemies(world: World) {
    const ctx = this.ctx;
    for (const e of world.enemies) {
      if (!e.alive && e.squashTimer <= 0) continue;
      if (!e.alive) {
        // 被踩扁
        ctx.fillStyle = "#7a4b1e";
        ctx.fillRect(e.x, e.y + e.h - 8, e.w, 8);
        continue;
      }
      // 身體
      ctx.fillStyle = "#9b59b6";
      ctx.fillRect(e.x, e.y, e.w, e.h);
      // 腳
      ctx.fillStyle = "#5e2d70";
      ctx.fillRect(e.x + 2, e.y + e.h - 5, 8, 5);
      ctx.fillRect(e.x + e.w - 10, e.y + e.h - 5, 8, 5);
      // 眼睛
      ctx.fillStyle = "#fff";
      ctx.fillRect(e.x + 5, e.y + 6, 6, 7);
      ctx.fillRect(e.x + e.w - 11, e.y + 6, 6, 7);
      ctx.fillStyle = "#000";
      ctx.fillRect(e.x + 7, e.y + 8, 3, 4);
      ctx.fillRect(e.x + e.w - 9, e.y + 8, 3, 4);
    }
  }

  private drawPlayer(world: World, time: number) {
    const ctx = this.ctx;
    const p = world.player;
    // 無敵時閃爍
    if (p.isInvincible && Math.floor(time * 12) % 2 === 0) return;

    const x = p.x;
    const y = p.y;
    // 帽子 + 上半身（紅）
    ctx.fillStyle = "#e52521";
    ctx.fillRect(x, y, p.w, 10);
    ctx.fillRect(x + 2, y + 10, p.w - 4, 8);
    // 臉
    ctx.fillStyle = "#ffccaa";
    ctx.fillRect(x + 4, y + 8, p.w - 8, 8);
    // 吊帶褲（藍）
    ctx.fillStyle = "#2554c7";
    ctx.fillRect(x + 2, y + 16, p.w - 4, p.h - 16);
    // 鞋
    ctx.fillStyle = "#5a2d0c";
    ctx.fillRect(x, y + p.h - 4, p.w, 4);
    // 眼睛（朝向）
    ctx.fillStyle = "#000";
    const eyeX = p.facing > 0 ? x + p.w - 8 : x + 4;
    ctx.fillRect(eyeX, y + 9, 3, 4);
  }
}

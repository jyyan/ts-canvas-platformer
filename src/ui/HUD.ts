import { VIEW_W, VIEW_H } from "../core/types";

export interface HudData {
  levelName: string;
  levelIndex: number;
  levelTotal: number;
  difficultyLabel: string;
  lives: number;
  score: number;
  coins: number;
}

/** 抬頭顯示與各種全螢幕畫面。 */
export class HUD {
  /** 觸控模式：畫面提示改用搖桿/按鈕用語而非鍵盤。 */
  touchMode = false;

  constructor(private ctx: CanvasRenderingContext2D) {}

  drawHud(d: HudData) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, VIEW_W, 36);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`♥ ${d.lives}`, 16, 19);
    ctx.fillText(`分數 ${d.score}`, 90, 19);
    ctx.fillStyle = "#ffd700";
    ctx.fillText(`◉ ${d.coins}`, 230, 19);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.fillText(d.levelName, VIEW_W / 2, 19);
    ctx.textAlign = "right";
    ctx.fillText(
      `${d.difficultyLabel} · ${d.levelIndex + 1}/${d.levelTotal}`,
      VIEW_W - 16,
      19,
    );
    ctx.restore();
  }

  private overlay(alpha = 0.6) {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  private centerText(
    text: string,
    y: number,
    size: number,
    color = "#fff",
  ) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, VIEW_W / 2, y);
  }

  drawMenu(difficulties: { label: string; key: string }[], selected: number) {
    this.overlay(0.55);
    this.centerText("像素冒險", VIEW_H / 2 - 150, 64, "#ffd700");
    this.centerText("TypeScript 橫向捲軸", VIEW_H / 2 - 100, 22, "#fff");
    this.centerText("選擇困難度", VIEW_H / 2 - 40, 24, "#fff");

    const ctx = this.ctx;
    difficulties.forEach((d, i) => {
      const y = VIEW_H / 2 + 10 + i * 50;
      const on = i === selected;
      ctx.fillStyle = on ? "#ffd700" : "rgba(255,255,255,0.15)";
      ctx.fillRect(VIEW_W / 2 - 160, y - 20, 320, 40);
      this.centerText(
        `${i + 1}. ${d.label}`,
        y,
        22,
        on ? "#000" : "#fff",
      );
    });
    this.centerText(
      this.touchMode
        ? "搖桿上下選擇 · 開始鈕確認"
        : "↑↓ 或 1/2/3 選擇 · Enter 開始",
      VIEW_H - 50,
      18,
      "#ddd",
    );
  }

  drawPause() {
    this.overlay(0.5);
    this.centerText("暫停", VIEW_H / 2 - 20, 56, "#fff");
    this.centerText(
      this.touchMode ? "暫停鈕 繼續 · 重來鈕 重來本關" : "按 P 繼續 · R 重來本關",
      VIEW_H / 2 + 40,
      20,
      "#ddd",
    );
  }

  drawLevelComplete(nextName: string | null, score: number) {
    this.overlay(0.6);
    this.centerText("過關！", VIEW_H / 2 - 60, 56, "#2ecc40");
    this.centerText(`目前分數 ${score}`, VIEW_H / 2, 24, "#fff");
    const go = this.touchMode ? "開始鈕" : "Enter";
    this.centerText(
      nextName ? `${go} 前往 ${nextName}` : `${go} 繼續`,
      VIEW_H / 2 + 50,
      20,
      "#ddd",
    );
  }

  drawGameOver(score: number) {
    this.overlay(0.65);
    this.centerText("遊戲結束", VIEW_H / 2 - 40, 56, "#e74c3c");
    this.centerText(`最終分數 ${score}`, VIEW_H / 2 + 10, 24, "#fff");
    this.centerText(
      this.touchMode ? "開始鈕 回到主選單" : "Enter 回到主選單",
      VIEW_H / 2 + 60,
      20,
      "#ddd",
    );
  }

  drawGameWon(score: number) {
    this.overlay(0.7);
    this.centerText("🎉 全破！恭喜通關 🎉", VIEW_H / 2 - 50, 44, "#ffd700");
    this.centerText(`最終分數 ${score}`, VIEW_H / 2 + 10, 26, "#fff");
    this.centerText(
      this.touchMode ? "開始鈕 回到主選單" : "Enter 回到主選單",
      VIEW_H / 2 + 60,
      20,
      "#ddd",
    );
  }
}

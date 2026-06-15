import { Game } from "./engine/Game";
import { TouchControls } from "./ui/TouchControls";
import { VIEW_W, VIEW_H } from "./core/types";

const canvas = document.getElementById("game") as HTMLCanvasElement;
if (!canvas) throw new Error("找不到 #game canvas");

const stage = document.getElementById("stage");

// 確保鍵盤焦點落在遊戲內容上：載入時聚焦，並在任何點擊/觸控時奪回焦點。
// （修正 Firefox 行動裝置模式 / iframe 內嵌時，鍵盤事件未送達內容的問題）
function reclaimFocus() {
  try {
    window.focus();
    stage?.focus({ preventScroll: true });
  } catch {
    /* 忽略 */
  }
}
window.addEventListener("pointerdown", reclaimFocus, { capture: true });
window.addEventListener("load", reclaimFocus);

// ---- 禁止行動裝置縮放（連點/雙擊放大、雙指 pinch）----
// 即使有 user-scalable=no 與 touch-action:none，部分瀏覽器(尤其 iOS Safari)
// 仍會雙擊放大；連續點跳躍鈕就會觸發。這裡在事件層級補上防護。
let lastTouchEnd = 0;
document.addEventListener(
  "touchend",
  (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) e.preventDefault(); // 擋掉雙擊縮放
    lastTouchEnd = now;
  },
  { passive: false },
);
document.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length > 1) e.preventDefault(); // 擋掉雙指 pinch
  },
  { passive: false },
);
// iOS Safari 的縮放手勢（非標準事件）
document.addEventListener("gesturestart", (e) => e.preventDefault());

const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("無法取得 2D context");
ctx.imageSmoothingEnabled = false;

// ---- 等比縮放畫布以填滿視窗（保持 5:3 比例、置中 letterbox）----
function fitCanvas() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min(vw / VIEW_W, vh / VIEW_H);
  canvas.style.width = `${Math.round(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.round(VIEW_H * scale)}px`;
}
fitCanvas();
window.addEventListener("resize", fitCanvas);
window.addEventListener("orientationchange", () => setTimeout(fitCanvas, 100));
document.addEventListener("fullscreenchange", fitCanvas);

// ---- 啟動遊戲 ----
const game = new Game(ctx);
game.start();

// 測試用：DEV 模式暴露遊戲實例（正式打包會移除）
if (import.meta.env.DEV) {
  (window as unknown as { __game: Game }).__game = game;
}

// ---- 觸控裝置：顯示並掛上虛擬搖桿/按鈕 ----
const hasTouch =
  window.matchMedia("(pointer: coarse)").matches ||
  "ontouchstart" in window ||
  navigator.maxTouchPoints > 0;

if (hasTouch) {
  document.body.classList.add("has-touch");
  game.setTouchMode(true); // 畫面提示改用觸控用語
  const root = document.getElementById("touch-controls");
  if (root) new TouchControls(game.controller, root, () => game.isInGame);

  // 依遊戲狀態切換按鈕外觀（遊玩中顯示跳/暫停/重來，選單顯示開始）
  const syncControls = () => {
    document.body.classList.toggle("in-game", game.isInGame);
    requestAnimationFrame(syncControls);
  };
  requestAnimationFrame(syncControls);
}

// ---- 全螢幕按鈕（並嘗試鎖定為橫向）----
const fsBtn = document.getElementById("fullscreen-btn");
fsBtn?.addEventListener("pointerup", async () => {
  try {
    if (!document.fullscreenElement) {
      await (stage ?? document.documentElement).requestFullscreen();
      // 盡力鎖定橫向（部分瀏覽器不支援，忽略錯誤）
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      try {
        await orientation.lock?.("landscape");
      } catch {
        /* 不支援就略過 */
      }
    } else {
      await document.exitFullscreen();
    }
  } catch {
    /* 忽略全螢幕失敗 */
  }
  setTimeout(() => {
    fitCanvas();
    reclaimFocus();
  }, 100);
});

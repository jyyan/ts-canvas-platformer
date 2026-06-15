// 手機版驗證：用 Playwright 以橫向手機視窗 + 觸控載入遊戲，
// 檢查虛擬控制存在、無執行期錯誤，並用觸控搖桿實際操作後截圖。
import { chromium } from "playwright";

const base = process.env.URL || "http://localhost:5181/";
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 812, height: 375 }, // 橫向手機
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});
const page = await context.newPage();

const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

let fail = 0;
const check = (cond, msg) => {
  console.log(`  ${cond ? "✓" : "✗"} ${msg}`);
  if (!cond) fail++;
};

await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.screenshot({ path: "test/shot-1-menu.png" });

const joystick = await page.$(".joystick");
const primary = await page.$(".btn-primary");
const hasTouchClass = await page.evaluate(() =>
  document.body.classList.contains("has-touch"),
);
const canvasBox = await page.$eval("#game", (el) => {
  const r = el.getBoundingClientRect();
  return { w: Math.round(r.width), h: Math.round(r.height) };
});

// 讀取目前狀態：主按鈕文字、是否 in-game、暫停鈕是否可見
const snapshot = () =>
  page.evaluate(() => {
    const btn = document.querySelector(".btn-primary");
    const label = btn
      ? getComputedStyle(btn, "::after").content.replace(/"/g, "")
      : "";
    const pauseEl = document.querySelector(".btn-pause");
    const pauseVisible = pauseEl
      ? getComputedStyle(pauseEl).display !== "none"
      : false;
    return {
      label,
      inGame: document.body.classList.contains("in-game"),
      pauseVisible,
    };
  });

const touchMode = await page.evaluate(() => window.__game.debug.touchMode);

check(!!joystick, "虛擬搖桿存在");
check(!!primary, "主按鈕存在");
check(hasTouchClass, "body 有 has-touch（顯示觸控層）");
check(touchMode === true, "觸控模式已啟用（畫面提示改觸控用語）");
check(
  Math.abs(canvasBox.w / canvasBox.h - 960 / 576) < 0.02,
  `畫布維持 5:3 比例並填滿 (${canvasBox.w}x${canvasBox.h})`,
);

// 選單狀態：主按鈕應為「開始」、非 in-game、暫停鈕隱藏
const menuState = await snapshot();
check(menuState.label === "開始", `選單時主按鈕顯示「開始」(實際:${menuState.label})`);
check(!menuState.inGame, "選單時 body 非 in-game");
check(!menuState.pauseVisible, "選單時暫停鈕隱藏");

// 用主按鈕（開始）進入遊戲
const sb = await primary.boundingBox();
await page.mouse.click(sb.x + sb.width / 2, sb.y + sb.height / 2);
await page.waitForTimeout(400);
await page.screenshot({ path: "test/shot-2-start.png" });

// 遊玩狀態：主按鈕應變「跳」、in-game、暫停鈕顯示
const playState = await snapshot();
check(playState.label === "跳", `遊玩時主按鈕顯示「跳」(實際:${playState.label})`);
check(playState.inGame, "遊玩時 body 為 in-game");
check(playState.pauseVisible, "遊玩時暫停鈕顯示");

// 按住搖桿向右 1.5 秒
const jb = await joystick.boundingBox();
const cx = jb.x + jb.width / 2;
const cy = jb.y + jb.height / 2;
await page.mouse.move(cx, cy);
await page.mouse.down();
await page.mouse.move(cx + 55, cy, { steps: 4 });
await page.waitForTimeout(1500);
await page.screenshot({ path: "test/shot-3-moveright.png" });
await page.mouse.up();

// 按一下主按鈕（此時為「跳」）
const jpb = await primary.boundingBox();
await page.mouse.move(jpb.x + jpb.width / 2, jpb.y + jpb.height / 2);
await page.mouse.down();
await page.waitForTimeout(120);
await page.screenshot({ path: "test/shot-4-jump.png" });
await page.mouse.up();

check(errors.length === 0, `無執行期錯誤${errors.length ? ": " + errors.join(" | ") : ""}`);

await browser.close();
console.log(fail === 0 ? "\n手機版驗證通過 ✅" : `\n有 ${fail} 項失敗 ❌`);
process.exit(fail === 0 ? 0 : 1);

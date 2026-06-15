// 擷取 README 用的遊戲截圖。
// 用法：URL=http://localhost:PORT/ node test/capture-shots.mjs
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.env.URL || "http://localhost:5187/";
const outDir = "docs/screenshots";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();

// ---- 桌機：乾淨的遊戲畫面（截 canvas 本身）----
{
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 620 } });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(600);

  // 選單
  await page.locator("#game").screenshot({ path: `${outDir}/menu.png` });

  // 進入遊戲並前進一段，呈現金幣/敵人/問號磚
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(900);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowRight");
  await page.keyboard.press("Space");
  await page.waitForTimeout(250);
  await page.keyboard.up("ArrowRight");
  await page.locator("#game").screenshot({ path: `${outDir}/gameplay.png` });
  await ctx.close();
}

// ---- 手機：橫向 + 觸控控制（截整頁，呈現搖桿與按鈕）----
{
  const ctx = await browser.newContext({
    viewport: { width: 812, height: 375 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(600);

  // 進入遊戲：點主按鈕(開始)，再用搖桿前進一點
  const primary = await page.$(".btn-primary");
  const pb = await primary.boundingBox();
  await page.mouse.click(pb.x + pb.width / 2, pb.y + pb.height / 2);
  await page.waitForTimeout(300);
  const joy = await page.$(".joystick");
  const jb = await joy.boundingBox();
  await page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2);
  await page.mouse.down();
  await page.mouse.move(jb.x + jb.width / 2 + 50, jb.y + jb.height / 2, { steps: 3 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${outDir}/mobile.png` });
  await page.mouse.up();
  await ctx.close();
}

await browser.close();
console.log("截圖完成 → " + outDir);

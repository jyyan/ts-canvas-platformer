// 鍵盤輸入診斷：在不同瀏覽器 / 觸控設定下，驗證鍵盤是否能驅動遊戲，
// 並特別測試「先操作觸控控制後，鍵盤是否仍有效」。
// 用法：URL=http://localhost:PORT/ node test/keyboard-check.mjs
import { chromium, firefox } from "playwright";

const base = process.env.URL || "http://localhost:5183/";
let fail = 0;
const check = (cond, msg) => {
  console.log(`    ${cond ? "✓" : "✗"} ${msg}`);
  if (!cond) fail++;
};

const dbg = (page) => page.evaluate(() => window.__game.debug);

async function run(engine, name, contextOpts) {
  console.log(`\n[${name}]`);
  const browser = await engine.launch();
  const ctx = await browser.newContext(contextOpts);
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(400);

  // 1) 純鍵盤：Enter 開始遊戲
  const s0 = await dbg(page);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  const s1 = await dbg(page);
  check(s0.state === "menu" && s1.state === "playing", "Enter 從選單開始遊戲");

  // 2) 純鍵盤：方向鍵右移動
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(700);
  await page.keyboard.up("ArrowRight");
  const s2 = await dbg(page);
  check(s2.playerX > s1.playerX + 20, `→ 鍵盤右移有效 (Δx=${s2.playerX - s1.playerX})`);

  // 3) 操作觸控控制後，鍵盤是否仍有效（重現「觸控後鍵盤失效」假設）
  if (contextOpts.hasTouch) {
    const joy = await page.$(".joystick");
    if (joy) {
      const b = await joy.boundingBox();
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 50, cy, { steps: 3 });
      await page.waitForTimeout(300);
      await page.mouse.up();
    }
    const before = (await dbg(page)).playerX;
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(700);
    await page.keyboard.up("ArrowRight");
    const after = (await dbg(page)).playerX;
    check(after > before + 20, `觸控操作後鍵盤仍有效 (Δx=${after - before})`);
  }

  await browser.close();
}

await run(chromium, "Chromium 桌機(無觸控)", {});
await run(chromium, "Chromium 手機(觸控)", {
  viewport: { width: 812, height: 375 },
  hasTouch: true,
  isMobile: true,
});
await run(firefox, "Firefox 桌機(無觸控)", {});
await run(firefox, "Firefox 觸控模擬", {
  viewport: { width: 812, height: 375 },
  hasTouch: true,
});

console.log(fail === 0 ? "\n鍵盤診斷全部通過 ✅" : `\n有 ${fail} 項失敗 ❌`);
process.exit(fail === 0 ? 0 : 1);

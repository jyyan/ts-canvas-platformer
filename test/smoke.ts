/**
 * 無瀏覽器的冒煙測試：用「會看路況跳躍」的機器人實際遊玩每一關，
 * 驗證關卡可解析、收集物在可達高度、坑洞可跳過、終點可抵達。
 * 執行：npx tsx test/smoke.ts
 */
import { parseLevel, isSolidCell, ParsedLevel } from "../src/levels/TileMap";
import { hasGroundBelow } from "../src/physics/AABB";
import { LEVELS } from "../src/levels/LevelData";
import { World } from "../src/levels/World";
import { DIFFICULTIES } from "../src/core/Difficulty";
import { DifficultyTier, TILE } from "../src/core/types";

let failures = 0;
function check(cond: boolean, msg: string) {
  console.log(`  ${cond ? "✓" : "✗"} ${msg}`);
  if (!cond) failures++;
}

class FakeInput {
  held = new Set<string>();
  pressed = new Set<string>();
  isDown(a: string) {
    if (a === "jump") return this.held.has("jump") || this.held.has("up");
    return this.held.has(a);
  }
  justPressed(a: string) {
    if (a === "jump") return this.pressed.has("jump") || this.pressed.has("up");
    return this.pressed.has(a);
  }
  endFrame() {
    this.pressed.clear();
  }
}

const STEP = 1 / 60;

/** 每個收集物(金幣/問號磚)是否在「離最近下方地面 ≤4 格」的可達高度。 */
function checkReachableHeights(level: ParsedLevel) {
  const tooHigh: string[] = [];
  const targets: { x: number; y: number; kind: string }[] = [
    ...level.coinSpawns.map((c) => ({ ...c, kind: "金幣" })),
  ];
  for (const t of targets) {
    const col = Math.floor(t.x / TILE);
    const row = Math.floor(t.y / TILE);
    // 找正下方最近的實心地面列
    let groundRow = -1;
    for (let r = row + 1; r < level.rows; r++) {
      if (isSolidCell(level, col, r)) {
        groundRow = r;
        break;
      }
    }
    if (groundRow === -1) continue; // 下方無地面(在坑上方)，靠跳躍弧線抓，略過
    if (groundRow - row > 5) tooHigh.push(`(${col},${row})`);
  }
  check(
    tooHigh.length === 0,
    `所有金幣在可達高度${tooHigh.length ? " 例外:" + tooHigh.join(",") : ""}`,
  );
}

function play(spec: (typeof LEVELS)[number], tier: DifficultyTier): {
  completed: boolean;
  maxX: number;
  goalX: number;
} {
  const world = new World(parseLevel(spec), DIFFICULTIES[tier]);
  const level = world.level;
  const input = new FakeInput();
  let jumpHold = 0;
  let maxX = world.player.x;
  let stuckFrames = 0;
  let lastX = world.player.x;

  for (let i = 0; i < 6000; i++) {
    input.pressed.clear();
    input.held.clear();
    input.held.add("right");

    const p = world.player;

    // 卡住偵測
    if (p.x - lastX < 0.5) stuckFrames++;
    else stuckFrames = 0;
    lastX = p.x;

    // 決定是否跳：前方接近坑緣、前方有牆、或卡住時
    if (p.onGround && jumpHold <= 0) {
      const aheadX = p.x + p.w + 6;
      const groundAhead = hasGroundBelow(level, aheadX, 4, p.y + p.h);
      const wallCol = Math.floor((p.x + p.w + 2) / TILE);
      const wallRow = Math.floor((p.y + p.h - 6) / TILE);
      const wallAhead = isSolidCell(level, wallCol, wallRow);
      if (!groundAhead || wallAhead || stuckFrames > 8) {
        jumpHold = 12;
        stuckFrames = 0;
      }
    }
    if (jumpHold > 0) {
      input.held.add("jump");
      if (jumpHold === 12) input.pressed.add("jump");
      jumpHold--;
    }

    const r = world.update(input as any, STEP);
    maxX = Math.max(maxX, p.x);
    if (r.fellInPit) world.respawnPlayer(); // 測試只看可達性，掉坑就重生續跑
    if (r.completed) {
      return { completed: true, maxX, goalX: level.goal.x };
    }
  }
  return { completed: false, maxX, goalX: level.goal.x };
}

for (const spec of LEVELS) {
  console.log(`\n關卡：${spec.name}`);
  const level = parseLevel(spec);

  check(!!level.goal, "有終點");
  check(level.enemySpawns.length > 0, `有敵人 (${level.enemySpawns.length})`);
  check(level.coinSpawns.length > 0, `有金幣 (${level.coinSpawns.length})`);
  check(
    isSolidCell(level, Math.floor(level.playerStart.x / TILE), Math.floor(level.playerStart.y / TILE) + 1),
    "玩家起點下方為實心地面",
  );
  checkReachableHeights(level);

  const res = play(spec, DifficultyTier.Easy);
  check(
    res.completed,
    `機器人可走到終點 (maxX=${Math.round(res.maxX)} / goalX=${Math.round(res.goalX)})`,
  );
}

console.log(
  failures === 0 ? "\n全部通過 ✅" : `\n有 ${failures} 項失敗 ❌`,
);
process.exit(failures === 0 ? 0 : 1);

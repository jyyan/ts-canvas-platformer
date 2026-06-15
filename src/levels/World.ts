import { ParsedLevel, Tile } from "./TileMap";
import { Player } from "../entities/Player";
import { Enemy } from "../entities/Enemy";
import { Coin, Checkpoint, Goal } from "../entities/Pickups";
import { DifficultyConfig } from "../core/Difficulty";
import { Input } from "../engine/Input";
import { rectsOverlap, Vec2 } from "../core/types";

export interface LevelUpdateResult {
  completed: boolean;
  fellInPit: boolean;
  lostLifeFromHit: boolean;
  scoreGained: number;
  coinsGained: number;
}

const COIN_SCORE = 100;
const STOMP_SCORE = 200;

/** 單一關卡的執行期世界：玩家、敵人、金幣、檢查點、終點與規則。 */
export class World {
  player = new Player();
  enemies: Enemy[] = [];
  coins: Coin[] = [];
  checkpoints: Checkpoint[] = [];
  goal: Goal;
  private respawn: Vec2;

  constructor(
    public level: ParsedLevel,
    private difficulty: DifficultyConfig,
  ) {
    this.respawn = { ...level.playerStart };
    this.player.spawnAt(level.playerStart.x, level.playerStart.y);

    // 依難度的保留比例篩選敵人（穩定：每 5 個保留 round(keep*5) 個）。
    const keepPer5 = Math.round(difficulty.enemyKeepRatio * 5);
    level.enemySpawns.forEach((s, i) => {
      if (i % 5 < keepPer5) {
        this.enemies.push(new Enemy(s.x, s.y, difficulty.enemySpeedMul));
      }
    });

    this.coins = level.coinSpawns.map(
      (c, i) => new Coin(c.x, c.y, (i % 8) / 8),
    );
    this.checkpoints = level.checkpoints.map((c) => new Checkpoint(c.x, c.y));
    this.goal = new Goal(level.goal.x, level.goal.y);
  }

  /** 死亡後把玩家放回復活點（檢查點或起點）。 */
  respawnPlayer() {
    this.player.spawnAt(this.respawn.x, this.respawn.y);
  }

  update(input: Input, dt: number): LevelUpdateResult {
    const result: LevelUpdateResult = {
      completed: false,
      fellInPit: false,
      lostLifeFromHit: false,
      scoreGained: 0,
      coinsGained: 0,
    };

    const flags = this.player.update(input, this.level, dt);

    // 從下方頂到問號磚 → 變成普通磚並掉出一枚金幣（直接計分）。
    if (flags.ceilingCell) {
      const { col, row } = flags.ceilingCell;
      if (this.level.tiles[row]?.[col] === Tile.Question) {
        this.level.tiles[row][col] = Tile.Brick;
        result.scoreGained += COIN_SCORE;
        result.coinsGained += 1;
      }
    }

    // 敵人更新
    for (const e of this.enemies) e.update(this.level, dt);

    // 玩家 vs 敵人
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (!rectsOverlap(this.player.rect, e.rect)) continue;

      const playerFeet = this.player.y + this.player.h;
      const stomping = this.player.vy > 0 && playerFeet - e.y < 18;
      if (stomping) {
        e.squash();
        this.player.bounce();
        result.scoreGained += STOMP_SCORE;
      } else if (this.player.takeHit(this.difficulty.invincibleTime)) {
        result.lostLifeFromHit = true;
      }
    }

    // 金幣
    for (const c of this.coins) {
      if (c.collected) continue;
      if (rectsOverlap(this.player.rect, c.rect)) {
        c.collected = true;
        result.scoreGained += COIN_SCORE;
        result.coinsGained += 1;
      }
    }

    // 檢查點
    if (this.difficulty.checkpointsEnabled) {
      for (const cp of this.checkpoints) {
        if (!cp.active && rectsOverlap(this.player.rect, cp.rect)) {
          cp.active = true;
          this.respawn = cp.spawn;
        }
      }
    }

    // 終點
    if (rectsOverlap(this.player.rect, this.goal.rect)) {
      result.completed = true;
    }

    // 掉出地圖 = 死亡
    if (this.player.y > this.level.pixelHeight + 80) {
      result.fellInPit = true;
    }

    return result;
  }
}

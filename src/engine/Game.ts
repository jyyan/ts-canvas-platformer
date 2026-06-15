import { Input } from "./Input";
import { Camera } from "./Camera";
import { Renderer } from "./Renderer";
import { HUD } from "../ui/HUD";
import { World } from "../levels/World";
import { parseLevel } from "../levels/TileMap";
import { LEVELS } from "../levels/LevelData";
import {
  DIFFICULTIES,
  TIER_ORDER,
  DifficultyConfig,
} from "../core/Difficulty";
import {
  GameStateName,
  DifficultyTier,
  VIEW_W,
  VIEW_H,
} from "../core/types";

const STEP = 1 / 60;
const MAX_STEPS = 5;

export class Game {
  private input = new Input();
  private renderer: Renderer;
  private hud: HUD;

  private state = GameStateName.Menu;
  private menuSelection = 1; // 預設「普通」

  private difficulty: DifficultyConfig = DIFFICULTIES[DifficultyTier.Normal];
  private lives = 3;
  private score = 0;
  private coins = 0;
  private coinBank = 0; // 累積到加命門檻用

  private levelIndex = 0;
  private world!: World;
  private camera!: Camera;

  private accumulator = 0;
  private gameTime = 0;
  private lastTs = 0;

  constructor(private ctx: CanvasRenderingContext2D) {
    this.renderer = new Renderer(ctx);
    this.hud = new HUD(ctx);
  }

  /** 對外暴露輸入控制器，供虛擬搖桿/按鈕驅動。 */
  get controller(): Input {
    return this.input;
  }

  /** 設定觸控模式：畫面提示文字改用搖桿/按鈕用語。 */
  setTouchMode(touch: boolean) {
    this.hud.touchMode = touch;
  }

  /** 是否正在實際遊玩（遊玩中或暫停）；供觸控介面切換顯示哪些按鈕。 */
  get isInGame(): boolean {
    return (
      this.state === GameStateName.Playing ||
      this.state === GameStateName.Paused
    );
  }

  /** 測試用偵錯資訊（僅 DEV 暴露到 window）。 */
  get debug() {
    return {
      state: this.state as string,
      playerX: this.world ? Math.round(this.world.player.x) : 0,
      touchMode: this.hud.touchMode,
    };
  }

  start() {
    this.lastTs = performance.now();
    requestAnimationFrame(this.frame);
  }

  private frame = (ts: number) => {
    let dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (dt > 0.1) dt = 0.1; // 切到背景後避免大跳
    this.gameTime += dt;

    this.handleFrameInput();

    if (this.state === GameStateName.Playing) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= STEP && steps < MAX_STEPS) {
        this.stepWorld(STEP);
        this.accumulator -= STEP;
        steps++;
        if (this.state !== GameStateName.Playing) break;
      }
    }

    this.render();
    this.input.endFrame();
    requestAnimationFrame(this.frame);
  };

  /** 每 frame 一次的狀態切換輸入（避免在固定步進內重複觸發）。 */
  private handleFrameInput() {
    const input = this.input;
    switch (this.state) {
      case GameStateName.Menu:
        if (input.justPressed("up"))
          this.menuSelection = (this.menuSelection + 2) % 3;
        if (input.justPressed("down"))
          this.menuSelection = (this.menuSelection + 1) % 3;
        if (input.justPressed("1")) this.menuSelection = 0;
        if (input.justPressed("2")) this.menuSelection = 1;
        if (input.justPressed("3")) this.menuSelection = 2;
        if (input.justPressed("enter")) this.startRun(TIER_ORDER[this.menuSelection]);
        break;

      case GameStateName.Playing:
        if (input.justPressed("pause")) this.state = GameStateName.Paused;
        if (input.justPressed("reset")) this.loadLevel(this.levelIndex);
        break;

      case GameStateName.Paused:
        if (input.justPressed("pause")) this.state = GameStateName.Playing;
        if (input.justPressed("reset")) {
          this.loadLevel(this.levelIndex);
          this.state = GameStateName.Playing;
        }
        break;

      case GameStateName.LevelComplete:
        if (input.justPressed("enter")) this.advanceLevel();
        break;

      case GameStateName.GameOver:
      case GameStateName.GameWon:
        if (input.justPressed("enter")) this.state = GameStateName.Menu;
        break;
    }
  }

  private startRun(tier: DifficultyTier) {
    this.difficulty = DIFFICULTIES[tier];
    this.lives = this.difficulty.startLives;
    this.score = 0;
    this.coins = 0;
    this.coinBank = 0;
    this.levelIndex = 0;
    this.loadLevel(0);
    this.state = GameStateName.Playing;
  }

  private loadLevel(index: number) {
    const parsed = parseLevel(LEVELS[index]);
    this.world = new World(parsed, this.difficulty);
    this.camera = new Camera(parsed.pixelWidth, parsed.pixelHeight);
    this.accumulator = 0;
  }

  private advanceLevel() {
    if (this.levelIndex + 1 >= LEVELS.length) {
      this.state = GameStateName.GameWon;
      return;
    }
    this.levelIndex++;
    this.loadLevel(this.levelIndex);
    this.state = GameStateName.Playing;
  }

  private stepWorld(dt: number) {
    const result = this.world.update(this.input, dt);

    this.score += result.scoreGained;
    if (result.coinsGained > 0) {
      this.coins += result.coinsGained;
      this.addCoinsTowardLife(result.coinsGained);
    }

    if (result.completed) {
      this.state = GameStateName.LevelComplete;
      return;
    }

    if (result.lostLifeFromHit) {
      this.loseLife(false);
      return;
    }
    if (result.fellInPit) {
      this.loseLife(true);
      return;
    }

    const p = this.world.player;
    this.camera.follow(p.x + p.w / 2, p.y + p.h / 2);
  }

  private addCoinsTowardLife(n: number) {
    const threshold = this.difficulty.coinsForExtraLife;
    if (threshold <= 0) return;
    this.coinBank += n;
    while (this.coinBank >= threshold) {
      this.coinBank -= threshold;
      this.lives++;
    }
  }

  private loseLife(fromPit: boolean) {
    this.lives--;
    if (this.lives <= 0) {
      this.state = GameStateName.GameOver;
      return;
    }
    if (fromPit) {
      this.world.respawnPlayer();
    }
    // 側面受傷已在 World 內做擊退與無敵，不需移動位置。
  }

  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    if (this.state === GameStateName.Menu) {
      // 選單背景用第一關靜態畫面
      if (!this.world) this.loadLevel(0);
      this.camera.follow(0, VIEW_H);
      this.renderer.draw(this.world, this.camera, this.gameTime);
      this.hud.drawMenu(
        TIER_ORDER.map((t) => ({
          label: DIFFICULTIES[t].label,
          key: t,
        })),
        this.menuSelection,
      );
      return;
    }

    this.renderer.draw(this.world, this.camera, this.gameTime);
    this.hud.drawHud({
      levelName: this.world.level.name,
      levelIndex: this.levelIndex,
      levelTotal: LEVELS.length,
      difficultyLabel: this.difficulty.label,
      lives: this.lives,
      score: this.score,
      coins: this.coins,
    });

    switch (this.state) {
      case GameStateName.Paused:
        this.hud.drawPause();
        break;
      case GameStateName.LevelComplete: {
        const next =
          this.levelIndex + 1 < LEVELS.length
            ? LEVELS[this.levelIndex + 1].name
            : null;
        this.hud.drawLevelComplete(next, this.score);
        break;
      }
      case GameStateName.GameOver:
        this.hud.drawGameOver(this.score);
        break;
      case GameStateName.GameWon:
        this.hud.drawGameWon(this.score);
        break;
    }
  }
}

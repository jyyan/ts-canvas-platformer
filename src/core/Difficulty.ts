import { DifficultyTier } from "./types";

export interface DifficultyConfig {
  tier: DifficultyTier;
  label: string;
  /** 起始生命數。 */
  startLives: number;
  /** 受傷後無敵秒數。 */
  invincibleTime: number;
  /** 敵人移動速度倍率。 */
  enemySpeedMul: number;
  /**
   * 敵人保留比例：1 = 全部，0.6 = 大約保留 6 成（其餘略過）。
   * 以敵人索引取模的方式做穩定的篩選。
   */
  enemyKeepRatio: number;
  /** 死亡後是否可從檢查點復活（false = 整關重來）。 */
  checkpointsEnabled: boolean;
  /** 收集多少金幣加一條命；0 表示不加命。 */
  coinsForExtraLife: number;
}

export const DIFFICULTIES: Record<DifficultyTier, DifficultyConfig> = {
  [DifficultyTier.Easy]: {
    tier: DifficultyTier.Easy,
    label: "簡單",
    startLives: 5,
    invincibleTime: 2.5,
    enemySpeedMul: 0.7,
    enemyKeepRatio: 0.6,
    checkpointsEnabled: true,
    coinsForExtraLife: 50,
  },
  [DifficultyTier.Normal]: {
    tier: DifficultyTier.Normal,
    label: "普通",
    startLives: 3,
    invincibleTime: 1.5,
    enemySpeedMul: 1.0,
    enemyKeepRatio: 1.0,
    checkpointsEnabled: true,
    coinsForExtraLife: 100,
  },
  [DifficultyTier.Hard]: {
    tier: DifficultyTier.Hard,
    label: "困難",
    startLives: 1,
    invincibleTime: 0.8,
    enemySpeedMul: 1.4,
    enemyKeepRatio: 1.0,
    checkpointsEnabled: false,
    coinsForExtraLife: 0,
  },
};

export const TIER_ORDER: DifficultyTier[] = [
  DifficultyTier.Easy,
  DifficultyTier.Normal,
  DifficultyTier.Hard,
];

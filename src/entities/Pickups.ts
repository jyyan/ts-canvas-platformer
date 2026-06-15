import { Rect, TILE } from "../core/types";

/** 金幣：可收集。 */
export class Coin {
  collected = false;
  /** 旋轉動畫相位。 */
  phase: number;
  constructor(
    public x: number,
    public y: number,
    phase: number,
  ) {
    this.phase = phase;
  }
  get rect(): Rect {
    return { x: this.x + 8, y: this.y + 4, w: TILE - 16, h: TILE - 8 };
  }
}

/** 檢查點：通過後成為復活點。 */
export class Checkpoint {
  active = false;
  constructor(
    public x: number,
    public y: number,
  ) {}
  get rect(): Rect {
    return { x: this.x, y: this.y - TILE, w: TILE, h: TILE * 2 };
  }
  /** 復活時玩家要站的格座標。 */
  get spawn(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }
}

/** 終點旗：碰到即過關。 */
export class Goal {
  constructor(
    public x: number,
    public y: number,
  ) {}
  get rect(): Rect {
    // 旗杆判定整列高一點，方便從平台上碰到。
    return { x: this.x, y: this.y - TILE * 3, w: TILE, h: TILE * 5 };
  }
}

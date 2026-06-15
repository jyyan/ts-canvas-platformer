import { VIEW_W, VIEW_H } from "../core/types";

/** 橫向捲軸鏡頭：跟隨目標、夾在關卡邊界內。 */
export class Camera {
  x = 0;
  y = 0;

  constructor(
    private levelWidth: number,
    private levelHeight: number,
  ) {}

  /** 讓鏡頭中心對齊目標（通常是玩家），並夾在地圖範圍。 */
  follow(targetX: number, targetY: number) {
    this.x = targetX - VIEW_W / 2;
    this.y = targetY - VIEW_H / 2;
    this.clamp();
  }

  private clamp() {
    const maxX = Math.max(0, this.levelWidth - VIEW_W);
    const maxY = Math.max(0, this.levelHeight - VIEW_H);
    this.x = Math.min(Math.max(0, this.x), maxX);
    this.y = Math.min(Math.max(0, this.y), maxY);
  }
}

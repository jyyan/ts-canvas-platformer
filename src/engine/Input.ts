/** 鍵盤輸入：追蹤目前按住的鍵，並提供「剛按下」的邊緣偵測。 */
export class Input {
  private down = new Set<string>();
  private pressedThisFrame = new Set<string>();

  constructor() {
    window.addEventListener("keydown", (e) => {
      const k = this.normalize(e.key);
      if (k) {
        if (!this.down.has(k)) this.pressedThisFrame.add(k);
        this.down.add(k);
        // 避免空白鍵/方向鍵捲動頁面
        if (["left", "right", "up", "down", "jump", "enter"].includes(k)) {
          e.preventDefault();
        }
      }
    });
    window.addEventListener("keyup", (e) => {
      const k = this.normalize(e.key);
      if (k) this.down.delete(k);
    });
    window.addEventListener("blur", () => this.down.clear());
  }

  private normalize(key: string): string | null {
    switch (key) {
      case "ArrowLeft":
      case "a":
      case "A":
        return "left";
      case "ArrowRight":
      case "d":
      case "D":
        return "right";
      case "ArrowUp":
      case "w":
      case "W":
        return "up";
      case "ArrowDown":
      case "s":
      case "S":
        return "down";
      case " ":
        return "jump";
      case "Enter":
        return "enter";
      case "p":
      case "P":
        return "pause";
      case "r":
      case "R":
        return "reset";
      case "1":
        return "1";
      case "2":
        return "2";
      case "3":
        return "3";
      default:
        return null;
    }
  }

  /** 是否正按住。jump 同時接受空白與上方向鍵。 */
  isDown(action: string): boolean {
    if (action === "jump") return this.down.has("jump") || this.down.has("up");
    return this.down.has(action);
  }

  /** 此 frame 是否剛按下（邊緣觸發）。 */
  justPressed(action: string): boolean {
    if (action === "jump") {
      return this.pressedThisFrame.has("jump") || this.pressedThisFrame.has("up");
    }
    return this.pressedThisFrame.has(action);
  }

  /**
   * 給虛擬控制器（觸控搖桿/按鈕）用：以程式設定某動作的按住狀態，
   * 與鍵盤共用同一套狀態，因此 isDown / justPressed 行為一致。
   */
  setAction(action: string, isDown: boolean) {
    if (isDown) {
      if (!this.down.has(action)) this.pressedThisFrame.add(action);
      this.down.add(action);
    } else {
      this.down.delete(action);
    }
  }

  /** 每 frame 結束時呼叫，清掉邊緣狀態。 */
  endFrame() {
    this.pressedThisFrame.clear();
  }
}

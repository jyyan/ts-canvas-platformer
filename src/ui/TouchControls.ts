import { Input } from "../engine/Input";

/**
 * 觸控控制：
 *   - 左側類比搖桿：左右移動 + 上推(跳/選單上) + 下推(選單下)。
 *   - 右下「主按鈕」：同一顆鈕依遊戲狀態切換 —
 *       遊玩中 = 紅色「跳」(按住可跳更高)；選單/結算畫面 = 綠色「開始」(確認，點一下)。
 *   - 右上暫停、重來小鈕（僅遊玩中由 CSS 顯示）。
 * 全部透過 Input.setAction 驅動，與鍵盤共用同一套狀態。
 */
export class TouchControls {
  private deadzone = 0.32;

  constructor(
    private input: Input,
    root: HTMLElement,
    private isInGame: () => boolean,
  ) {
    this.buildJoystick(root);
    this.buildPrimary(root);
    this.buildButton(root, "btn-pause", "⏸", "pause");
    this.buildButton(root, "btn-reset", "⟳", "reset");
  }

  // ---- 類比搖桿 ----
  private buildJoystick(root: HTMLElement) {
    const base = document.createElement("div");
    base.className = "joystick";
    const knob = document.createElement("div");
    knob.className = "joystick-knob";
    base.appendChild(knob);
    root.appendChild(base);

    let pointerId: number | null = null;
    const radius = 56;

    const reset = () => {
      pointerId = null;
      knob.style.transform = "translate(-50%, -50%)";
      this.setDir(0, 0);
    };

    const onMove = (e: PointerEvent) => {
      if (pointerId !== e.pointerId) return;
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const clamped = Math.min(dist, radius);
      dx = (dx / dist) * clamped;
      dy = (dy / dist) * clamped;
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.setDir(dx / radius, dy / radius);
    };

    base.addEventListener("pointerdown", (e) => {
      pointerId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      onMove(e);
      e.preventDefault();
    });
    base.addEventListener("pointermove", onMove);
    base.addEventListener("pointerup", reset);
    base.addEventListener("pointercancel", reset);
    base.addEventListener("lostpointercapture", reset);
  }

  /** 依搖桿正規化位移 (-1..1) 設定方向動作。 */
  private setDir(nx: number, ny: number) {
    this.input.setAction("left", nx < -this.deadzone);
    this.input.setAction("right", nx > this.deadzone);
    this.input.setAction("up", ny < -this.deadzone);
    this.input.setAction("down", ny > this.deadzone);
  }

  // ---- 主按鈕（跳 / 開始 二合一）----
  private buildPrimary(root: HTMLElement) {
    const btn = document.createElement("div");
    btn.className = "touch-btn btn-primary";
    root.appendChild(btn);

    // 按下當下依狀態決定動作；記住以便放開時正確收尾。
    let action = "enter";
    let hold = false;

    const press = (e: PointerEvent) => {
      btn.setPointerCapture(e.pointerId);
      btn.classList.add("active");
      if (this.isInGame()) {
        action = "jump";
        hold = true; // 跳：按住期間維持，放開才結束(可變跳躍高度)
      } else {
        action = "enter";
        hold = false; // 開始/確認：點一下即放開，單次邊緣觸發
      }
      this.input.setAction(action, true);
      if (!hold) this.input.setAction(action, false);
      e.preventDefault();
    };
    const release = () => {
      btn.classList.remove("active");
      if (hold) this.input.setAction(action, false);
    };

    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("lostpointercapture", release);
  }

  // ---- 一般小鈕（暫停 / 重來，皆為單次觸發）----
  private buildButton(
    root: HTMLElement,
    className: string,
    label: string,
    action: string,
  ) {
    const btn = document.createElement("div");
    btn.className = `touch-btn ${className}`;
    btn.textContent = label;
    root.appendChild(btn);

    const press = (e: PointerEvent) => {
      btn.setPointerCapture(e.pointerId);
      btn.classList.add("active");
      this.input.setAction(action, true);
      this.input.setAction(action, false);
      e.preventDefault();
    };
    const release = () => btn.classList.remove("active");

    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("lostpointercapture", release);
  }
}

import type { Point } from '../render/layout';

/** Seconds a press stays visible, so that a quick tap can be seen too. */
const SHORTEST = 0.12;

/** Remembers where the mouse is and what was pressed, so that buttons can react. It does not press anything itself. */
export class Pointer {
  /** Where the mouse is. Null for a finger, which does not float above a button. */
  at: Point | null = null;
  private from: Point | null = null;
  private view = '';
  private isDown = false;
  private until = 0;

  /** `viewNow` names the screen that is open. */
  constructor(target: HTMLElement, private readonly viewNow: () => string) {
    const move = (event: PointerEvent) => {
      this.at = event.pointerType === 'touch' ? null : { x: event.offsetX, y: event.offsetY };
    };
    const lift = () => {
      this.isDown = false;
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerdown', (event) => {
      move(event);
      if (event.button !== 0) return;
      this.from = { x: event.offsetX, y: event.offsetY };
      this.view = this.viewNow();
      this.isDown = true;
      this.until = performance.now() + SHORTEST * 1000;
    });
    target.addEventListener('pointerleave', () => {
      this.at = null;
    });
    for (const name of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(name, lift);
  }

  /** Where the press now going on started. Null once it opened another screen, whose buttons were not pressed. */
  get pressed(): Point | null {
    return (this.isDown || performance.now() < this.until) && this.view === this.viewNow() ? this.from : null;
  }
}

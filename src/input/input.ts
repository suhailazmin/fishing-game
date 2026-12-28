export interface HoldHandlers {
  /** `point` is where on the target the press was, or null for the spacebar. */
  onPress(point: { x: number; y: number } | null): void;
  onRelease(): void;
  /** The hold ended without the player letting go, for example the phone took over the touch. */
  onCancel(): void;
  /** The player went to another window, tab or app, holding or not. */
  onLeave(): void;
}

/** Turns mouse, touch and spacebar into one press / release signal. */
export function listenForHold(target: HTMLElement, handlers: HoldHandlers): void {
  // Only one source can hold at a time, so a second finger or key is ignored.
  let heldBy: number | 'space' | null = null;

  const press = (source: number | 'space', point: { x: number; y: number } | null) => {
    if (heldBy !== null) return;
    heldBy = source;
    handlers.onPress(point);
  };
  const release = (source: number | 'space') => {
    if (heldBy !== source) return;
    heldBy = null;
    handlers.onRelease();
  };
  const cancel = () => {
    if (heldBy === null) return;
    heldBy = null;
    handlers.onCancel();
  };

  target.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    press(event.pointerId, { x: event.offsetX, y: event.offsetY });
  });
  // On window, so letting go outside the canvas still counts.
  window.addEventListener('pointerup', (event) => release(event.pointerId));
  window.addEventListener('pointercancel', (event) => {
    if (heldBy === event.pointerId) cancel();
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    if (!event.repeat) press('space', null);
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') release('space');
  });

  const leave = () => {
    heldBy = null;
    handlers.onLeave();
  };
  window.addEventListener('blur', leave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
  });
}

/** Runs an action when its key is pressed. Keys are KeyboardEvent codes, like "KeyC". */
export function listenForKeys(actions: Record<string, () => void>): void {
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    actions[event.code]?.();
  });
}

/** Failed frames in a row before the player is told, about a second on most screens. */
const STUCK_AFTER = 60;

export interface FrameGuardOptions {
  /** Runs once for each different error, so the same one does not fill the log. */
  onError(error: unknown): void;
  /** Runs after every failed frame, to put right what it left half done. */
  cleanUp(): void;
  /** True once frames keep failing, and false when they work again. */
  onStuck(isStuck: boolean): void;
}

/** Runs the frames of the game, so an error in one does not stop the ones after it. */
export class FrameGuard {
  private failed = 0;
  private readonly seen = new Set<string>();

  constructor(private readonly options: FrameGuardOptions) {}

  run(step: () => void): void {
    try {
      step();
    } catch (error) {
      this.failed++;
      if (!this.seen.has(String(error))) {
        this.seen.add(String(error));
        this.options.onError(error);
      }
      this.options.cleanUp();
      if (this.failed === STUCK_AFTER) this.options.onStuck(true);
      return;
    }
    if (this.failed >= STUCK_AFTER) this.options.onStuck(false);
    this.failed = 0;
  }
}

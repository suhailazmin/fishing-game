/** Seconds between looks at the picture. Reading it back from the graphics chip is slow, so not every frame. */
const PAUSE = 0.25;
/** How many spots along the top edge are mixed, so one star or raindrop does not count much. */
const SPOTS = 16;
/** Smaller changes than this, from 0 to 255, cannot be seen. */
const SMALLEST_CHANGE = 2;

/** Gives the phone's status bar the colour at the top of the picture, so the two look like one. */
export class StatusBar {
  private readonly meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  private readonly ctx: CanvasRenderingContext2D | null;
  /** Installed iPhone games may take the colour from the page. In a browser, the page also colours the bar at the bottom. */
  private readonly isInstalled = window.matchMedia('(display-mode: standalone)').matches;
  private shown = [-99, -99, -99];
  private next = 0;

  constructor(private readonly picture: HTMLCanvasElement) {
    const small = document.createElement('canvas');
    small.width = SPOTS;
    small.height = 1;
    this.ctx = small.getContext('2d', { willReadFrequently: true });
  }

  /** Call right after drawing. `now` is in seconds. */
  update(now: number): void {
    const { ctx, picture, meta } = this;
    if (now < this.next || !ctx || !meta || !picture.clientWidth || !picture.width) return;
    this.next = now + PAUSE;
    ctx.drawImage(picture, 0, 0, picture.width, 1, 0, 0, SPOTS, 1);
    const { data } = ctx.getImageData(0, 0, SPOTS, 1);
    const color = [0, 0, 0];
    data.forEach((value, i) => {
      if (i % 4 < 3) color[i % 4]! += value / SPOTS;
    });
    if (color.every((value, i) => Math.abs(value - this.shown[i]!) < SMALLEST_CHANGE)) return;
    this.shown = color;
    const text = `rgb(${color.map(Math.round).join(', ')})`;
    meta.content = text;
    if (!this.isInstalled) return;
    document.documentElement.style.backgroundColor = text;
    document.body.style.backgroundColor = text;
  }
}

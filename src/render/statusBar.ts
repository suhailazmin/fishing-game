import type { Brush } from './brush';
import { css, type Rgb } from './daylight';

/** Milliseconds between looks at the picture. Reading it back from the graphics chip is slow, so not every frame. */
const PAUSE = 250;
/** How many spots along the top edge are mixed, so one star or raindrop does not count much. */
const SPOTS = 16;
/** Smaller changes than this, from 0 to 255, cannot be seen. */
const SMALLEST_CHANGE = 2;
/** How far below the status bar the plain colour takes to turn into the picture. */
const LENGTH = 130;
/** How far an iPhone's fade reaches into a game that starts below the status bar. */
const FADE_REACH = 24;

/**
 * Makes the phone's status bar and the picture look like one. iPhones lay a fading colour over the top
 * of an installed game. That cannot be seen where the picture has the same plain colour.
 */
export class StatusBar {
  private readonly meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  private readonly small: CanvasRenderingContext2D | null;
  /** Installed iPhone games take the colour from the page. In a browser, the page also colours the bar at the bottom. */
  private readonly isInstalled = window.matchMedia('(display-mode: standalone)').matches;
  /** Only Apple devices have this value. */
  private readonly isAppleApp = (navigator as { standalone?: boolean }).standalone === true;
  private color: Rgb | null = null;
  private published = '';
  private next = 0;

  constructor(private readonly picture: HTMLCanvasElement) {
    const small = document.createElement('canvas');
    small.width = SPOTS;
    small.height = 1;
    this.small = small.getContext('2d', { willReadFrequently: true });
  }

  /**
   * How much of the top must be one plain colour. `inset` is the space the phone says it keeps for its status bar.
   * Some iPhones say 0 and put the game below the bar, but still fade its top.
   */
  plainHeight(inset: number, { width, height }: { width: number; height: number }): number {
    return inset || (this.isAppleApp && height > width ? FADE_REACH : 0);
  }

  /** Call after drawing the scene and before the signs and buttons. `top` is the plain height. */
  blend(brush: Brush, width: number, top: number, unit: number): void {
    const now = performance.now();
    if (now >= this.next) {
      this.next = now + PAUSE;
      this.look();
      this.publish();
    }
    if (top <= 0 || !this.color) return;
    const height = top + LENGTH * unit;
    const stops: [number, string][] = [[0, css(this.color)]];
    // Starts and ends slowly, so there is no line where it begins or stops.
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      stops.push([(top + (height - top) * t) / height, css(this.color, 1 - t * t * (3 - 2 * t))]);
    }
    brush.fade(0, 0, width, height, stops);
  }

  /** Finds the colour along the top edge of the picture. */
  private look(): void {
    const { small, picture } = this;
    if (!small) return;
    small.drawImage(picture, 0, 0, picture.width, 1, 0, 0, SPOTS, 1);
    const { data } = small.getImageData(0, 0, SPOTS, 1);
    const color: Rgb = [0, 0, 0];
    data.forEach((value, i) => {
      if (i % 4 < 3) color[i % 4]! += value / SPOTS;
    });
    const old = this.color;
    if (!old || color.some((value, i) => Math.abs(value - old[i]!) >= SMALLEST_CHANGE)) this.color = color;
  }

  private publish(): void {
    // The splash screen has the page's first colour at its top.
    if (!this.color || !this.meta || document.querySelector('#splash:not(.leaving)')) return;
    const text = css(this.color);
    if (text === this.published) return;
    this.published = text;
    this.meta.content = text;
    if (!this.isInstalled) return;
    document.documentElement.style.backgroundColor = text;
    document.body.style.backgroundColor = text;
  }
}

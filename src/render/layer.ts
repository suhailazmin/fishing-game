import { Brush } from './brush';
import type { Box, Layout } from './layout';

export function makeCanvas(width: number, height: number): Brush {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser does not support canvas');
  return new Brush(ctx);
}

/** Paints one part of a picture. */
export type Paint = (brush: Brush) => void;

let hasRepainted = false;

/** Call once per frame. Lets one layer repaint per frame, so they never all land together. */
export function startFrame(): void {
  hasRepainted = false;
}

/**
 * Scenery that does not move is painted once and reused, which keeps the game fast.
 * It is only painted again when the daylight (`lightStep`) or the window changes.
 * A picture in many parts is painted again one part per frame, out of sight, so the game does not stutter.
 */
export class StillLayer {
  private brush = makeCanvas(1, 1);
  /** The next picture, while its parts are being painted. */
  private spare: Brush | null = null;
  private waiting: Paint[] = [];
  private paintedPlace = '';
  private paintedLight = '';
  /** Where the stored picture starts, in pixels from the top of the screen. */
  private top = 0;

  draw(target: Brush, layout: Layout, area: Box, lightStep: string, parts: () => Paint[]): void {
    const ratio = target.ctx.canvas.width / layout.width;
    // Whole pixels only, so the stored picture stays sharp.
    const left = Math.floor(area.x * ratio);
    const top = Math.floor(area.y * ratio);
    const width = Math.ceil(area.width * ratio);
    const height = Math.ceil(area.height * ratio);
    if (width <= 0 || height <= 0) return;

    // Going to another place shows it at once, like a new window size.
    const place = [left, top, width, height, layout.width, layout.height, layout.waterY, lightStep.split(':')[0]].join();
    const hasMoved = place !== this.paintedPlace;
    const start = (brush: Brush): Brush => {
      const { ctx } = brush;
      // Setting the size also clears it.
      ctx.canvas.width = width;
      ctx.canvas.height = height;
      ctx.setTransform(ratio, 0, 0, ratio, -left, -top);
      return brush;
    };
    if (hasMoved) {
      this.paintedPlace = place;
      this.paintedLight = lightStep;
      this.top = top;
      this.waiting = [];
      hasRepainted = true;
      start(this.brush);
      for (const paint of parts()) paint(this.brush);
    } else if (!hasRepainted && (this.waiting.length > 0 || lightStep !== this.paintedLight)) {
      hasRepainted = true;
      this.spare ??= makeCanvas(1, 1);
      if (this.waiting.length === 0) {
        this.paintedLight = lightStep;
        this.waiting = parts();
        start(this.spare);
      }
      this.waiting.shift()?.(this.spare);
      if (this.waiting.length === 0) [this.brush, this.spare] = [this.spare, this.brush];
    }
    const { ctx } = this.brush;
    target.ctx.drawImage(ctx.canvas, left / ratio, top / ratio, width / ratio, height / ratio);
  }

  /**
   * Draws the stored picture upside down below the waterline, squeezed into `reach`.
   * It goes in thin strips, so each one can sway a little and be fainter than the last.
   */
  drawMirrored(target: Brush, { width, unit, waterY }: Layout, reach: number, strength: number, time: number): void {
    const { canvas } = this.brush.ctx;
    const { ctx } = target;
    const ratio = ctx.canvas.width / width;
    // Whole pixels only, so no lines show between the strips.
    const surface = Math.round(waterY * ratio);
    const above = surface - this.top;
    const deep = Math.round(reach * ratio);
    if (above <= 0 || deep <= 0) return;
    const strip = Math.max(2, Math.round(2 * unit * ratio));
    const squeeze = above / deep;
    const pad = Math.ceil(4 * unit * ratio);
    ctx.save();
    ctx.scale(1 / ratio, -1 / ratio);
    for (let y = 0; y + strip <= deep; y += strip) {
      const far = y / deep;
      const sway = Math.sin(y / (7 * unit * ratio) + time * 1.4) * (0.3 + far * 2.2) * unit * ratio;
      ctx.globalAlpha = strength * (1 - far) ** 1.5;
      ctx.drawImage(
        canvas,
        0, Math.max(0, above - (y + strip) * squeeze), canvas.width, strip * squeeze,
        sway - pad, -(surface + y + strip), canvas.width + pad * 2, strip,
      );
    }
    ctx.restore();
  }
}

const MAX_SPRITES = 150;
const sprites = new Map<string, HTMLCanvasElement>();

/** Paints a small picture once, then reuses it. `density` is pixels per unit of `box`. */
export function drawSprite(
  target: Brush,
  name: string,
  box: Box,
  density: number,
  paint: (brush: Brush) => void,
): void {
  const key = `${name}@${density.toFixed(3)}`;
  let canvas = sprites.get(key);
  if (!canvas) {
    // Resizing the window makes new sizes, so drop the old ones now and then.
    if (sprites.size >= MAX_SPRITES) sprites.clear();
    const brush = makeCanvas(Math.ceil(box.width * density), Math.ceil(box.height * density));
    brush.ctx.setTransform(density, 0, 0, density, -box.x * density, -box.y * density);
    paint(brush);
    canvas = brush.ctx.canvas;
    sprites.set(key, canvas);
  }
  target.ctx.drawImage(canvas, box.x, box.y, canvas.width / density, canvas.height / density);
}

/** Fine paper-like grain over the picture, so large areas do not look flat. */
export class Grain {
  private pattern: CanvasPattern | null = null;

  draw(brush: Brush, width: number, height: number): void {
    this.pattern ??= brush.ctx.createPattern(this.makeTile(), 'repeat');
    if (!this.pattern) return;
    brush.ctx.fillStyle = this.pattern;
    brush.ctx.fillRect(0, 0, width, height);
  }

  private makeTile(): HTMLCanvasElement {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 160;
    const ctx = tile.getContext('2d')!;
    const image = ctx.createImageData(160, 160);
    for (let i = 0; i < image.data.length; i += 4) {
      const shade = Math.random() < 0.5 ? 0 : 255;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = shade;
      image.data[i + 3] = Math.random() * 7;
    }
    ctx.putImageData(image, 0, 0);
    return tile;
  }
}

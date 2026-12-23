import { Brush } from './brush';
import type { Box, Layout } from './layout';

function makeCanvas(width: number, height: number): Brush {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser does not support canvas');
  return new Brush(ctx);
}

let hasRepainted = false;

/** Call once per frame. Lets one layer repaint per frame, so they never all land together. */
export function startFrame(): void {
  hasRepainted = false;
}

/**
 * Scenery that does not move is painted once and reused, which keeps the game fast.
 * It is only painted again when the daylight (`lightStep`) or the window changes.
 */
export class StillLayer {
  private readonly brush = makeCanvas(1, 1);
  private paintedPlace = '';
  private paintedLight = '';

  draw(target: Brush, layout: Layout, area: Box, lightStep: string, paint: (brush: Brush) => void): void {
    const ratio = target.ctx.canvas.width / layout.width;
    // Whole pixels only, so the stored picture stays sharp.
    const left = Math.floor(area.x * ratio);
    const top = Math.floor(area.y * ratio);
    const width = Math.ceil(area.width * ratio);
    const height = Math.ceil(area.height * ratio);
    if (width <= 0 || height <= 0) return;

    const place = [left, top, width, height, layout.width, layout.height, layout.waterY].join();
    const hasMoved = place !== this.paintedPlace;
    const { ctx } = this.brush;
    if (hasMoved || (lightStep !== this.paintedLight && !hasRepainted)) {
      this.paintedPlace = place;
      this.paintedLight = lightStep;
      hasRepainted = true;
      if (hasMoved) {
        ctx.canvas.width = width;
        ctx.canvas.height = height;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.setTransform(ratio, 0, 0, ratio, -left, -top);
      paint(this.brush);
    }
    target.ctx.drawImage(ctx.canvas, left / ratio, top / ratio, width / ratio, height / ratio);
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

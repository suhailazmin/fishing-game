import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import { makeCanvas } from './layer';

/** Treetops and hill shapes, shared by the places with rainforest. */

export type Curve = [at: number, value: number][];

/** Reads a curve at one point, with smooth bends. */
export function along(curve: Curve, at: number): number {
  const next = Math.max(1, curve.findIndex(([x]) => x >= at));
  const [fromAt, from] = curve[next - 1]!;
  const [toAt, to] = curve[next]!;
  const t = Math.min(1, Math.max(0, (at - fromAt) / (toAt - fromAt)));
  return from + (to - from) * t * t * (3 - 2 * t);
}

export interface Crown {
  x: number;
  y: number;
  size: number;
}

/** The treetop picture, in parts of a treetop's size. */
const STAMP = { x: -1.4, y: -0.95, width: 2.8, height: 2.1 };
/** One picture per leaf colour, made again each time the shore is painted. */
const stamps = new Map<string, HTMLCanvasElement>();

/** One treetop with a dark side, leaves and a sunny top. `density` is pixels per size. */
function makeStamp(leaf: Rgb, light: Daylight, density: number): HTMLCanvasElement {
  const brush = makeCanvas(Math.ceil(STAMP.width * density), Math.ceil(STAMP.height * density));
  brush.ctx.setTransform(density, 0, 0, density, -STAMP.x * density, -STAMP.y * density);
  const shades: [color: Rgb, lobes: [dx: number, dy: number, r: number][]][] = [
    [mix(leaf, light.treeDark, 0.62), [[0, 0.12, 1], [-0.72, 0.3, 0.62], [0.72, 0.34, 0.6]]],
    [leaf, [[0.08, -0.1, 0.8], [-0.52, 0.08, 0.5], [0.66, 0.12, 0.46]]],
    [mix(leaf, light.sun, 0.17), [[0.28, -0.4, 0.42], [-0.28, -0.3, 0.26], [0.74, -0.06, 0.24]]],
  ];
  for (const [color, lobes] of shades) for (const [dx, dy, r] of lobes) brush.circle(dx, dy, r, css(color));
  return brush.ctx.canvas;
}

/** Call before painting a whole shore, because the leaf colours change with the light. */
export function clearStamps(): void {
  stamps.clear();
}

/** There are hundreds of treetops, so each is a copy of one small picture. Drawing them all is too slow. */
export function drawCrowns({ ctx }: Brush, crowns: Crown[], leaf: Rgb, light: Daylight, unit: number): void {
  // The map's small picture of a place needs smaller stamps than the place itself.
  const density = 16 * unit * ctx.getTransform().a;
  const name = `${css(leaf)}@${density}`;
  let stamp = stamps.get(name);
  if (!stamp) {
    stamp = makeStamp(leaf, light, density);
    stamps.set(name, stamp);
  }
  for (const { x, y, size } of crowns) {
    ctx.drawImage(stamp, x + STAMP.x * size, y + STAMP.y * size, STAMP.width * size, STAMP.height * size);
  }
}

import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import type { Paint } from './layer';
import type { Layout, Point } from './layout';
import { drawHill, drawWaterside, homeSpot, HOME_AT, LAMP, scatter } from './scene';
import { along, clearStamps, drawCrowns, type Crown, type Curve } from './trees';

/** The jungle lake: limestone cliffs, layers of rainforest, morning haze and a small wooden hut. */

/** Heights of each forest layer across the screen, as part of the sky. They dip where the sun and moon go down. */
const FAR_RIDGE: Curve = [[0, 0.64], [0.2, 0.58], [0.48, 0.43], [0.72, 0.24], [0.84, 0.4], [1, 0.56]];
const MIDDLE_RIDGE: Curve = [[0, 0.46], [0.3, 0.35], [0.54, 0.23], [0.72, 0.17], [0.86, 0.29], [1, 0.42]];
const NEAR_RIDGE: Curve = [[0, 0.2], [0.35, 0.16], [0.55, 0.125], [0.8, 0.14], [1, 0.2]];

/** How far a cliff reaches in, from its foot (0) to its top (1). It is worn away at the waterline. */
const CLIFF_EDGE: Curve = [
  [0, 0.74], [0.035, 0.76], [0.08, 0.93], [0.24, 1], [0.42, 0.88], [0.58, 0.94], [0.76, 0.86], [0.9, 0.82], [1, 0.62],
];

/** The shore from back to front, in parts small enough to paint one per frame. */
export function tasikShoreParts(layout: Layout, light: Daylight): Paint[] {
  const { width, unit, waterY } = layout;
  const haze = (brush: Brush, from: number, strength: number) =>
    brush.fade(0, waterY * (1 - from), width, waterY * from, [
      [0, css(light.skyLow, 0)],
      [0.75, css(light.skyLow, strength * (0.1 + light.mist * 1.4))],
      [1, css(light.skyLow, strength * (0.1 + light.mist * 1.5))],
    ]);
  const far = mix(light.hillFar, light.skyLow, light.mist * 0.2);
  const middle = mix(light.tree, light.hillFar, 0.25);
  return [
    (brush) => {
      clearStamps();
      drawTowers(brush, layout, light);
    },
    ...rainforestParts(layout, light, FAR_RIDGE, far, 10, 0),
    (brush) => haze(brush, 0.5, 0.42),
    ...rainforestParts(layout, light, MIDDLE_RIDGE, middle, 12, 1000),
    (brush) => haze(brush, 0.34, 0.36),
    (brush) => drawCliff(brush, layout, light, 'left'),
    (brush) => drawCliff(brush, layout, light, 'right'),
    ...rainforestParts(layout, light, NEAR_RIDGE, light.hillNear, 13, 2000),
    (brush) => {
      haze(brush, 0.14, 0.14);
      drawHill(brush, layout, mix(light.hillNear, light.treeDark, 0.4), light, 8, 2, 1.1);
      drawHut(brush, layout, light);
      drawFerns(brush, layout, light);
      // Deep shade where the forest hangs over the water.
      brush.fade(0, waterY - 7 * unit, width, 9 * unit, [[0, css(light.waterDeep, 0)], [1, css(light.waterDeep, 0.55)]]);
      drawWaterside(brush, layout, light);
    },
  ];
}

/** Limestone hills far away, almost lost in the haze. */
function drawTowers(brush: Brush, { width, unit, waterY }: Layout, light: Daylight): void {
  const { ctx } = brush;
  for (const [at, tall, half, fade] of [[0.36, 0.66, 74, 0.62], [0.54, 0.54, 52, 0.7], [0.95, 0.6, 52, 0.66]] as const) {
    const x = width * at;
    const h = waterY * tall;
    const w = half * unit;
    const color = mix(mix(light.mountainShade, light.hillFar, 0.6), mix(light.skyLow, light.skyMiddle, 0.6), fade - 0.12);
    ctx.fillStyle = css(color);
    ctx.beginPath();
    ctx.moveTo(x - w * 1.3, waterY);
    ctx.bezierCurveTo(x - w, waterY - h * 0.7, x - w * 0.8, waterY - h, x - w * 0.1, waterY - h);
    ctx.bezierCurveTo(x + w * 0.7, waterY - h, x + w * 0.8, waterY - h * 0.75, x + w * 1.3, waterY);
    ctx.fill();
    // Bare rock on the lit side.
    ctx.save();
    ctx.clip();
    const rock = css(mix(light.mountain, light.skyLow, fade), 0.7);
    for (let i = 0; i < 5; i++) {
      const y = waterY - h * (0.88 - i * 0.07);
      const reach = w * (0.15 + i * 0.09 + scatter(i + at * 90) * 0.12);
      brush.line({ x: x + reach, y }, { x: x + reach + 3 * unit, y: y + h * 0.07 }, 3 * unit, rock);
    }
    ctx.restore();
  }
}

/** Rows of treetops painted in one frame. */
const ROWS_PER_PART = 4;

/** A slope covered in treetops, from the ridge down to the water. */
function rainforestParts(
  { width, unit, waterY }: Layout,
  light: Daylight,
  ridge: Curve,
  color: Rgb,
  treeSize: number,
  seed: number,
): Paint[] {
  const topAt = (x: number) =>
    waterY * (1 - along(ridge, Math.min(1, Math.max(0, x / width)))) + Math.sin(x / (31 * unit) + seed) * 5 * unit;
  const tones = [color, mix(color, light.treeDark, 0.32), mix(color, light.sun, 0.12)];

  const gap = treeSize * 1.75 * unit;
  const rowGap = treeSize * 1.45 * unit;
  const highest = waterY * (1 - Math.max(...ridge.map(([, value]) => value))) - 5 * unit;

  const slope: Paint = (brush) => {
    const { ctx } = brush;
    ctx.fillStyle = css(mix(color, light.treeDark, 0.6));
    ctx.beginPath();
    ctx.moveTo(0, waterY + 4 * unit);
    for (let x = 0; x <= width + gap; x += 8 * unit) ctx.lineTo(x, topAt(x));
    ctx.lineTo(width + gap, waterY + 4 * unit);
    ctx.fill();

    // Tall trees that stand out above the rest.
    for (let i = 0; i * 74 * unit < width; i++) {
      if (scatter(i + seed + 300) < 0.45) continue;
      const x = (i * 74 + scatter(i + seed + 310) * 60) * unit;
      drawTallTree(brush, x, topAt(x) + 6 * unit, treeSize * (2 + scatter(i + seed + 320)) * unit, color, light);
    }
  };

  const paintRow = (brush: Brush, row: number) => {
    const groups: Crown[][] = tones.map(() => []);
    for (let i = -1; i * gap < width + gap; i++) {
      const index = seed + row * 97 + i;
      const x = (i + (row % 2) * 0.5 + (scatter(index) - 0.5) * 0.7) * gap;
      // Rows follow the slope, so the ridge line always has a full row of trees.
      const y = topAt(x) + row * rowGap + (scatter(index + 41) - 0.5) * 7 * unit;
      if (y > waterY - 3 * unit) continue;
      const size = treeSize * (0.75 + scatter(index + 83) * 0.55) * unit;
      groups[Math.floor(scatter(index + 127) * tones.length)]!.push({ x, y, size });
    }
    groups.forEach((crowns, i) => drawCrowns(brush, crowns, tones[i]!, light, unit));
  };
  const rows = Math.ceil((waterY - highest) / rowGap);
  const parts = Array.from({ length: Math.ceil(rows / ROWS_PER_PART) }, (_, part): Paint => (brush) => {
    for (let row = part * ROWS_PER_PART; row < Math.min(rows, (part + 1) * ROWS_PER_PART); row++) paintRow(brush, row);
  });
  return [slope, ...parts];
}

/** A pale, bare trunk with a flat, spreading top. */
function drawTallTree(brush: Brush, x: number, ground: number, tall: number, leaf: Rgb, light: Daylight): void {
  const top = ground - tall;
  const bark = css(mix(mix(light.mountain, leaf, 0.45), light.skyLow, 0.1));
  brush.line({ x, y: ground }, { x, y: top }, tall * 0.05, bark);
  brush.line({ x, y: top + tall * 0.24 }, { x: x - tall * 0.2, y: top + tall * 0.02 }, tall * 0.03, bark);
  brush.line({ x, y: top + tall * 0.3 }, { x: x + tall * 0.22, y: top + tall * 0.05 }, tall * 0.03, bark);
  for (const [dx, dy, rx] of [[-0.24, 0.03, 0.2], [0.26, 0.06, 0.2], [0.02, -0.06, 0.27]] as const) {
    const at = { x: x + dx * tall, y: top + dy * tall };
    brush.ellipse(at.x, at.y, rx * tall, tall * 0.115, css(mix(leaf, light.treeDark, 0.5)));
    brush.ellipse(at.x + tall * 0.02, at.y - tall * 0.03, rx * tall * 0.88, tall * 0.08, css(leaf));
    brush.ellipse(at.x + tall * 0.05, at.y - tall * 0.06, rx * tall * 0.5, tall * 0.035, css(mix(leaf, light.sun, 0.3)));
  }
}

/** A tall wall of grey limestone at one side, with stains, cracks and jungle holding on to it. */
function drawCliff(brush: Brush, layout: Layout, light: Daylight, side: 'left' | 'right'): void {
  const { ctx } = brush;
  const { width, unit, waterY } = layout;
  const isLeft = side === 'left';
  const seed = isLeft ? 3000 : 4000;
  const reach = Math.min(width * (isLeft ? 0.27 : 0.2), (isLeft ? 250 : 215) * unit);
  const tall = waterY * (isLeft ? 0.84 : 0.9);
  /** `inward` is measured from the side of the screen, and `up` goes from 0 at the water to 1 at the top. */
  const at = (inward: number, up: number): [number, number] => [
    isLeft ? inward * reach : width - inward * reach,
    waterY + 4 * unit - up * tall,
  ];
  const edge = (up: number) => along(CLIFF_EDGE, up) + (scatter(Math.round(up * 34) + seed) - 0.5) * 0.07;

  // The right cliff catches the sun. The left one is in the shade.
  const stone = isLeft ? mix(light.mountain, light.mountainShade, 0.45) : light.mountain;
  const dark = mix(light.mountainShade, light.treeDark, isLeft ? 0.35 : 0.2);
  const pale = mix(stone, light.sun, 0.35);
  const rust = mix(mix([176, 126, 82], stone, 0.35), light.treeDark, light.night * 0.5);

  const outline: [number, number][] = Array.from({ length: 35 }, (_, i) => at(edge(i / 34), i / 34));
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of outline) ctx.lineTo(x, y);
  ctx.lineTo(...at(-0.05, 1.04));
  ctx.lineTo(...at(-0.05, -0.02));
  ctx.closePath();
  ctx.fillStyle = css(stone);
  ctx.fill();
  ctx.clip();

  // Tall slabs of rock, each a little lighter or darker than the next.
  for (let i = 0; i < 26; i++) {
    const inward = scatter(i + seed + 40) * 1.02;
    const up = scatter(i + seed + 50) * 0.95;
    const w = 0.05 + scatter(i + seed + 60) * 0.1;
    const h = 0.07 + scatter(i + seed + 70) * 0.13;
    const lean = (scatter(i + seed + 80) - 0.5) * 0.05;
    const color = i % 3 === 0 ? pale : i % 3 === 1 ? dark : rust;
    brush.polygon(
      [at(inward - w * 0.5, up + h * 0.9), at(inward + w * 0.2, up + h), at(inward + w * 0.6 + lean, up + h * 0.55), at(inward + w * 0.35, up), at(inward - w * 0.4 + lean, up + h * 0.2)],
      css(color, i % 3 === 2 ? 0.4 : 0.55),
    );
  }
  // Rain has left long streaks down the rock.
  for (let i = 0; i < 22; i++) {
    const inward = scatter(i + seed + 90);
    const up = 0.12 + scatter(i + seed + 100) * 0.85;
    const long = 0.06 + scatter(i + seed + 110) * 0.16;
    const from = at(inward, up);
    const to = at(inward + (scatter(i + seed + 120) - 0.5) * 0.05, up - long);
    const color = i % 4 === 0 ? css(pale, 0.8) : css(mix(dark, light.waterDeep, 0.25), 0.6);
    brush.line({ x: from[0], y: from[1] }, { x: to[0], y: to[1] }, (0.8 + scatter(i + seed + 130) * 1.6) * unit, color);
  }
  // Hollows with stone hanging over them.
  for (let i = 0; i < 5; i++) {
    const [x, y] = at(0.3 + scatter(i + seed + 140) * 0.6, 0.12 + i * 0.16 + scatter(i + seed + 150) * 0.06);
    const size = (7 + scatter(i + seed + 160) * 8) * unit;
    const hollow = css(mix(dark, light.waterDeep, 0.4), 0.7);
    brush.polygon([[x - size * 0.5, y], [x - size * 0.2, y - size * 1.1], [x + size * 0.25, y - size * 1.4], [x + size * 0.5, y - size * 0.3], [x + size * 0.35, y + size * 0.6], [x - size * 0.25, y + size * 0.8]], hollow);
    // A lit lip under each hollow.
    brush.polygon([[x - size * 0.5, y], [x - size * 0.25, y + size * 0.8], [x + size * 0.35, y + size * 0.6], [x + size * 0.3, y + size * 0.85], [x - size * 0.35, y + size * 1.05]], css(pale, 0.8));
  }
  // Deep cracks from top to bottom split the wall into columns.
  for (let i = 0; i < 6; i++) {
    const inward = 0.12 + i * 0.16;
    for (let part = 0; part < 7; part++) {
      if (scatter(i * 7 + part + seed + 170) < 0.25) continue;
      const bend = (k: number) => inward + (scatter(i * 11 + k + seed + 180) - 0.5) * 0.1;
      const [fromX, fromY] = at(bend(part), part / 7 + 0.03);
      const [toX, toY] = at(bend(part + 1), (part + 1) / 7 + 0.03);
      const lit = (isLeft ? 1.4 : -1.4) * unit;
      brush.line({ x: fromX + lit, y: fromY }, { x: toX + lit, y: toY }, 1.6 * unit, css(pale, 0.7));
      brush.line({ x: fromX, y: fromY }, { x: toX, y: toY }, 1.8 * unit, css(mix(dark, light.waterDeep, 0.45), 0.85));
    }
  }
  // Damp, dark rock near the lake, and shade away from the light.
  brush.fade(0, waterY - 26 * unit, width, 30 * unit, [[0, css(light.waterDeep, 0)], [1, css(light.waterDeep, 0.6)]]);
  const shade = ctx.createLinearGradient(at(0, 0)[0], 0, at(1, 0)[0], 0);
  shade.addColorStop(0, css(light.treeDark, 0.5));
  shade.addColorStop(1, css(light.treeDark, 0));
  ctx.fillStyle = shade;
  ctx.fillRect(at(isLeft ? 0 : 1.1, 0)[0], waterY - tall * 1.1, reach * 1.1, tall * 1.15);
  ctx.restore();

  drawClingingTrees(brush, layout, light, { at, edge, seed, isLeft });
}

interface CliffShape {
  at: (inward: number, up: number) => [number, number];
  edge: (up: number) => number;
  seed: number;
  isLeft: boolean;
}

/** Trees on the top and on ledges, with roots and vines hanging down. */
function drawClingingTrees(brush: Brush, { unit }: Layout, light: Daylight, { at, edge, seed, isLeft }: CliffShape): void {
  const leaf = isLeft ? mix(light.tree, light.treeDark, 0.35) : light.tree;
  const bright = isLeft ? light.tree : light.hillNear;

  /** A clump of trees that spills down the rock from one point. */
  const spill = (inward: number, up: number, size: number, count: number, index: number) => {
    const crowns: Crown[] = Array.from({ length: count }, (_, i) => {
      const [x, y] = at(inward, up);
      return {
        x: x + (scatter(index * 13 + i) - 0.5) * size * 2.6,
        y: y + (i / count) * size * 2.4 + (scatter(index * 17 + i) - 0.5) * size * 0.5,
        size: size * (0.72 - (i / count) * 0.38),
      };
    });
    drawCrowns(brush, crowns, index % 2 ? leaf : bright, light, unit);
  };
  const vine = (inward: number, up: number, long: number, index: number) => {
    const [x, y] = at(inward, up);
    const sway = (scatter(index + seed + 500) - 0.5) * 10 * unit;
    brush.curve({ x, y }, { x: x + sway, y: y + long * 0.5 }, { x: x + sway * 0.4, y: y + long }, 1.1 * unit, css(mix(leaf, light.treeDark, 0.3)));
    for (let i = 1; i < 6; i++) {
      brush.ellipse(x + sway * 0.55 + (i % 2 ? 1.6 : -1.6) * unit, y + (long * i) / 6, 2 * unit, 1.3 * unit, css(bright));
    }
  };

  const ledges = isLeft ? 15 : 9;
  for (let i = 0; i < ledges; i++) {
    const up = 0.15 + (i / ledges) * 0.76 + scatter(i + seed + 400) * 0.05;
    const inward = edge(up) * (0.12 + scatter(i + seed + 410) * 0.88);
    if (i % 2 === 0) vine(inward, up, (22 + scatter(i + seed + 420) * 26) * unit, i);
    spill(inward, up, (9 + scatter(i + seed + 430) * 6) * unit, 5, seed + i);
  }
  // The top is covered from the edge of the screen to the drop.
  for (let row = 0; row < 3; row++) {
    const crowns: Crown[] = Array.from({ length: 11 }, (_, i) => {
      const inward = (i / 10) * 0.9;
      const [x, y] = at(inward, 1.03 - Math.max(0, inward - 0.58) ** 1.3 * 0.75 - row * 0.032);
      const index = seed + row * 31 + i;
      return { x: x + (scatter(index) - 0.5) * 9 * unit, y: y + (scatter(index + 9) - 0.5) * 8 * unit, size: (9 + scatter(index + 19) * 6) * unit };
    });
    drawCrowns(brush, crowns, row === 1 ? leaf : mix(leaf, bright, 0.5), light, unit);
  }
}

/** A wooden hut on short posts with a steep palm-leaf roof. */
function drawHut(brush: Brush, layout: Layout, light: Daylight): void {
  const { unit } = layout;
  const { x, ground } = homeSpot(layout);
  const dim = 0.12 + light.night * 0.44;
  const tone = (color: Rgb) => css(mix(color, light.treeDark, dim));
  const box = (left: number, up: number, w: number, h: number, color: Rgb) =>
    brush.rect(x + left * unit, ground - up * unit, w * unit, h * unit, tone(color));
  const point = (left: number, up: number): Point => ({ x: x + left * unit, y: ground - up * unit });

  // The space under the floor, then the posts and the steps.
  box(-20, 4, 42, 13, [58, 50, 42]);
  for (const post of [-20, -9, 2, 13, 21]) box(post, 5, 2, 15, [128, 96, 72]);
  box(-23, 6, 48, 2.6, [172, 128, 90]);

  // Walls of upright planks, with an open porch on the right.
  box(-19, 23, 28, 17, [166, 118, 80]);
  for (let i = 0; i < 9; i++) box(-19 + i * 3.4, 23, 0.7, 17, [122, 84, 58]);
  box(9, 23, 12, 17, [82, 62, 50]);
  box(-15.5, 19, 11, 9, [102, 70, 50]);
  brush.rect(x - 14.4 * unit, ground - 18 * unit, 8.8 * unit, 7 * unit, css(mix([196, 208, 190], LAMP, 0.3 + light.night * 0.7)));
  for (let i = 1; i < 3; i++) box(-14.4, 18 - i * 2.4, 8.8, 0.7, [102, 70, 50]);
  box(-1, 20, 7, 14, [96, 66, 48]);
  box(0, 19, 5, 13, [70, 120, 112]);

  // Porch posts and railing.
  for (const post of [11, 15.5, 20]) box(post, 12, 1, 8, [186, 142, 100]);
  box(9, 13, 13, 1.4, [186, 142, 100]);
  box(20, 24, 1.6, 19, [150, 110, 78]);
  for (let step = 0; step < 4; step++) box(23 + step * 1.6, 4.5 - step * 3, 6, 1.3, [172, 128, 90]);

  brush.polygon(
    [[-27, 20], [-13, 42], [15, 42], [29, 20], [25, 18.5], [-23, 18.5]].map(([left, up]): [number, number] => [x + left! * unit, ground - up! * unit]),
    tone([128, 98, 66]),
  );
  // Rows of palm leaves on the roof.
  for (let row = 0; row < 5; row++) {
    const up = 38 - row * 4;
    const half = 14 + (42 - up) * 0.62;
    for (let i = 0; i <= 13; i++) {
      const left = 1 + (i / 13 - 0.5) * half * 2;
      brush.line(point(left, up + 3), point(left + (i / 13 - 0.5) * 2.4, up - 1.5), 1.5 * unit, tone((i + row) % 3 ? [158, 124, 82] : [184, 148, 98]));
    }
    brush.line(point(1 - half, up - 1.4), point(1 + half, up - 1.4), 0.7 * unit, tone([98, 74, 52]));
  }
  brush.rounded(x - 14 * unit, ground - 44 * unit, 30 * unit, 3.4 * unit, 1.6 * unit, tone([104, 78, 54]));
  // The crossed ends that old wooden houses have on the roof.
  for (const end of [-13, 15]) {
    brush.line(point(end - 2.6, 47.5), point(end + 1.6, 40.5), 1.3 * unit, tone([172, 128, 90]));
    brush.line(point(end + 2.6, 47.5), point(end - 1.6, 40.5), 1.3 * unit, tone([172, 128, 90]));
  }
}

/** Ferns and long leaves that hang over the bank. */
function drawFerns(brush: Brush, { width, unit, waterY, dockEnd }: Layout, light: Daylight): void {
  for (let i = 0; i * 27 * unit < width; i++) {
    if (scatter(i + 610) < 0.38) continue;
    const x = (i * 27 + scatter(i + 620) * 22) * unit;
    if (x < dockEnd * 0.9 || Math.abs(x - width * HOME_AT) < 34 * unit) continue;
    const size = (13 + scatter(i + 630) * 11) * unit;
    const leaf = mix(light.hillNear, i % 2 ? light.sun : light.treeDark, i % 2 ? 0.16 : 0.3);
    for (let blade = 0; blade < 7; blade++) {
      const angle = Math.PI * (1.04 + blade * 0.153);
      const via = { x: x + Math.cos(angle) * size * 0.6, y: waterY - 4 * unit + Math.sin(angle) * size };
      const tip = { x: x + Math.cos(angle) * size * 1.15, y: waterY - 4 * unit + Math.sin(angle) * size * 0.55 };
      brush.curve({ x, y: waterY - 2 * unit }, via, tip, 2.6 * unit, css(mix(leaf, light.treeDark, blade % 2 ? 0.3 : 0)));
    }
  }
}

/** What moves: haze drifting over the lake, and warm light from the hut. */
export function drawTasikLife(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const { width, unit, waterY } = layout;
  const { x, ground } = homeSpot(layout);
  const flicker = 1 + Math.sin(time * 7) * 0.05;
  brush.glow(x - 10 * unit, ground - 14 * unit, 46 * unit, LAMP, light.night * 0.6 * flicker);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, waterY);
  ctx.clip();
  const flat = 0.2;
  ctx.scale(1, flat);
  for (let i = 0; i < 6; i++) {
    const size = (110 + scatter(i + 640) * 90) * unit;
    const span = width + size * 2;
    const drift = ((scatter(i + 650) * span + time * (2 + scatter(i + 660) * 3) * unit) % span) - size;
    const up = waterY * (0.05 + i * 0.055);
    brush.glow(drift, (waterY - up) / flat, size, mix(light.skyLow, light.cloud, 0.5), 0.06 + light.mist * 0.3);
  }
  ctx.restore();
}

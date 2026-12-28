import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import { drawFish } from './fishArt';
import type { Paint } from './layer';
import type { Layout } from './layout';
import { HOME_AT, LAMP, scatter } from './scene';
import { drawSea, farShoreY } from './sea';
import { along, clearStamps, drawCrowns, type Crown, type Curve } from './trees';

/** The mangrove swamp: a brown channel between trees on stilts, with a house on poles. The tide covers the mud and uncovers it. */

/** Heights of the far trees across the screen, as part of the tallest one. They dip where the sun goes down. */
const FAR_TREES: Curve = [[0, 0.9], [0.18, 0.76], [0.36, 0.86], [0.5, 0.62], [0.62, 0.7], [0.74, 0.46], [0.86, 0.66], [1, 0.9]];
const NEAR_TREES: Curve = [[0, 0.62], [0.2, 0.5], [0.42, 0.56], [0.56, 0.36], [0.72, 0.28], [0.86, 0.46], [1, 0.6]];

const BARK: Rgb = [122, 100, 82];
const FIREFLY: Rgb = [210, 255, 130];

interface Tree {
  x: number;
  /** In pixels. */
  tall: number;
  seed: number;
}

/** The big trees at both sides. The middle stays open for the rod and the line. */
function bigTrees({ width, unit, waterY }: Layout): Tree[] {
  const tall = Math.min(waterY * 0.62, 186 * unit);
  const trees: [at: number, size: number][] = [[0.79, 0.62], [0.985, 1], [0.885, 0.84], [0.02, 0.8]];
  return trees.map(([at, size], i) => ({ x: width * at, tall: Math.min(tall * size, width * 0.42), seed: 7100 + i * 40 }));
}

/** The shore from back to front, in parts small enough to paint one per frame. */
export function mangroveShoreParts(layout: Layout, light: Daylight): Paint[] {
  const far = mix(mix(light.tree, light.hillFar, 0.7), light.skyLow, 0.3 + light.mist * 0.25);
  const near = mix(light.tree, light.hillNear, 0.35);
  return [
    (brush) => {
      clearStamps();
      drawForest(brush, layout, light, FAR_TREES, 78, 9, far, 7200);
    },
    (brush) => drawForest(brush, layout, light, NEAR_TREES, 62, 11, near, 7500),
    (brush) => {
      drawFarRoots(brush, layout, light);
      drawSea(brush, layout, light);
      drawHouse(brush, layout, light);
    },
    (brush) => drawMud(brush, layout, light),
    ...bigTrees(layout).map((tree): Paint => (brush) => drawBigTree(brush, layout, light, tree)),
    (brush) => drawPencilRoots(brush, layout, light),
  ];
}

/** A wall of trees on the far bank. */
function drawForest(brush: Brush, layout: Layout, light: Daylight, ridge: Curve, tallest: number, size: number, leaf: Rgb, seed: number): void {
  const { width, unit, waterY } = layout;
  const base = farShoreY(layout) + 2 * unit;
  const tall = Math.min(tallest * unit, waterY * 0.4);
  const topAt = (x: number) => base - along(ridge, Math.min(1, Math.max(0, x / width))) * tall;
  const { ctx } = brush;
  ctx.fillStyle = css(mix(leaf, light.treeDark, 0.55));
  ctx.beginPath();
  ctx.moveTo(0, base);
  for (let x = 0; x <= width + 8 * unit; x += 8 * unit) ctx.lineTo(x, topAt(x) + 4 * unit);
  ctx.lineTo(width + 8 * unit, base);
  ctx.fill();

  const tones = [leaf, mix(leaf, light.treeDark, 0.3), mix(leaf, light.sun, 0.14)];
  const gap = size * 1.5 * unit;
  for (let row = 0; row * size * 1.1 * unit < tall; row++) {
    const groups: Crown[][] = tones.map(() => []);
    for (let i = -1; i * gap < width + gap; i++) {
      const index = seed + row * 83 + i;
      const x = (i + (row % 2) * 0.5 + (scatter(index) - 0.5) * 0.7) * gap;
      const y = topAt(x) + (row * size * 1.1 + (scatter(index + 29) - 0.5) * 7) * unit;
      if (y > base - 6 * unit) continue;
      groups[Math.floor(scatter(index + 57) * tones.length)]!.push({ x, y, size: size * (0.75 + scatter(index + 71) * 0.5) * unit });
    }
    groups.forEach((crowns, i) => drawCrowns(brush, crowns, tones[i]!, light, unit));
  }
}

/** The dark gap under the far trees, full of thin, bent roots. */
function drawFarRoots(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit } = layout;
  const base = farShoreY(layout) + 2 * unit;
  brush.fade(0, base - 13 * unit, width, 13 * unit, [[0, css(light.treeDark, 0)], [0.5, css(light.treeDark, 0.85)], [1, css(mix(light.treeDark, light.waterDeep, 0.4))]]);
  const root = css(mix(BARK, light.treeDark, 0.35 + light.night * 0.35));
  for (let i = 0; i * 7 * unit < width; i++) {
    const x = (i * 7 + scatter(i + 7800) * 6) * unit;
    const reach = (3 + scatter(i + 7810) * 5) * (i % 2 ? 1 : -1) * unit;
    const tall = (6 + scatter(i + 7820) * 6) * unit;
    brush.curve({ x, y: base - tall }, { x: x + reach, y: base - tall }, { x: x + reach, y: base }, 0.9 * unit, root);
  }
}

/** A blue wooden house on poles over the water, with a zinc roof. */
function drawHouse(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit } = layout;
  const x = width * HOME_AT;
  const ground = farShoreY(layout) + 6 * unit;
  const dim = 0.1 + light.night * 0.46;
  const tone = (color: Rgb) => css(mix(color, light.treeDark, dim));
  const box = (left: number, up: number, w: number, h: number, color: Rgb) =>
    brush.rect(x + left * unit, ground - up * unit, w * unit, h * unit, tone(color));

  for (const post of [-24, -13, -2, 9, 20, 31]) box(post, 11, 1.8, 13, [96, 80, 68]);
  brush.line({ x: x - 23 * unit, y: ground - unit }, { x: x - 2 * unit, y: ground - 10 * unit }, unit, tone([96, 80, 68]));
  box(-27, 12, 62, 2.6, [148, 118, 90]);
  box(-23, 30, 36, 18, [86, 148, 160]);
  for (let i = 0; i < 9; i++) box(-23 + i * 4.2, 30, 0.6, 18, [66, 120, 132]);
  box(-19, 26, 9, 8, [236, 232, 214]);
  brush.rect(x - 18 * unit, ground - 25 * unit, 7 * unit, 6 * unit, css(mix([92, 112, 116], LAMP, 0.15 + light.night * 0.85)));
  box(-14.9, 25, 0.8, 6, [236, 232, 214]);
  box(1, 27, 8, 15, [186, 98, 66]);
  // The open porch, with a net hung up to dry.
  for (const post of [20, 32]) box(post, 29, 1.4, 17, [148, 118, 90]);
  box(13, 18, 21, 1.2, [148, 118, 90]);
  for (let i = 0; i < 6; i++) {
    brush.curve({ x: x + (14 + i * 3) * unit, y: ground - 27 * unit }, { x: x + (15 + i * 3) * unit, y: ground - 20 * unit }, { x: x + (13.4 + i * 3.2) * unit, y: ground - 14 * unit }, 0.6 * unit, tone([122, 164, 140]));
  }
  const point = ([left, up]: [number, number]): [number, number] => [x + left * unit, ground - up * unit];
  brush.polygon(([[-28, 29], [-20, 43], [28, 43], [37, 29]] as [number, number][]).map(point), tone([164, 158, 148]));
  for (let i = 0; i < 15; i++) {
    const [fromX, fromY] = point([-20 + i * 3.4, 43]);
    const [toX, toY] = point([-28 + i * 4.6, 29]);
    brush.line({ x: fromX, y: fromY }, { x: toX, y: toY }, 0.7 * unit, tone(i % 4 === 1 ? [168, 96, 66] : [122, 118, 112]));
  }
  brush.polygon(([[-28, 29], [37, 29], [37, 27.6], [-28, 27.6]] as [number, number][]).map(point), tone([110, 104, 98]));
}

const mudTop = (x: number, { width, unit, waterY }: Layout): number => {
  const at = x / width;
  // High under the big trees, and under water in the middle.
  const high = Math.max(1 - at / 0.16, (at - 0.66) / 0.14);
  return waterY + 5 * unit - Math.min(1, Math.max(0, high)) * (15 + Math.sin(x / (19 * unit)) * 1.6) * unit;
};

function drawMud(brush: Brush, layout: Layout, light: Daylight): void {
  const { ctx } = brush;
  const { width, unit, waterY } = layout;
  const mud = mix(light.sand, light.treeDark, 0.22);
  brush.ctx.fillStyle = css(mud);
  ctx.beginPath();
  ctx.moveTo(0, waterY + 6 * unit);
  for (let x = 0; x <= width + 5 * unit; x += 5 * unit) ctx.lineTo(x, mudTop(x, layout));
  ctx.lineTo(width + 5 * unit, waterY + 6 * unit);
  ctx.fill();
  // Wet, shiny patches and small holes that crabs have dug.
  for (let i = 0; i * 13 * unit < width; i++) {
    const x = (i * 13 + scatter(i + 7900) * 10) * unit;
    const y = mudTop(x, layout) + (2 + scatter(i + 7910) * 8) * unit;
    if (y > waterY + 3 * unit) continue;
    if (i % 3) brush.ellipse(x, y, (4 + scatter(i + 7920) * 6) * unit, 0.9 * unit, css(mix(mud, light.skyLow, 0.42), 0.75));
    else brush.ellipse(x, y, 1.5 * unit, 0.8 * unit, css(mix(mud, light.treeDark, 0.75)));
  }
}

/** A mangrove tree that stands on bent roots, high above the mud. */
function drawBigTree(brush: Brush, layout: Layout, light: Daylight, { x, tall, seed }: Tree): void {
  const { unit } = layout;
  const ground = mudTop(Math.min(layout.width, Math.max(0, x)), layout) + 4 * unit;
  const dim = 0.18 + light.night * 0.42;
  const bark = mix(BARK, light.treeDark, dim);
  const dark = css(mix(bark, light.treeDark, 0.5));
  const lit = css(mix(bark, light.sun, 0.3));
  const foot = ground - tall * 0.24;
  const top = ground - tall * 0.74;
  const thick = Math.max(3 * unit, tall * 0.045);

  // Roots at the back are darker.
  const count = 13;
  for (const isFront of [false, true]) {
    for (let i = 0; i < count; i++) {
      if ((i % 2 === 0) !== isFront) continue;
      const side = (i / (count - 1)) * 2 - 1;
      const reach = side * tall * (0.24 + scatter(seed + i) * 0.07);
      const start = foot - tall * (0.03 + scatter(seed + i + 15) * 0.14);
      const via = { x: x + reach * 1.02, y: start - tall * 0.015 };
      const end = { x: x + reach, y: ground + scatter(seed + i + 30) * 5 * unit };
      const width = thick * (0.3 + scatter(seed + i + 5) * 0.2);
      brush.curve({ x, y: start }, via, end, width, isFront ? css(bark) : dark);
      if (isFront) brush.curve({ x, y: start - width * 0.25 }, { x: via.x, y: via.y - width * 0.25 }, { x: end.x + width * 0.2, y: end.y }, width * 0.25, lit);
    }
  }
  brush.line({ x, y: foot + tall * 0.05 }, { x: x + tall * 0.02, y: top }, thick, css(bark));
  brush.line({ x: x + thick * 0.25, y: foot }, { x: x + tall * 0.02 + thick * 0.25, y: top }, thick * 0.24, lit);
  for (const [side, up] of [[-1, 0.44], [1, 0.52], [-1, 0.6], [1, 0.38]] as const) {
    const from = { x: x + tall * 0.01, y: ground - tall * up };
    brush.curve(from, { x: x + side * tall * 0.12, y: from.y - tall * 0.04 }, { x: x + side * tall * 0.22, y: from.y - tall * 0.17 }, thick * 0.5, css(bark));
  }

  const leaf = mix(light.tree, light.hillNear, 0.25);
  const layers: [color: Rgb, from: number, count: number, size: number][] = [
    [mix(leaf, light.treeDark, 0.4), 0.54, 13, 0.1], [leaf, 0.66, 13, 0.095], [mix(leaf, light.sun, 0.14), 0.8, 9, 0.08],
  ];
  layers.forEach(([color, up, amount, size], layer) => {
    const crowns = Array.from({ length: amount }, (_, i): Crown => {
      const index = seed + layer * 50 + i;
      const across = (i / (amount - 1)) * 2 - 1;
      return {
        x: x + across * tall * (0.36 - layer * 0.05) + (scatter(index + 100) - 0.5) * tall * 0.06,
        y: ground - tall * (up + (1 - across * across) * 0.12) + (scatter(index + 120) - 0.5) * tall * 0.07,
        size: tall * size * (0.8 + scatter(index + 140) * 0.45),
      };
    });
    drawCrowns(brush, crowns, color, light, unit);
  });
  // Long seeds that hang down, ready to drop into the mud.
  for (let i = 0; i < 9; i++) {
    const from = { x: x + (scatter(seed + i + 160) - 0.5) * tall * 0.62, y: ground - tall * (0.5 + scatter(seed + i + 170) * 0.1) };
    brush.line(from, { x: from.x, y: from.y + (6 + scatter(seed + i + 180) * 4) * unit }, 1.3 * unit, css(mix([142, 158, 78], light.treeDark, dim)));
  }
}

/** Thin roots that stick up from the mud like pencils, to breathe. */
function drawPencilRoots(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit, waterY } = layout;
  const root = mix(BARK, light.treeDark, 0.3 + light.night * 0.4);
  for (let i = 0; i * 5 * unit < width; i++) {
    const x = (i * 5 + scatter(i + 8000) * 4.5) * unit;
    const y = mudTop(x, layout) + (3 + scatter(i + 8010) * 7) * unit;
    if (y > waterY + 3 * unit || scatter(i + 8020) < 0.3) continue;
    const tall = (3.5 + scatter(i + 8030) * 6) * unit;
    brush.line({ x, y }, { x: x + (scatter(i + 8040) - 0.5) * 2 * unit, y: y - tall }, 1.3 * unit, css(i % 2 ? root : mix(root, light.sun, 0.2)));
  }
}

/** What moves: the tide, small animals on the mud, haze, and the lamp of the house. */
export function drawMangroveLife(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const { width, unit, waterY } = layout;
  drawMudAnimals(brush, layout, light, time);

  // The tide comes up over the mud and the feet of the roots.
  const high = light.tide * 13 * unit;
  if (high > 0.5 * unit) {
    const water = mix(light.waterTop, light.waterMiddle, 0.35);
    const top = waterY - high;
    brush.fade(0, top, width, high + 3 * unit, [[0, css(mix(water, light.skyLow, 0.3), 0.78)], [1, css(water, 0.94)]]);
    for (let i = 0; i * 34 * unit < width; i++) {
      const x = (i * 34 + scatter(i + 8100) * 26) * unit + Math.sin(time * 0.7 + i) * 4 * unit;
      const y = top + (0.6 + scatter(i + 8110) * 0.8 * (high / unit)) * unit;
      const long = (5 + scatter(i + 8120) * 9) * unit;
      brush.curve({ x: x - long, y }, { x, y: y - 0.8 * unit }, { x: x + long, y }, 0.9 * unit, css(light.light, 0.4));
    }
  }

  const x = width * HOME_AT;
  const flicker = 1 + Math.sin(time * 7) * 0.05;
  brush.glow(x - 14 * unit, farShoreY(layout) - 16 * unit, 44 * unit, LAMP, light.night * 0.6 * flicker);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, waterY);
  ctx.clip();
  const flat = 0.16;
  ctx.scale(1, flat);
  for (let i = 0; i < 4; i++) {
    const size = (110 + scatter(i + 8200) * 80) * unit;
    const span = width + size * 2;
    const drift = ((scatter(i + 8210) * span + time * (2 + scatter(i + 8220) * 2) * unit) % span) - size;
    brush.glow(drift, (waterY - (24 + i * 12) * unit) / flat, size, mix(light.skyLow, light.cloud, 0.5), 0.04 + light.mist * 0.22);
  }
  ctx.restore();
}

/** An egret that waits for fish. At low tide, mudskippers and red crabs come out. */
function drawMudAnimals(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const { width, unit } = layout;
  const tone = (color: Rgb) => css(mix(color, light.treeDark, light.night * 0.55));
  const out = Math.min(1, Math.max(0, (0.62 - light.tide) * 4));
  ctx.globalAlpha = out;
  if (out > 0) {
    for (let i = 0; i < 4; i++) {
      const x = width * (0.785 + i * 0.056) + Math.sin(time * 0.23 + i * 2) * 5 * unit;
      const hop = Math.max(0, Math.sin(time * 1.3 + i * 1.9) - 0.86) * 60 * unit;
      drawFish(brush, 'belacak', { x, y: mudTop(x, layout) + 3 * unit - hop, length: 14 * unit, heading: i % 2 ? Math.PI : 0, swish: Math.sin(time * 3 + i) });
    }
    for (let i = 0; i < 6; i++) {
      const x = width * (0.765 + i * 0.041) + Math.sin(time * 0.5 + i * 3) * 6 * unit;
      const y = mudTop(x, layout) + 6 * unit;
      const wave = Math.max(0, Math.sin(time * 2.2 + i)) * 2.6 * unit;
      brush.ellipse(x, y, 2.4 * unit, 1.6 * unit, tone([190, 66, 44]));
      brush.ellipse(x + 3.2 * unit, y - 0.8 * unit - wave, 1.9 * unit, 1.1 * unit, tone([240, 146, 92]));
    }
  }
  ctx.globalAlpha = 1;

  if (light.night > 0.7) return;
  const x = width * 0.735;
  // It moves up as the water rises, so it always wades.
  const y = Math.min(mudTop(x, layout) + 2 * unit, layout.waterY - (light.tide * 13 - 4) * unit);
  const white = tone([250, 250, 244]);
  const bow = Math.max(0, Math.sin(time * 0.31)) ** 8 * 7 * unit;
  for (const leg of [-1.4, 1.2]) brush.line({ x: x + leg * unit, y: y + 4 * unit }, { x: x + leg * 0.6 * unit, y: y - 10 * unit }, 0.8 * unit, tone([58, 56, 50]));
  brush.polygon([[x + 9 * unit, y - 9 * unit], [x - 2 * unit, y - 17 * unit], [x - 5 * unit, y - 13 * unit], [x, y - 9 * unit]], white);
  const head = { x: x - 7 * unit, y: y - 27 * unit + bow };
  brush.curve({ x: x - 3 * unit, y: y - 14 * unit }, { x: x + 1 * unit, y: y - 22 * unit + bow * 0.5 }, head, 2 * unit, white);
  brush.circle(head.x, head.y, 1.8 * unit, white);
  brush.polygon([[head.x - unit, head.y - 0.8 * unit], [head.x - 7 * unit, head.y + 1.4 * unit], [head.x - unit, head.y + unit]], tone([232, 184, 66]));
}

/** Kelip-kelip: fireflies that fill whole mangrove trees and flash together. Drawn after the evening tint. */
export function drawFireflyTrees(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  if (light.night < 0.4) return;
  const { ctx } = brush;
  const { width, unit } = layout;
  const dark = Math.min(1, (light.night - 0.4) * 2) * (1 - light.rain * 0.8);
  for (const { x, tall, seed } of bigTrees(layout)) {
    const ground = mudTop(Math.min(width, Math.max(0, x)), layout);
    for (let i = 0; i < 16; i++) {
      const across = (scatter(seed + i + 200) - 0.5) * 0.76;
      const spot = { x: x + across * tall, y: ground - tall * (0.52 + scatter(seed + i + 220) * 0.38) };
      // Nearly all at once, as the real ones do.
      const flash = Math.max(0, Math.sin(time * 3.4 + seed + scatter(seed + i + 240) * 0.7)) ** 3 * dark;
      if (flash < 0.02) continue;
      brush.glow(spot.x, spot.y, 7 * unit, FIREFLY, flash * 0.8);
      ctx.globalAlpha = flash;
      brush.circle(spot.x, spot.y, 1.1 * unit, '#f4ffc4');
      ctx.globalAlpha = 1;
    }
  }
}

/** Bent roots on the bed, with oysters, and a sunken log. */
export function paintMangroveBed(brush: Brush, { width, unit }: Layout, light: Daylight, bedAt: (x: number) => number): void {
  const tone = (color: Rgb) => css(mix(color, light.waterDeep, 0.4 + light.night * 0.2));
  for (let i = 0; i * 92 * unit < width + 40 * unit; i++) {
    const x = (i * 92 + scatter(i + 8300) * 54) * unit;
    if (Math.abs(x - width * 0.83) < 62 * unit) continue;
    const y = bedAt(x) + 9 * unit;
    for (let r = 0; r < 4; r++) {
      const from = x + (r - 1.5) * 12 * unit;
      const reach = (22 + scatter(i * 4 + r + 8310) * 26) * (r % 2 ? 1 : -1) * unit;
      const tall = (34 + scatter(i * 4 + r + 8320) * 40) * unit;
      const thick = (3.2 + scatter(i * 4 + r + 8330) * 2.4) * unit;
      const top = { x: from + reach / 2, y: y - tall * 1.6 };
      const end = { x: from + reach, y: y + 2 * unit };
      brush.curve({ x: from, y }, top, end, thick, tone(r % 2 ? [94, 76, 60] : [116, 94, 74]));
      brush.curve({ x: from, y: y - unit }, { x: top.x, y: top.y - 1.4 * unit }, { x: end.x, y: end.y - unit }, thick * 0.25, tone([168, 144, 114]));
      for (let m = 0; m < 5; m++) {
        const t = 0.08 + scatter(i * 20 + r * 5 + m + 8340) * 0.3;
        const at = { x: (1 - t) ** 2 * from + 2 * t * (1 - t) * top.x + t * t * end.x, y: (1 - t) ** 2 * y + 2 * t * (1 - t) * top.y + t * t * end.y };
        brush.ellipse(at.x, at.y, 2.8 * unit, 2 * unit, tone(m % 2 ? [196, 188, 170] : [142, 138, 128]));
      }
    }
  }
  const { ctx } = brush;
  const x = width * 0.83;
  ctx.save();
  ctx.translate(x, bedAt(x) + unit);
  ctx.rotate(-0.09);
  ctx.scale(unit, unit);
  brush.line({ x: -22, y: -8 }, { x: -34, y: -26 }, 5, tone([88, 68, 52]));
  brush.line({ x: 8, y: -10 }, { x: 17, y: -24 }, 4, tone([88, 68, 52]));
  brush.rounded(-48, -14, 92, 17, 8, tone([98, 76, 58]));
  for (const line of [-10, -5, 0]) brush.line({ x: -40, y: line }, { x: 34, y: line + 0.6 }, 1, tone([66, 50, 40]));
  brush.ellipse(42, -5.5, 5, 8.5, tone([172, 142, 104]));
  brush.ellipse(42, -5.5, 2.6, 4.8, tone([122, 96, 70]));
  for (const [mx, r] of [[-38, 5], [-30, 3.6], [-8, 4], [24, 4.6]] as const) brush.ellipse(mx, -14, r, r * 0.55, css(mix(light.weed, light.waterDeep, 0.25)));
  ctx.restore();
}

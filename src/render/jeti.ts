import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import type { Paint } from './layer';
import type { Layout, Point } from './layout';
import { HOME_AT, LAMP, scatter } from './scene';
import { drawSea, farShoreY } from './sea';
import { along, clearStamps, drawCrowns, type Crown, type Curve } from './trees';

/** The village jetty: open sea, a far shore with hills, and a long concrete jetty with a red-roofed shelter. */

/** Light from the white lamps on the jetty. */
export const WHITE_LAMP: Rgb = [226, 240, 255];

/** Heights of the hills across the screen, as part of the tallest one. */
const FAR_HILLS: Curve = [[0, 0.3], [0.16, 0.5], [0.28, 0.38], [0.42, 0.66], [0.55, 0.44], [0.68, 0.6], [0.84, 0.42], [1, 0.5]];
const MIDDLE_HILLS: Curve = [[0, 0.2], [0.12, 0.17], [0.3, 0.3], [0.44, 0.2], [0.6, 0.36], [0.76, 0.3], [1, 0.4]];
/** The steep green hill at the right side. */
const NEAR_HILL: Curve = [[0, 0], [0.74, 0], [0.79, 0.3], [0.85, 0.72], [0.91, 0.94], [0.96, 0.88], [1, 1]];

const deckY = ({ waterY, unit }: Layout) => waterY - 27 * unit;
const tallestHill = ({ waterY, unit }: Layout) => Math.min(waterY * 0.42, 172 * unit);

const LAMP_GAP = 92;
/** Where the lamp posts of the far jetty stand. */
function farLamps({ width, unit }: Layout): number[] {
  const lamps: number[] = [];
  for (let x = width * HOME_AT + 62 * unit; x < width; x += LAMP_GAP * unit) lamps.push(x);
  return lamps;
}

/** The shore from back to front, in parts small enough to paint one per frame. */
export function jetiShoreParts(layout: Layout, light: Daylight): Paint[] {
  return [
    (brush) => {
      clearStamps();
      drawFarHills(brush, layout, light);
    },
    (brush) => drawNearHill(brush, layout, light),
    (brush) => drawVillage(brush, layout, light),
    (brush) => {
      drawSea(brush, layout, light);
      drawFarJetty(brush, layout, light);
      drawShelter(brush, layout, light);
    },
  ];
}

function drawRidge(brush: Brush, layout: Layout, ridge: Curve, color: Rgb, foot: Rgb, seed: number): void {
  const { ctx } = brush;
  const { width, unit } = layout;
  const base = farShoreY(layout);
  // Lower on narrow screens, where the hills would look like spikes.
  const tall = Math.min(tallestHill(layout), width * 0.3);
  const shade = ctx.createLinearGradient(0, base - tall * 0.65, 0, base);
  shade.addColorStop(0, css(color));
  shade.addColorStop(1, css(foot));
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(0, base + 2 * unit);
  for (let x = 0; x <= width + 6 * unit; x += 6 * unit) {
    const bumps = Math.sin(x / (17 * unit) + seed) * 1.6 + Math.sin(x / (41 * unit) + seed * 2) * 3;
    ctx.lineTo(x, base - along(ridge, Math.min(1, x / width)) * tall + bumps * unit);
  }
  ctx.lineTo(width + 6 * unit, base + 2 * unit);
  ctx.fill();
}

/** Blue hills far away, paler towards the sea. */
function drawFarHills(brush: Brush, layout: Layout, light: Daylight): void {
  const far = mix(light.mountain, light.skyMiddle, 0.3);
  drawRidge(brush, layout, FAR_HILLS, far, mix(far, light.skyLow, 0.45), 1);
  const middle = mix(light.mountainShade, light.hillFar, 0.55);
  drawRidge(brush, layout, MIDDLE_HILLS, middle, mix(middle, light.skyLow, 0.4), 5);
}

/** A steep hill covered in trees, with bare rock near the sea. */
function drawNearHill(brush: Brush, layout: Layout, light: Daylight): void {
  const { ctx } = brush;
  const { width, unit } = layout;
  const base = farShoreY(layout);
  const tall = tallestHill(layout);
  const topAt = (x: number) => base - along(NEAR_HILL, Math.min(1, Math.max(0, x / width))) * tall;
  const left = width * 0.74;

  ctx.fillStyle = css(mix(light.tree, light.treeDark, 0.55));
  ctx.beginPath();
  ctx.moveTo(left, base + 2 * unit);
  for (let x = left; x <= width + 6 * unit; x += 6 * unit) ctx.lineTo(x, topAt(x));
  ctx.lineTo(width + 6 * unit, base + 2 * unit);
  ctx.fill();

  const tones = [light.tree, mix(light.tree, light.treeDark, 0.3), light.hillNear];
  const gap = 11 * unit;
  for (let row = 0; row * 9 * unit < tall; row++) {
    const groups: Crown[][] = tones.map(() => []);
    for (let i = 0; left + i * gap < width + gap; i++) {
      const index = 5000 + row * 61 + i;
      const x = left + (i + (row % 2) * 0.5 + (scatter(index) - 0.5) * 0.7) * gap;
      const y = topAt(x) + (row * 9 + (scatter(index + 31) - 0.5) * 5) * unit;
      if (y > base - 4 * unit) continue;
      groups[Math.floor(scatter(index + 77) * tones.length)]!.push({ x, y, size: (6 + scatter(index + 53) * 4) * unit });
    }
    groups.forEach((crowns, i) => drawCrowns(brush, crowns, tones[i]!, light, unit));
  }

  // Rock faces that are too steep for trees, with bushes growing over their edges.
  const rock = mix(light.rock, light.sand, 0.4);
  for (const [at, up, size] of [[0.875, 0.24, 20], [0.945, 0.36, 24], [0.995, 0.16, 19]] as const) {
    const x = Math.max(width * at, width - (1 - at) * 520 * unit);
    const y = base - tall * up;
    const s = size * unit;
    const face = (points: [across: number, down: number][], color: Rgb) =>
      brush.polygon(points.map(([across, down]) => [x + across * s, y + down * s]), css(color));
    face([[-1.1, 0.9], [-1, 0.1], [-0.6, -0.4], [-0.2, -0.9], [0.35, -0.8], [0.8, -0.3], [1.1, 0.3], [1, 0.9]], rock);
    face([[-1.1, 0.9], [-1, 0.1], [-0.6, -0.4], [-0.45, 0.2], [-0.55, 0.9]], mix(rock, light.treeDark, 0.35));
    face([[-0.2, -0.9], [0.1, -0.85], [0, -0.1], [0.12, 0.9], [-0.18, 0.9], [-0.25, 0]], mix(rock, light.treeDark, 0.25));
    face([[0.35, -0.8], [0.8, -0.3], [0.6, 0.1], [0.42, -0.2]], mix(rock, light.sun, 0.35));
    const bushes: Crown[] = Array.from({ length: 11 }, (_, i) => ({
      x: x + (i < 7 ? (i / 6 - 0.5) * 2.5 : (scatter(i + size) - 0.5) * 1.7) * s,
      y: y + (i < 7 ? 0.95 : -0.75 + scatter(i + size + 5) * 0.5) * s,
      size: (4 + scatter(i + size + 9) * 3.5) * unit,
    }));
    drawCrowns(brush, bushes, tones[size % 3]!, light, unit);
  }
}

/** The low shore: a strip of trees and coconut palms, wooden houses and a sandy beach. */
function drawVillage(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit } = layout;
  const base = farShoreY(layout);
  brush.fade(0, base - 16 * unit, width, 16 * unit, [[0, css(light.skyLow, 0)], [1, css(light.skyLow, 0.3)]]);

  const leaves = [mix(light.tree, light.hillFar, 0.35), mix(light.tree, light.hillFar, 0.1)];
  leaves.forEach((leaf, row) => {
    const crowns: Crown[] = [];
    for (let i = 0; i * 8 * unit < width + 8 * unit; i++) {
      const index = 5400 + row * 211 + i;
      const size = (5 + scatter(index) * 4 - row) * unit;
      crowns.push({ x: (i * 8 + scatter(index + 9) * 6) * unit, y: base - (9 - row * 4 + scatter(index + 17) * 4) * unit, size });
    }
    drawCrowns(brush, crowns, leaf, light, unit);
  });
  for (let i = 0; i * 47 * unit < width; i++) {
    if (scatter(i + 780) < 0.3) continue;
    const x = (i * 47 + scatter(i + 770) * 36) * unit;
    drawPalm(brush, x, base - 2 * unit, (22 + scatter(i + 790) * 14) * unit, scatter(i + 800) - 0.5, light);
  }

  const beach = mix(light.sand, light.sun, 0.2);
  brush.rect(0, base - 3 * unit, width, 5 * unit, css(beach));
  houseSpots(layout).forEach((x, i) => drawHouse(brush, x, base - 2 * unit, unit, i, light));
  brush.rect(0, base + 0.6 * unit, width, 1.4 * unit, css(mix(beach, light.treeDark, 0.3)));
}

function houseSpots({ width, unit }: Layout): number[] {
  const spots: number[] = [];
  for (let i = 0; i * 96 * unit < width * 0.76; i++) spots.push((i * 96 + 30 + scatter(i + 5600) * 46) * unit);
  return spots;
}

/** A small wooden village house on posts. */
function drawHouse(brush: Brush, x: number, ground: number, unit: number, index: number, light: Daylight): void {
  const dim = 0.12 + light.night * 0.45;
  const tone = (color: Rgb) => css(mix(mix(color, light.skyLow, 0.12), light.treeDark, dim));
  const box = (left: number, up: number, w: number, h: number, color: Rgb) =>
    brush.rect(x + left * unit, ground - up * unit, w * unit, h * unit, tone(color));
  const walls: Rgb[] = [[222, 206, 172], [148, 190, 186], [196, 150, 108]];
  const roofs: Rgb[] = [[172, 96, 74], [128, 134, 138], [156, 84, 66]];
  for (const post of [-8, -1, 6]) box(post, 3, 1.4, 4, [96, 80, 68]);
  box(-9, 10, 17, 7.4, walls[index % 3]!);
  box(-2, 8.4, 3, 5.8, [104, 82, 66]);
  for (const left of [-6.6, 3.6]) {
    brush.rect(x + left * unit, ground - 8.2 * unit, 2.8 * unit, 2.8 * unit, css(mix([98, 112, 116], LAMP, light.night * 0.9)));
  }
  brush.polygon(
    [[-11.5, 9.4], [-6, 16.5], [5, 16.5], [10.5, 9.4]].map(([left, up]): [number, number] => [x + left! * unit, ground - up! * unit]),
    tone(roofs[index % 3]!),
  );
  box(-11.5, 10, 22, 1, mix(roofs[index % 3]!, [40, 40, 40], 0.3));
}

function drawPalm(brush: Brush, x: number, ground: number, tall: number, lean: number, light: Daylight): void {
  const top = { x: x + lean * tall * 0.8, y: ground - tall };
  const bend = { x: x + lean * tall * 0.1, y: ground - tall * 0.6 };
  const bark: Rgb = mix([150, 122, 94], light.treeDark, 0.2 + light.night * 0.45);
  brush.curve({ x, y: ground }, bend, top, tall * 0.055, css(bark));
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI + (i / 7) * Math.PI;
    const reach = tall * (0.36 + scatter(i + x) * 0.1);
    const tip = { x: top.x + Math.cos(angle) * reach, y: top.y + Math.sin(angle) * reach * 0.45 + reach * 0.35 };
    const via = { x: top.x + Math.cos(angle) * reach * 0.55, y: top.y + Math.sin(angle) * reach * 0.75 - reach * 0.12 };
    const leaf = mix(light.tree, i % 2 ? light.treeDark : light.sun, i % 2 ? 0.35 : 0.14);
    brush.curve(top, via, tip, tall * 0.075, css(leaf));
  }
}

/** Colours of concrete, dimmed at night. */
function concrete(light: Daylight): { main: Rgb; pale: Rgb; dark: Rgb; white: Rgb } {
  const dim = (color: Rgb) => mix(color, light.treeDark, light.night * 0.4);
  return { main: dim([190, 184, 172]), pale: dim([218, 212, 198]), dark: dim([134, 132, 126]), white: dim([244, 244, 238]) };
}

/** The rest of the jetty, running from the shelter to the hill. */
function drawFarJetty(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit, waterY } = layout;
  const { main, pale, dark, white } = concrete(light);
  const deck = deckY(layout);
  const from = width * HOME_AT - 34 * unit;
  const foot = waterY + 5 * unit;

  // Piles, with their shadows on the water and dark rings where the tide reaches.
  for (let x = from + 7 * unit; x < width + 20 * unit; x += 31 * unit) {
    brush.rect(x + 7 * unit, deck + 4 * unit, 3 * unit, foot - deck - 8 * unit, css(mix(dark, light.waterDeep, 0.4)));
    brush.rect(x, deck + 4 * unit, 4.6 * unit, foot - deck, css(dark));
    brush.rect(x + 2.8 * unit, deck + 4 * unit, 1.8 * unit, foot - deck, css(main));
    brush.rect(x, waterY - 7 * unit, 4.6 * unit, 12 * unit, css(mix(dark, light.waterDeep, 0.5)));
    brush.rect(x - 1.4 * unit, deck + 5 * unit, 7.4 * unit, 2.4 * unit, css(mix(dark, main, 0.4)));
  }
  brush.rect(from, deck + 3.4 * unit, width - from, 2.4 * unit, css(mix(dark, light.waterDeep, 0.25)));
  brush.rect(from, deck, width - from, 4 * unit, css(main));
  brush.rect(from, deck, width - from, 1.3 * unit, css(pale));

  // White railings, with a gap at the shelter's steps.
  const railFrom = width * HOME_AT + 31 * unit;
  for (let x = railFrom; x < width; x += 13 * unit) brush.rect(x, deck - 8.6 * unit, 1.3 * unit, 8.6 * unit, css(white));
  brush.rect(railFrom, deck - 9.2 * unit, width - railFrom, 1.4 * unit, css(white));
  brush.rect(railFrom, deck - 5 * unit, width - railFrom, 0.8 * unit, css(mix(white, main, 0.35)));

  for (const x of farLamps(layout)) {
    brush.rect(x - 0.7 * unit, deck - 45 * unit, 1.4 * unit, 45 * unit, css(white));
    brush.line({ x, y: deck - 45 * unit }, { x: x - 8 * unit, y: deck - 46.5 * unit }, 1.3 * unit, css(white));
    brush.line({ x: x - 5 * unit, y: deck - 45.6 * unit }, { x: x - 10 * unit, y: deck - 46.4 * unit }, 2 * unit, css(mix(mix(dark, white, 0.4), WHITE_LAMP, light.night)));
  }
}

/** The small open shelter at the end of the jetty, with its red roof. */
function drawShelter(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit } = layout;
  const x = width * HOME_AT;
  const deck = deckY(layout);
  const { main, pale, dark, white } = concrete(light);
  const dim = 0.05 + light.night * 0.42;
  const tone = (color: Rgb) => css(mix(color, light.treeDark, dim));
  const shape = (points: [left: number, up: number][], color: string) =>
    brush.polygon(points.map(([left, up]) => [x + left * unit, deck - up * unit]), color);
  const box = (left: number, up: number, w: number, h: number, color: string) =>
    brush.rect(x + left * unit, deck - up * unit, w * unit, h * unit, color);

  // Steps down to the boats.
  const steps: [number, number][] = [[-33, 0]];
  for (let i = 0; i < 6; i++) steps.push([-34 - i * 4, -i * 5], [-34 - i * 4, -(i + 1) * 5]);
  steps.push([-54, -34], [-44, -34], [-26, -4]);
  shape(steps, css(dark));
  for (let i = 0; i < 6; i++) box(-38 - i * 4, -(i + 1) * 5 + 1.4, 5, 1.6, css(pale));
  for (let i = 0; i < 3; i++) box(-36 - i * 8, 7 - i * 10, 1.1, 9, css(white));
  brush.line({ x: x - 34 * unit, y: deck - 8 * unit }, { x: x - 53 * unit, y: deck + 14 * unit }, 1.2 * unit, css(white));

  // Far posts, benches and the low wall, then the near posts.
  for (const post of [-19, 17]) box(post, 23, 1.8, 23, css(mix(white, dark, 0.45)));
  box(-20, 5.4, 40, 1.6, tone([176, 124, 88]));
  for (const leg of [-16, 0, 14]) box(leg, 4, 1.8, 4, css(dark));
  for (const post of [-26, -1.2, 23.6]) {
    box(post, 25, 2.6, 25, css(white));
    box(post, 25, 0.9, 25, css(mix(white, dark, 0.3)));
    box(post - 0.8, 2, 4.2, 2, css(main));
  }
  box(-29, 26, 58, 2.6, css(mix(white, dark, 0.25)));

  // A wide roof with a smaller one on top.
  const red: Rgb = [206, 66, 54];
  const deep: Rgb = [158, 44, 42];
  shape([[-35, 24], [-20, 36], [20, 36], [35, 24]], tone(red));
  shape([[8, 36], [20, 36], [35, 24], [17, 24]], tone(deep));
  for (let i = 0; i < 13; i++) {
    const side = i / 6 - 1;
    brush.line({ x: x + side * 19 * unit, y: deck - 35.4 * unit }, { x: x + side * 33 * unit, y: deck - 24.6 * unit }, 0.6 * unit, tone(i % 2 ? deep : [226, 98, 80]));
  }
  box(-35.5, 24.8, 71, 1.7, tone([236, 224, 208]));
  box(-13, 39, 26, 3.4, css(mix(white, dark, 0.35)));
  shape([[-18, 38], [-6, 48], [6, 48], [18, 38]], tone(red));
  shape([[2, 48], [6, 48], [18, 38], [8, 38]], tone(deep));
  box(-18.5, 38.8, 37, 1.4, tone([236, 224, 208]));
  box(-6.6, 49, 13.2, 1.8, tone(deep));
}

/** Clouds built from many puffs, from back to front: [across, up, size]. */
const BIG_CLOUD = [
  [-14, 74, 19], [8, 80, 24], [30, 68, 18], [-34, 58, 20], [48, 50, 22], [-8, 56, 30], [24, 48, 30],
  [-60, 34, 21], [70, 30, 20], [-38, 34, 28], [48, 26, 27], [4, 28, 32],
  [-92, 9, 13], [-72, 13, 19], [94, 9, 12], [78, 12, 17], [-48, 13, 23], [-20, 12, 23], [16, 11, 22], [48, 11, 22],
] as const;

/** Tall white clouds piled up over the hills. They drift very slowly. */
export function drawBigClouds(brush: Brush, { width, unit, waterY }: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const bright = mix(light.cloud, light.sun, 0.3 * (1 - light.night));
  const shade = mix(light.cloud, mix(light.skyTop, light.mountainShade, 0.4), 0.5);
  for (const [at, low, size] of [[0.5, 0.74, 0.6], [0.04, 0.68, 0.85], [0.8, 0.58, 1.2]] as const) {
    const s = Math.min(size * unit, (waterY * size) / 210);
    const margin = 115 * s;
    const span = width + margin * 2;
    const x = ((at * width + margin + time * 1.3 * unit) % span) - margin;
    const y = waterY * low;
    // Further clouds are lower and paler.
    const haze = (1.2 - size) * 0.65;
    const tone = (color: Rgb) => css(mix(color, light.skyLow, haze));
    ctx.save();
    // Every puff is cut off at the same height, which gives the cloud its flat bottom.
    ctx.beginPath();
    ctx.rect(x - 110 * s, y - 120 * s, 220 * s, 122 * s);
    ctx.clip();
    for (const [across, up, r] of BIG_CLOUD) {
      const cx = x + across * s;
      const cy = y - up * s;
      const puff = ctx.createLinearGradient(cx + r * 0.1 * s, cy - r * s, cx - r * 0.1 * s, Math.min(cy + r * s, y + 3 * s));
      // Puffs near the bottom are in the shade of the rest.
      const dark = 0.3 + 0.7 * Math.max(0, 1 - up / 55);
      puff.addColorStop(0, tone(bright));
      puff.addColorStop(0.45, tone(mix(light.cloud, shade, dark * 0.12)));
      puff.addColorStop(1, tone(mix(light.cloud, shade, dark)));
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.arc(cx, cy, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** What moves: a fishing boat on the swell, and lights at night. */
export function drawJetiLife(brush: Brush, layout: Layout, light: Daylight, time: number, showsBoat: boolean): void {
  const { width, unit, waterY } = layout;
  const deck = deckY(layout);
  for (const x of farLamps(layout)) {
    brush.glow(x - 8 * unit, deck - 45 * unit, 40 * unit, WHITE_LAMP, light.night * 0.6);
  }
  brush.glow(width * HOME_AT, deck - 18 * unit, 44 * unit, LAMP, light.night * 0.5);
  for (const x of houseSpots(layout)) brush.glow(x, farShoreY(layout) - 8 * unit, 15 * unit, LAMP, light.night * 0.55);
  if (!showsBoat) return;
  drawBoat(brush, { x: width * 0.405, y: waterY - 5 * unit + Math.sin(time * 1.1) * unit }, 0.82 * unit, Math.sin(time * 0.9) * 0.025, light);
}

/** A painted wooden fishing boat with a high bow. */
function drawBoat(brush: Brush, { x, y }: Point, size: number, roll: number, light: Daylight): void {
  const { ctx } = brush;
  const tone = (color: Rgb) => css(mix(color, light.treeDark, 0.05 + light.night * 0.42));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(roll);
  ctx.scale(size, size);
  brush.ellipse(0, 1.5, 33, 2.6, css(light.waterDeep, 0.35));
  // Cabin with a blue sheet for a roof.
  for (const post of [-17, -7, 4]) brush.rect(post, -22, 1.3, 15, tone([236, 232, 220]));
  brush.rect(-17, -15, 10, 8, tone([240, 222, 164]));
  brush.rect(-15, -13.4, 6, 3.6, css(mix([92, 122, 134], LAMP, light.night)));
  brush.polygon([[-20, -21], [-17, -25], [6, -25], [9, -21]], tone([48, 118, 178]));
  brush.line({ x: 13, y: -7 }, { x: 13, y: -31 }, 1, tone([150, 110, 80]));
  brush.polygon([[13, -31], [21, -28.6], [13, -26]], tone([240, 196, 66]));
  // The hull, with stripes painted along it.
  const hull = (rise: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-31, -9 + rise);
    ctx.quadraticCurveTo(4, -3 + rise, 36, -17 + rise * 1.5);
    ctx.quadraticCurveTo(31, -3, 23, 2);
    ctx.lineTo(-26, 2);
    ctx.closePath();
    ctx.fill();
  };
  hull(0, tone([246, 242, 230]));
  hull(2.3, tone([204, 62, 52]));
  hull(4.4, tone([246, 242, 230]));
  hull(5.8, tone([44, 108, 140]));
  ctx.restore();
}

/** Soft corals and an old fish trap. `bedAt` gives the height of the sea bed. */
export function paintJetiBed(brush: Brush, { width, unit }: Layout, light: Daylight, bedAt: (x: number) => number): void {
  const { ctx } = brush;
  const colors: Rgb[] = [[214, 122, 112], [226, 164, 104], [160, 116, 168], [214, 186, 112], [196, 122, 142]];
  for (let i = 0; i * 58 * unit < width + 20 * unit; i++) {
    const x = (i * 58 + scatter(i + 810) * 36) * unit;
    if (Math.abs(x - width * 0.83) < 40 * unit) continue;
    const y = bedAt(x) + 5 * unit;
    const size = (14 + scatter(i + 820) * 17) * unit;
    const color = mix(colors[i % colors.length]!, light.waterDeep, 0.34 + light.night * 0.28);
    const dark = css(mix(color, light.waterDeep, 0.35));
    const bright = css(mix(color, light.light, 0.3));
    if (i % 3 === 0) {
      // Branching coral.
      for (let b = 0; b < 7; b++) {
        const angle = -Math.PI / 2 + (b - 3) * 0.3;
        const long = size * (0.85 + scatter(i * 7 + b) * 0.6);
        const tip = { x: x + Math.cos(angle) * long, y: y + Math.sin(angle) * long };
        const fork = { x: x + Math.cos(angle) * long * 0.55, y: y + Math.sin(angle) * long * 0.55 };
        brush.line({ x, y }, tip, 4.2 * unit, b % 2 ? dark : css(color));
        brush.line(fork, { x: fork.x + Math.cos(angle + 0.7) * long * 0.35, y: fork.y + Math.sin(angle + 0.7) * long * 0.35 }, 3.2 * unit, b % 2 ? dark : css(color));
        brush.circle(tip.x, tip.y, 2.2 * unit, bright);
      }
    } else if (i % 3 === 1) {
      // Brain coral.
      brush.ellipse(x, y, size * 0.95, size * 0.78, dark);
      brush.ellipse(x + size * 0.06, y - size * 0.06, size * 0.85, size * 0.68, css(color));
      for (let r = 0; r < 4; r++) {
        const reach = size * (0.72 - r * 0.17);
        brush.curve({ x: x - reach, y: y - size * 0.08 }, { x, y: y - size * (1.25 - r * 0.3) }, { x: x + reach, y: y - size * 0.08 }, 1.5 * unit, r % 2 ? dark : bright);
      }
    } else {
      // Sea fan.
      brush.line({ x, y }, { x, y: y - size * 0.5 }, 3 * unit, dark);
      ctx.fillStyle = css(color, 0.75);
      ctx.beginPath();
      ctx.arc(x, y - size * 0.4, size * 0.85, Math.PI * 1.05, Math.PI * 1.95);
      ctx.lineTo(x, y - size * 0.25);
      ctx.fill();
      for (let v = 0; v < 6; v++) {
        const angle = Math.PI * (1.1 + v * 0.16);
        brush.line({ x, y: y - size * 0.35 }, { x: x + Math.cos(angle) * size * 0.8, y: y - size * 0.4 + Math.sin(angle) * size * 0.8 }, 1.3 * unit, dark);
      }
    }
  }
  drawFishTrap(brush, width * 0.83, bedAt(width * 0.83) + 5 * unit, unit, light);
}

/** A bubu: a round-topped trap of bent sticks and wire net. */
function drawFishTrap(brush: Brush, x: number, y: number, unit: number, light: Daylight): void {
  const { ctx } = brush;
  const tone = (color: Rgb) => css(mix(color, light.waterDeep, 0.3 + light.night * 0.2));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.06);
  ctx.scale(unit, unit);
  const dome = new Path2D();
  dome.moveTo(-31, 0);
  dome.bezierCurveTo(-31, -38, 31, -38, 31, 0);
  dome.closePath();
  ctx.fillStyle = css(light.waterDeep, 0.4);
  ctx.fill(dome);
  ctx.save();
  ctx.clip(dome);
  for (let i = -12; i < 13; i++) {
    brush.line({ x: i * 5 - 16, y: 0 }, { x: i * 5 + 16, y: -32 }, 0.7, tone([176, 178, 160]));
    brush.line({ x: i * 5 + 16, y: 0 }, { x: i * 5 - 16, y: -32 }, 0.7, tone([176, 178, 160]));
  }
  ctx.restore();
  // The way in, which narrows so the fish cannot get out.
  brush.ellipse(-15, -11, 8, 9, css(mix(light.waterDeep, [8, 24, 34], 0.4), 0.9));
  ctx.lineWidth = 2;
  ctx.strokeStyle = tone([190, 146, 92]);
  ctx.beginPath();
  ctx.ellipse(-15, -11, 8, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.stroke(dome);
  for (const reach of [10, 20]) {
    const up = reach === 10 ? -27.6 : -22;
    brush.line({ x: reach, y: 0 }, { x: reach * 0.94, y: up }, 2, tone([164, 122, 76]));
  }
  for (const [mx, my, r] of [[24, -17, 3], [27, -11, 2.4], [2, -28.6, 2.6]] as const) brush.circle(mx, my, r, css(mix(light.weed, light.waterDeep, 0.25)));
  ctx.restore();
}

import type { Brush } from './brush';
import { CONFIG } from '../config';
import type { PlaceId } from '../game/types';
import { css, getDaylight, mix, type Daylight, type Rgb } from './daylight';
import { drawSprite, StillLayer } from './layer';
import { computeLayout, type Box, type Layout } from './layout';
import { drawIceLife, drawAurora, drawReefLife, paintIceShore, paintReefShore } from './places';

const STAR: Rgb = [255, 250, 230];
export const LAMP: Rgb = [255, 205, 120];
/** Where the cabin, hut or igloo stands, as part of the width. */
export const HOME_AT = 0.62;

/** A fixed "random" number from 0 to 1 for each index, so scenery never jumps around. */
export function scatter(index: number): number {
  const value = Math.sin(index * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

const shore = new StillLayer();

/** Everything above the water: sky, mountains, hills, forest and cabin. */
export function drawBackground(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  drawSky(brush, layout, light, time);
  if (light.place === 'ice') drawAurora(brush, layout, light, time);
  drawClouds(brush, layout, light, time);
  drawBirds(brush, layout, light, time);
  const { width, unit, waterY } = layout;
  const top = Math.max(0, waterY - 200 * unit);
  const area = { x: 0, y: top, width, height: waterY + 5 * unit - top };
  shore.draw(brush, layout, area, light.step, (still) => paintShore(still, layout, light));
  if (light.place === 'reef') drawReefLife(brush, layout, light, time);
  else if (light.place === 'ice') drawIceLife(brush, layout, light, time);
  else drawCabinLife(brush, layout, light, time);
}

function paintShore(brush: Brush, layout: Layout, light: Daylight): void {
  if (light.place === 'reef') return paintReefShore(brush, layout, light);
  if (light.place === 'ice') return paintIceShore(brush, layout, light);
  drawMountains(brush, layout, light);
  drawHill(brush, layout, light.hillFar, light, 50, 14, 0.7);
  drawForest(brush, layout, light.tree, light, true);
  drawHill(brush, layout, light.hillNear, light, 26, 9, 2.4);
  drawMeadow(brush, layout, light);
  drawCabin(brush, layout, light);
  drawForest(brush, layout, light.treeDark, light, false);
  drawWaterside(brush, layout, light);
}

function drawSky(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { width, unit, waterY } = layout;
  const { ctx } = brush;
  brush.fade(0, 0, width, waterY + 4, [
    [0, css(light.skyTop)],
    [0.55, css(light.skyMiddle)],
    [0.95, css(light.skyLow)],
  ]);

  if (light.night > 0.3) {
    for (let i = 0; i < 70; i++) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * (1 + scatter(i + 40)) + i);
      ctx.globalAlpha = (light.night - 0.3) * twinkle;
      const y = scatter(i + 70) ** 1.4 * waterY * 0.75;
      brush.circle(scatter(i) * width, y, (0.6 + scatter(i + 9)) * unit, css(STAR));
    }
    ctx.globalAlpha = 1;
  }

  const sky = waterY * 0.92;
  const sun = { x: width * 0.74, y: waterY - light.sunHeight * sky };
  // Rain clouds make the sun pale and take away most of its glow.
  const glow = 0.75 * (1 - light.night * 0.6) * (1 - light.rain * 0.7);
  brush.glow(sun.x, sun.y, 190 * unit, light.sun, glow);
  brush.circle(sun.x, sun.y, 27 * unit, css(mix(light.sun, [236, 222, 210], light.rain * 0.7)));

  const moon = { x: width * 0.66, y: waterY - light.moonHeight * sky };
  brush.glow(moon.x, moon.y, 120 * unit, STAR, 0.35 * light.night);
  brush.circle(moon.x, moon.y, 20 * unit, css([244, 240, 220]));
  brush.circle(moon.x - 6 * unit, moon.y - 4 * unit, 4 * unit, css([224, 220, 204]));
  brush.circle(moon.x + 6 * unit, moon.y + 6 * unit, 3 * unit, css([224, 220, 204]));
}

function drawClouds(brush: Brush, { width, unit, waterY }: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  for (let i = 0; i < 6; i++) {
    const size = (0.55 + scatter(i + 5) * 0.75) * unit;
    const margin = 90 * size;
    const span = width + margin * 2;
    const x = ((scatter(i + 20) * span + time * (1.5 + size * 2)) % span) - margin;
    const y = waterY * (0.16 + ((i * 0.37) % 1) * 0.42);
    ctx.globalAlpha = 0.45 + scatter(i) * 0.4;
    // Bright on top and shaded underneath, so the clouds look puffy.
    const puff = ctx.createLinearGradient(0, y - 35 * size, 0, y + 9 * size);
    puff.addColorStop(0, css(mix(light.cloud, light.sun, 0.35)));
    puff.addColorStop(0.55, css(light.cloud));
    puff.addColorStop(1, css(mix(light.cloud, light.skyTop, 0.45)));
    ctx.fillStyle = puff;
    // One path, so the overlapping puffs do not show through each other.
    ctx.beginPath();
    ctx.roundRect(x - 52 * size, y - 8 * size, 104 * size, 16 * size, 8 * size);
    for (const [dx, dy, r] of [[-24, -9, 14], [0, -16, 19], [24, -8, 13]] as const) {
      ctx.moveTo(x + (dx + r) * size, y + dy * size);
      ctx.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawMountains(brush: Brush, { width, unit, waterY }: Layout, light: Daylight): void {
  const tallest = Math.min(waterY * 0.46, 185 * unit);
  const peaks: [at: number, tall: number][] = [
    [0.02, 0.62], [0.95, 0.7], [0.3, 0.72], [0.68, 0.6], [0.14, 0.92], [0.5, 1], [0.84, 0.86],
  ];
  peaks.forEach(([at, tall], i) => {
    const x = width * at;
    const h = tallest * tall;
    const half = Math.max(width * 0.17, h * 0.75);
    const top = waterY - h;
    // Later peaks stand in front, so they are drawn a little stronger.
    const haze = 0.45 * (1 - i / peaks.length);
    const face = css(mix(light.mountain, light.skyLow, haze));
    const shade = css(mix(light.mountainShade, light.skyLow, haze));
    const snow = css(mix(light.snow, light.skyLow, haze));
    brush.polygon([[x - half, waterY], [x, top], [x + half, waterY]], face);
    brush.polygon([[x, top], [x + half, waterY], [x + half * 0.2, waterY], [x - half * 0.08, top + h * 0.45]], shade);
    // Rocky faces: darker cuts on the lit side, lighter ones on the shaded side.
    const cut = css(mix(mix(light.mountain, light.mountainShade, 0.6), light.skyLow, haze));
    const lit = css(mix(mix(light.mountainShade, light.mountain, 0.55), light.skyLow, haze));
    for (let c = 0; c < 9; c++) {
      const down = 0.22 + scatter(i * 9 + c) * 0.58;
      const side = c % 3 === 0 ? 1 : -1;
      const cx = x + side * half * down * (0.12 + scatter(i * 9 + c + 200) * 0.62);
      const cy = top + h * down;
      const size = h * (0.08 + scatter(i * 9 + c + 300) * 0.12);
      brush.polygon(
        [[cx, cy], [cx + side * size * 0.75, cy + size * 1.3], [cx + side * size * 0.1, cy + size * 0.95]],
        side < 0 ? cut : lit,
      );
    }
    const s = 0.27;
    brush.polygon(
      [
        [x, top],
        [x + half * s, top + h * s],
        [x + half * s * 0.45, top + h * s * 0.8],
        [x + half * s * 0.1, top + h * s * 1.25],
        [x - half * s * 0.35, top + h * s * 0.85],
        [x - half * s, top + h * s],
      ],
      snow,
    );
    // The snow is in shadow on the far side, with a few streaks running down.
    brush.polygon(
      [[x, top], [x + half * s, top + h * s], [x + half * s * 0.45, top + h * s * 0.8], [x + half * s * 0.12, top + h * s]],
      css(mix(mix(light.snow, light.mountainShade, 0.35), light.skyLow, haze)),
    );
    for (const [side, start, long] of [[-0.55, 0.3, 0.16], [-0.3, 0.36, 0.13], [0.6, 0.31, 0.15]] as const) {
      const sx = x + side * half * start;
      const sy = top + h * start;
      brush.polygon([[sx, sy], [sx + h * 0.018, sy + h * 0.02], [sx + side * h * long * 0.5, sy + h * long]], snow);
    }
  });
  // Mist where the mountains meet the forest.
  brush.fade(0, waterY - tallest * 0.45, width, tallest * 0.45, [
    [0, css(light.skyLow, 0)],
    [1, css(light.skyLow, 0.75)],
  ]);
}

const hillTop = (x: number, unit: number, tall: number, roll: number, shift: number) =>
  (tall + Math.sin(x / (120 * unit) + shift) * roll + Math.sin(x / (47 * unit) + shift * 3) * roll * 0.35) * unit;

export function drawHill(
  brush: Brush,
  { width, unit, waterY }: Layout,
  color: Rgb,
  light: Daylight,
  tall: number,
  roll: number,
  shift: number,
): void {
  const { ctx } = brush;
  const topAt = (x: number) => waterY - hillTop(x, unit, tall, roll, shift);
  const shade = ctx.createLinearGradient(0, waterY - (tall + roll) * unit, 0, waterY);
  shade.addColorStop(0, css(mix(color, light.sun, 0.22)));
  shade.addColorStop(0.45, css(color));
  shade.addColorStop(1, css(mix(color, light.treeDark, 0.4)));
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(0, waterY + 4 * unit);
  for (let x = 0; x <= width + 10 * unit; x += 10 * unit) ctx.lineTo(x, topAt(x));
  ctx.lineTo(width + 10 * unit, waterY + 4 * unit);
  ctx.fill();

  if (light.place === 'ice' || (light.place === 'reef' && tall < 20)) return;
  // Grass tufts all over the slope.
  const tones = [css(mix(color, light.treeDark, 0.35), 0.6), css(mix(color, light.sun, 0.35), 0.55)];
  ctx.lineWidth = 0.8 * unit;
  tones.forEach((tone, t) => {
    ctx.strokeStyle = tone;
    ctx.beginPath();
    for (let i = 0; i * 9 * unit < width; i++) {
      if ((i % 3 === 0) !== (t === 1)) continue;
      const x = (i * 9 + scatter(i + shift * 100) * 9) * unit;
      const y = topAt(x) + scatter(i + shift * 50 + 7) ** 1.5 * (waterY - topAt(x)) + 2 * unit;
      const blade = (2 + scatter(i + 13) * 2.5) * unit;
      ctx.moveTo(x - blade * 0.5, y - blade);
      ctx.lineTo(x, y);
      ctx.lineTo(x + blade * 0.6, y - blade * 0.9);
    }
    ctx.stroke();
  });
}

function drawMeadow(brush: Brush, { width, unit, waterY }: Layout, light: Daylight): void {
  const petals: Rgb[] = [[245, 240, 225], [242, 196, 92], [226, 130, 130], [170, 150, 215]];
  for (let i = 0; i * 21 * unit < width; i++) {
    if (scatter(i + 410) < 0.35) continue;
    const x = (i * 21 + scatter(i + 420) * 21) * unit;
    const y = waterY - (6 + scatter(i + 430) * 14) * unit;
    const petal = petals[i % petals.length]!;
    const color = css(mix(petal, light.hillNear, 0.15 + light.night * 0.5));
    for (const [dx, dy] of [[0, 0], [3, 1.5], [-2.5, 2]] as const) {
      brush.circle(x + dx * unit, y + dy * unit, 1.1 * unit, color);
    }
  }
}

/** Rows of pines. More are drawn on wider screens. */
export function drawForest(brush: Brush, { width, unit, waterY }: Layout, color: Rgb, light: Daylight, isBack: boolean): void {
  const seed = isBack ? 100 : 200;
  const gap = (isBack ? 13 : 14) * unit;
  for (let i = 0; i * gap < width + gap; i++) {
    // Leave clearings, so the forest does not look like a fence.
    if (scatter(i * 0.31 + seed) < (isBack ? 0.18 : 0.55)) continue;
    const x = i * gap + (scatter(i + seed) - 0.5) * gap;
    if (!isBack && Math.abs(x - width * HOME_AT) < 36 * unit) continue;
    const h = (isBack ? 24 : 34) * (0.7 + scatter(i + seed + 50) * 0.75) * unit;
    const ground = isBack ? waterY - hillTop(x, unit, 50, 14, 0.7) + 5 * unit : waterY - 5 * unit;
    drawPine(brush, x, ground, h, color, light);
  }
}

const PREVIEW = { x: 0, y: 0, width: 400, height: 280 };

/** A small daytime picture of a place, filling `box`. */
export function drawPreview(brush: Brush, place: PlaceId, box: Box, radius: number): void {
  const { ctx } = brush;
  const scale = Math.max(box.width / PREVIEW.width, box.height / PREVIEW.height);
  const density = scale * ctx.getTransform().a;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.width, box.height, radius);
  ctx.clip();
  ctx.translate(box.x + (box.width - PREVIEW.width * scale) / 2, box.y + (box.height - PREVIEW.height * scale) / 2);
  ctx.scale(scale, scale);
  drawSprite(brush, `place:${place}`, PREVIEW, density, (sprite) => {
    const daytime = CONFIG.scenery.dayLength * 0.8;
    const light = getDaylight(daytime, place);
    const layout = computeLayout(PREVIEW.width, PREVIEW.height);
    drawSky(sprite, layout, light, daytime);
    drawClouds(sprite, layout, light, daytime);
    paintShore(sprite, layout, light);
    const { waterY } = layout;
    sprite.fade(0, waterY, PREVIEW.width, PREVIEW.height - waterY, [
      [0, css(light.waterTop)],
      [0.4, css(light.waterMiddle)],
      [1, css(light.waterDeep)],
    ]);
  });
  ctx.restore();
}

/** A pine lit from the right, with jagged branches and a soft shadow on the ground. */
function drawPine(brush: Brush, x: number, ground: number, h: number, color: Rgb, light: Daylight): void {
  brush.ellipse(x - h * 0.08, ground, h * 0.26, h * 0.04, css(light.treeDark, 0.4));
  brush.rect(x - h * 0.035, ground - h * 0.2, h * 0.07, h * 0.2, css(mix([98, 70, 54], color, 0.45)));
  const dark = css(mix(color, light.waterDeep, 0.25));
  const main = css(color);
  const bright = css(mix(color, light.sun, 0.3));
  for (let tier = 0; tier < 4; tier++) {
    const base = ground - h * (0.12 + tier * 0.2);
    const half = h * (0.28 - tier * 0.052);
    const top = base - h * 0.33;
    brush.polygon(
      [
        [x, top],
        [x + half, base],
        [x + half * 0.62, base - h * 0.025],
        [x + half * 0.34, base + h * 0.02],
        [x, base - h * 0.015],
        [x - half * 0.36, base + h * 0.02],
        [x - half * 0.64, base - h * 0.025],
        [x - half, base],
      ],
      main,
    );
    brush.polygon([[x, top], [x, base - h * 0.015], [x - half * 0.36, base + h * 0.02], [x - half, base]], dark);
    if (light.place === 'ice') {
      const snow = css(light.snow);
      brush.polygon([[x, top], [x + half * 0.5, top + h * 0.17], [x + half * 0.2, top + h * 0.13], [x, top + h * 0.17], [x - half * 0.25, top + h * 0.13], [x - half * 0.5, top + h * 0.17]], snow);
      continue;
    }
    brush.line({ x: x + half * 0.12, y: top + h * 0.1 }, { x: x + half * 0.8, y: base - h * 0.03 }, h * 0.016, bright);
  }
}

export function homeSpot({ width, unit, waterY }: Layout): { x: number; ground: number } {
  return { x: width * HOME_AT, ground: waterY - 12 * unit };
}

function drawCabin(brush: Brush, layout: Layout, light: Daylight): void {
  const { unit } = layout;
  const { x, ground } = homeSpot(layout);
  const dim = 0.18 + light.night * 0.4;
  const tone = (color: Rgb) => css(mix(color, light.treeDark, dim));
  const box = (left: number, up: number, w: number, h: number, color: Rgb) =>
    brush.rect(x + left * unit, ground - up * unit, w * unit, h * unit, tone(color));

  brush.ellipse(x, ground + 4 * unit, 30 * unit, 4 * unit, css(light.treeDark, 0.35));

  // Stone chimney.
  box(9, 40, 7, 20, [128, 120, 116]);
  for (let row = 0; row < 4; row++) box(9 + (row % 2) * 3, 38 - row * 4, 3.4, 2.4, [154, 146, 138]);
  box(8, 41, 9, 2.4, [98, 92, 92]);

  // Log walls with round ends.
  box(-18, 20, 36, 24, [158, 114, 84]);
  for (let row = 0; row < 6; row++) {
    box(-18, 20 - row * 4, 36, 0.9, [106, 72, 54]);
    box(-18, 19 - row * 4, 36, 0.8, [186, 140, 104]);
    for (const end of [-18, 18]) {
      brush.circle(x + end * unit, ground - (18 - row * 4) * unit, 2 * unit, tone([136, 95, 70]));
      brush.circle(x + end * unit, ground - (18 - row * 4) * unit, 0.9 * unit, tone([190, 146, 108]));
    }
  }

  // Roof with rows of shingles.
  const roofLeft = 25;
  const roofTop = 38;
  const edge = (up: number) => roofLeft * (1 - (up - 18) / (roofTop - 18));
  brush.polygon(
    [[x - roofLeft * unit, ground - 18 * unit], [x, ground - roofTop * unit], [x + roofLeft * unit, ground - 18 * unit]],
    tone([128, 72, 66]),
  );
  for (let up = 20; up < roofTop - 2; up += 3.6) {
    const reach = edge(up);
    box(-reach, up, reach * 2, 0.8, [94, 50, 50]);
    for (let shingle = -reach + 3; shingle < reach - 1; shingle += 4.4) box(shingle, up + 3, 0.7, 3, [98, 54, 52]);
  }
  brush.line({ x: x - 26 * unit, y: ground - 17.6 * unit }, { x, y: ground - 38.6 * unit }, 1.8 * unit, tone([164, 104, 88]));
  brush.line({ x: x + 26 * unit, y: ground - 17.6 * unit }, { x, y: ground - 38.6 * unit }, 1.8 * unit, tone([104, 58, 54]));

  // Door, step, and a window with shutters and a flower box.
  box(3, 13, 9, 17, [92, 62, 50]);
  box(4, 12, 7, 15, [122, 82, 62]);
  box(7.2, 12, 0.6, 15, [92, 62, 50]);
  brush.circle(x + 10 * unit, ground - 4 * unit, 0.8 * unit, css(LAMP));
  box(1.5, -3.4, 12, 2, [142, 134, 126]);
  box(-15, 15, 13, 11, [92, 62, 50]);
  brush.rect(x - 13.5 * unit, ground - 14 * unit, 10 * unit, 9 * unit, css(mix([200, 220, 220], LAMP, 0.3 + light.night * 0.7)));
  box(-9, 14, 0.9, 9, [92, 62, 50]);
  box(-13.5, 10, 10, 0.9, [92, 62, 50]);
  box(-15, 4.4, 13, 2.2, [142, 96, 70]);
  for (let i = 0; i < 5; i++) {
    const bloom: Rgb = i % 2 === 0 ? [226, 110, 104] : [242, 196, 92];
    brush.circle(x + (-13.6 + i * 2.6) * unit, ground - 5 * unit, 1.2 * unit, tone(bloom));
  }

  // Firewood.
  for (const [lx, ly] of [[22, 0], [26, 0], [30, 0], [24, 3.4], [28, 3.4], [26, 6.8]] as const) {
    const log = { x: x + lx * unit, y: ground + (2 - ly) * unit };
    brush.circle(log.x, log.y, 2.1 * unit, tone([112, 78, 58]));
    brush.circle(log.x, log.y, 1.3 * unit, tone([204, 162, 118]));
  }
}

/** The cabin's moving parts: chimney smoke and warm light from the window. */
function drawCabinLife(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const { unit } = layout;
  const { x, ground } = homeSpot(layout);
  for (let i = 0; i < 6; i++) {
    const age = (time * 0.13 + i / 6) % 1;
    ctx.globalAlpha = 0.38 * (1 - age);
    const drift = (13 + age * 24 + Math.sin(time + i) * 2) * unit;
    brush.circle(x + drift, ground - (43 + age * 48) * unit, (2.5 + age * 8) * unit, css(light.cloud));
  }
  ctx.globalAlpha = 1;
  const flicker = 1 + Math.sin(time * 7) * 0.05;
  brush.glow(x - 8 * unit, ground - 10 * unit, 46 * unit, LAMP, light.night * 0.6 * flicker);
}

/** Stones and reeds where the land meets the lake. */
export function drawWaterside(brush: Brush, { width, unit, waterY, dockEnd }: Layout, light: Daylight): void {
  const stone = mix(light.rock, light.sand, 0.4);
  for (let i = 0; i * 17 * unit < width; i++) {
    if (scatter(i + 510) < 0.4) continue;
    const x = (i * 17 + scatter(i + 520) * 15) * unit;
    const size = (2.5 + scatter(i + 530) * 5) * unit;
    const y = waterY - size * 0.1;
    brush.ellipse(x, y, size * 1.4, size, css(mix(stone, light.treeDark, 0.35)));
    brush.ellipse(x + size * 0.15, y - size * 0.25, size * 1.05, size * 0.62, css(stone));
    brush.ellipse(x + size * 0.3, y - size * 0.45, size * 0.5, size * 0.22, css(mix(stone, light.sun, 0.45)));
  }
  if (light.place !== 'lake') return;
  const reed = css(mix(light.weed, light.treeDark, 0.35));
  const reedLight = css(mix(light.weed, light.sun, 0.25));
  for (let i = 0; i * 74 * unit < width; i++) {
    const middle = (i * 74 + scatter(i + 540) * 50) * unit;
    if (middle < dockEnd + 12 * unit) continue;
    for (let blade = 0; blade < 6; blade++) {
      const x = middle + (blade - 2.5) * 2.6 * unit;
      const tall = (11 + scatter(i * 6 + blade + 550) * 15) * unit;
      const lean = (blade - 2.5) * 1.8 * unit;
      const tip = { x: x + lean, y: waterY - tall };
      brush.curve({ x, y: waterY + 3 * unit }, { x, y: waterY - tall * 0.6 }, tip, 1.2 * unit, blade % 2 ? reed : reedLight);
      if (blade % 3 === 1) {
        brush.rounded(tip.x - 1.4 * unit, tip.y - 1 * unit, 2.8 * unit, 6.5 * unit, 1.4 * unit, css(mix([112, 72, 50], light.treeDark, 0.2 + light.night * 0.3)));
      }
    }
  }
}

function drawBirds(brush: Brush, { width, unit, waterY }: Layout, light: Daylight, time: number): void {
  if (light.night > 0.6) return;
  const { ctx } = brush;
  const span = width + 200 * unit;
  const lead = ((time * 16 * unit + width * 0.3) % span) - 100 * unit;
  ctx.globalAlpha = 0.6 * (1 - light.night / 0.6);
  for (let i = 0; i < 5; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const row = Math.ceil(i / 2);
    const x = lead - row * 15 * unit;
    const y = waterY * 0.27 + side * row * 7 * unit + Math.sin(time * 0.7) * 5 * unit;
    const flap = Math.sin(time * 7 + i) * 3.5 * unit;
    const color = css(light.mountainShade);
    brush.curve({ x: x - 7 * unit, y: y - flap }, { x: x - 3 * unit, y: y - 3 * unit }, { x, y }, 1.6 * unit, color);
    brush.curve({ x, y }, { x: x + 3 * unit, y: y - 3 * unit }, { x: x + 7 * unit, y: y - flap }, 1.6 * unit, color);
  }
  ctx.globalAlpha = 1;
}

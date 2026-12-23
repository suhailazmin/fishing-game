import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import type { Layout } from './layout';
import { drawForest, drawHill, drawMountains, drawWaterside, homeSpot, HOME_AT, LAMP, scatter } from './scene';

/** The parts of the scenery that only Palm Reef and Frost Bay have. */

// ---------- Palm Reef ----------

const volcanoSpot = ({ width, unit, waterY }: Layout) => {
  const tall = Math.min(waterY * 0.42, 165 * unit);
  return { x: width * 0.46, top: waterY - tall, tall };
};

export function paintReefShore(brush: Brush, layout: Layout, light: Daylight): void {
  drawVolcano(brush, layout, light);
  drawHill(brush, layout, light.hillFar, light, 32, 13, 1.9);
  drawJungle(brush, layout, light);
  drawHill(brush, layout, mix(light.sand, light.sun, 0.25), light, 15, 4, 0.4);
  drawHut(brush, layout, light);
  drawPalms(brush, layout, light);
  drawWaterside(brush, layout, light);
}

function drawVolcano(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit, waterY } = layout;
  const { x, top, tall } = volcanoSpot(layout);
  const far = css(mix(light.mountain, light.skyLow, 0.45));
  for (const [at, reach, high] of [[0.08, 0.2, 0.34], [0.86, 0.24, 0.42], [0.7, 0.14, 0.26]] as const) {
    const middle = width * at;
    const half = width * reach;
    brush.curve({ x: middle - half, y: waterY }, { x: middle, y: waterY - tall * high * 2 }, { x: middle + half, y: waterY }, unit, far);
    brush.ctx.fillStyle = far;
    brush.ctx.fill();
  }
  const half = Math.max(tall * 1.25, width * 0.2);
  const rim = tall * 0.15;
  const face = css(mix(light.mountain, light.skyLow, 0.1));
  const shade = css(light.mountainShade);
  brush.polygon(
    [[x - half, waterY], [x - half * 0.45, waterY - tall * 0.42], [x - rim, top], [x + rim, top + 3 * unit], [x + half * 0.45, waterY - tall * 0.42], [x + half, waterY]],
    face,
  );
  brush.polygon(
    [[x + rim * 0.2, top + 2 * unit], [x + rim, top + 3 * unit], [x + half * 0.45, waterY - tall * 0.42], [x + half, waterY], [x + half * 0.15, waterY], [x + half * 0.08, waterY - tall * 0.5]],
    shade,
  );
  // Gullies down the sides, green lower slopes and a warm crater.
  for (let i = 0; i < 7; i++) {
    const side = i / 6 - 0.5;
    const down = 0.32 + scatter(i + 710) * 0.24;
    // Stay inside the slope, which gets wider further down.
    const slope = rim + (half * 0.45 - rim) * (down / 0.58);
    const from = { x: x + side * rim * 1.6, y: top + (8 + scatter(i + 700) * 12) * unit };
    const to = { x: x + side * slope * 1.6, y: top + tall * down };
    brush.curve(from, { x: from.x + (to.x - from.x) * 0.4, y: (from.y + to.y) / 2 }, to, 1.8 * unit, side < 0 ? shade : face);
  }
  brush.fade(0, waterY - tall * 0.4, width, tall * 0.4, [[0, css(light.skyLow, 0)], [1, css(light.skyLow, 0.6)]]);
  brush.ellipse(x, top + 2 * unit, rim, 3.4 * unit, css(mix([120, 60, 50], light.mountainShade, 0.3)));
  brush.ellipse(x, top + 2.6 * unit, rim * 0.7, 2 * unit, css([240, 130, 74]));
}

/** Round treetops along the green hill. */
function drawJungle(brush: Brush, { width, unit, waterY }: Layout, light: Daylight): void {
  for (let i = 0; i * 15 * unit < width + 15 * unit; i++) {
    if (scatter(i * 0.4 + 720) < 0.25) continue;
    const x = (i * 15 + scatter(i + 730) * 12) * unit;
    const size = (8 + scatter(i + 740) * 7) * unit;
    const y = waterY - (20 + scatter(i + 750) * 14) * unit;
    const leaf = mix(light.tree, light.hillFar, scatter(i + 760) * 0.4);
    brush.circle(x, y, size, css(mix(leaf, light.treeDark, 0.55)));
    brush.circle(x + size * 0.15, y - size * 0.18, size * 0.82, css(leaf));
    brush.circle(x + size * 0.35, y - size * 0.4, size * 0.38, css(mix(leaf, light.sun, 0.28)));
  }
}

function drawPalms(brush: Brush, { width, unit, waterY }: Layout, light: Daylight): void {
  for (let i = 0; i * 58 * unit < width; i++) {
    const x = (i * 58 + scatter(i + 770) * 44) * unit;
    if (scatter(i + 780) < 0.25 || Math.abs(x - width * HOME_AT) < 32 * unit) continue;
    drawPalm(brush, x, waterY - 7 * unit, (46 + scatter(i + 790) * 30) * unit, scatter(i + 800) - 0.5, light);
  }
}

function drawPalm(brush: Brush, x: number, ground: number, tall: number, lean: number, light: Daylight): void {
  const top = { x: x + lean * tall * 0.8, y: ground - tall };
  const bend = { x: x + lean * tall * 0.1, y: ground - tall * 0.6 };
  const at = (t: number) => ({
    x: (1 - t) ** 2 * x + 2 * t * (1 - t) * bend.x + t * t * top.x,
    y: (1 - t) ** 2 * ground + 2 * t * (1 - t) * bend.y + t * t * top.y,
  });
  const bark: Rgb = mix([164, 122, 86], light.treeDark, 0.15 + light.night * 0.45);
  brush.ellipse(x - tall * 0.06, ground, tall * 0.2, tall * 0.03, css(light.treeDark, 0.35));
  brush.curve({ x, y: ground }, bend, top, tall * 0.075, css(mix(bark, light.treeDark, 0.35)));
  brush.curve({ x: x + tall * 0.01, y: ground }, { x: bend.x + tall * 0.01, y: bend.y }, top, tall * 0.045, css(bark));
  for (let ring = 1; ring < 9; ring++) {
    const { x: rx, y: ry } = at(ring / 9);
    brush.line({ x: rx - tall * 0.03, y: ry }, { x: rx + tall * 0.03, y: ry + tall * 0.008 }, tall * 0.012, css(mix(bark, light.treeDark, 0.6)));
  }
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI + (i / 7) * Math.PI;
    const reach = tall * (0.38 + scatter(i + x) * 0.1);
    const tip = { x: top.x + Math.cos(angle) * reach, y: top.y + Math.sin(angle) * reach * 0.45 + reach * 0.35 };
    const via = { x: top.x + Math.cos(angle) * reach * 0.55, y: top.y + Math.sin(angle) * reach * 0.75 - reach * 0.12 };
    const leaf = mix(light.tree, i % 2 ? light.treeDark : light.sun, i % 2 ? 0.35 : 0.14);
    for (let blade = 1; blade < 8; blade++) {
      const t = blade / 8;
      const from = {
        x: (1 - t) ** 2 * top.x + 2 * t * (1 - t) * via.x + t * t * tip.x,
        y: (1 - t) ** 2 * top.y + 2 * t * (1 - t) * via.y + t * t * tip.y,
      };
      const drop = reach * 0.3 * Math.sin(t * Math.PI * 0.85 + 0.3);
      brush.line(from, { x: from.x + Math.cos(angle) * drop * 0.5, y: from.y + drop }, tall * 0.028, css(leaf));
    }
    brush.curve(top, via, tip, tall * 0.026, css(mix(leaf, light.sun, 0.15)));
  }
  for (const [dx, dy] of [[-0.03, 0.04], [0.035, 0.045], [0, 0.065]] as const) {
    brush.circle(top.x + dx * tall, top.y + dy * tall, tall * 0.032, css(mix([110, 74, 50], light.treeDark, 0.2)));
  }
}

/** A beach hut on short legs with a straw roof. */
function drawHut(brush: Brush, layout: Layout, light: Daylight): void {
  const { unit } = layout;
  const { x, ground } = homeSpot(layout);
  const dim = 0.1 + light.night * 0.45;
  const tone = (color: Rgb) => css(mix(color, light.treeDark, dim));
  const box = (left: number, up: number, w: number, h: number, color: Rgb) =>
    brush.rect(x + left * unit, ground - up * unit, w * unit, h * unit, tone(color));
  brush.ellipse(x, ground + 5 * unit, 28 * unit, 3 * unit, css(light.treeDark, 0.3));
  for (const leg of [-17, -6, 5, 15]) box(leg, 2, 2.4, 8, [112, 80, 58]);
  box(-20, 3, 40, 2.6, [150, 108, 76]);
  box(-17, 21, 34, 18, [214, 176, 122]);
  for (let i = 0; i < 9; i++) box(-17 + i * 4, 21, 0.8, 18, [176, 136, 90]);
  box(-13.5, 16, 10, 9, [122, 84, 60]);
  brush.rect(x - 12.4 * unit, ground - 15 * unit, 7.8 * unit, 7 * unit, css(mix([190, 220, 220], LAMP, 0.3 + light.night * 0.7)));
  box(3, 16, 8, 13.4, [122, 84, 60]);
  box(4, 15, 6, 12.4, [86, 164, 160]);
  brush.polygon(
    [[x - 25 * unit, ground - 18 * unit], [x - 9 * unit, ground - 37 * unit], [x + 9 * unit, ground - 37 * unit], [x + 25 * unit, ground - 18 * unit]],
    tone([206, 164, 92]),
  );
  for (let i = 0; i < 17; i++) {
    const side = i / 8 - 1;
    const from = { x: x + side * 9 * unit, y: ground - 36.5 * unit };
    const to = { x: x + side * 26 * unit, y: ground - (16 - (i % 3)) * unit };
    brush.line(from, to, 1.1 * unit, tone(i % 2 ? [172, 130, 66] : [230, 194, 124]));
  }
  brush.rounded(x - 10.5 * unit, ground - 39 * unit, 21 * unit, 3.6 * unit, 1.6 * unit, tone([164, 122, 64]));
  // A surfboard leaning on the wall.
  brush.ellipse(x + 23 * unit, ground - 9 * unit, 3.2 * unit, 13 * unit, tone([238, 238, 226]));
  brush.ellipse(x + 23 * unit, ground - 9 * unit, 1 * unit, 12 * unit, tone([226, 104, 92]));
}

export function drawReefLife(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const { unit } = layout;
  const volcano = volcanoSpot(layout);
  brush.glow(volcano.x, volcano.top, 34 * unit, [255, 130, 70], 0.25 + light.night * 0.45);
  for (let i = 0; i < 7; i++) {
    const age = (time * 0.07 + i / 7) % 1;
    ctx.globalAlpha = 0.4 * Math.sin(age * Math.PI);
    const drift = (age * 38 + Math.sin(time * 0.6 + i) * 3) * unit;
    brush.circle(volcano.x + drift, volcano.top - age * 52 * unit, (4 + age * 13) * unit, css(light.cloud));
  }
  ctx.globalAlpha = 1;
  const { x, ground } = homeSpot(layout);
  brush.glow(x - 8 * unit, ground - 11 * unit, 44 * unit, LAMP, light.night * 0.6);
}

/** Bright corals and an old treasure chest. `bedAt` gives the height of the sea bed. */
export function paintReefBed(brush: Brush, { width, unit }: Layout, light: Daylight, bedAt: (x: number) => number): void {
  const colors: Rgb[] = [[240, 118, 124], [250, 170, 92], [196, 122, 208], [246, 206, 104], [236, 128, 176]];
  for (let i = 0; i * 44 * unit < width + 20 * unit; i++) {
    const x = (i * 44 + scatter(i + 810) * 30) * unit;
    if (Math.abs(x - width * 0.83) < 34 * unit) continue;
    const y = bedAt(x) + 5 * unit;
    const size = (17 + scatter(i + 820) * 20) * unit;
    const color = mix(colors[i % colors.length]!, light.waterDeep, 0.2 + light.night * 0.35);
    const dark = css(mix(color, light.waterDeep, 0.35));
    const bright = css(mix(color, light.light, 0.35));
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
      // Fan coral.
      brush.line({ x, y }, { x, y: y - size * 0.5 }, 3 * unit, dark);
      brush.ctx.fillStyle = css(color, 0.75);
      brush.ctx.beginPath();
      brush.ctx.arc(x, y - size * 0.4, size * 0.85, Math.PI * 1.05, Math.PI * 1.95);
      brush.ctx.lineTo(x, y - size * 0.25);
      brush.ctx.fill();
      for (let v = 0; v < 6; v++) {
        const angle = Math.PI * (1.1 + v * 0.16);
        brush.line({ x, y: y - size * 0.35 }, { x: x + Math.cos(angle) * size * 0.8, y: y - size * 0.4 + Math.sin(angle) * size * 0.8 }, 1.3 * unit, dark);
      }
    }
  }

  const x = width * 0.83;
  const y = bedAt(x) + 7 * unit;
  const tone = (color: Rgb) => css(mix(color, light.waterDeep, 0.3 + light.night * 0.2));
  brush.rounded(x - 17 * unit, y - 34 * unit, 34 * unit, 16 * unit, 7 * unit, tone([112, 74, 50]));
  brush.rect(x - 15 * unit, y - 23 * unit, 30 * unit, 8 * unit, tone([60, 40, 34]));
  for (let i = 0; i < 9; i++) {
    brush.circle(x + (-12 + i * 3) * unit, y - (17 + scatter(i + 830) * 5) * unit, 2.8 * unit, tone(i % 2 ? [250, 208, 96] : [228, 172, 62]));
  }
  brush.rect(x - 18 * unit, y - 16 * unit, 36 * unit, 18 * unit, tone([146, 98, 62]));
  for (const strip of [-18, -2.5, 14]) brush.rect(x + strip * unit, y - 16 * unit, 4 * unit, 18 * unit, tone([206, 160, 74]));
  brush.circle(x - 0.5 * unit, y - 10 * unit, 2.4 * unit, tone([70, 54, 44]));
}

// ---------- Frost Bay ----------

/** Icebergs float in open water: where they are, and how big. */
const ICEBERGS = [[0.47, 0.8], [0.79, 1.15], [0.95, 0.7]] as const;

export function paintIceShore(brush: Brush, layout: Layout, light: Daylight): void {
  drawMountains(brush, layout, light);
  drawHill(brush, layout, light.hillFar, light, 46, 14, 0.7);
  drawForest(brush, layout, light.tree, light, true);
  drawHill(brush, layout, light.hillNear, light, 24, 9, 2.4);
  drawIgloo(brush, layout, light);
  drawWaterside(brush, layout, light);
  const { width, unit, waterY } = layout;
  for (const [at, size] of ICEBERGS) {
    const x = width * at;
    const s = size * unit;
    const base = waterY + 4 * unit;
    brush.polygon([[x - 30 * s, base], [x - 24 * s, base - 15 * s], [x - 9 * s, base - 33 * s], [x + 3 * s, base - 25 * s], [x + 15 * s, base - 29 * s], [x + 28 * s, base]], css(mix(light.snow, light.waterTop, 0.18)));
    brush.polygon([[x - 9 * s, base - 33 * s], [x + 3 * s, base - 25 * s], [x + 15 * s, base - 29 * s], [x + 28 * s, base], [x + 2 * s, base], [x - 4 * s, base - 16 * s]], css(mix(light.waterTop, light.snow, 0.4)));
    brush.line({ x: x - 20 * s, y: base - 9 * s }, { x: x - 12 * s, y: base - 21 * s }, 1.2 * s, css(light.snow));
    brush.line({ x: x + 8 * s, y: base - 20 * s }, { x: x + 14 * s, y: base - 6 * s }, 1 * s, css(mix(light.waterMiddle, light.snow, 0.35)));
  }
}

function drawIgloo(brush: Brush, layout: Layout, light: Daylight): void {
  const { ctx } = brush;
  const { unit } = layout;
  const { x, ground } = homeSpot(layout);
  const base = ground + 5 * unit;
  const block = css(mix(light.snow, light.mountain, 0.12));
  const shade = css(mix(light.snow, light.mountainShade, 0.55));
  brush.ellipse(x, base, 32 * unit, 4 * unit, css(light.mountainShade, 0.5));
  const dome = (cx: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, base, r, Math.PI, Math.PI * 2);
    ctx.fill();
  };
  dome(x, 24 * unit, shade);
  dome(x + 1.6 * unit, 22 * unit, block);
  for (let row = 1; row < 4; row++) {
    const up = row * 6 * unit;
    const reach = Math.sqrt((22 * unit) ** 2 - up ** 2);
    brush.line({ x: x - reach + 2 * unit, y: base - up }, { x: x + reach, y: base - up }, 0.9 * unit, shade);
    for (let i = 0; i < 6; i++) {
      const jx = x - reach + ((i + (row % 2) * 0.5) * reach) / 2.8;
      if (jx > x - reach + 2 * unit && jx < x + reach) brush.line({ x: jx, y: base - up }, { x: jx, y: base - up + 6 * unit }, 0.9 * unit, shade);
    }
  }
  dome(x - 11 * unit, 11 * unit, shade);
  dome(x - 11 * unit, 9.6 * unit, block);
  dome(x - 11 * unit, 6.4 * unit, css(mix(mix(light.mountainShade, [40, 60, 90], 0.5), LAMP, light.night * 0.85)));
  // A little flag and a sled.
  brush.line({ x: x + 4 * unit, y: base - 21 * unit }, { x: x + 4 * unit, y: base - 36 * unit }, 1.2 * unit, css(mix([120, 84, 62], light.treeDark, 0.3)));
  brush.polygon([[x + 4 * unit, base - 36 * unit], [x + 15 * unit, base - 32.5 * unit], [x + 4 * unit, base - 29 * unit]], css(mix([222, 92, 76], light.treeDark, light.night * 0.4)));
  const wood = css(mix([160, 108, 72], light.treeDark, 0.15 + light.night * 0.4));
  brush.rect(x + 29 * unit, base - 6 * unit, 20 * unit, 1.8 * unit, wood);
  for (const post of [32, 44]) brush.rect(x + post * unit, base - 5 * unit, 1.4 * unit, 5 * unit, wood);
  brush.curve({ x: x + 27 * unit, y: base }, { x: x + 48 * unit, y: base }, { x: x + 52 * unit, y: base - 6 * unit }, 1.4 * unit, wood);
}

/** Green curtains of light on clear nights. */
export function drawAurora(brush: Brush, { width, unit, waterY }: Layout, light: Daylight, time: number): void {
  if (light.night < 0.4) return;
  const { ctx } = brush;
  const strength = (light.night - 0.4) / 0.6;
  const slices = 40;
  for (const [row, color] of ([[110, 240, 180], [150, 140, 250]] as Rgb[]).entries()) {
    const top = waterY * (0.12 + row * 0.1);
    const tall = waterY * 0.42;
    const curtain = ctx.createLinearGradient(0, top, 0, top + tall);
    curtain.addColorStop(0, css(color, 0));
    curtain.addColorStop(0.65, css(color, 0.55 * strength));
    curtain.addColorStop(1, css(color, 0));
    ctx.fillStyle = curtain;
    const edge = (x: number) => Math.sin(x / (95 * unit) + time * 0.25 + row * 2) * 20 * unit + Math.sin(x / (37 * unit) - time * 0.4) * 7 * unit;
    ctx.beginPath();
    for (let i = 0; i <= slices; i++) ctx.lineTo((i / slices) * width, top + edge((i / slices) * width));
    for (let i = slices; i >= 0; i--) ctx.lineTo((i / slices) * width, top + tall + edge((i / slices) * width + 40 * unit));
    ctx.fill();
  }
}

export function drawIceLife(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { unit, width, waterY } = layout;
  const { x, ground } = homeSpot(layout);
  brush.glow(x - 11 * unit, ground, 40 * unit, LAMP, light.night * 0.6);
  // Gentle snow, all in one path to stay quick.
  const { ctx } = brush;
  ctx.fillStyle = css([255, 255, 255], 0.8);
  ctx.beginPath();
  const count = Math.round(Math.min(110, width / (6 * unit)) * (1 + light.rain * 2));
  for (let i = 0; i < count; i++) {
    const fall = (scatter(i + 840) + time * (0.05 + scatter(i + 850) * 0.05)) % 1;
    const fx = (scatter(i + 860) * width + Math.sin(time * 0.8 + i) * 9 * unit + time * 8 * unit) % width;
    const size = (0.8 + scatter(i + 870) * 1.3) * unit;
    ctx.moveTo(fx + size, fall * waterY);
    ctx.arc(fx, fall * waterY, size, 0, Math.PI * 2);
  }
  ctx.fill();
}

/** The large hidden part of each iceberg. */
export function drawIceBelow(brush: Brush, { width, height, unit, waterY }: Layout, light: Daylight): void {
  for (const [at, size] of ICEBERGS) {
    const x = width * at;
    const s = size * Math.min(unit, (height - waterY) / 190);
    brush.polygon([[x - 30 * s, waterY], [x - 36 * s, waterY + 22 * s], [x - 16 * s, waterY + 58 * s], [x + 2 * s, waterY + 76 * s], [x + 22 * s, waterY + 46 * s], [x + 34 * s, waterY + 17 * s], [x + 28 * s, waterY]], css(mix(light.waterTop, light.snow, 0.25), 0.5));
    brush.polygon([[x - 2 * s, waterY], [x + 2 * s, waterY + 76 * s], [x + 22 * s, waterY + 46 * s], [x + 34 * s, waterY + 17 * s], [x + 28 * s, waterY]], css(light.waterMiddle, 0.35));
  }
}

/** Clusters of ice crystals on the sea bed. */
export function paintIceBed(brush: Brush, { width, unit }: Layout, light: Daylight, bedAt: (x: number) => number): void {
  for (let i = 0; i * 72 * unit < width; i++) {
    const x = (i * 72 + scatter(i + 880) * 52) * unit;
    const y = bedAt(x) + 6 * unit;
    const size = (22 + scatter(i + 890) * 24) * unit;
    const ice = mix([170, 224, 244], light.waterDeep, 0.3 + light.night * 0.3);
    for (const [lean, tall, w] of [[-0.55, 0.65, 0.13], [0.5, 0.75, 0.14], [-0.12, 1, 0.16], [0.2, 0.55, 0.12]] as const) {
      const tip: [number, number] = [x + lean * size * tall, y - size * tall];
      const root = x + lean * size * 0.25;
      const half = size * w;
      brush.polygon([[root - half, y], [tip[0] - half * 0.7, tip[1] + half * 1.6], tip, [tip[0] + half * 0.7, tip[1] + half * 1.6], [root + half, y]], css(ice, 0.85));
      brush.polygon([[root, y], [tip[0], tip[1] + half * 1.8], tip, [tip[0] + half * 0.7, tip[1] + half * 1.6], [root + half, y]], css(mix(ice, light.waterDeep, 0.3), 0.85));
      brush.line({ x: root - half * 0.6, y: y - size * 0.1 }, { x: tip[0] - half * 0.4, y: tip[1] + half * 2 }, 1 * unit, css(mix(ice, [255, 255, 255], 0.55)));
    }
  }
}

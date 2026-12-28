import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import type { Paint } from './layer';
import type { Layout, Point } from './layout';
import { LAMP, scatter } from './scene';
import { drawSea, farShoreY } from './sea';
import { clearStamps, drawCrowns, type Crown } from './trees';
import { landingX, OPENING } from './waters';

/** The kelong: a fishing hut on stilts in the open sea, with mangroves far away. */

/** Where the hut stands, as part of the width. */
const HUT_AT = 0.74;
const FAR_HUT_AT = 0.45;
/** Kelongs hang bright lights over the water to bring in the fish. */
const NET_LIGHT: Rgb = [178, 255, 214];

/** How big the hut is, and the height of its floor. Wide screens have room for a bigger one. */
function hutSpot({ width, unit, waterY }: Layout): { x: number; deck: number; size: number } {
  const size = unit * Math.min(1.25, Math.max(1, width / (unit * 600)));
  return { x: width * HUT_AT, deck: waterY - 33 * unit, size };
}

/** The near end of the hut's roof, where a kite can be tied. */
export function hutRoof(layout: Layout): Point {
  const { x, deck, size } = hutSpot(layout);
  return { x: x - 33 * size, y: deck - 55 * size };
}

const wood = (light: Daylight, color: Rgb, dim = 0.08): Rgb => mix(color, light.treeDark, dim + light.night * 0.42);

/** The view from back to front, in parts small enough to paint one per frame. */
export function kelongShoreParts(layout: Layout, light: Daylight): Paint[] {
  return [
    (brush) => {
      clearStamps();
      drawMangroves(brush, layout, light);
      drawSea(brush, layout, light);
      drawStakes(brush, layout, light);
      drawFarHut(brush, layout, light);
    },
    (brush) => {
      drawStilts(brush, layout, light);
      drawHut(brush, layout, light);
    },
  ];
}

/** Low mangroves on the horizon, with open sea between them. */
function drawMangroves(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit } = layout;
  const base = farShoreY(layout);
  const leaf = mix(light.tree, light.skyLow, 0.28);
  for (const [from, to, tall] of [[-0.02, 0.36, 9], [0.88, 1.03, 6]] as const) {
    const left = width * from;
    const long = width * (to - from);
    for (let row = 0; row < 2; row++) {
      const crowns: Crown[] = [];
      for (let i = 0; i * 6 * unit < long; i++) {
        const index = 6000 + row * 90 + i;
        const at = (i * 6 * unit) / long;
        // The trees get lower towards the open sea.
        const high = tall * Math.min(1, (from < 0 ? 1 - at : at) * 3 + 0.25);
        const size = (3 + scatter(index) * 2) * unit * (0.6 + high / 22);
        crowns.push({ x: left + (i * 6 + scatter(index + 7) * 4) * unit, y: base - (high * (1 - row * 0.5) - 1.5) * unit, size });
      }
      drawCrowns(brush, crowns, row ? leaf : mix(leaf, light.skyLow, 0.18), light, unit);
    }
    brush.rect(left, base - 1.5 * unit, long, 3 * unit, css(mix(light.treeDark, light.waterMiddle, 0.3)));
  }
}

/** Old poles in the sea that once held nets. */
function drawStakes(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit, waterY } = layout;
  const color = css(mix(wood(light, [96, 80, 68]), light.skyLow, 0.15));
  for (let i = 0; i < 9; i++) {
    const x = width * 0.9 + (i * 13 + scatter(i + 6200) * 7) * unit;
    const foot = waterY - (3 + scatter(i + 6210) * 8) * unit;
    const tall = (18 + scatter(i + 6220) * 15) * unit;
    brush.line({ x, y: foot }, { x: x + (scatter(i + 6230) - 0.5) * 5 * unit, y: foot - tall }, 1.3 * unit, color);
  }
}

/** Another kelong in the distance. */
function drawFarHut(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit } = layout;
  const x = width * FAR_HUT_AT;
  const deck = farShoreY(layout) - 6 * unit;
  const tone = (color: Rgb) => css(mix(wood(light, color), light.skyLow, 0.22));
  for (let i = 0; i < 12; i++) brush.rect(x + (i * 3.4 - 20) * unit, deck, 0.9 * unit, (11 + scatter(i + 6240) * 2) * unit, tone([88, 74, 64]));
  brush.rect(x - 22 * unit, deck - 0.8 * unit, 43 * unit, 1.8 * unit, tone([140, 112, 88]));
  brush.rect(x - 14 * unit, deck - 10 * unit, 27 * unit, 9.4 * unit, tone([92, 128, 150]));
  brush.rect(x - 4 * unit, deck - 8 * unit, 5 * unit, 7.4 * unit, tone([52, 58, 64]));
  brush.polygon([[x - 18 * unit, deck - 9 * unit], [x - 10 * unit, deck - 16 * unit], [x + 11 * unit, deck - 16 * unit], [x + 17 * unit, deck - 9 * unit]], tone([116, 110, 108]));
}

/** The thin, uneven poles that hold up the hut. */
function drawStilts(brush: Brush, layout: Layout, light: Daylight): void {
  const { unit, waterY } = layout;
  const { x, deck, size } = hutSpot(layout);
  for (let row = 0; row < 2; row++) {
    const color = wood(light, row ? [112, 90, 74] : [70, 60, 56]);
    const foot = waterY + (row ? 5 : -5) * unit;
    for (let i = 0; i * 9 < 172; i++) {
      const index = 6300 + row * 40 + i;
      const top = x + (i * 9 - 84 + row * 4 + scatter(index) * 4) * size;
      const lean = (scatter(index + 11) - 0.5) * 5 * size;
      brush.line({ x: top, y: deck }, { x: top + lean, y: foot }, (1.4 + scatter(index + 23) * 0.9) * size, css(color));
      // Wet and dark where the tide reaches.
      brush.line({ x: top + lean * 0.7, y: foot - (foot - deck) * 0.3 }, { x: top + lean, y: foot }, 2 * size, css(mix(color, light.waterDeep, 0.5)));
    }
  }
  const brace = css(wood(light, [92, 74, 62]));
  for (const from of [-78, -30, 22]) {
    brush.line({ x: x + from * size, y: deck + 5 * size }, { x: x + (from + 34) * size, y: waterY - 5 * unit }, 1.2 * size, brace);
  }
}

/** Faded colours of the roof sheets. */
const SHEETS: Rgb[] = [
  [186, 92, 84], [196, 188, 180], [96, 142, 182], [204, 158, 146], [172, 78, 74], [176, 182, 184], [82, 126, 170],
  [198, 112, 98], [206, 198, 188], [130, 162, 186], [178, 86, 80], [188, 140, 126], [90, 134, 176],
];

/** The wooden hut, with a porch and a roof of patched zinc sheets. */
function drawHut(brush: Brush, layout: Layout, light: Daylight): void {
  const { x, deck, size } = hutSpot(layout);
  const tone = (color: Rgb, dim = 0.05) => css(wood(light, color, dim));
  const at = (left: number, up: number): Point => ({ x: x + left * size, y: deck - up * size });
  const shape = (points: [left: number, up: number][], color: string) =>
    brush.polygon(points.map(([left, up]): [number, number] => [x + left * size, deck - up * size]), color);
  const box = (left: number, up: number, w: number, h: number, color: string) =>
    brush.rect(x + left * size, deck - up * size, w * size, h * size, color);
  const window = css(mix([92, 112, 118], LAMP, light.night * 0.95));

  // The front wall, below the point of the roof.
  shape([[-54, 0], [-54, 29], [-33, 51], [-8, 29], [-8, 0]], tone([224, 214, 194]));
  for (let i = 0; i < 8; i++) box(-52 + i * 5.6, 28, 0.6, 28, tone([188, 174, 152]));
  shape([[-54, 29], [-33, 51], [-8, 29]], tone([206, 196, 178]));
  for (let i = 1; i < 4; i++) box(-50 + i * 4.8, 29 + i * 5, 36 - i * 10.4, 0.6, tone([170, 156, 136]));
  box(-49, 21, 10, 21, tone([68, 100, 128]));
  box(-47.6, 19.6, 7.2, 8, tone([92, 128, 154]));
  box(-34, 20, 15, 11, tone([112, 86, 68]));
  box(-32.8, 18.8, 12.6, 8.6, window);
  box(-27, 18.8, 0.9, 8.6, tone([112, 86, 68]));

  // The long side wall of old planks, partly open.
  shape([[-8, 0], [-8, 30], [64, 27], [64, 0]], tone([148, 120, 96]));
  for (let i = 0; i < 18; i++) {
    const shade = scatter(i + 6400);
    box(-8 + i * 4, 29.6 - i * 0.16, 3.4, 29.6 - i * 0.16, tone(mix([128, 102, 84], [176, 148, 118], shade)));
  }
  box(4, 22, 14, 22, tone([48, 42, 42]));
  if (light.night > 0) box(5, 21, 12, 21, css(LAMP, light.night * 0.35));
  box(26, 20, 13, 10, tone([96, 74, 60]));
  box(27.2, 18.8, 10.6, 7.6, window);
  box(32, 18.8, 0.9, 7.6, tone([96, 74, 60]));
  box(46, 21, 15, 17, tone([118, 156, 158]));
  for (let i = 0; i < 5; i++) box(47 + i * 3, 21, 0.8, 17, tone([92, 130, 136]));

  // Two rows of zinc sheets from the ridge down to the edge.
  const peak: Point = { x: -33, y: 55 };
  const ridgeEnd: Point = { x: 57, y: 48 };
  const edge: Point = { x: -4, y: 27 };
  const edgeEnd: Point = { x: 73, y: 23 };
  const roofAt = (along: number, down: number): [number, number] => {
    const top = { x: peak.x + (ridgeEnd.x - peak.x) * along, y: peak.y + (ridgeEnd.y - peak.y) * along };
    const low = { x: edge.x + (edgeEnd.x - edge.x) * along, y: edge.y + (edgeEnd.y - edge.y) * along };
    return [top.x + (low.x - top.x) * down, top.y + (low.y - top.y) * down];
  };
  const count = 13;
  for (let i = 0; i < count; i++) {
    for (const row of [0, 1]) {
      const from = row ? 0.46 + scatter(i + 6420) * 0.12 : 0;
      const to = row ? 1 + scatter(i + 6430) * 0.03 : 0.62;
      const color = SHEETS[(row ? i * 4 + 2 : i) % SHEETS.length]!;
      shape([roofAt(i / count, from), roofAt((i + 1) / count, from), roofAt((i + 1) / count, to), roofAt(i / count, to)], tone(color));
      if (row) {
        const [ax, ay] = roofAt(i / count, from);
        const [bx, by] = roofAt((i + 1) / count, from);
        brush.line(at(ax, ay), at(bx, by), 0.6 * size, css(wood(light, [92, 76, 74], 0.1), 0.6));
      }
    }
    // Ridges in the metal, and rust running down.
    for (const part of [0.25, 0.6, 0.95]) {
      const [ax, ay] = roofAt((i + part) / count, 0);
      const [bx, by] = roofAt((i + part) / count, 1);
      brush.line(at(ax, ay), at(bx, by), 0.4 * size, css(wood(light, part === 0.6 ? [238, 232, 224] : [70, 66, 74]), 0.35));
    }
    if (scatter(i + 6440) > 0.45) {
      const start = 0.3 + scatter(i + 6450) * 0.4;
      const [ax, ay] = roofAt((i + 0.45) / count, start);
      const [bx, by] = roofAt((i + 0.45) / count, start + 0.28);
      brush.line(at(ax, ay), at(bx, by), 2.2 * size, css(wood(light, [150, 84, 50]), 0.45));
    }
  }
  brush.line(at(-33.6, 55.4), at(57.4, 48.4), 1.8 * size, tone([156, 96, 88]));
  brush.line(at(-33, 55), at(-4, 27), 1.8 * size, tone([116, 78, 66]));
  brush.line(at(-33, 55), at(-60, 26), 2.6 * size, tone([116, 78, 66]));

  // The porch: a red roof on white posts.
  for (const post of [-64, -36, -9]) box(post, 28, 1.7, 28, tone([238, 234, 224]));
  shape([[-69, 26], [-58, 33], [-12, 33], [-3, 26]], tone([204, 82, 58]));
  for (let i = 0; i < 12; i++) brush.line(at(-57 + i * 4, 32.6), at(-67 + i * 5.6, 26.4), 0.5 * size, tone(i % 2 ? [166, 60, 46] : [226, 116, 88]));
  box(-69, 26.6, 66, 1.3, tone([158, 56, 44]));

  // A blue sheet over the back corner, and barrels for rain water.
  for (const post of [79, 70]) box(post, 19, 1.4, 19, tone([104, 84, 70]));
  shape([[63, 24], [66, 26], [84, 18], [82, 16]], tone([64, 124, 178]));
  for (const [left, color] of [[66, [58, 108, 164]], [73.5, [70, 122, 176]]] as [number, Rgb][]) {
    box(left, 11, 6.4, 11, tone(color));
    box(left, 8, 6.4, 0.8, tone(mix(color, [20, 40, 70], 0.4)));
    box(left + 1, 11, 1.2, 11, tone(mix(color, [255, 255, 255], 0.35)));
  }

  // The floor, and a railing with a lifebuoy.
  box(-88, 1, 176, 3.6, tone([158, 126, 98]));
  box(-88, -1.6, 176, 1.6, tone([92, 74, 62]));
  for (let i = 0; i < 25; i++) box(-86 + i * 7, 1, 0.7, 2.8, tone([112, 88, 70]));
  for (let i = 0; i < 6; i++) box(-87 + i * 9.4, 11 + scatter(i + 6460) * 2, 1.2, 12, tone([226, 218, 202]));
  brush.line(at(-88, 10.6), at(-38, 10), 1.2 * size, tone([236, 230, 216]));
  brush.line(at(-88, 5.6), at(-38, 5.4), 0.9 * size, tone([214, 204, 186]));
  const { ctx } = brush;
  const ring = at(-73, 6.8);
  ctx.lineWidth = 2 * size;
  ctx.strokeStyle = tone([232, 108, 52]);
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, 3.4 * size, 0, Math.PI * 2);
  ctx.stroke();

  // A ladder down to the sea.
  for (const side of [0, 6]) brush.line(at(83 + side, 2), at(86 + side, -30), 1.2 * size, tone([124, 98, 78]));
  for (let i = 0; i < 6; i++) brush.line(at(83.6 + i * 0.5, -2 - i * 4.8), at(89.6 + i * 0.5, -2 - i * 4.8), size, tone([150, 120, 94]));
}

/** Thin, stretched clouds in the hazy sky. In the rain, dark ones roll in above them. */
export function drawSeaClouds(brush: Brush, { width, unit, waterY }: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const flat = 0.1;
  ctx.save();
  ctx.scale(1, flat);
  for (let i = 0; i < 11; i++) {
    const size = (90 + scatter(i + 6500) * 150) * unit;
    const span = width + size * 2;
    const x = ((scatter(i + 6510) * span + time * (1 + scatter(i + 6520) * 1.5) * unit) % span) - size;
    const y = waterY * (0.12 + ((i * 0.37) % 1) * 0.62);
    brush.glow(x, y / flat, size, light.cloud, (0.5 + scatter(i + 6530) * 0.35) * (1 - light.night * 0.55));
  }
  ctx.restore();
  if (light.rain <= 0) return;

  const dark = mix(light.cloud, mix(light.skyTop, [36, 48, 64], 0.8), 0.75);
  ctx.globalAlpha = light.rain;
  for (let row = 0; row < 2; row++) {
    const low = waterY * (0.26 - row * 0.09);
    const gap = 62 * unit;
    const drift = (time * (5 + row * 3) * unit) % (gap * 8);
    ctx.fillStyle = css(row ? mix(dark, [38, 50, 66], 0.3) : dark);
    ctx.beginPath();
    ctx.rect(0, 0, width, low * 0.75);
    for (let i = -9; i * gap < width + gap; i++) {
      // The row repeats every 8 puffs, so it can roll on for ever.
      const index = ((i % 8) + 8) % 8;
      const r = (34 + scatter(index + row * 8 + 6540) * 26) * unit;
      const x = i * gap + drift;
      const y = low * 0.72 + scatter(index + row * 8 + 6560) * 10 * unit;
      ctx.moveTo(x + r, y);
      ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** What moves: lights at night, and their shine on the sea. */
export function drawKelongLife(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { width, unit, waterY } = layout;
  const { x, deck, size } = hutSpot(layout);
  const flicker = 1 + Math.sin(time * 6) * 0.04;
  brush.glow(x - 26 * size, deck - 14 * size, 48 * size, LAMP, light.night * 0.55 * flicker);
  brush.glow(x + 32 * size, deck - 14 * size, 34 * size, LAMP, light.night * 0.5);
  brush.glow(width * FAR_HUT_AT, farShoreY(layout) - 10 * unit, 24 * unit, LAMP, light.night * 0.5);
  brush.glow(x + 58 * size, waterY - 12 * unit, 60 * unit, NET_LIGHT, light.night * 0.5);
  if (light.night > 0.3) brush.circle(x + 58 * size, deck + 6 * size, 2 * size, css(NET_LIGHT, light.night));
}

/** The ends of the two parts of the wooden floor. The line goes down between them. */
function floorParts(layout: Layout): [from: number, to: number][] {
  const { unit } = layout;
  const middle = landingX(layout, 'ice', 0);
  return [[-10, middle - OPENING * unit], [middle + OPENING * unit, middle + (OPENING + 62) * unit]];
}

/** The poles under the near floor and the hut, below the water. */
export function paintKelongLegs(brush: Brush, layout: Layout, light: Daylight): void {
  const { unit, waterY, height } = layout;
  const depth = height - waterY;
  const { x: hut, size } = hutSpot(layout);
  // Far poles are pale and get lost in the water.
  for (let i = 0; i * 19 < 172; i++) {
    const x = hut + (i * 19 - 82 + scatter(i + 6600) * 9) * size;
    const wide = (2 + scatter(i + 6610)) * size;
    brush.fade(x, waterY, wide, depth * 0.72, [[0, css(mix([90, 82, 76], light.waterMiddle, 0.5), 0.6)], [1, css(light.waterDeep, 0)]]);
  }
  const near = mix([92, 78, 68], light.waterMiddle, 0.3);
  const deep = mix(near, light.waterDeep, 0.8);
  for (const x of legSpots(layout)) {
    const lean = (scatter(x) - 0.5) * 16 * unit;
    const wide = (3 + scatter(x + 3) * 1.8) * unit;
    const shade = brush.ctx.createLinearGradient(0, waterY, 0, height);
    shade.addColorStop(0, css(near));
    shade.addColorStop(1, css(deep));
    brush.ctx.fillStyle = shade;
    brush.ctx.beginPath();
    for (const [px, py] of [[x, waterY - 8 * unit], [x + wide, waterY - 8 * unit], [x + wide + lean, height], [x + lean, height]] as const) brush.ctx.lineTo(px, py);
    brush.ctx.fill();
    brush.line({ x: x + wide * 0.8, y: waterY }, { x: x + wide * 0.8 + lean, y: height }, 0.9 * unit, css(light.light, 0.14));
    // Mussels and weed, thickest near the surface.
    for (let i = 0; i < 9; i++) {
      const down = scatter(i * 5 + x) ** 1.6;
      const side = i % 2 ? 0.1 : 0.9;
      const spot = { x: x + wide * side + lean * down, y: waterY + 6 * unit + down * depth * 0.7 };
      const moss = css(mix(i % 3 ? light.weed : [58, 62, 78], light.waterDeep, 0.35));
      brush.ellipse(spot.x, spot.y, 1.8 * unit, (2.4 + scatter(i + x + 9) * 4) * unit, moss);
    }
  }
}

function legSpots(layout: Layout): number[] {
  const { unit } = layout;
  return floorParts(layout).flatMap(([from, to]) => {
    const spots: number[] = [];
    for (let x = to - 8 * unit; x > from; x -= (44 + scatter(spots.length + to) * 30) * unit) spots.push(x);
    return spots;
  });
}

/** The old plank floor the angler stands on, with an opening for the line. */
export function paintKelongFloor(brush: Brush, layout: Layout, light: Daylight): void {
  const { unit, waterY, dockEnd } = layout;
  const top = waterY - 14 * unit;
  const plank: Rgb = [170, 142, 114];
  const dark: Rgb = [98, 80, 68];
  const tone = (color: Rgb) => css(mix(color, light.treeDark, light.night * 0.12));
  for (const x of legSpots(layout)) brush.rect(x, top + 4 * unit, 4 * unit, 13 * unit, tone(dark));

  const rail = (from: number, to: number) => {
    for (let x = to; x > from - 4 * unit; x -= 31 * unit) {
      const tilt = (scatter(x + 5) - 0.5) * 3 * unit;
      brush.line({ x, y: top }, { x: x + tilt, y: top - 27 * unit }, 2.6 * unit, tone([142, 116, 94]));
    }
    brush.line({ x: from, y: top - 23 * unit }, { x: to + 3 * unit, y: top - 24.4 * unit }, 2.4 * unit, tone([194, 170, 140]));
    brush.line({ x: from, y: top - 12.4 * unit }, { x: to + 3 * unit, y: top - 11.6 * unit }, 1.9 * unit, tone([164, 138, 112]));
  };
  rail(-10, dockEnd - 34 * unit);

  for (const [index, [from, to]] of floorParts(layout).entries()) {
    brush.rect(from, top + 5 * unit, to - from, 4.4 * unit, tone(dark));
    for (let i = 0; i * 9 * unit < to - from; i++) {
      const right = to - i * 9 * unit;
      const left = Math.max(from, right - 8.3 * unit);
      const shade = scatter(i + index * 90 + 6700);
      const up = (scatter(i + index * 90 + 6710) - 0.5) * 0.9 * unit;
      brush.rect(left, top + up, right - left, 6.4 * unit, tone(mix(plank, shade > 0.5 ? [206, 182, 150] : dark, Math.abs(shade - 0.5) * 0.8)));
      brush.rect(left, top + up, right - left, 1.4 * unit, tone([208, 184, 152]));
      if (shade > 0.35) brush.circle((left + right) / 2, top + up + 3.6 * unit, 0.6 * unit, tone(dark));
    }
  }
  // A thick frame with rope marks the opening.
  const [[, left], [right]] = floorParts(layout) as [[number, number], [number, number]];
  for (const [x, dir] of [[left, -1], [right, 1]] as const) {
    const edge = dir < 0 ? x - 6 * unit : x;
    brush.rounded(edge, top - 3 * unit, 6 * unit, 13 * unit, 1.2 * unit, tone([120, 94, 74]));
    brush.rect(edge, top - 3 * unit, 6 * unit, 1.6 * unit, tone([190, 160, 126]));
    for (let i = 0; i < 2; i++) brush.rounded(edge - 0.8 * unit, top + (1.6 + i * 2.6) * unit, 7.6 * unit, 1.9 * unit, 0.9 * unit, tone([224, 206, 160]));
  }
  drawNets(brush, right + 19 * unit, top, unit, tone);
}

/** A basket of nets with floats, on the far side of the opening. */
function drawNets(brush: Brush, x: number, top: number, unit: number, tone: (color: Rgb) => string): void {
  brush.ellipse(x + 13 * unit, top - 11 * unit, 13 * unit, 6 * unit, tone([62, 128, 118]));
  brush.ellipse(x + 9 * unit, top - 13 * unit, 8 * unit, 4 * unit, tone([84, 154, 140]));
  for (const [dx, dy] of [[3, -13], [12, -16.5], [21, -13]] as const) brush.ellipse(x + dx * unit, top + dy * unit, 2.8 * unit, 2 * unit, tone([238, 142, 62]));
  brush.polygon([[x - unit, top - 11 * unit], [x + 27 * unit, top - 11 * unit], [x + 24 * unit, top + 0.6 * unit], [x + 2 * unit, top + 0.6 * unit]], tone([186, 148, 98]));
  for (let i = 0; i < 6; i++) {
    brush.line({ x: x + (1.4 + i * 4.8) * unit, y: top - 10.6 * unit }, { x: x + (3.6 + i * 3.9) * unit, y: top }, 0.8 * unit, tone([136, 102, 66]));
  }
  brush.rect(x - 0.2 * unit, top - 6.4 * unit, 26 * unit, 1.1 * unit, tone([136, 102, 66]));
  brush.rounded(x - 2 * unit, top - 12.4 * unit, 30 * unit, 2.6 * unit, 1.2 * unit, tone([208, 172, 120]));
}

/** Broken poles from an older kelong, and a rusty anchor. `bedAt` gives the height of the sea bed. */
export function paintKelongBed(brush: Brush, { width, unit }: Layout, light: Daylight, bedAt: (x: number) => number): void {
  const { ctx } = brush;
  const tone = (color: Rgb) => css(mix(color, light.waterDeep, 0.38 + light.night * 0.2));
  for (let i = 0; i * 74 * unit < width; i++) {
    const x = (i * 74 + scatter(i + 6800) * 50) * unit;
    if (Math.abs(x - width * 0.83) < 44 * unit) continue;
    const y = bedAt(x) + 7 * unit;
    const tall = (16 + scatter(i + 6810) * 34) * unit;
    const lean = (scatter(i + 6820) - 0.5) * 26 * unit;
    brush.line({ x, y }, { x: x + lean, y: y - tall }, 6 * unit, tone([104, 84, 72]));
    brush.line({ x: x + 1.6 * unit, y }, { x: x + lean + 1.6 * unit, y: y - tall }, 1.4 * unit, tone([164, 138, 116]));
    // Mussels in clumps, with pale barnacles between them.
    for (let m = 0; m < 9; m++) {
      const at = scatter(i * 9 + m + 6830);
      const spot = { x: x + lean * at + (scatter(i * 9 + m + 6850) - 0.5) * 9 * unit, y: y - tall * at };
      if (m % 3 === 0) brush.circle(spot.x, spot.y, 1.7 * unit, tone([222, 214, 196]));
      else brush.ellipse(spot.x, spot.y, 2.2 * unit, 3.4 * unit, tone(m % 2 ? [54, 62, 88] : [78, 88, 112]));
    }
  }

  ctx.save();
  ctx.translate(width * 0.83, bedAt(width * 0.83) + 4 * unit);
  ctx.rotate(0.42);
  ctx.scale(unit, unit);
  ctx.lineCap = 'round';
  for (const [thick, color] of [[6, [104, 66, 50]], [2, [176, 116, 80]]] as [number, Rgb][]) {
    ctx.lineWidth = thick;
    ctx.strokeStyle = tone(color);
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(0, 0);
    ctx.moveTo(-10, -34);
    ctx.lineTo(10, -34);
    ctx.moveTo(-21, -15);
    ctx.quadraticCurveTo(-15, 1, 0, 1);
    ctx.quadraticCurveTo(15, 1, 21, -15);
    ctx.stroke();
  }
  for (const side of [-1, 1]) brush.polygon([[side * 21, -22], [side * 27, -11], [side * 15, -12]], tone([128, 82, 60]));
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = tone([128, 82, 60]);
  ctx.beginPath();
  ctx.arc(0, -46.5, 4.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

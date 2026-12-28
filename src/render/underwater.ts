import type { PlaceId } from '../game/types';
import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import { drawFish } from './fishArt';
import { StillLayer } from './layer';
import type { Layout } from './layout';
import { paintJetiBed } from './jeti';
import { paintKelongBed } from './kelong';
import { paintMangroveBed } from './mangrove';
import { drawReflection, scatter } from './scene';

const bed = new StillLayer();

const SWIMMERS: Record<PlaceId, string[]> = {
  lake: ['carp', 'tilapia', 'trout', 'catfish', 'belida', 'sepat', 'largemouth-bass', 'jelawat'],
  reef: ['parrotfish', 'blue-tang', 'bawal', 'clownfish', 'barracuda', 'kerisi', 'tongkol', 'belitong'],
  ice: ['delah', 'arctic-char', 'buntal', 'halibut', 'wolffish', 'delah', 'kerapu-tikus', 'ebek'],
  mangrove: ['kitang', 'bandang', 'sumpit', 'ungah', 'daun-baru', 'kerong-kerong', 'gagok', 'lundu'],
};

/** The lake seen from the side: light, passing fish, plants and the lake bed. */
export function drawUnderwater(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { width, height, unit, waterY } = layout;
  const depth = height - waterY;
  const { ctx } = brush;
  // Keep everything below the waterline, so no light spills onto the shore.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, waterY, width, depth);
  ctx.clip();
  brush.fade(0, waterY, width, depth, [
    [0, css(light.waterTop)],
    [0.35, css(light.waterMiddle)],
    [1, css(light.waterDeep)],
  ]);
  // The lake and the swamp are so still that they mirror the shore.
  const isStill = light.place === 'lake' || light.place === 'mangrove';
  if (isStill) drawReflection(brush, layout, time);
  const sunX = width * (light.night > 0.6 ? 0.66 : 0.74);
  brush.glow(sunX, waterY, 170 * unit, light.light, 0.3);
  drawLightShafts(brush, layout, light, time);
  drawSwimmers(brush, layout, light, time);
  drawPlants(brush, layout, light, time);
  const top = Math.max(0, height - 125 * unit);
  const area = { x: 0, y: top, width, height: height - top };
  bed.draw(brush, layout, area, light.step, () => [(still) => paintLakeBed(still, layout, light)]);
  drawRipplingLight(brush, layout, light, time);
  drawBubbles(brush, layout, light, time);
  ctx.restore();
}

function drawLightShafts(brush: Brush, { width, height, unit, waterY }: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const depth = (height - waterY) * 0.85;
  const gradient = ctx.createLinearGradient(0, waterY, 0, waterY + depth);
  // Less light gets through dark or muddy water.
  const strength = light.place === 'lake' ? 0.6 : light.place === 'mangrove' ? 0.5 : 1;
  gradient.addColorStop(0, css(light.light, (0.2 - light.night * 0.09) * strength));
  gradient.addColorStop(1, css(light.light, 0));
  ctx.fillStyle = gradient;
  const count = Math.ceil(width / (95 * unit)) + 1;
  for (let i = 0; i < count; i++) {
    const x = (i * 95 + scatter(i + 3) * 50 + Math.sin(time * 0.3 + i * 1.7) * 14) * unit;
    const w = (14 + scatter(i + 8) * 30) * unit;
    const lean = 70 * unit;
    ctx.beginPath();
    ctx.moveTo(x, waterY);
    ctx.lineTo(x + w, waterY);
    ctx.lineTo(x + w * 1.8 - lean, waterY + depth);
    ctx.lineTo(x - lean, waterY + depth);
    ctx.fill();
  }
}

/** Fish passing by. They are scenery only and never bite. */
function drawSwimmers(brush: Brush, { width, height, unit, waterY }: Layout, light: Daylight, time: number): void {
  const depth = height - waterY;
  const shadeAt = (deep: number) => css(mix(mix(light.waterMiddle, light.waterDeep, deep), light.waterDeep, 0.45));

  const swimmers = SWIMMERS[light.place];
  swimmers.forEach((id, i) => {
    const length = (30 + scatter(i + 60) * 34) * unit;
    const span = width + length * 2;
    const speed = (7 + scatter(i + 30) * 11) * unit;
    const travelled = (scatter(i + 90) * span + time * speed) % span;
    const goesLeft = i % 2 === 1;
    const deep = 0.24 + (i / swimmers.length) * 0.5;
    drawFish(brush, id, {
      x: goesLeft ? width + length - travelled : travelled - length,
      y: waterY + depth * deep + Math.sin(time * 0.6 + i * 2) * 5 * unit,
      length,
      silhouette: shadeAt(deep),
      // The sea's clear water shows more colour.
      reveal: (light.place === 'reef' ? 0.6 : 0.3) - light.night * 0.12,
      swish: Math.sin(time * 5 + i),
      heading: goesLeft ? Math.PI : 0,
    });
  });

  // A small school that turns together.
  const span = width + 200 * unit;
  const lead = ((time * 15 * unit + width * 0.55) % span) - 60 * unit;
  for (let i = 0; i < 9; i++) {
    drawFish(brush, 'sardine', {
      x: lead - (i % 3) * 21 * unit - scatter(i) * 10 * unit,
      y: waterY + depth * 0.36 + (Math.floor(i / 3) * 12 + Math.sin(time * 1.2 + i) * 3) * unit,
      length: 17 * unit,
      silhouette: css(mix(light.waterMiddle, light.light, 0.35)),
      swish: Math.sin(time * 9 + i),
    });
  }
}

/** Height of the lake bed at one point. */
function bedAt(x: number, { height, unit, waterY }: Layout, scale = 1, shift = 0): number {
  const tall = Math.min(46 * unit, (height - waterY) * 0.22) * scale;
  return height - tall * (0.75 + 0.25 * Math.sin(x / (90 * unit) + shift));
}

function paintLakeBed(brush: Brush, layout: Layout, light: Daylight): void {
  const { ctx } = brush;
  const { width, height, unit } = layout;
  const ground = (scale: number, shift: number, top: Rgb, bottom: Rgb) => {
    const shade = ctx.createLinearGradient(0, bedAt(0, layout, scale) - 12 * unit, 0, height);
    shade.addColorStop(0, css(top));
    shade.addColorStop(1, css(bottom));
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 12 * unit; x += 12 * unit) ctx.lineTo(x, bedAt(x, layout, scale, shift));
    ctx.lineTo(width + 12 * unit, height);
    ctx.fill();
  };

  for (let i = 0; i * 62 * unit < width + 62 * unit; i++) {
    const x = (i * 62 + scatter(i + 15) * 44) * unit;
    const size = (9 + scatter(i + 25) * 16) * unit;
    drawBoulder(brush, x, bedAt(x, layout) + size * 0.35, size, i, light);
  }
  if (light.place === 'reef') paintJetiBed(brush, layout, light, (x) => bedAt(x, layout));
  else if (light.place === 'ice') paintKelongBed(brush, layout, light, (x) => bedAt(x, layout));
  else if (light.place === 'mangrove') paintMangroveBed(brush, layout, light, (x) => bedAt(x, layout));
  else drawSunkenBoat(brush, layout, light);

  const sand = mix(light.sand, light.waterDeep, 0.35);
  ground(1, 0, sand, mix(light.sand, light.waterDeep, 0.72));

  // Sand ripples.
  for (let i = 0; i * 34 * unit < width; i++) {
    const x = (i * 34 + scatter(i + 610) * 30) * unit;
    const y = bedAt(x, layout) + (6 + scatter(i + 620) * 20) * unit;
    const reach = (9 + scatter(i + 630) * 12) * unit;
    const line = css(mix(sand, i % 2 ? light.light : light.waterDeep, 0.3), 0.6);
    brush.curve({ x: x - reach, y }, { x, y: y - 3 * unit }, { x: x + reach, y }, 1.1 * unit, line);
  }
  // Pebbles, shells and a few starfish.
  for (let i = 0; i * 15 * unit < width; i++) {
    const x = (i * 15 + scatter(i + 44) * 14) * unit;
    const y = bedAt(x, layout) + (6 + scatter(i + 11) * 24) * unit;
    const size = (1.4 + scatter(i + 2) * 2.4) * unit;
    const pebble = mix(i % 3 === 0 ? light.rock : light.sand, light.light, 0.12 + scatter(i) * 0.2);
    brush.ellipse(x, y + size * 0.3, size * 1.2, size * 0.75, css(light.waterDeep, 0.4));
    brush.ellipse(x, y, size, size * 0.65, css(pebble));
    if (i % 11 === 5) drawStarfish(brush, x + 8 * unit, y, 5 * unit, css(mix([232, 134, 104], light.waterDeep, 0.25 + light.night * 0.2)));
    if (i % 13 === 8) drawShell(brush, x, y - 2 * unit, 4.5 * unit, mix([242, 222, 206], light.waterDeep, 0.2 + light.night * 0.2));
  }
}

/** A tall rock that stands up from the bed, for a fish to hide in. `x` and `top` are its peak. */
export function drawHideout(brush: Brush, x: number, top: number, bottom: number, size: number, light: Daylight): void {
  const tall = bottom - top;
  const wide = size + tall * 0.16;
  const at = (across: number, down: number): [number, number] => [x + across * wide, top + down * tall];
  const rock = mix(light.rock, light.waterDeep, 0.2);
  const dark = css(mix(rock, light.waterDeep, 0.35));
  brush.polygon([at(-0.8, 1), at(-0.62, 0.7), at(-0.58, 0.42), at(-0.36, 0.2), at(-0.3, 0.05), at(-0.04, 0), at(0.22, 0.03), at(0.36, 0.17), at(0.44, 0.4), at(0.68, 0.62), at(0.85, 1)], css(rock));
  brush.polygon([at(-0.3, 0.05), at(-0.04, 0), at(0.06, 0.12), at(-0.14, 0.24), at(-0.36, 0.2)], css(mix(rock, light.light, 0.22)));
  brush.polygon([at(-0.36, 0.2), at(-0.14, 0.24), at(-0.2, 0.5), at(-0.4, 0.66), at(-0.62, 0.7), at(-0.58, 0.42)], css(mix(rock, light.light, 0.1)));
  brush.polygon([at(0.22, 0.03), at(0.36, 0.17), at(0.44, 0.4), at(0.22, 0.46), at(0.06, 0.12)], dark);
  brush.polygon([at(0.22, 0.46), at(0.44, 0.4), at(0.68, 0.62), at(0.85, 1), at(0.3, 1)], dark);
  // Weed on the ledges.
  const weed = css(mix(light.weed, light.waterDeep, 0.2));
  for (const [across, down] of [[-0.3, 0.05], [-0.55, 0.42], [0.28, 0.17], [0.42, 0.46], [-0.5, 0.68]] as const) {
    const [px, py] = at(across, down);
    brush.ellipse(px, py, size * 0.16, size * 0.08, weed);
  }
}

function drawBoulder(brush: Brush, x: number, y: number, size: number, seed: number, light: Daylight): void {
  const rock = mix(light.rock, light.waterDeep, 0.25);
  const corners: [number, number][] = Array.from({ length: 9 }, (_, i) => {
    const angle = Math.PI + (i / 8) * Math.PI;
    const bump = 0.86 + scatter(seed * 9 + i) * 0.28;
    return [x + Math.cos(angle) * size * 1.35 * bump, y + Math.sin(angle) * size * 1.05 * bump];
  });
  brush.polygon([...corners, [x + size * 1.3, y + size], [x - size * 1.3, y + size]], css(rock));
  const [, a, b, c, d] = corners as [number, number][];
  brush.polygon([a!, b!, c!, [x, y - size * 0.45], [x - size * 0.5, y - size * 0.3]], css(mix(rock, light.light, 0.2)));
  brush.polygon([c!, d!, [x + size * 0.35, y - size * 0.4], [x, y - size * 0.45]], css(mix(rock, light.light, 0.1)));
  brush.line({ x: x + size * 0.3, y: y - size * 0.4 }, { x: x + size * 0.6, y: y + size * 0.3 }, size * 0.05, css(light.waterDeep, 0.5));
  // Moss on top.
  for (let i = 0; i < 6; i++) {
    const spot = corners[2 + (i % 5)]!;
    brush.circle(spot[0], spot[1] + size * 0.05, size * (0.1 + scatter(seed + i * 3) * 0.1), css(mix(light.weed, light.waterDeep, 0.2)));
  }
}

/** An old rowing boat, half buried in the sand. */
function drawSunkenBoat(brush: Brush, layout: Layout, light: Daylight): void {
  const { ctx } = brush;
  const { width, unit } = layout;
  const x = width * 0.83;
  const wood = (color: Rgb) => css(mix(color, light.waterDeep, 0.42));
  ctx.save();
  ctx.translate(x, bedAt(x, layout) + 2 * unit);
  ctx.rotate(-0.2);
  ctx.scale(unit, unit);
  brush.polygon([[-44, -19], [42, -21], [30, 9], [-32, 9]], wood([120, 88, 66]));
  for (const plank of [-12, -5, 2]) {
    brush.line({ x: -40 - plank * 0.35, y: plank }, { x: 38 - plank * 0.4, y: plank - 1.5 }, 1, wood([74, 54, 44]));
  }
  brush.polygon([[-46, -21], [44, -23], [43, -18], [-44, -16]], wood([158, 118, 86]));
  brush.polygon([[6, -13], [15, -15], [17, -4], [11, -1], [5, -5]], css(mix(light.waterDeep, [10, 25, 35], 0.35)));
  for (const nail of [-34, -20, -4, 26]) brush.circle(nail, -18.6, 0.9, wood([80, 80, 84]));
  for (const [mx, my, r] of [[-38, -20, 4], [-31, -21, 3], [30, -22, 4], [36, -20, 3], [-12, -20, 2.6]] as const) {
    brush.circle(mx, my, r, css(mix(light.weed, light.waterDeep, 0.25)));
  }
  ctx.restore();
}

function drawStarfish(brush: Brush, x: number, y: number, size: number, color: string): void {
  const points: [number, number][] = Array.from({ length: 10 }, (_, i) => {
    const reach = i % 2 === 0 ? size : size * 0.42;
    const angle = (i / 10) * Math.PI * 2 + x;
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.7];
  });
  brush.polygon(points, color);
}

function drawShell(brush: Brush, x: number, y: number, size: number, color: Rgb): void {
  const { ctx } = brush;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.8);
  ctx.arc(x, y, size, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  for (const rib of [-0.6, -0.2, 0.2, 0.6]) {
    brush.line({ x, y: y + size * 0.7 }, { x: x + rib * size, y: y - size * 0.7 }, size * 0.09, css(mix(color, [120, 80, 80], 0.45)));
  }
}

/** Wavering lines of light on the sand. */
function drawRipplingLight(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const { width, unit } = layout;
  ctx.strokeStyle = css(light.light, 0.16 - light.night * 0.08);
  ctx.lineWidth = 1.6 * unit;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 0; x <= width + 8 * unit; x += 8 * unit) {
      const wave = Math.sin(x / (13 * unit) + time * 1.1 + row * 2) * Math.sin(x / (37 * unit) - time * 0.6 + row);
      ctx.lineTo(x, bedAt(x, layout) + (7 + row * 9 + wave * 5) * unit);
    }
    ctx.stroke();
  }
}

function drawPlants(
  brush: Brush,
  layout: Layout,
  light: Daylight,
  time: number,
): void {
  const { width, height, unit, waterY } = layout;
  const tallest = Math.min(105 * unit, (height - waterY) * 0.42);
  const gap = 36 * unit;
  for (let i = 0; i * gap < width + gap; i++) {
    if (scatter(i + 77) < (light.place === 'lake' ? 0.35 : 0.7)) continue;
    const x = i * gap + scatter(i + 66) * 18 * unit;
    const ground = bedAt(x, layout) + 6 * unit;
    const base = mix(light.weed, light.waterDeep, scatter(i + 55) * 0.5);
    const color = css(base);
    const bright = css(mix(base, light.light, 0.28));
    const isLeafy = scatter(i + 33) > 0.55;
    for (let blade = 0; blade < 3; blade++) {
      const h = tallest * (0.35 + scatter(i * 3 + blade) * 0.65);
      const sway = Math.sin(time * 0.9 + i + blade * 0.6) * 9 * unit;
      const root = { x: x + (blade - 1) * 6 * unit, y: ground };
      const tip = { x: root.x + sway + (blade - 1) * 7 * unit, y: ground - h };
      const via = { x: root.x - sway * 0.8, y: ground - h * 0.5 };
      brush.curve(root, via, tip, (isLeafy ? 2.5 : 5) * unit, color);
      // A lit edge gives each blade some shape.
      const lit = (point: { x: number; y: number }) => ({ x: point.x + (isLeafy ? 0.6 : 1.3) * unit, y: point.y });
      brush.curve(lit(root), lit(via), lit(tip), (isLeafy ? 0.8 : 1.3) * unit, bright);
      if (!isLeafy) continue;
      for (let leaf = 1; leaf < 7; leaf++) {
        const t = leaf / 7;
        const lx = (1 - t) ** 2 * root.x + 2 * t * (1 - t) * via.x + t * t * tip.x;
        const ly = (1 - t) ** 2 * root.y + 2 * t * (1 - t) * via.y + t * t * tip.y;
        const side = leaf % 2 === 0 ? 1 : -1;
        brush.ellipse(lx + side * 5 * unit, ly, 5.5 * unit, 2.4 * unit, color);
        brush.ellipse(lx + side * 5 * unit, ly - 0.7 * unit, 4 * unit, 0.9 * unit, bright);
      }
    }
  }
}

function drawBubbles(brush: Brush, { width, height, unit, waterY }: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const depth = height - waterY;
  for (let i = 0; i < 16; i++) {
    const rise = (scatter(i + 81) + time * (0.05 + scatter(i + 18) * 0.06)) % 1;
    const x = scatter(i + 7) * width + Math.sin(time * 1.5 + i) * 4 * unit;
    ctx.globalAlpha = 0.45 * Math.sin(rise * Math.PI);
    ctx.strokeStyle = css(light.light);
    ctx.lineWidth = unit;
    ctx.beginPath();
    ctx.arc(x, height - rise * depth, (1.5 + scatter(i + 28) * 3) * unit, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The waterline, drawn over the bottom of the shore. */
export function drawSurface(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const { width, unit, waterY } = layout;
  const swell = light.place === 'lake' || light.place === 'mangrove' ? 0.6 : 1.3;
  const wave = (x: number) =>
    waterY + (Math.sin(x / (26 * unit) + time * 1.3) + Math.sin(x / (11 * unit) - time * 1.9) * 0.5) * swell * unit;
  const step = 5 * unit;
  ctx.beginPath();
  for (let x = 0; x <= width + step; x += step) ctx.lineTo(x, wave(x));
  ctx.lineTo(width + step, waterY + 7 * unit);
  ctx.lineTo(0, waterY + 7 * unit);
  ctx.fillStyle = css(mix(light.waterTop, light.light, 0.3), 0.75);
  ctx.fill();
  ctx.beginPath();
  for (let x = 0; x <= width + step; x += step) ctx.lineTo(x, wave(x));
  ctx.strokeStyle = css(light.light, 0.85);
  ctx.lineWidth = 1.6 * unit;
  ctx.stroke();
}

import { CONFIG } from '../config';
import { currentTank, fishInTank } from '../game/aquarium';
import type { Collection, Progress } from '../game/types';
import type { Brush } from './brush';
import { drawFish } from './fishArt';
import { computeMenu, computeTank, type Box, type Layout } from './layout';
import { scatter } from './scene';
import { COLORS } from './theme';

/** The frame of each tank, by its id. */
const FRAMES: Record<string, { frame: string; light: string; trim: string }> = {
  small: { frame: '#4b5558', light: '#7d8b90', trim: '#9aa7ab' },
  home: { frame: '#8a5f42', light: '#b58460', trim: '#dcc596' },
  grand: { frame: '#5a2f28', light: '#8b4c3d', trim: '#efb73e' },
  hall: { frame: '#24506b', light: '#3f7f9d', trim: '#fbdc8a' },
};

/** Fish that stay near the sand. */
const LOW_FISH = ['catfish', 'halibut', 'wolffish'];

interface Thing {
  /** Its size in design units. The tank is about 400 wide. */
  width: number;
  height: number;
  /** Its place in the tank, from 0 (left) to 1 (right). */
  at: number;
  /** True if the fish swim in front of it. */
  isBehind: boolean;
  /** How far it goes down into the sand. */
  sunk?: number;
  /** Draws it standing on the point 0, 0. */
  draw: (brush: Brush, time: number) => void;
}

/** The things for the tank, by id. */
const THINGS: Record<string, Thing> = {
  grass: { width: 56, height: 74, at: 0.06, isBehind: false, draw: drawGrass },
  coral: { width: 84, height: 58, at: 0.42, isBehind: false, draw: drawCoral },
  jar: { width: 42, height: 44, at: 0.2, isBehind: false, draw: drawJar },
  chest: { width: 56, height: 50, at: 0.62, isBehind: false, draw: drawChest },
  clam: { width: 58, height: 40, at: 0.88, isBehind: false, draw: drawClam },
  wreck: { width: 156, height: 122, at: 0.75, isBehind: true, sunk: 16, draw: drawWreck },
  fort: { width: 128, height: 104, at: 0.27, isBehind: true, sunk: 6, draw: drawFort },
  turtle: { width: 76, height: 48, at: 0, isBehind: false, draw: drawTurtle },
};

/** The room with the aquarium in it, behind every page of the aquarium screen. */
export function drawRoom(brush: Brush, { width, height, unit }: Layout): void {
  brush.fade(0, 0, width, height, [[0, '#4d3a30'], [0.6, '#6b4f3e'], [1, '#4a352a']]);
  const plank = 46 * unit;
  for (let i = 0; i * plank < width; i++) {
    if (i % 2) brush.rect(i * plank, 0, plank, height, 'rgba(255, 225, 180, 0.035)');
    brush.rect(i * plank, 0, 1.6 * unit, height, 'rgba(30, 18, 12, 0.45)');
    for (let knot = 0; knot < 3; knot++) {
      const y = (knot + scatter(i * 3 + knot)) * (height / 3);
      const x = i * plank + (12 + scatter(i + knot * 7) * 22) * unit;
      brush.line({ x, y }, { x, y: y + (30 + scatter(i + 5) * 50) * unit }, unit, 'rgba(30, 18, 12, 0.18)');
    }
  }
}

/** The tank on its cabinet, with the player's fish and things. */
export function drawAquarium(brush: Brush, progress: Progress, collection: Collection, layout: Layout, time: number): void {
  const { unit, height, width } = layout;
  const tank = currentTank(progress);
  const box = computeTank(layout, CONFIG.tanks.indexOf(tank) / Math.max(1, CONFIG.tanks.length - 1));
  const look = FRAMES[tank.id] ?? FRAMES.small!;
  const middle = box.x + box.width / 2;

  const { tabs } = computeMenu(layout, 'tank', 1);
  drawLamp(brush, middle, tabs[0]!.y + tabs[0]!.height, box.y, unit);

  // The cabinet it stands on.
  const top = box.y + box.height;
  const cabinet = Math.min(width, box.width * 1.1);
  brush.glow(middle, box.y + box.height / 2, Math.max(box.width, box.height) * 0.85, [150, 215, 225], 0.3);
  brush.rect(middle - cabinet * 0.47, top, cabinet * 0.94, height * 2, COLORS.woodDark);
  brush.rect(middle - cabinet * 0.47, top, cabinet * 0.94, 16 * unit, 'rgba(30, 18, 12, 0.35)');
  brush.rect(middle - unit, top, 2 * unit, height * 2, 'rgba(30, 18, 12, 0.5)');
  brush.rounded(middle - cabinet / 2, top, cabinet, 9 * unit, 3 * unit, COLORS.woodLight);

  const edge = (5 + 4 * (box.width / width)) * unit;
  const water = { x: box.x + edge, y: box.y + edge * 1.4, width: box.width - edge * 2, height: box.height - edge * 2.4 };
  brush.rounded(box.x, box.y, box.width, box.height, 7 * unit, look.frame);
  brush.rounded(box.x + unit, box.y + unit, box.width - 2 * unit, 2.6 * unit, 2 * unit, look.light);
  drawWater(brush, water, progress, collection, time);

  // The glass: a thin trim and two shines.
  const { ctx } = brush;
  ctx.strokeStyle = look.trim;
  ctx.lineWidth = 1.4 * unit;
  ctx.beginPath();
  ctx.roundRect(water.x, water.y, water.width, water.height, 4 * unit);
  ctx.stroke();
  const shine = (at: number, wide: number) =>
    brush.polygon(
      [[water.x + water.width * at, water.y], [water.x + water.width * (at + wide), water.y], [water.x + water.width * (at + wide) - water.height * 0.35, water.y + water.height * 0.7], [water.x + water.width * at - water.height * 0.35, water.y + water.height * 0.7]],
      'rgba(255, 255, 255, 0.05)',
    );
  ctx.save();
  ctx.beginPath();
  ctx.rect(water.x, water.y, water.width, water.height);
  ctx.clip();
  shine(0.34, 0.09);
  shine(0.47, 0.03);
  ctx.restore();

  if (collection.size === 0) {
    brush.text('Catch a fish to put it here.', middle, water.y + water.height * 0.4, 17 * unit, COLORS.textLight, 700, water.width * 0.9);
  }
}

/** A woven lamp over a small tank, where the wall would be bare. */
function drawLamp(brush: Brush, x: number, from: number, tankTop: number, unit: number): void {
  const room = tankTop - from;
  if (room < 90 * unit) return;
  const y = from + room * 0.42;
  const size = Math.min(44 * unit, room * 0.3);
  brush.glow(x, y + size * 0.6, room * 0.9, [255, 214, 140], 0.42);
  brush.line({ x, y: from }, { x, y: y - size * 0.4 }, 1.6 * unit, '#2e1e16');
  brush.ellipse(x, y + size * 0.5, size * 0.92, size * 0.16, '#fff0c4');
  brush.polygon([[x - size * 0.24, y - size * 0.4], [x + size * 0.24, y - size * 0.4], [x + size, y + size * 0.5], [x - size, y + size * 0.5]], '#c99a5b');
  for (let i = -4; i <= 4; i++) brush.line({ x: x + i * size * 0.055, y: y - size * 0.38 }, { x: x + i * size * 0.235, y: y + size * 0.48 }, unit, 'rgba(110, 70, 35, 0.55)');
  for (const part of [0.3, 0.62]) {
    const half = size * (0.24 + 0.76 * part);
    brush.line({ x: x - half, y: y + size * (part * 0.9 - 0.4) }, { x: x + half, y: y + size * (part * 0.9 - 0.4) }, 1.4 * unit, 'rgba(110, 70, 35, 0.6)');
  }
  brush.rounded(x - size, y + size * 0.45, size * 2, size * 0.1, size * 0.05, '#8a5f35');
  brush.rounded(x - size * 0.27, y - size * 0.47, size * 0.54, size * 0.1, size * 0.05, '#8a5f35');
}

function drawWater(brush: Brush, box: Box, progress: Progress, collection: Collection, time: number): void {
  const { ctx } = brush;
  const { x, y, width, height } = box;
  const scale = Math.min(width / 400, height / 230);
  const sand = y + height - 26 * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 4 * scale);
  ctx.clip();
  brush.fade(x, y, width, height, [[0, '#8fdbe0'], [0.45, '#3fa3bb'], [1, '#1f6285']]);
  // Light from the lamp in the lid.
  for (let i = 0; i < 5; i++) {
    const from = x + width * (0.1 + i * 0.2) + Math.sin(time * 0.3 + i * 2) * 10 * scale;
    const wide = (18 + scatter(i + 4) * 20) * scale;
    brush.polygon([[from, y], [from + wide, y], [from + wide * 1.9, y + height], [from - wide * 0.9, y + height]], 'rgba(255, 255, 240, 0.055)');
  }

  const things = Object.entries(THINGS).filter(([id]) => id !== 'turtle' && progress.tankDecorShown.includes(id));
  const place = ({ at, width: wide, draw }: Thing, ground: number) => {
    // Never through the glass.
    const reach = (wide / 2) * scale;
    const middle = Math.min(x + width - reach, Math.max(x + reach, x + width * at));
    drawAt(brush, middle, ground, scale, () => draw(brush, time));
  };
  for (const [, thing] of things) if (thing.isBehind) place(thing, sand + 8 * scale);

  brush.fade(x, sand, width, y + height - sand, [[0, '#ecd9a6'], [1, '#b99762']]);
  for (let i = 0; i < 46; i++) {
    const pebble = ['#f6ead0', '#a98a5c', '#8fa1a3', '#d8a58a'][i % 4]!;
    const size = (1.2 + scatter(i + 9) * 2) * scale;
    brush.ellipse(x + scatter(i + 200) * width, sand + (4 + scatter(i + 300) * 21) * scale, size, size * 0.65, pebble);
  }

  const fish = fishInTank(progress, collection);
  const { room } = currentTank(progress);
  const typical = Math.sqrt((width * height) / room);
  fish.forEach((id, i) => {
    const entry = collection.get(id)!;
    // Real weights go from grams to hundreds of kilos, so the sizes are drawn much closer together.
    const heavy = Math.min(1, Math.max(0, Math.log10(entry.heaviest / 0.03) / 4.4));
    const isTrophy = entry.trophies > 0;
    const length = Math.min(width * 0.45, height * 0.6, typical * (0.36 + heavy * 0.56) * (isTrophy ? 1.3 : 1));
    // Each fish has a height of its own. Stepping by 0.57 spreads any number of them well.
    const lane = LOW_FISH.includes(id) ? 0.94 : (0.2 + i * 0.57) % 1;
    const highest = y + length * 0.3 + 8 * scale;
    const lowest = Math.max(highest, sand - length * 0.2);
    const pace = 0.2 + scatter(i + 31) * 0.16;
    const turn = time * pace + i * 4.74;
    const reach = Math.max(0, width / 2 - length * 0.58);
    // A steady speed with soft turns. A plain sine would keep most fish near the sides.
    const across = Math.asin(Math.sin(turn) * 0.98) / Math.asin(0.98);
    const at = {
      x: x + width / 2 + across * reach,
      y: highest + (lowest - highest) * lane + Math.sin(time * 0.7 + i * 2) * 4 * scale,
    };
    drawTurning(brush, at.x, at.y, Math.cos(turn), () => {
      drawFish(brush, id, { x: 0, y: 0, length, swish: Math.sin(time * (3 + pace * 6) + i) });
    });
    if (isTrophy) drawSparkles(brush, at.x, at.y, length, time + i);
  });

  if (progress.tankDecorShown.includes('turtle')) {
    const turn = time * 0.13;
    const reach = width / 2 - 44 * scale;
    drawTurning(brush, x + width / 2 + Math.sin(turn) * reach, y + height * 0.24 + Math.sin(time * 0.4) * height * 0.06, Math.cos(turn), () => {
      brush.ctx.scale(scale, scale);
      drawTurtle(brush, time, 0);
    });
  }
  for (const [, thing] of things) if (!thing.isBehind) place(thing, sand + 13 * scale);

  // Bubbles from the pump in the corner.
  for (let i = 0; i < 12; i++) {
    const rise = (scatter(i + 81) + time * (0.1 + scatter(i + 18) * 0.08)) % 1;
    drawBubble(brush, x + width * 0.955 + Math.sin(time * 2 + i) * 4 * scale, sand - rise * (sand - y), (1.4 + scatter(i + 28) * 2.4) * scale, 0.7);
  }
  // The surface.
  brush.rect(x, y, width, 5 * scale, 'rgba(255, 255, 255, 0.35)');
  ctx.restore();
}

function drawAt(brush: Brush, x: number, y: number, scale: number, draw: () => void): void {
  const { ctx } = brush;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}

/** Draws something that swims to the right (`going` 1) or left (-1). In between it gets narrow, as if it turns around. */
function drawTurning(brush: Brush, x: number, y: number, going: number, draw: () => void): void {
  const side = Math.max(-1, Math.min(1, going * 5));
  const { ctx } = brush;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side < 0 ? Math.min(-0.2, side) : Math.max(0.2, side), 1);
  draw();
  ctx.restore();
}

/** Small golden stars around a trophy fish. */
function drawSparkles(brush: Brush, x: number, y: number, length: number, time: number): void {
  for (let i = 0; i < 3; i++) {
    const age = (time * 0.45 + i / 3) % 1;
    const size = length * 0.055 * Math.sin(age * Math.PI);
    const round = Math.floor(time * 0.45 + i / 3) * 3 + i;
    const px = x + (scatter(round + 50) - 0.5) * length * 0.9;
    const py = y + (scatter(round + 90) - 0.5) * length * 0.42;
    brush.polygon([[px, py - size], [px + size * 0.25, py - size * 0.25], [px + size, py], [px + size * 0.25, py + size * 0.25], [px, py + size], [px - size * 0.25, py + size * 0.25], [px - size, py], [px - size * 0.25, py - size * 0.25]], '#ffe79a');
  }
}

function drawBubble({ ctx }: Brush, x: number, y: number, radius: number, strength: number): void {
  ctx.strokeStyle = `rgba(255, 255, 255, ${strength})`;
  ctx.lineWidth = radius * 0.4;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

/** One thing for its card in the shop, in the middle of a square of `size`. */
export function drawThingPicture(brush: Brush, id: string, x: number, y: number, size: number, time: number): void {
  const thing = THINGS[id];
  if (!thing) return;
  const scale = Math.min((size * 0.95) / thing.width, (size * 0.58) / thing.height);
  drawAt(brush, x, y + (thing.height / 2 - (thing.sunk ?? 0)) * scale, scale, () => thing.draw(brush, time));
}

/** A small picture of a tank, for its card. Bigger tanks look bigger. */
export function drawTankPicture(brush: Brush, id: string, x: number, y: number, size: number, time: number): void {
  const look = FRAMES[id] ?? FRAMES.small!;
  const index = Math.max(0, CONFIG.tanks.findIndex((tank) => tank.id === id));
  const part = 0.55 + 0.45 * (index / Math.max(1, CONFIG.tanks.length - 1));
  const width = size * 0.95 * part;
  const height = size * 0.46 * part;
  const [left, top, edge] = [x - width / 2, y - height / 2, size * 0.03];
  brush.rounded(left, top, width, height, edge, look.frame);
  brush.fade(left + edge, top + edge, width - edge * 2, height - edge * 2, [[0, '#8fdbe0'], [1, '#2a7596']]);
  brush.rect(left + edge, top + height - edge * 2.6, width - edge * 2, edge * 1.6, '#e3cb95');
  const count = index + 1;
  for (let i = 0; i < count; i++) {
    const fish = ['clownfish', 'blue-tang', 'golden-koi', 'parrotfish'][i % 4]!;
    drawFish(brush, fish, {
      x: left + (width * (i + 0.5)) / count,
      y: top + height * (i % 2 ? 0.6 : 0.36) + Math.sin(time * 1.5 + i) * size * 0.01,
      length: size * 0.17,
      swish: Math.sin(time * 4 + i),
    });
  }
}

function drawGrass(brush: Brush, time: number): void {
  for (let i = 0; i < 9; i++) {
    const root = (i - 4) * 5;
    const tall = 34 + scatter(i + 12) * 38;
    const sway = Math.sin(time * 0.9 + i * 0.5) * 6;
    const tip = { x: root * 1.15 + sway, y: -tall };
    brush.curve({ x: root, y: 0 }, { x: root - sway, y: -tall * 0.5 }, tip, 4.6, i % 2 ? '#2f8a5a' : '#226f4c');
    brush.curve({ x: root + 1, y: -2 }, { x: root + 1 - sway, y: -tall * 0.5 }, { x: tip.x + 0.6, y: tip.y + 3 }, 1.3, '#7cc983');
  }
}

function drawCoral(brush: Brush, time: number): void {
  // A fan, a branching coral, a brain coral and a sea anemone.
  const branch = (x: number, y: number, angle: number, long: number, wide: number, color: string): void => {
    const to = { x: x + Math.cos(angle) * long, y: y + Math.sin(angle) * long };
    brush.line({ x, y }, to, wide, color);
    if (long < 8) return brush.circle(to.x, to.y, wide * 0.62, '#ffc2ad');
    branch(to.x, to.y, angle - 0.45, long * 0.7, wide * 0.75, color);
    branch(to.x, to.y, angle + 0.45, long * 0.7, wide * 0.75, color);
  };
  branch(-20, 0, -Math.PI / 2, 20, 6, '#e8674f');
  branch(26, 0, -Math.PI / 2 + 0.1, 15, 4.6, '#9a63b8');
  brush.ellipse(4, -6, 15, 12, '#d98a3a');
  brush.ellipse(3, -8, 12.5, 9, '#efad58');
  for (const [dx, dy] of [[-6, -10], [1, -13], [8, -9], [-1, -6], [6, -4]] as const) {
    brush.curve({ x: dx - 3, y: dy }, { x: dx, y: dy - 3 }, { x: dx + 3, y: dy }, 1.1, '#b86d28');
  }
  for (let i = 0; i < 9; i++) {
    const x = -38 + i * 1.8;
    const sway = Math.sin(time * 1.6 + i * 0.7) * 2.4;
    const tip = { x: x + (i - 4) * 0.9 + sway, y: -15 - scatter(i) * 4 };
    brush.curve({ x, y: 0 }, { x, y: -9 }, tip, 2.2, '#6fcf9d');
    brush.circle(tip.x, tip.y, 1.7, '#f4a6cf');
  }
}

/** A tempayan, a clay water jar with a dragon-brown glaze. */
function drawJar(brush: Brush): void {
  const { ctx } = brush;
  ctx.save();
  ctx.rotate(-0.12);
  ctx.beginPath();
  ctx.moveTo(-9, 1);
  ctx.bezierCurveTo(-27, -12, -22, -31, -11, -36);
  ctx.lineTo(11, -36);
  ctx.bezierCurveTo(22, -31, 27, -12, 9, 1);
  ctx.closePath();
  const glaze = ctx.createLinearGradient(-20, 0, 22, 0);
  glaze.addColorStop(0, '#c07a45');
  glaze.addColorStop(0.45, '#a05c32');
  glaze.addColorStop(1, '#5f321f');
  ctx.fillStyle = glaze;
  ctx.fill();
  ctx.clip();
  brush.curve({ x: -26, y: -26 }, { x: 0, y: -21 }, { x: 26, y: -26 }, 1.6, '#e0a566');
  brush.curve({ x: -26, y: -10 }, { x: 0, y: -4 }, { x: 26, y: -10 }, 1.6, '#e0a566');
  for (let i = 0; i < 5; i++) brush.curve({ x: -20 + i * 9, y: -15 }, { x: -16 + i * 9, y: -22 }, { x: -12 + i * 9, y: -14 }, 1.4, '#e0a566');
  brush.ellipse(-11, -20, 2.6, 8, 'rgba(255, 255, 255, 0.2)');
  ctx.restore();
  ctx.save();
  ctx.rotate(-0.12);
  brush.ellipse(0, -37, 13, 4, '#c98a55');
  brush.ellipse(0, -37, 9.5, 2.5, '#2e1a12');
  ctx.restore();
}

/** It opens now and then, and lets out some bubbles. */
function drawChest(brush: Brush, time: number): void {
  const { ctx } = brush;
  const round = time % 9;
  const open = Math.max(0, Math.min(1, round * 1.6, (4.5 - round) * 1.6));
  brush.rect(-22, -20, 44, 7, '#2e1a12');
  // The coins inside.
  if (open > 0) {
    for (let i = 0; i < 9; i++) brush.circle(-16 + i * 4, -19 - (i % 3) * 1.6 * open, 3.2, i % 2 ? COLORS.coin : COLORS.coinLight);
    brush.circle(5, -23 * open, 2.4, '#e2475a');
  }
  brush.rounded(-23, -18, 46, 19, 2, '#8a5535');
  for (const y of [-12, -6]) brush.line({ x: -22, y }, { x: 22, y }, 0.9, '#5b3521');
  for (const x of [-21, -2.5, 16]) brush.rect(x, -18, 5, 19, '#d9a640');
  ctx.save();
  ctx.translate(-23, -18);
  ctx.rotate(-open * 0.62);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(1, -16, 45, -16, 46, 0);
  ctx.closePath();
  ctx.fillStyle = '#9c633f';
  ctx.fill();
  ctx.clip();
  for (const x of [2, 20.5, 39]) brush.rect(x, -14, 5, 15, '#e9bd58');
  brush.rect(0, -2, 46, 2, '#5b3521');
  ctx.restore();
  brush.rounded(-4, -19, 8, 8, 2, '#f3d27c');
  brush.circle(0, -15.5, 1.5, '#4a2c1c');
  if (round < 5.5) {
    for (let i = 0; i < 6; i++) {
      const age = round * 0.45 - i * 0.16;
      if (age > 0 && age < 1) drawBubble(brush, -4 + scatter(i) * 14 + Math.sin(time * 3 + i) * 2, -22 - age * 26, 1.4 + scatter(i + 5) * 1.6, 1 - age);
    }
  }
}

function drawClam(brush: Brush, time: number): void {
  const open = 0.7 + Math.sin(time * 0.6) * 0.3;
  const edge = (y: number, dip: number): [number, number][] =>
    Array.from({ length: 25 }, (_, i): [number, number] => {
      const t = i / 24;
      return [-27 + t * 54, y - Math.sin(t * Math.PI) * dip - Math.cos(t * Math.PI * 8) * 2.4];
    });
  const upper = edge(-14 - open * 4, 14);
  brush.polygon([...upper, [22, -8], [-22, -8]], '#c9b8a2');
  for (let i = 1; i < 8; i++) brush.line({ x: (i - 4) * 4.4, y: -10 }, { x: (i - 4) * 6.4, y: -18 - Math.sin((i / 8) * Math.PI) * 13 }, 1, '#a08d78');
  // The bright mantle, with the pearl.
  brush.polygon([...edge(-12 - open * 3, 7), [25, -9], [-25, -9]], '#2d5fb8');
  for (let i = 0; i < 10; i++) brush.circle(-19 + i * 4.2, -14 - Math.sin((i / 9) * Math.PI) * 5 - open, 1.2, i % 2 ? '#62d7d0' : '#a98be0');
  brush.circle(0, -13, 4.4, '#f7f0f4');
  brush.circle(-1.4, -14.4, 1.4, '#ffffff');
  brush.polygon([...edge(-10, -4), [18, 1], [-18, 1]], '#ece0cd');
  for (let i = 1; i < 8; i++) brush.line({ x: (i - 4) * 6.4, y: -7 }, { x: (i - 4) * 4.4, y: 0 }, 1.1, '#bfae97');
}

function drawWreck(brush: Brush, time: number): void {
  const { ctx } = brush;
  ctx.save();
  ctx.rotate(0.09);
  // Masts, with what is left of the sails.
  brush.line({ x: -18, y: -30 }, { x: -24, y: -104 }, 4.4, '#4d3a30');
  brush.line({ x: 26, y: -30 }, { x: 24, y: -78 }, 4, '#4d3a30');
  brush.line({ x: -48, y: -84 }, { x: 4, y: -88 }, 2.6, '#4d3a30');
  const flap = Math.sin(time * 0.8) * 2;
  brush.polygon([[-46, -83], [2, -87], [-1 + flap, -58], [-8, -64], [-14 + flap, -50], [-24, -58], [-33 + flap, -48], [-44 + flap, -56]], 'rgba(214, 205, 180, 0.8)');
  brush.line({ x: -24, y: -103 }, { x: -72, y: -42 }, 0.9, '#8d8068');
  brush.line({ x: 24, y: -77 }, { x: 70, y: -46 }, 0.9, '#8d8068');
  // The hull, with a high stern on the right.
  const hull: [number, number][] = [[-76, -40], [-52, -31], [30, -31], [36, -46], [74, -50], [66, 8], [-46, 8], [-64, -14]];
  brush.polygon(hull, '#6a4a38');
  ctx.beginPath();
  for (const [x, y] of hull) ctx.lineTo(x, y);
  ctx.clip();
  for (let y = -44; y < 8; y += 7) brush.curve({ x: -80, y: y - 6 }, { x: 0, y: y + 6 }, { x: 80, y: y - 4 }, 1, '#46301f');
  brush.curve({ x: -78, y: -37 }, { x: -20, y: -24 }, { x: 76, y: -36 }, 4, '#8d654a');
  brush.polygon([[-26, -19], [-12, -24], [4, -17], [8, -4], [-4, 4], [-20, 0], [-31, -9]], '#1b2a33');
  brush.line({ x: -14, y: -24 }, { x: -11, y: 4 }, 2.4, '#46301f');
  for (const x of [44, 58]) {
    brush.rounded(x - 4.5, -30, 9, 9, 2, '#c99b4a');
    brush.rounded(x - 3, -28.5, 6, 6, 1.4, '#1b2a33');
  }
  ctx.restore();
  for (const [x, y, r] of [[-60, -30, 5], [-52, -28, 4], [22, -26, 4.4], [60, -40, 5], [68, -38, 4], [-6, -26, 3.4]] as const) brush.circle(x, y, r, '#4c8f63');
}

/** An old stone gate, like the one of A Famosa in Melaka. */
function drawFort(brush: Brush): void {
  const { ctx } = brush;
  brush.polygon([[-60, 6], [-58, -58], [-34, -66], [-24, -88], [0, -96], [24, -88], [34, -66], [50, -60], [54, -38], [60, 6]], '#a08a72');
  brush.polygon([[-60, 6], [-58, -58], [-34, -66], [-30, 6]], '#b6a188');
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of [[-60, 6], [-58, -58], [-34, -66], [-24, -88], [0, -96], [24, -88], [34, -66], [50, -60], [54, -38], [60, 6]] as const) ctx.lineTo(x, y);
  ctx.clip();
  for (let row = 0; row < 11; row++) {
    const y = -92 + row * 9;
    brush.line({ x: -62, y }, { x: 62, y }, 0.9, 'rgba(70, 52, 40, 0.4)');
    for (let i = 0; i < 9; i++) {
      const x = -62 + i * 15 + (row % 2) * 7;
      brush.line({ x, y }, { x, y: y + 9 }, 0.9, 'rgba(70, 52, 40, 0.35)');
      if (scatter(row * 9 + i) > 0.7) brush.rect(x + 0.6, y + 0.6, 14, 8, 'rgba(255, 240, 215, 0.14)');
    }
  }
  ctx.restore();
  // The gate, which fish seem to swim through.
  const arch = (half: number, top: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-half, 6);
    ctx.lineTo(-half, top);
    ctx.arc(0, top, half, Math.PI, 0);
    ctx.lineTo(half, 6);
    ctx.fill();
  };
  arch(23, -26, '#cdb99e');
  arch(17, -26, '#1d4a63');
  brush.rounded(-13, -78, 26, 17, 2, '#cdb99e');
  brush.circle(0, -69.5, 5.6, '#8d765e');
  for (const x of [-29, 27]) brush.rect(x - 2, -56, 5, 62, '#c2ad92');
  for (const [x, y, r] of [[-54, -56, 5], [-46, -60, 4], [44, -58, 5], [51, -40, 4], [-20, -85, 3.6], [18, -88, 4]] as const) brush.circle(x, y, r, '#5b9a69');
}

/** `ground` is the height of the point it is drawn on: below it for a card, or its middle when it swims. */
function drawTurtle(brush: Brush, time: number, middle = -24): void {
  const flap = Math.sin(time * 1.7);
  const y = middle;
  const skin = '#7fae7c';
  brush.polygon([[-24, y + 4], [-36, y + 10 + flap * 2], [-31, y + 2]], '#5f8f66');
  brush.polygon([[4, y + 2], [-14, y - 17 * flap - 3], [-21, y - 15 * flap], [-8, y + 5]], '#5f8f66');
  brush.ellipse(27, y - 2, 9, 7, skin);
  brush.ellipse(19, y + 1, 7, 5, skin);
  brush.circle(30, y - 4, 1.8, '#1c2a31');
  brush.circle(30.5, y - 4.6, 0.6, '#ffffff');
  brush.curve({ x: 35, y }, { x: 32, y: y + 2 }, { x: 29, y: y + 1.5 }, 0.9, '#4b6e50');
  brush.ellipse(-2, y + 4, 24, 9, '#e6d9a2');
  const { ctx } = brush;
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.moveTo(-29, y + 5);
  ctx.bezierCurveTo(-22, y - 20, 14, y - 20, 23, y + 4);
  ctx.quadraticCurveTo(-2, y + 11, -29, y + 5);
  ctx.fill();
  for (const [px, py, w, h] of [[-15, -4, 6, 5], [-2, -7, 7, 6], [11, -3, 6, 5], [-9, 3, 5, 2.6], [5, 3.4, 5, 2.6]] as const) brush.ellipse(px, y + py, w, h, '#a97f45');
  brush.polygon([[13, y + 4], [1, y + 13 + flap * 11], [-9, y + 16 + flap * 13], [-3, y + 5]], skin);
}

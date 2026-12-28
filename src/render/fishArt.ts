import type { Brush } from './brush';
import type { Body, Fin, FishLook, Outline } from './fishLook';
import { LOOKS } from './fishLooks';
import { drawSprite } from './layer';

/** Draws fish one unit long. Every fish faces right, with its middle at 0,0 and its nose at 0.5. */

/** An eel: a long, wavy body with one fin all the way round. */
interface LongLook {
  back: string;
  belly: string;
  fin: string;
  height: number;
  /** Colour of the row of marks along the side. Empty for none. */
  patternColor: string;
}

/** A flat stingray with wide wings and a thin tail. */
interface RayLook {
  back: string;
  belly: string;
  fin: string;
  /** Colour of the spots. */
  patternColor: string;
  /** Covered in dark spots and rings, like a big cat. */
  isCat?: boolean;
}

/** Tilan: a spiny eel with rows of red marks. */
const EELS: Record<string, LongLook> = {
  eel: { back: '#54432f', belly: '#a98255', fin: '#7d3a2a', height: 0.115, patternColor: '#d9583a' },
  // Malong: a pike conger, smooth and silver grey, so it has no marks.
  malong: { back: '#5c6a6c', belly: '#d8dcd2', fin: '#39464a', height: 0.105, patternColor: '' },
};

/** Pari: a stingray with pale blue spots. Pari Rimau: a whipray with the coat of a leopard. */
const RAYS: Record<string, RayLook> = {
  halibut: { back: '#8c7350', belly: '#efe5cf', fin: '#705a3e', patternColor: '#8fc4d8' },
  'pari-rimau': { back: '#c79f5c', belly: '#f3e6c4', fin: '#97713c', patternColor: '#3c2a18', isCat: true },
};

/** Where the tail joins the body. */
const TAIL_AT = -0.33;

export interface FishDrawing {
  x: number;
  y: number;
  length: number;
  /** Draws the whole fish in this one colour. */
  silhouette?: string;
  /** With a silhouette: how much of the real fish shows through, from 0 to 1. */
  reveal?: number;
  /** Tail movement from -1 to 1. */
  swish?: number;
  /** Where the nose points, in radians. 0 is right, and the fish is never upside down. */
  heading?: number;
  /** Turning over along its own length, in radians. */
  roll?: number;
  /** How far it has blown itself up into a ball, from 0 to 1. */
  puff?: number;
}

/** A look with its outline worked out, so that happens only once for each fish. */
interface Shape extends Body {
  look: FishLook;
  path: Path2D;
  /** The edge of the body, left open where the tail starts. */
  outline: Path2D;
  fins: { fin: Fin; path: Path2D; base: [number, number][]; edge: [number, number][] }[];
}

const shapes = new Map<string, Shape>();

function shapeOf(id: string): Shape | undefined {
  const known = shapes.get(id);
  if (known) return known;
  const look = LOOKS[id];
  if (!look) return undefined;
  const nose: [number, number] = [0.5, look.nose ?? 0];
  // The nose is blunt, unless it carries a spike.
  const blunt = look.bill ? 0.2 : 0.5;
  const tip = (side: 1 | -1, [x, reach]: [x: number, reach: number]): [number, number] => [0.5 - (0.5 - x) * 0.14, nose[1] + (side * reach - nose[1]) * blunt];
  const upper = smooth([nose, tip(-1, look.top[0]!), ...look.top.map(([x, reach]): [number, number] => [x, -reach])]);
  const lower = smooth([nose, tip(1, look.bottom[0]!), ...look.bottom.map(([x, reach]): [number, number] => [x, reach])]);
  const body: Body = { top: (x) => heightAt(upper, x), bottom: (x) => heightAt(lower, x) };
  const shape: Shape = { ...body, look, path: new Path2D(), outline: new Path2D(), fins: [] };
  const end = lower[lower.length - 1]!;
  const loop = [...lower].reverse();
  loop.push(...upper);
  for (const [x, y] of loop) {
    shape.path.lineTo(x, y);
    shape.outline.lineTo(x, y);
  }
  // The body ends in a soft curve that lies over the root of the tail.
  shape.path.quadraticCurveTo(TAIL_AT - 0.045, 0, ...end);
  shape.path.closePath();
  shape.fins = look.fins.map((fin) => ({ fin, ...finShape(fin, body) }));
  shapes.set(id, shape);
  return shape;
}

/** How far a fish reaches above or below its middle, fins and all, as a part of its length. */
export function fishReach(id: string): number {
  const shape = shapeOf(id);
  // Eels and rays are always low enough.
  if (!shape) return 0.25;
  const { look, fins } = shape;
  const heights = [...fins.flatMap(({ edge }) => edge.map(([, y]) => y)), ...(look.threads ?? []).map(([, , , y]) => y), look.tail.tall];
  const { bellyFin } = look;
  if (bellyFin) heights.push(bellyAt(look, bellyFin.x) + Math.sin(bellyFin.turn ?? 0.75) * bellyFin.long);
  return Math.max(...heights.map(Math.abs));
}

/** Bends a line through all the points. */
function smooth(points: Outline, steps = 8): [number, number][] {
  const line: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const b = points[i]!;
    const c = points[i + 1]!;
    const a = points[i - 1] ?? b;
    const d = points[i + 2] ?? c;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const at = (k: 0 | 1) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      line.push([at(0), at(1)]);
    }
  }
  line.push(points[points.length - 1]!);
  return line;
}

/** Reads the height of an outline that runs from the nose to the tail. */
function heightAt(line: [number, number][], x: number): number {
  for (let i = 1; i < line.length; i++) {
    const [toX, toY] = line[i]!;
    if (toX > x) continue;
    const [fromX, fromY] = line[i - 1]!;
    return fromX === toX ? toY : fromY + ((toY - fromY) * (Math.min(x, fromX) - fromX)) / (toX - fromX);
  }
  return line[line.length - 1]![1];
}

function closed(points: [number, number][]): Path2D {
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x, y);
  path.closePath();
  return path;
}

/** Points on the edge of a fin, and the matching points where it joins the body. */
function finShape(fin: Fin, body: Body): { path: Path2D; base: [number, number][]; edge: [number, number][] } {
  const out = fin.on === 'back' ? -1 : 1;
  const root = (x: number) => (fin.on === 'back' ? body.top(x) : body.bottom(x));
  const place = (along: number, tall: number): [number, number] => {
    const x = fin.from + (fin.to - fin.from) * along;
    return [x, root(x) + out * tall];
  };
  const curve = smooth([[0, 0], ...fin.edge]);
  let edge: [number, number][];
  if (fin.spines) {
    // The skin sinks between the tips of the spines.
    const tallAt = (along: number) => {
      const next = Math.max(1, curve.findIndex(([at]) => at >= along));
      const [a, from] = curve[next - 1]!;
      const [b, to] = curve[next]!;
      return b === a ? to : from + ((to - from) * (along - a)) / (b - a);
    };
    edge = [];
    for (let i = 0; i < fin.spines; i++) {
      const along = (i + 0.35) / fin.spines;
      edge.push(place(along + 0.5 / fin.spines, tallAt(Math.min(1, along + 0.02))));
      if (i < fin.spines - 1) edge.push(place(along + 0.72 / fin.spines, tallAt(along) * 0.72));
    }
    edge.push(place(1, tallAt(1) * 0.6));
  } else {
    edge = curve.map(([along, tall]) => place(along, tall));
  }
  // Start inside the body, so there is never a gap.
  const base = edge.map((_, i): [number, number] => {
    const x = fin.from + ((fin.to - fin.from) * i) / (edge.length - 1);
    return [x, root(x) - out * 0.012];
  });
  return { path: closed([...base, ...[...edge].reverse()]), base, edge };
}

/** Sprite sizes in pixels. A fish uses the first one that is big enough. */
const SPRITE_SIZES = [32, 48, 64, 96, 128, 192, 256, 384, 512];
/** Room around the body for the tail, fins and whiskers. */
const SPRITE_BOX = { x: -0.72, y: -0.45, width: 1.42, height: 0.9 };
/** The tail moves in this many steps to each side. */
const SWISH_STEPS = 3;

export function drawFish(brush: Brush, id: string, drawing: FishDrawing): void {
  const eel = EELS[id];
  const ray = RAYS[id];
  const shape = shapeOf(id);
  if (!eel && !ray && !shape) return;
  const { ctx } = brush;
  const { x, y, length, silhouette, reveal = 0, swish = 0, heading = 0, roll = 0, puff = 0 } = drawing;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  const upright = Math.cos(heading) < 0 ? -length : length;
  // Never quite flat, or it would vanish halfway through a turn.
  const turned = Math.cos(roll);
  ctx.scale(length, upright * (Math.abs(turned) < 0.35 ? 0.35 * (Math.sign(turned) || 1) : turned) * (1 + puff * 0.7));
  if (silhouette && puff > 0) drawPrickles(brush, puff, silhouette);
  if (silhouette && ray) {
    drawRayTail(brush, swish, silhouette);
    ctx.fillStyle = silhouette;
    ctx.fill(rayBody(swish));
  } else if (silhouette && eel) {
    brush.polygon(eelShape(eel, swish, 0.02), silhouette);
  } else if (silhouette && shape) {
    paintSilhouette(brush, shape, swish, silhouette);
  }
  if (!silhouette || reveal > 0) {
    if (silhouette) ctx.globalAlpha *= reveal;
    const step = Math.round(swish * SWISH_STEPS);
    const { a, b } = ctx.getTransform();
    const pixels = Math.hypot(a, b);
    const density = SPRITE_SIZES.find((size) => size >= pixels) ?? 512;
    drawSprite(brush, `${id}:${step}`, SPRITE_BOX, density, (sprite) => {
      if (eel) paintEel(sprite, eel, step / SWISH_STEPS);
      else if (ray) paintRay(sprite, ray, step / SWISH_STEPS);
      else if (shape) paintFish(sprite, shape, step / SWISH_STEPS);
    });
  }
  ctx.restore();
}

/** The round, prickly body of a fish that has blown itself up. */
function drawPrickles(brush: Brush, puff: number, color: string): void {
  // The fish is drawn taller while puffed up, so an ellipse this flat comes out round.
  const [wide, tall] = [0.35, 0.21];
  brush.ellipse(0.12, 0, wide * puff, tall * puff, color);
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const at = (reach: number) => ({ x: 0.12 + Math.cos(angle) * wide * reach, y: Math.sin(angle) * tall * reach });
    brush.line(at(puff * 0.9), at(puff * 1.22), 0.016, color);
  }
}

function paintSilhouette(brush: Brush, { look, path, fins }: Shape, swish: number, color: string): void {
  const { ctx } = brush;
  ctx.fillStyle = color;
  for (const fin of fins) ctx.fill(fin.path);
  const root = look.bellyFin && { x: look.bellyFin.x, y: bellyAt(look, look.bellyFin.x) - 0.012 };
  if (look.bellyFin && root) ctx.fill(petal(root, look.bellyFin.long, look.bellyFin.wide, look.bellyFin.turn ?? 0.75));
  if (look.isShark) ctx.fill(petal(look.sideFin, look.sideFin.long, look.sideFin.wide, look.sideFin.turn));
  if (look.finlets) drawFinlets(brush, look, color);
  withSwish(brush, swish, () => ctx.fill(tailPath(look)));
  if (look.bill) ctx.fill(billPath(look));
  drawWhiskers(brush, look, color);
  drawThreads(brush, look, color);
  ctx.fillStyle = color;
  ctx.fill(path);
  if (look.hammer) ctx.fill(hammerPath());
}

const RAY = 'rgba(25, 25, 35, 0.3)';
const EDGE = 'rgba(20, 30, 38, 0.45)';

/** The whole fish in full detail, one unit long. */
function paintFish(brush: Brush, shape: Shape, swish: number): void {
  const { look, path, outline, fins, top, bottom } = shape;
  const { ctx } = brush;
  ctx.lineJoin = 'round';
  withSwish(brush, swish, () => paintTail(brush, look));
  drawThreads(brush, look, look.fin);
  for (const fin of fins) paintFin(brush, look, fin);
  if (look.finlets) drawFinlets(brush, look, look.fin);
  if (look.bellyFin) {
    const { x, long, wide, turn = 0.75, color = look.fin } = look.bellyFin;
    paintPetal(brush, { x, y: bellyAt(look, x) - 0.012 }, long, wide, turn, color, look.isShark);
  }
  if (look.bill) {
    ctx.fillStyle = look.back;
    ctx.fill(billPath(look));
  }

  const tallest = Math.max(...look.top.map(([, reach]) => reach));
  const deepest = Math.max(...look.bottom.map(([, reach]) => reach));
  const skin = ctx.createLinearGradient(0, -tallest, 0, deepest);
  skin.addColorStop(0, look.back);
  skin.addColorStop(0.2, look.back);
  skin.addColorStop(look.isShark ? 0.62 : 0.48, look.side);
  skin.addColorStop(look.isShark ? 0.68 : 0.8, look.belly);
  skin.addColorStop(1, look.belly);
  ctx.fillStyle = skin;
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  if (look.scales) drawScales(brush, shape);
  look.markings?.(brush, shape);
  if (!look.isShark) {
    // The line of tiny holes that a fish feels the water with.
    const from = look.gill - 0.01;
    ctx.strokeStyle = 'rgba(25, 40, 48, 0.28)';
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const x = from + ((TAIL_AT - from) * i) / 20;
      ctx.lineTo(x, top(x) + (bottom(x) - top(x)) * (0.34 + 0.15 * Math.min(1, i / 12)));
    }
    ctx.stroke();
  }
  paintHead(brush, shape);
  // Shade along the back and under the belly, and a soft shine, so the body looks round.
  shadeEdge(brush, top, 'rgba(12, 24, 36, 0.09)', 1);
  shadeEdge(brush, bottom, 'rgba(12, 24, 36, 0.07)', -1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const x = 0.36 - i * 0.029;
    ctx.lineTo(x, top(x) * 0.74);
  }
  for (let i = 20; i >= 0; i--) {
    const x = 0.36 - i * 0.029;
    ctx.lineTo(x, top(x) * (0.74 - 0.13 * Math.sin((i / 20) * Math.PI)));
  }
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 0.0045;
  ctx.stroke(outline);

  const { sideFin: side } = look;
  paintPetal(brush, side, side.long, side.wide, side.turn, side.color ?? look.fin, look.isShark);
  paintMouth(brush, look);
  drawWhiskers(brush, look, look.back);
  if (look.hammer) paintHammer(brush, look);
  if (look.secondEye) paintEye(brush, { ...look, eye: { ...look.eye, ...look.secondEye } });
  paintEye(brush, look);
}

function shadeEdge({ ctx }: Brush, edge: (x: number) => number, color: string, inward: number): void {
  ctx.strokeStyle = color;
  for (const thick of [0.05, 0.034, 0.018]) {
    ctx.lineWidth = thick;
    ctx.beginPath();
    for (let x = 0.5; x >= -0.34; x -= 0.02) ctx.lineTo(x, edge(x) + inward * 0.002);
    ctx.stroke();
  }
}

/** Rows of scales that overlap like roof tiles, each with a dark edge and a light middle. */
function drawScales({ ctx }: Brush, { look, top, bottom }: Shape): void {
  const { size, color } = look.scales!;
  const step = size * 0.72;
  const rise = size * 0.42;
  const shine = new Path2D();
  const edges = new Path2D();
  // Enough rows for the tallest fish.
  const rows = Math.ceil(0.27 / rise);
  for (let row = -rows; row <= rows; row++) {
    for (let i = 0; i < 0.75 / step; i++) {
      const x = look.gill - 0.005 - (i + (Math.abs(row) % 2) * 0.5) * step;
      const y = row * rise;
      if (x < TAIL_AT || y < top(x) || y > bottom(x)) continue;
      edges.moveTo(x + size * 0.1, y - size * 0.4);
      edges.quadraticCurveTo(x - size * 0.72, y, x + size * 0.1, y + size * 0.4);
      shine.moveTo(x + size * 0.02, y - size * 0.18);
      shine.quadraticCurveTo(x - size * 0.42, y, x + size * 0.02, y + size * 0.18);
    }
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill(shine);
  ctx.save();
  ctx.globalAlpha *= 0.55;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.003, size * 0.09);
  ctx.stroke(edges);
  ctx.restore();
}

/** The smooth head in front of the gills, and the gill cover. */
function paintHead(brush: Brush, { look, top, bottom }: Shape): void {
  const { ctx } = brush;
  const { gill } = look;
  if (look.isShark) {
    for (let i = 0; i < 5; i++) {
      const x = gill - i * 0.016;
      brush.curve({ x, y: -0.022 }, { x: x - 0.01, y: 0.01 }, { x: x + 0.002, y: 0.04 }, 0.0045, 'rgba(20, 32, 36, 0.65)');
    }
    return;
  }
  const high = top(gill + 0.03);
  const low = bottom(gill + 0.05);
  const cover = new Path2D();
  cover.moveTo(gill + 0.035, high * 0.72);
  cover.bezierCurveTo(gill - 0.022, high * 0.4, gill - 0.025, low * 0.5, gill + 0.075, low * 0.97);
  const head = new Path2D(cover);
  head.lineTo(0.6, 0.4);
  head.lineTo(0.6, -0.4);
  head.lineTo(gill + 0.06, -0.4);
  head.closePath();
  ctx.save();
  ctx.clip(head);
  ctx.globalAlpha *= 0.3;
  brush.fade(gill - 0.05, high, 0.7, low - high, [[0, look.back], [0.55, look.side], [1, look.belly]]);
  ctx.restore();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(20, 32, 40, 0.5)';
  ctx.lineWidth = 0.0065;
  ctx.stroke(cover);
  // The cheek, a softer line in front of it.
  ctx.save();
  ctx.translate(0.05, 0);
  ctx.strokeStyle = 'rgba(20, 32, 40, 0.18)';
  ctx.lineWidth = 0.005;
  ctx.stroke(cover);
  ctx.restore();
}

function paintMouth(brush: Brush, { mouth, nose = 0, top, back, side, bill, isShark }: FishLook): void {
  // A shark's mouth is under its nose.
  const from = isShark ? { x: 0.445, y: 0.031 } : { x: 0.497, y: nose + 0.004 };
  const via = { x: (from.x + mouth.x) / 2, y: isShark ? mouth.y - 0.022 : from.y + (mouth.y - from.y) * 0.35 };
  if (mouth.lips) {
    brush.curve({ x: from.x - 0.004, y: from.y - 0.007 }, { x: via.x, y: via.y - 0.008 }, { x: mouth.x + 0.006, y: mouth.y - 0.007 }, 0.014, side);
    brush.curve({ x: from.x - 0.01, y: from.y + 0.01 }, { x: via.x, y: via.y + 0.011 }, { x: mouth.x + 0.008, y: mouth.y + 0.007 }, 0.013, side);
  }
  brush.curve(from, via, mouth, 0.0075, 'rgba(24, 24, 30, 0.8)');
  if (mouth.teeth) {
    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      const x = (1 - t) ** 2 * from.x + 2 * t * (1 - t) * via.x + t * t * mouth.x;
      const y = (1 - t) ** 2 * from.y + 2 * t * (1 - t) * via.y + t * t * mouth.y;
      brush.polygon([[x - 0.004, y], [x + 0.004, y], [x, y + (i % 2 ? 0.011 : 0.007)]], '#fbfaf2');
    }
  }
  if (!isShark && !bill) brush.ellipse(0.458, Math.max(nose - 0.02, -top[0]![1] * 0.6), 0.0055, 0.004, back);
}

function paintEye(brush: Brush, { eye, isShark }: FishLook): void {
  const { x, y, size, color = '#e9dfae' } = eye;
  brush.circle(x, y, size * 1.16, 'rgba(18, 28, 34, 0.55)');
  brush.circle(x, y, size, color);
  if (isShark) brush.ellipse(x, y, size * 0.42, size * 0.85, '#10181c');
  else brush.circle(x + size * 0.05, y, size * 0.6, '#10181c');
  brush.circle(x + size * 0.28, y - size * 0.32, size * 0.24, '#ffffff');
}

function paintFin(brush: Brush, look: FishLook, { fin, path, base, edge }: Shape['fins'][number]): void {
  const { ctx } = brush;
  const color = fin.color ?? look.fin;
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  if (fin.tip) {
    ctx.strokeStyle = fin.tip;
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    for (const [x, y] of edge) ctx.lineTo(x, y);
    ctx.stroke();
  }
  if (!look.isShark) {
    // Lighter towards the edge, where the skin is thin.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    for (const [x, y] of edge) ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    const every = fin.spines ? 2 : Math.max(1, Math.round(edge.length / Math.max(6, Math.abs(fin.to - fin.from) * 60)));
    for (let i = 0; i < edge.length; i += every) {
      ctx.moveTo(...base[i]!);
      ctx.lineTo(...edge[i]!);
    }
    ctx.strokeStyle = RAY;
    ctx.lineWidth = fin.spines ? 0.006 : 0.0035;
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 0.0035;
  ctx.stroke(path);
}

/** A fin with one root, such as the ones on the side. */
function petal(root: { x: number; y: number }, long: number, wide: number, turn: number): Path2D {
  const path = new Path2D();
  const at = (along: number, across: number): [number, number] => [
    root.x - Math.cos(turn) * long * along - Math.sin(turn) * wide * across,
    root.y + Math.sin(turn) * long * along - Math.cos(turn) * wide * across,
  ];
  path.moveTo(...at(0, 0.25));
  path.bezierCurveTo(...at(0.35, 0.5), ...at(0.75, 0.35), ...at(1, -0.05));
  path.bezierCurveTo(...at(0.85, -0.6), ...at(0.4, -0.75), ...at(0, -0.3));
  path.quadraticCurveTo(...at(-0.12, 0), ...at(0, 0.25));
  path.closePath();
  return path;
}

function paintPetal(brush: Brush, root: { x: number; y: number }, long: number, wide: number, turn: number, color: string, isPlain = false): void {
  const { ctx } = brush;
  const path = petal(root, long, wide, turn);
  ctx.fillStyle = color;
  ctx.fill(path);
  if (!isPlain && wide > 0.02) {
    ctx.save();
    ctx.clip(path);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const across = (0.45 - i * 0.18) * wide;
      ctx.moveTo(root.x, root.y);
      ctx.lineTo(root.x - Math.cos(turn) * long - Math.sin(turn) * across, root.y + Math.sin(turn) * long - Math.cos(turn) * across);
    }
    ctx.strokeStyle = RAY;
    ctx.lineWidth = 0.0035;
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 0.0035;
  ctx.stroke(path);
}

const bellyAt = (look: FishLook, x: number): number => heightAt(look.bottom, x);

/** Seen from the side, a swinging tail looks shorter and longer. */
function withSwish({ ctx }: Brush, swish: number, paint: () => void): void {
  ctx.save();
  ctx.translate(TAIL_AT, 0);
  ctx.scale(1 + swish * 0.2, 1 - Math.abs(swish) * 0.04);
  ctx.translate(-TAIL_AT, 0);
  paint();
  ctx.restore();
}

function tailPath({ tail, top, bottom }: FishLook): Path2D {
  const { long, tall } = tail;
  const up = -top[top.length - 1]![1];
  const down = bottom[bottom.length - 1]![1];
  const start = TAIL_AT + 0.02;
  const x = (part: number) => TAIL_AT - long * part;
  const path = new Path2D();
  path.moveTo(start, up);
  switch (tail.shape) {
    case 'forked':
      path.bezierCurveTo(x(0.2), up * 1.1, x(0.55), -tall * 0.85, x(1), -tall);
      path.bezierCurveTo(x(0.8), -tall * 0.6, x(0.5), -tall * 0.25, x(0.42), 0);
      path.bezierCurveTo(x(0.5), tall * 0.25, x(0.8), tall * 0.6, x(1), tall);
      path.bezierCurveTo(x(0.55), tall * 0.85, x(0.2), down * 1.1, start, down);
      break;
    case 'crescent':
      path.bezierCurveTo(x(0.12), up * 1.6, x(0.5), -tall * 0.8, x(1), -tall);
      path.bezierCurveTo(x(0.62), -tall * 0.72, x(0.28), -tall * 0.3, x(0.24), 0);
      path.bezierCurveTo(x(0.28), tall * 0.3, x(0.62), tall * 0.72, x(1), tall);
      path.bezierCurveTo(x(0.5), tall * 0.8, x(0.12), down * 1.6, start, down);
      break;
    case 'round':
      path.bezierCurveTo(x(0.2), up * 1.1, x(0.4), -tall, x(0.68), -tall * 0.94);
      path.bezierCurveTo(x(1.1), -tall * 0.7, x(1.1), tall * 0.7, x(0.68), tall * 0.94);
      path.bezierCurveTo(x(0.4), tall, x(0.2), down * 1.1, start, down);
      break;
    case 'straight':
      path.bezierCurveTo(x(0.25), up * 1.1, x(0.55), -tall * 0.9, x(1), -tall);
      path.quadraticCurveTo(x(0.8), 0, x(1), tall);
      path.bezierCurveTo(x(0.55), tall * 0.9, x(0.25), down * 1.1, start, down);
      break;
    case 'point':
      path.quadraticCurveTo(x(0.5), -tall * 0.5, x(1), 0);
      path.quadraticCurveTo(x(0.5), tall * 0.5, start, down);
      break;
    case 'shark':
      // The top half is much longer, with a notch near its tip.
      path.bezierCurveTo(x(0.2), up * 1.3, x(0.6), -tall * 0.55, x(1), -tall);
      path.lineTo(x(1.02), -tall * 0.8);
      path.lineTo(x(0.9), -tall * 0.72);
      path.bezierCurveTo(x(0.7), -tall * 0.4, x(0.42), -tall * 0.1, x(0.34), tall * 0.06);
      path.bezierCurveTo(x(0.4), tall * 0.24, x(0.46), tall * 0.38, x(0.52), tall * 0.48);
      path.bezierCurveTo(x(0.3), tall * 0.4, x(0.12), down * 1.8, start, down);
      break;
  }
  path.closePath();
  return path;
}

function paintTail(brush: Brush, look: FishLook): void {
  const { ctx } = brush;
  const { tail } = look;
  const path = tailPath(look);
  ctx.fillStyle = tail.color ?? look.fin;
  ctx.fill(path);
  if (!look.isShark) {
    ctx.save();
    ctx.clip(path);
    if (tail.tip) {
      // Dark along the top and bottom edges.
      for (const side of [-1, 1]) {
        brush.curve({ x: TAIL_AT, y: side * 0.045 }, { x: TAIL_AT - tail.long * 0.55, y: side * tail.tall * 0.92 }, { x: TAIL_AT - tail.long * 1.05, y: side * tail.tall * 1.04 }, 0.026, tail.tip);
      }
    }
    ctx.beginPath();
    for (let i = 0; i < 15; i++) {
      const side = i / 7 - 1;
      ctx.moveTo(TAIL_AT + 0.01, side * 0.025);
      ctx.quadraticCurveTo(TAIL_AT - tail.long * 0.4, side * tail.tall * 0.5, TAIL_AT - tail.long * 1.05, side * tail.tall * 1.05);
    }
    ctx.strokeStyle = RAY;
    ctx.lineWidth = 0.0035;
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 0.0035;
  ctx.stroke(path);
}

function drawFinlets(brush: Brush, look: FishLook, color: string): void {
  for (let i = 0; i < look.finlets!; i++) {
    const x = -0.145 - (i * 0.165) / look.finlets!;
    const [up, down] = [-heightAt(look.top, x), heightAt(look.bottom, x)];
    brush.polygon([[x + 0.012, up + 0.004], [x - 0.018, up - 0.02], [x - 0.01, up + 0.004]], color);
    brush.polygon([[x + 0.012, down - 0.004], [x - 0.018, down + 0.02], [x - 0.01, down - 0.004]], color);
  }
}

function billPath({ bill = 0, nose = 0, isSaw }: FishLook): Path2D {
  if (isSaw) {
    const [from, to] = [0.46, 0.5 + bill];
    const teeth = 11;
    // Along the top with its teeth, round the blunt end, and back along the bottom.
    const edge = (side: 1 | -1) =>
      Array.from({ length: teeth }, (_, i) => from + ((to - from) * (i + 0.5)) / teeth).flatMap((x): [number, number][] => [
        [x - 0.005, nose + side * 0.014], [x + 0.003, nose + side * 0.034], [x + 0.005, nose + side * 0.014],
      ]);
    return closed([[0.42, nose - 0.024], ...edge(-1), [to, nose - 0.008], [to, nose + 0.008], ...edge(1).reverse(), [0.42, nose + 0.024]]);
  }
  return closed([[0.43, nose - 0.022], [0.5, nose - 0.012], [0.5 + bill, nose - 0.004], [0.5, nose + 0.005], [0.43, nose + 0.012]]);
}

function drawThreads(brush: Brush, { threads = [] }: FishLook, color: string): void {
  for (const [x, y, toX, toY] of threads) {
    brush.curve({ x, y }, { x: (x + toX) / 2, y: y + (toY - y) * 0.8 }, { x: toX, y: toY }, 0.0065, color);
  }
}

/** The head of a hammerhead, seen a little from above. */
function hammerPath(): Path2D {
  const path = new Path2D();
  path.moveTo(0.475, -0.125);
  path.bezierCurveTo(0.505, -0.12, 0.505, -0.05, 0.512, 0);
  path.bezierCurveTo(0.505, 0.06, 0.49, 0.125, 0.455, 0.145);
  path.bezierCurveTo(0.425, 0.15, 0.418, 0.115, 0.43, 0.09);
  path.bezierCurveTo(0.415, 0.05, 0.415, -0.05, 0.445, -0.085);
  path.bezierCurveTo(0.44, -0.115, 0.45, -0.13, 0.475, -0.125);
  path.closePath();
  return path;
}

function paintHammer({ ctx }: Brush, { back, side }: FishLook): void {
  const path = hammerPath();
  const skin = ctx.createLinearGradient(0.42, 0, 0.52, 0);
  skin.addColorStop(0, back);
  skin.addColorStop(1, side);
  ctx.fillStyle = skin;
  ctx.fill(path);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 0.0045;
  ctx.stroke(path);
}

function drawWhiskers(brush: Brush, { whiskers = [] }: FishLook, color: string): void {
  for (const { x, y, long, droop } of whiskers) {
    // They start at the lips and sweep back.
    const via = { x: x + long * 0.3, y: y + droop * 0.9 };
    brush.curve({ x, y }, via, { x: x - long * 0.55, y: y + droop * 1.7 }, 0.0075, color);
  }
}

/** The middle of an eel's body, from the nose (0) to the tip of the tail (1). */
const eelMiddle = (t: number, swish: number) => ({
  x: 0.5 - t * 1.08,
  y: Math.sin(t * 7.5 + swish * 0.9) * 0.085 * Math.min(1, t * 1.8) - Math.sin(swish * 0.9) * 0.02,
});

/** Half as thick as the body at this point. */
const eelReach = (t: number, height: number): number =>
  (height / 2) * (t < 0.14 ? Math.sqrt(0.02 + (t / 0.14) * 0.98) : 1 - ((t - 0.14) / 0.86) ** 1.8 * 0.92);

/** The outline of the body. `fin` adds the fin, which starts behind the head. */
function eelShape({ height }: LongLook, swish: number, fin = 0): [number, number][] {
  const steps = 44;
  const side = (dir: number) =>
    Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const t = i / steps;
      const { x, y } = eelMiddle(t, swish);
      const finStart = dir < 0 ? 0.28 : 0.45;
      return [x, y + dir * (eelReach(t, height) + fin * Math.min(1, Math.max(0, (t - finStart) * 8), Math.sqrt((1 - t) * 10)))];
    });
  return [...side(-1), ...side(1).reverse()];
}

function paintEel(brush: Brush, art: LongLook, swish: number): void {
  const { ctx } = brush;
  const { height: h, back, belly, fin } = art;
  brush.polygon(eelShape(art, swish, 0.024), fin);
  const outline = eelShape(art, swish);
  brush.polygon(outline, back);
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of outline) ctx.lineTo(x, y);
  ctx.clip();
  /** Paints a stripe that follows the body, between two heights from -1 (back) to 1 (belly). */
  const stripe = (from: number, to: number, color: string) => {
    const edge = (at: number) =>
      Array.from({ length: 45 }, (_, i): [number, number] => {
        const { x, y } = eelMiddle(i / 44, swish);
        return [x, y + eelReach(i / 44, h) * at];
      });
    brush.polygon([...edge(from), ...edge(to).reverse()], color);
  };
  stripe(0.25, 1.1, belly);
  stripe(0.75, 1.1, 'rgba(15, 30, 50, 0.22)');
  stripe(-1.1, -0.7, 'rgba(15, 30, 50, 0.3)');
  stripe(-0.5, -0.28, 'rgba(255, 255, 255, 0.24)');
  if (art.patternColor) {
    for (let i = 0; i < 13; i++) {
      const t = 0.17 + i * 0.055;
      const { x, y } = eelMiddle(t, swish);
      brush.ellipse(x, y + eelReach(t, h) * (i % 2 ? 0.2 : -0.15), 0.015, 0.0075, art.patternColor);
    }
  }
  ctx.restore();

  const at = (t: number, up: number) => {
    const { x, y } = eelMiddle(t, swish);
    return { x, y: y + h * up };
  };
  const sideFin = at(0.2, 0.12);
  brush.polygon([[sideFin.x, sideFin.y - 0.016], [sideFin.x - 0.075, sideFin.y - 0.012], [sideFin.x - 0.06, sideFin.y + 0.03]], fin);
  brush.curve(at(0.01, 0.1), at(0.05, 0.16), at(0.085, 0.1), 0.007, 'rgba(20, 35, 45, 0.6)');
  const eye = at(0.075, -0.14);
  brush.circle(eye.x, eye.y, 0.016, '#f7ecc4');
  brush.circle(eye.x + 0.002, eye.y, 0.0105, '#1c2a31');
  brush.circle(eye.x - 0.003, eye.y - 0.004, 0.004, '#ffffff');
}

/** A stingray seen a little from above. Its wings go up and down with `swish`. */
function rayBody(swish: number): Path2D {
  const far = -0.27 - swish * 0.05;
  const near = 0.24 - swish * 0.05;
  const path = new Path2D();
  path.moveTo(0.48, 0.02);
  path.bezierCurveTo(0.38, -0.08, 0.2, far * 0.72, 0.06, far + 0.012);
  path.quadraticCurveTo(0.02, far - 0.008, 0.01, far + 0.035);
  path.bezierCurveTo(-0.01, far * 0.65, -0.12, -0.1, -0.24, -0.015);
  path.lineTo(-0.24, 0.025);
  path.bezierCurveTo(-0.12, 0.1, -0.04, near * 0.7, -0.015, near - 0.03);
  path.quadraticCurveTo(0, near + 0.008, 0.035, near - 0.01);
  path.bezierCurveTo(0.18, near * 0.8, 0.38, 0.11, 0.48, 0.02);
  return path;
}

function drawRayTail(brush: Brush, swish: number, color: string): void {
  const end = { x: -0.7, y: 0.02 + swish * 0.07 };
  brush.curve({ x: -0.2, y: 0.005 }, { x: -0.42, y: -0.05 - swish * 0.05 }, end, 0.012, color);
  brush.curve({ x: -0.2, y: 0.005 }, { x: -0.28, y: -0.012 }, { x: -0.38, y: -0.02 - swish * 0.012 }, 0.026, color);
}

function paintRay(brush: Brush, art: RayLook, swish: number): void {
  const { ctx } = brush;
  const body = rayBody(swish);
  drawRayTail(brush, swish, art.fin);
  ctx.fillStyle = art.back;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  // The pale edge of the near wing, then a darker ridge along the middle.
  ctx.lineWidth = 0.035;
  ctx.strokeStyle = art.fin;
  ctx.stroke(body);
  brush.curve({ x: 0.0, y: 0.25 - swish * 0.05 }, { x: 0.27, y: 0.2 - swish * 0.03 }, { x: 0.48, y: 0.03 }, 0.03, art.belly);
  brush.ellipse(0.1, 0.01, 0.3, 0.085, 'rgba(40, 28, 20, 0.16)');
  brush.ellipse(0.1, -0.015, 0.27, 0.05, 'rgba(255, 255, 255, 0.14)');
  for (const [x, y] of [[0.05, -0.17], [0.13, -0.12], [0.0, -0.1], [0.2, -0.08], [-0.08, -0.05], [0.06, 0.08], [0.15, 0.11], [-0.04, 0.08], [0.03, 0.15], [0.24, 0.08], [0.1, -0.05], [-0.13, 0.03]] as const) {
    brush.circle(x, y - swish * 0.03 * Math.min(1, Math.abs(y) * 5), 0.012, art.patternColor ?? art.belly);
  }
  if (art.isCat) {
    for (let i = 0; i < 74; i++) {
      const x = -0.2 + ((i * 0.5698) % 1) * 0.6;
      const y = -0.24 + ((i * 0.7549 + 0.17) % 1) * 0.44;
      const size = 0.0125 + 0.004 * (i % 3);
      brush.ellipse(x, y - swish * 0.03 * Math.min(1, Math.abs(y) * 5), size * 1.25, size, art.patternColor);
      if (i % 2) brush.ellipse(x, y - swish * 0.03 * Math.min(1, Math.abs(y) * 5), size * 0.6, size * 0.45, art.back);
    }
  }
  // Soft folds where the wings bend.
  for (const side of [-1, 1]) {
    brush.curve({ x: 0.3, y: side * 0.05 }, { x: 0.1, y: side * 0.085 }, { x: -0.14, y: side * 0.035 }, 0.006, 'rgba(40, 28, 20, 0.4)');
  }
  ctx.restore();

  // Eyes that stand up from the top of the head.
  for (const [x, y] of [[0.31, -0.055], [0.335, 0.035]] as const) {
    brush.ellipse(x - 0.012, y + 0.004, 0.034, 0.024, art.fin);
    brush.circle(x, y, 0.018, '#f7ecc4');
    brush.circle(x + 0.003, y, 0.012, '#1c2a31');
    brush.circle(x - 0.002, y - 0.005, 0.0045, '#ffffff');
  }
  brush.curve({ x: 0.465, y: 0.03 }, { x: 0.44, y: 0.045 }, { x: 0.415, y: 0.045 }, 0.006, 'rgba(20, 35, 45, 0.5)');
}

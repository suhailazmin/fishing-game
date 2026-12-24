import type { Brush } from './brush';
import { drawSprite } from './layer';

/**
 * How a fish looks. Sizes are parts of the fish's length, so 0.3 means 30% of it.
 * Every fish faces right, with its middle at 0,0.
 */
interface FishArt {
  back: string;
  belly: string;
  fin: string;
  /** Body height. */
  height: number;
  /** 0 is a blunt, round nose. 1 is a long, pointed one. */
  snout: number;
  tail: 'forked' | 'fan' | 'uneven' | 'flowing';
  tailSize: number;
  /** Fin on the back: where it starts and ends, and how tall it is. */
  dorsal: { from: number; to: number; tall: number; spiky?: boolean };
  pattern?: 'bands' | 'bars' | 'spots' | 'patches' | 'scales' | 'plates' | 'stripe';
  patternColor?: string;
  whiskers?: number;
  /** A long spike on the nose. */
  bill?: number;
  /** A long, wavy body like a snake's, with one fin all the way round. It has no pattern. */
  isEel?: boolean;
}

const ART: Record<string, FishArt> = {
  sardine: {
    back: '#5f8fa8', belly: '#dfe8ea', fin: '#7da3b5', height: 0.2, snout: 0.6,
    tail: 'forked', tailSize: 0.13, dorsal: { from: -0.05, to: 0.08, tall: 0.07 },
    pattern: 'spots', patternColor: '#46738b',
  },
  perch: {
    back: '#8a9c55', belly: '#e9e3b8', fin: '#d9764a', height: 0.34, snout: 0.45,
    tail: 'forked', tailSize: 0.14, dorsal: { from: -0.12, to: 0.2, tall: 0.12, spiky: true },
    pattern: 'bars', patternColor: '#5c6d38',
  },
  bluegill: {
    back: '#4f7a80', belly: '#eda85a', fin: '#3f6370', height: 0.48, snout: 0.25,
    tail: 'forked', tailSize: 0.13, dorsal: { from: -0.22, to: 0.16, tall: 0.1, spiky: true },
    pattern: 'bars', patternColor: '#365f6b',
  },
  carp: {
    back: '#a8804e', belly: '#e6cf9c', fin: '#8c6239', height: 0.42, snout: 0.2,
    tail: 'forked', tailSize: 0.17, dorsal: { from: -0.24, to: 0.14, tall: 0.09 },
    pattern: 'scales', patternColor: '#8a6538', whiskers: 0.05,
  },
  trout: {
    back: '#7d9279', belly: '#eadfcb', fin: '#a88a6b', height: 0.27, snout: 0.4,
    tail: 'fan', tailSize: 0.13, dorsal: { from: -0.06, to: 0.1, tall: 0.09 },
    pattern: 'spots', patternColor: '#b4553f',
  },
  'largemouth-bass': {
    back: '#6f8f4a', belly: '#eef0d6', fin: '#5d7a42', height: 0.33, snout: 0.3,
    tail: 'forked', tailSize: 0.15, dorsal: { from: -0.22, to: 0.12, tall: 0.11, spiky: true },
    pattern: 'stripe', patternColor: '#3c5230',
  },
  catfish: {
    back: '#6b6a73', belly: '#c9c3bd', fin: '#55545d', height: 0.31, snout: 0,
    tail: 'fan', tailSize: 0.12, dorsal: { from: 0.06, to: 0.16, tall: 0.11 },
    whiskers: 0.17,
  },
  pike: {
    back: '#5f8060', belly: '#dfe2bd', fin: '#a3764a', height: 0.19, snout: 1,
    tail: 'forked', tailSize: 0.13, dorsal: { from: -0.34, to: -0.2, tall: 0.1 },
    pattern: 'spots', patternColor: '#c3cf93',
  },
  eel: {
    back: '#6a6a45', belly: '#dccf93', fin: '#4d4e36', height: 0.125, snout: 0.7,
    tail: 'fan', tailSize: 0.06, dorsal: { from: -0.37, to: 0.12, tall: 0.035 },
    isEel: true,
  },
  sturgeon: {
    back: '#66707f', belly: '#d5d8d9', fin: '#525b69', height: 0.2, snout: 0.9,
    tail: 'uneven', tailSize: 0.17, dorsal: { from: -0.34, to: -0.22, tall: 0.08 },
    pattern: 'plates', patternColor: '#a9b2bd', whiskers: 0.06,
  },
  'golden-koi': {
    back: '#eab044', belly: '#fbeecb', fin: '#f3cf86', height: 0.34, snout: 0.2,
    tail: 'flowing', tailSize: 0.2, dorsal: { from: -0.18, to: 0.14, tall: 0.12 },
    pattern: 'patches', patternColor: '#e0733c', whiskers: 0.05,
  },
  clownfish: {
    back: '#f08a3c', belly: '#f7b06a', fin: '#e8742c', height: 0.4, snout: 0.15,
    tail: 'fan', tailSize: 0.15, dorsal: { from: -0.2, to: 0.18, tall: 0.09 },
    pattern: 'bands', patternColor: '#fdf6ea',
  },
  'blue-tang': {
    back: '#3f6fd0', belly: '#5f92e0', fin: '#f2c744', height: 0.5, snout: 0.25,
    tail: 'forked', tailSize: 0.16, dorsal: { from: -0.28, to: 0.2, tall: 0.07 },
    pattern: 'patches', patternColor: '#26376f',
  },
  parrotfish: {
    back: '#35a99a', belly: '#f0a7a0', fin: '#e56f86', height: 0.38, snout: 0,
    tail: 'fan', tailSize: 0.16, dorsal: { from: -0.24, to: 0.2, tall: 0.07 },
    pattern: 'scales', patternColor: '#2a8791',
  },
  barracuda: {
    back: '#6d8f9d', belly: '#e6ecea', fin: '#4e6a77', height: 0.16, snout: 1,
    tail: 'forked', tailSize: 0.16, dorsal: { from: -0.24, to: -0.12, tall: 0.09 },
    pattern: 'bars', patternColor: '#4f6f7e',
  },
  'mahi-mahi': {
    back: '#3f9f6a', belly: '#f4d755', fin: '#2f7fb5', height: 0.28, snout: 0,
    tail: 'forked', tailSize: 0.2, dorsal: { from: -0.3, to: 0.3, tall: 0.1 },
    pattern: 'spots', patternColor: '#2673a3',
  },
  sailfish: {
    back: '#3a5a94', belly: '#dbe4ea', fin: '#4a63b0', height: 0.18, snout: 1,
    tail: 'forked', tailSize: 0.2, dorsal: { from: -0.24, to: 0.24, tall: 0.23 },
    pattern: 'bars', patternColor: '#7fa3d6', bill: 0.1,
  },
  herring: {
    back: '#5f86a8', belly: '#eef2f3', fin: '#8aa5b8', height: 0.23, snout: 0.5,
    tail: 'forked', tailSize: 0.15, dorsal: { from: -0.06, to: 0.06, tall: 0.08 },
  },
  cod: {
    back: '#93855f', belly: '#ece5cf', fin: '#7d7050', height: 0.3, snout: 0.35,
    tail: 'fan', tailSize: 0.12, dorsal: { from: -0.24, to: 0.16, tall: 0.09, spiky: true },
    pattern: 'spots', patternColor: '#6d6143', whiskers: 0.06,
  },
  'arctic-char': {
    back: '#4d7480', belly: '#ef8455', fin: '#e06a45', height: 0.28, snout: 0.45,
    tail: 'forked', tailSize: 0.14, dorsal: { from: -0.06, to: 0.1, tall: 0.09 },
    pattern: 'spots', patternColor: '#f0c2ab',
  },
  wolffish: {
    back: '#64748f', belly: '#b3bccb', fin: '#4c5a73', height: 0.27, snout: 0,
    tail: 'fan', tailSize: 0.09, dorsal: { from: -0.36, to: 0.24, tall: 0.09 },
    pattern: 'bars', patternColor: '#46536c',
  },
  halibut: {
    back: '#7f7758', belly: '#e9e4d2', fin: '#696246', height: 0.46, snout: 0.6,
    tail: 'fan', tailSize: 0.14, dorsal: { from: -0.32, to: 0.22, tall: 0.07 },
    pattern: 'spots', patternColor: '#b7ad86',
  },
  'greenland-shark': {
    back: '#6c747c', belly: '#a9afb3', fin: '#565e66', height: 0.25, snout: 0.5,
    tail: 'uneven', tailSize: 0.21, dorsal: { from: -0.06, to: 0.07, tall: 0.12 },
    pattern: 'spots', patternColor: '#868e95',
  },
};

const FIN_RAY = 'rgba(30, 30, 40, 0.28)';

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
}

/** Sprite sizes in pixels. A fish uses the first one that is big enough. */
const SPRITE_SIZES = [32, 48, 64, 96, 128, 192, 256, 384, 512];
/** Room around the body for the tail, fins and whiskers. */
const SPRITE_BOX = { x: -0.72, y: -0.45, width: 1.34, height: 0.9 };
/** The tail moves in this many steps to each side. */
const SWISH_STEPS = 3;

export function drawFish(brush: Brush, id: string, drawing: FishDrawing): void {
  const art = ART[id];
  if (!art) return;
  const { ctx } = brush;
  const { x, y, length, silhouette, reveal = 0, swish = 0, heading = 0 } = drawing;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(length, Math.cos(heading) < 0 ? -length : length);
  if (silhouette && art.isEel) {
    brush.polygon(eelShape(art, swish, 0.02), silhouette);
  } else if (silhouette) {
    drawTail(brush, art, silhouette, swish, false);
    drawDorsal(brush, art, silhouette, false);
    drawLowerFins(brush, art, silhouette);
    ctx.fillStyle = silhouette;
    ctx.fill(bodyPath(art));
    drawWhiskers(brush, art, silhouette);
  }
  if (!silhouette || reveal > 0) {
    if (silhouette) ctx.globalAlpha *= reveal;
    const step = Math.round(swish * SWISH_STEPS);
    const { a, b } = ctx.getTransform();
    const pixels = Math.hypot(a, b);
    const density = SPRITE_SIZES.find((size) => size >= pixels) ?? 512;
    drawSprite(brush, `${id}:${step}`, SPRITE_BOX, density, (sprite) =>
      paintFish(sprite, art, step / SWISH_STEPS),
    );
  }
  ctx.restore();
}

/** The whole fish in full detail, one unit long. */
function paintFish(brush: Brush, art: FishArt, swish: number): void {
  if (art.isEel) return paintEel(brush, art, swish);
  const { ctx } = brush;
  drawTail(brush, art, art.fin, swish, true);
  drawDorsal(brush, art, art.fin, true);
  drawLowerFins(brush, art, art.fin);

  const body = bodyPath(art);
  ctx.fillStyle = art.back;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  brush.ellipse(0.08, art.height * 0.62, 0.6, art.height * 0.52, art.belly);
  drawScaleTexture(brush, art);
  drawPattern(brush, art);
  shadeBody(brush, art);
  ctx.restore();

  drawFace(brush, art);
  drawSideFin(brush, art);
  drawWhiskers(brush, art, art.fin);
  const eye = { x: 0.36 - art.snout * 0.08, y: -art.height * 0.1 };
  brush.circle(eye.x, eye.y, 0.03, 'rgba(20, 35, 45, 0.35)');
  brush.circle(eye.x, eye.y, 0.025, '#f7ecc4');
  brush.circle(eye.x + 0.003, eye.y, 0.0165, '#1c2a31');
  brush.circle(eye.x - 0.004, eye.y - 0.007, 0.006, '#ffffff');
}

/** The middle of an eel's body, from the nose (0) to the tip of the tail (1). */
const eelMiddle = (t: number, swish: number) => ({
  x: 0.5 - t * 1.08,
  y: Math.sin(t * 7.5 + swish * 0.9) * 0.085 * Math.min(1, t * 1.8) - Math.sin(swish * 0.9) * 0.02,
});

/** Half as thick as the body at this point. */
const eelReach = (t: number, height: number): number =>
  (height / 2) * (t < 0.14 ? Math.sqrt(0.12 + (t / 0.14) * 0.88) : 1 - ((t - 0.14) / 0.86) ** 1.8 * 0.92);

/** The outline of the body. `fin` adds the fin, which starts behind the head. */
function eelShape({ height }: FishArt, swish: number, fin = 0): [number, number][] {
  const steps = 44;
  const side = (dir: number) =>
    Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const t = i / steps;
      const { x, y } = eelMiddle(t, swish);
      const finStart = dir < 0 ? 0.28 : 0.45;
      return [x, y + dir * (eelReach(t, height) + fin * Math.min(1, Math.max(0, (t - finStart) * 8)))];
    });
  return [...side(-1), ...side(1).reverse()];
}

function paintEel(brush: Brush, art: FishArt, swish: number): void {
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

/** Rows of tiny scales, faint enough to read as texture. */
function drawScaleTexture({ ctx }: Brush, { height }: FishArt): void {
  ctx.strokeStyle = 'rgba(20, 40, 50, 0.13)';
  ctx.lineWidth = 0.004;
  ctx.beginPath();
  for (let row = 0; row * 0.026 < height; row++) {
    const y = -height * 0.5 + row * 0.026;
    for (let i = 0; i < 17; i++) {
      const x = -0.36 + i * 0.036 + (row % 2) * 0.018;
      ctx.moveTo(x + 0.012, y - 0.012);
      ctx.quadraticCurveTo(x - 0.008, y, x + 0.012, y + 0.012);
    }
  }
  ctx.stroke();
}

/** Darker along the back and under the belly, with a soft shine, so the body looks round. */
function shadeBody(brush: Brush, { height: h }: FishArt): void {
  brush.fade(-0.5, -h * 0.55, 1, h * 1.1, [
    [0, 'rgba(15, 30, 50, 0.42)'],
    [0.3, 'rgba(15, 30, 50, 0)'],
    [0.72, 'rgba(15, 30, 50, 0)'],
    [1, 'rgba(15, 30, 50, 0.3)'],
  ]);
  brush.ellipse(0.06, -h * 0.25, 0.27, h * 0.05, 'rgba(255, 255, 255, 0.3)');
  brush.ellipse(0.2, -h * 0.27, 0.09, h * 0.03, 'rgba(255, 255, 255, 0.35)');
  // The line that runs along a real fish's side.
  brush.curve({ x: -0.37, y: 0 }, { x: -0.05, y: -h * 0.12 }, { x: 0.24, y: -h * 0.03 }, 0.005, 'rgba(20, 40, 50, 0.3)');
}

function drawFace(brush: Brush, { height: h, snout }: FishArt): void {
  const gillX = 0.25 - snout * 0.07;
  const gill = 'rgba(20, 35, 45, 0.38)';
  brush.curve({ x: gillX, y: -h * 0.25 }, { x: gillX - 0.055, y: h * 0.02 }, { x: gillX + 0.01, y: h * 0.27 }, 0.009, gill);
  brush.curve({ x: 0.488, y: 0.022 }, { x: 0.45, y: 0.034 }, { x: 0.415 - snout * 0.03, y: 0.028 }, 0.008, 'rgba(20, 35, 45, 0.55)');
  brush.circle(0.46, -0.012 - h * 0.04, 0.005, 'rgba(20, 35, 45, 0.5)');
}

function drawSideFin(brush: Brush, { height: h, fin }: FishArt): void {
  const root = { x: 0.17, y: h * 0.13 };
  brush.polygon([[root.x, root.y - 0.018], [root.x - 0.12, root.y + 0.005], [root.x - 0.13, root.y + 0.045], [root.x - 0.03, root.y + 0.035]], fin);
  for (const spread of [0.01, 0.025, 0.038]) {
    brush.line(root, { x: root.x - 0.12, y: root.y + spread }, 0.004, FIN_RAY);
  }
}

function bodyPath({ height, snout }: FishArt): Path2D {
  const h = height * 0.67;
  const noseX = 0.5 - snout * 0.22;
  const noseY = h * (0.85 - snout * 0.45);
  const path = new Path2D();
  path.moveTo(0.5, 0.01);
  path.bezierCurveTo(noseX, -noseY, -0.05, -h, -0.38, -0.035);
  path.lineTo(-0.38, 0.035);
  path.bezierCurveTo(-0.05, h, noseX, noseY, 0.5, 0.01);
  return path;
}

/** Height of the back above the middle line, matching `bodyPath` closely enough for fins. */
function backAt(x: number, { height }: FishArt): number {
  const t = Math.min(1, Math.max(0, (x + 0.38) / 0.88));
  return -(0.03 + height * 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.95)) ** 0.8) * 0.88;
}

function drawTail(brush: Brush, art: FishArt, color: string, swish: number, rays: boolean): void {
  const { ctx } = brush;
  const s = art.tailSize;
  ctx.save();
  ctx.translate(-0.36, 0);
  // Seen from the side, a swinging tail looks shorter and longer.
  ctx.scale(1 + swish * 0.22, 1);
  if (art.tail === 'forked') {
    brush.polygon([[0.03, 0], [-s, -s], [-s * 0.6, 0], [-s, s]], color);
  } else if (art.tail === 'uneven') {
    brush.polygon([[0.03, -0.02], [-s * 1.1, -s], [-s * 0.45, 0], [-s * 0.6, s * 0.6], [0.03, 0.03]], color);
  } else if (art.tail === 'fan') {
    brush.polygon([[0.03, 0], [-s * 0.85, -s * 0.8], [-s, 0], [-s * 0.85, s * 0.8]], color);
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0.03, 0);
    ctx.bezierCurveTo(-s * 0.4, -s * 0.2, -s * 0.6, -s, -s * 1.3, -s * 0.85);
    ctx.quadraticCurveTo(-s * 0.9, -s * 0.3, -s * 0.7, 0);
    ctx.quadraticCurveTo(-s * 0.9, s * 0.3, -s * 1.3, s * 0.85);
    ctx.bezierCurveTo(-s * 0.6, s, -s * 0.4, s * 0.2, 0.03, 0);
    ctx.fill();
  }
  if (rays) {
    for (const spread of [-0.72, -0.45, -0.18, 0.18, 0.45, 0.72]) {
      const isLower = spread > 0 && art.tail === 'uneven';
      const reach = art.tail === 'fan' ? 0.85 : 0.5 + Math.abs(spread) * 0.42;
      const tip = { x: -s * reach * (isLower ? 0.65 : 1), y: s * spread * (isLower ? 0.6 : 1) };
      brush.line({ x: 0, y: s * spread * 0.12 }, tip, 0.005, FIN_RAY);
    }
  }
  ctx.restore();
}

function drawDorsal(brush: Brush, art: FishArt, color: string, rays: boolean): void {
  const { from, to, tall, spiky } = art.dorsal;
  // Start inside the body so there is never a gap.
  const base = (x: number) => backAt(x, art) + 0.05;
  const points: [number, number][] = [[from, base(from)]];
  if (spiky) {
    const spikes = 5;
    for (let i = 0; i < spikes; i++) {
      const x = from + ((to - from) * (i + 0.3)) / spikes;
      points.push([x, backAt(x, art) - tall * (0.55 + 0.1 * i)]);
      const dip = from + ((to - from) * (i + 0.9)) / spikes;
      points.push([dip, backAt(dip, art) - tall * 0.3]);
    }
  } else {
    points.push([from - tall * 0.2, backAt(from, art) - tall * 0.55]);
    points.push([to - (to - from) * 0.35, backAt(to, art) - tall]);
  }
  points.push([to, base(to)]);
  brush.polygon(points, color);
  if (!rays) return;
  for (let i = 1; i < 5; i++) {
    const x = from + ((to - from) * i) / 5;
    const tip = { x: x - tall * 0.12, y: backAt(x, art) - tall * (spiky ? 0.45 : 0.35 + i * 0.09) };
    brush.line({ x, y: base(x) }, tip, 0.005, FIN_RAY);
  }
}

function drawLowerFins(brush: Brush, art: FishArt, color: string): void {
  for (const x of [-0.2, 0.06]) {
    const y = -backAt(x, art) - 0.03;
    brush.polygon([[x - 0.03, y], [x + 0.07, y], [x - 0.05, y + 0.09]], color);
  }
}

function drawPattern(brush: Brush, art: FishArt): void {
  const { ctx } = brush;
  const { height: h, patternColor: color } = art;
  if (!color) return;
  switch (art.pattern) {
    case 'bars':
      for (let i = 0; i < 5; i++) {
        brush.ellipse(-0.24 + i * 0.105, -h * 0.2, 0.018, h * 0.36, color);
      }
      break;
    case 'bands':
      for (const x of [-0.27, -0.04, 0.2]) {
        brush.ellipse(x, 0, 0.044, h * 0.62, '#3b3230');
        brush.ellipse(x, 0, 0.034, h * 0.6, color);
      }
      break;
    case 'spots':
      for (let i = 0; i < 14; i++) {
        brush.circle(-0.3 + i * 0.041, h * (-0.24 + 0.13 * ((i * 2) % 3)), 0.012, color);
      }
      break;
    case 'stripe':
      // A dark, broken line from the gills to the tail.
      for (let i = 0; i < 9; i++) {
        brush.ellipse(-0.33 + i * 0.065, -h * 0.03, 0.036, h * (0.07 + 0.03 * (i % 2)), color);
      }
      break;
    case 'plates':
      for (let i = 0; i < 9; i++) {
        const x = -0.32 + i * 0.065;
        brush.polygon([[x - 0.02, 0], [x, -0.022], [x + 0.02, 0], [x, 0.022]], color);
      }
      break;
    case 'patches':
      brush.ellipse(0.2, -h * 0.3, 0.09, h * 0.26, color);
      brush.ellipse(-0.05, -h * 0.34, 0.1, h * 0.2, color);
      brush.ellipse(-0.27, -h * 0.05, 0.05, h * 0.16, color);
      break;
    case 'scales':
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.008;
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 8; i++) {
          ctx.beginPath();
          ctx.arc(-0.32 + i * 0.07 + (row % 2) * 0.035, -h * 0.34 + row * 0.07, 0.035, 0.3, Math.PI - 0.3);
          ctx.stroke();
        }
      }
      break;
  }
}

function drawWhiskers(brush: Brush, { whiskers, height, bill }: FishArt, color: string): void {
  if (bill) brush.polygon([[0.42, -0.022], [0.5 + bill, -0.012], [0.42, 0.022]], color);
  if (!whiskers) return;
  for (const reach of [1, 0.6]) {
    const start = { x: 0.45, y: height * 0.1 };
    const via = { x: 0.47 + whiskers * 0.3 * reach, y: start.y + whiskers * 0.3 };
    const end = { x: 0.45 + whiskers * 0.25 * reach, y: start.y + whiskers * 0.9 * reach + 0.03 };
    brush.curve(start, via, end, 0.012, color);
  }
}

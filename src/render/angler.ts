import { CONFIG } from '../config';
import type { Phase } from '../game/types';
import type { Brush } from './brush';
import { drawSprite } from './layer';
import type { Box, Layout, Point } from './layout';
import { COLORS, REEL_COLORS, ROD_LOOKS } from './theme';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Rod {
  /** Where the rod points before it bends. */
  middle: Point;
  tip: Point;
}

const isPullingBox = (phase: Readonly<Phase>) => phase.kind === 'box' && phase.elapsed < CONFIG.events.boxPull;

/** Works out the rod's position. It leans back to cast, and bends under tension. */
export function getRod(phase: Readonly<Phase>, { hand, rodLength }: Layout): Rod {
  // Angles in degrees: 0 points right, 90 points straight up.
  const rest = 50;
  const back = 135;
  let angle = rest;
  let bend = 0;
  switch (phase.kind) {
    case 'charging':
      angle = lerp(rest, back, phase.power);
      break;
    case 'casting': {
      const swing = Math.min(1, phase.elapsed / 0.15);
      angle = lerp(lerp(rest, back, phase.distance), rest, swing);
      bend = Math.sin(swing * Math.PI) * -25;
      break;
    }
    case 'bite':
      bend = 22;
      break;
    case 'reeling':
      angle = 72;
      bend = 8 + phase.fight.tension * 62;
      break;
    case 'box':
      if (isPullingBox(phase)) {
        angle = 72;
        bend = 34;
      }
      break;
  }
  const at = (degrees: number, length: number): Point => ({
    x: hand.x + Math.cos((degrees * Math.PI) / 180) * length,
    y: hand.y - Math.sin((degrees * Math.PI) / 180) * length,
  });
  return { middle: at(angle, rodLength * 0.6), tip: at(angle - bend, rodLength) };
}

export interface Pose {
  layout: Layout;
  /** How high the angler is off the dock. */
  lift: number;
  reeling: boolean;
}

/** Moves the angler: leaning back in a fight, jumping for joy after a catch. */
export function poseAngler(phase: Readonly<Phase>, layout: Layout): Pose {
  const { hand, anglerUnit: u } = layout;
  let lift = 0;
  let lean = 0;
  if (phase.kind === 'reeling') lean = phase.fight.tension * 5 * u;
  if (phase.kind === 'caught' && phase.elapsed < 1.5) {
    lift = Math.abs(Math.sin((phase.elapsed / 0.5) * Math.PI)) * 13 * u;
  }
  return { layout: { ...layout, hand: { x: hand.x - lean, y: hand.y - lift } }, lift, reeling: (phase.kind === 'reeling' && phase.reeling) || isPullingBox(phase) };
}

export function drawAngler(
  brush: Brush,
  layout: Layout,
  rod: Rod,
  time: number,
  { lift, reeling }: { lift: number; reeling: boolean },
  rodId: string,
  reelId: string,
): void {
  const look = ROD_LOOKS[rodId] ?? ROD_LOOKS.old!;
  const { unit, anglerUnit: u, waterY, hand } = layout;
  const x = hand.x - 21 * u;
  const feet = waterY - 14 * unit - lift;
  const body = feet + Math.sin(time * 1.6) * 0.7 * u;

  const shadowSize = 1 - Math.min(0.5, lift / (30 * u));
  brush.ellipse(x + 2 * u, waterY - 13 * unit, 17 * u * shadowSize, 2 * u, 'rgba(30, 20, 20, 0.35)');

  const butt = { x: hand.x - 9 * u, y: hand.y + 7 * u };
  const farSleeve: [Point, Point, Point] = [
    { x: x + 5 * u, y: body - 44 * u },
    { x: x + 9 * u, y: body - 30 * u },
    butt,
  ];
  brush.curve(...farSleeve, 6.5 * u, COLORS.shirtShade);
  brush.circle(butt.x, butt.y, 3 * u, COLORS.skinShade);

  // These parts only slide up and down, so each is painted once and reused.
  const density = (brush.ctx.canvas.width / layout.width) * u;
  const part = (name: string, y: number, box: Box, paint: (sprite: Brush) => void) => {
    brush.ctx.save();
    brush.ctx.translate(x, y);
    brush.ctx.scale(u, u);
    drawSprite(brush, name, box, density, paint);
    brush.ctx.restore();
  };
  const isBlinking = time % 4.2 > 4.05;
  part('legs', feet, { x: -12, y: -29, width: 30, height: 31 }, drawLegs);
  part('body', body, { x: -13, y: -53, width: 27, height: 33 }, drawBody);
  part(isBlinking ? 'head-blink' : 'head', body, { x: -18, y: -86, width: 40, height: 47 }, (sprite) =>
    drawHead(sprite, isBlinking),
  );

  // Rod with line guides, cork handle and reel.
  brush.curve(hand, rod.middle, rod.tip, 3 * unit, look.rod);
  brush.curve(hand, rod.middle, rod.tip, 1 * unit, look.light);
  for (const t of [0.35, 0.55, 0.75, 0.92]) {
    const guide = pointOnCurve(hand, rod.middle, rod.tip, t);
    brush.circle(guide.x, guide.y + 1.6 * unit, 1.5 * unit, COLORS.metal);
  }
  brush.line(butt, hand, 5 * unit, look.grip);
  for (const t of [0.25, 0.5, 0.75]) {
    const x0 = butt.x + (hand.x - butt.x) * t;
    const y0 = butt.y + (hand.y - butt.y) * t;
    brush.circle(x0, y0, 0.9 * unit, COLORS.corkDark);
  }
  const reel = { x: hand.x - 1 * u, y: hand.y + 6 * u };
  brush.circle(reel.x, reel.y, 4.6 * u, COLORS.metalDark);
  brush.circle(reel.x, reel.y, 3.4 * u, REEL_COLORS[reelId] ?? look.reel);
  brush.circle(reel.x, reel.y, 1.6 * u, COLORS.rope);
  const turn = time * (reeling ? 16 : 0);
  const knob = { x: reel.x + Math.cos(turn) * 5 * u, y: reel.y + Math.sin(turn) * 5 * u };
  brush.line(reel, knob, 1.2 * u, COLORS.metalDark);
  brush.circle(knob.x, knob.y, 1.5 * u, COLORS.bobber);

  // Near arm with a rolled cuff, then the hand on the rod.
  const shoulder = { x: x - 1 * u, y: body - 44 * u };
  const elbow = { x: x + 6 * u, y: body - 29 * u };
  brush.curve(shoulder, elbow, hand, 7.5 * u, COLORS.shirtShade);
  brush.curve(
    { x: shoulder.x, y: shoulder.y - 0.8 * u },
    { x: elbow.x, y: elbow.y - 1.2 * u },
    { x: hand.x - 1 * u, y: hand.y - 0.8 * u },
    5.4 * u,
    COLORS.shirt,
  );
  const cuff = pointOnCurve(shoulder, elbow, hand, 0.86);
  brush.circle(cuff.x, cuff.y, 4.1 * u, COLORS.shirtShade);
  brush.circle(hand.x, hand.y, 3.8 * u, COLORS.skinShade);
  brush.circle(hand.x - 0.3 * u, hand.y - 0.5 * u, 3.2 * u, COLORS.skin);
  for (const finger of [-1.2, 0.2, 1.6]) {
    brush.line(
      { x: hand.x + finger * u, y: hand.y + 0.6 * u },
      { x: hand.x + (finger + 0.5) * u, y: hand.y + 2.4 * u },
      0.6 * u,
      COLORS.skinShade,
    );
  }
}

function pointOnCurve(from: Point, via: Point, to: Point, t: number): Point {
  const a = (1 - t) ** 2;
  const b = 2 * t * (1 - t);
  return { x: a * from.x + b * via.x + t * t * to.x, y: a * from.y + b * via.y + t * t * to.y };
}

/** The parts below are drawn around 0,0, with the angler's own size unit as 1. */
function drawLegs(brush: Brush): void {
  brush.rounded(1, -26, 8, 22, 2, COLORS.trousersDark);
  brush.rounded(-8, -26, 8.5, 22, 2, COLORS.trousers);
  brush.rounded(-8, -26, 2.6, 22, 1.3, COLORS.trousersDark);
  // Seam, knee patch and creases.
  brush.line({ x: -1, y: -23 }, { x: -1, y: -11 }, 0.5, COLORS.trousersLight);
  brush.rounded(-5.4, -18, 4, 5, 0.8, COLORS.trousersLight);
  brush.line({ x: 2, y: -15 }, { x: 6, y: -16.5 }, 0.6, COLORS.trousers);

  for (const bootX of [1, -9]) {
    brush.rounded(bootX, -11, 9, 10, 2, COLORS.boots);
    brush.rounded(bootX, -6, 13, 5.4, 2.4, COLORS.boots);
    brush.rounded(bootX - 0.4, -11.6, 9.8, 2.6, 1.2, COLORS.bootLight);
    brush.ellipse(bootX + 9.6, -4.6, 2, 0.8, COLORS.bootLight);
    brush.rounded(bootX - 0.3, -1.6, 13.6, 1.8, 0.6, COLORS.bootSole);
    for (const lace of [7.6, 5.8]) {
      brush.line(
        { x: bootX + 5.6, y: -lace },
        { x: bootX + 8.6, y: -(lace - 0.7) },
        0.7,
        COLORS.rope,
      );
    }
  }
}

function drawBody(brush: Brush): void {
  const { ctx } = brush;
  // Checked shirt.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-10, -50, 20.5, 28, 6);
  ctx.clip();
  brush.rect(-10, -50, 21, 28, COLORS.shirt);
  for (let i = 0; i < 5; i++) {
    brush.rect(-9 + i * 4.6, -50, 1.3, 28, COLORS.shirtCheck);
    brush.rect(-10, -47 + i * 5, 21, 1.3, COLORS.shirtCheck);
  }
  ctx.restore();

  // Vest with a shaded back edge, stitching, pockets and a couple of lures.
  brush.rounded(-10.4, -49.5, 15.5, 27, 5, COLORS.vest);
  brush.rounded(-10.4, -49.5, 4.4, 27, 2.2, COLORS.vestDark);
  brush.line({ x: 4.2, y: -46 }, { x: 4.2, y: -25 }, 0.6, COLORS.vestLight);
  for (const [px, py, w, h] of [[-5.6, -35, 8.4, 8], [-4.6, -45, 7, 6]] as const) {
    brush.rounded(px, py, w, h, 1.2, COLORS.vestDark);
    brush.rounded(px + 0.6, py + 0.6, w - 1.2, h - 1.2, 0.9, COLORS.vest);
    brush.rounded(px, py, w, 2.4, 1, COLORS.vestLight);
    brush.circle(px + w / 2, py + 1.6, 0.6, COLORS.rope);
  }
  brush.circle(-3, -47.2, 1.1, COLORS.bobber);
  brush.line({ x: -3, y: -46.4 }, { x: -2, y: -43.8 }, 0.6, COLORS.star);

  brush.rect(-9.8, -25.5, 19.6, 3, COLORS.boots);
  brush.rounded(3.6, -26, 4, 4, 0.8, COLORS.star);
  brush.rounded(4.6, -25, 2, 2, 0.4, COLORS.boots);
}

function drawHead(brush: Brush, blinking: boolean): void {
  const { ctx } = brush;
  brush.rounded(-3, -54, 7, 7, 2, COLORS.skinShade);
  brush.rounded(-5.5, -51, 12.5, 4.4, 2, COLORS.scarf);
  brush.polygon(
    [[-5, -49], [-9.6, -43], [-5.6, -42.6], [-2, -47.5]],
    COLORS.scarf,
  );

  brush.circle(1.2, -59, 8.8, COLORS.skinShade);
  brush.circle(2, -59.4, 8.1, COLORS.skin);
  brush.ellipse(10.4, -58.6, 2.5, 2.1, COLORS.nose);
  brush.circle(10.9, -59.4, 0.7, COLORS.noseShine);
  ctx.globalAlpha *= 0.5;
  brush.circle(5.2, -57.4, 2, COLORS.nose);
  ctx.globalAlpha *= 2;

  // Beard and moustache with a few strands.
  brush.ellipse(2.6, -53.2, 7.4, 6.2, COLORS.beardShade);
  brush.ellipse(3.6, -53.8, 6.8, 5.7, COLORS.beard);
  brush.polygon([[-1, -50], [5, -45], [8.6, -50.5]], COLORS.beard);
  for (const [sx, bend] of [[0, -0.6], [2.6, 0], [5.2, 0.4], [7.4, 0.8]] as const) {
    brush.curve(
      { x: sx, y: -54.4 },
      { x: sx + bend, y: -51.5 },
      { x: sx * 0.8 + 1.4, y: -48.8 },
      0.5,
      COLORS.beardShade,
    );
  }
  brush.ellipse(7.4, -56, 4.4, 1.8, COLORS.beardShade);
  brush.ellipse(7.4, -56.4, 4.2, 1.6, COLORS.beard);

  // Ear, sideburn, eye and eyebrow.
  brush.ellipse(-3, -58.6, 2, 2.6, COLORS.skin);
  brush.ellipse(-3, -58.4, 1, 1.5, COLORS.skinShade);
  brush.ellipse(-1.4, -56, 1.6, 3.4, COLORS.beard);
  brush.ellipse(6.2, -60.4, 1.9, blinking ? 0.3 : 1.9, '#ffffff');
  brush.ellipse(6.9, -60.3, 1.1, blinking ? 0.3 : 1.3, COLORS.text);
  if (!blinking) brush.circle(7.2, -60.8, 0.4, '#ffffff');
  brush.curve({ x: 3.8, y: -62.8 }, { x: 6.4, y: -64.2 }, { x: 8.8, y: -62.6 }, 1.3, COLORS.beard);

  // Woven straw hat with a feather.
  brush.curve({ x: -6, y: -68 }, { x: -13, y: -74 }, { x: -14, y: -81 }, 2.4, COLORS.feather);
  brush.line({ x: -7, y: -69 }, { x: -13.4, y: -79 }, 0.5, COLORS.beard);
  brush.rounded(-7.5, -77, 17, 14, 6, COLORS.hat);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-7.5, -77, 17, 14, 6);
  ctx.clip();
  brush.rounded(-8, -77, 5, 14, 2, COLORS.hatShade);
  for (let i = 0; i < 7; i++) {
    const wx = -8 + i * 3;
    brush.line({ x: wx, y: -77 }, { x: wx + 3, y: -66 }, 0.4, COLORS.hatWeave);
    brush.line({ x: wx + 3, y: -77 }, { x: wx, y: -66 }, 0.4, COLORS.hatWeave);
  }
  brush.rect(-8, -69, 18, 3.6, COLORS.hatBand);
  brush.rect(-8, -69, 18, 0.7, COLORS.hatBandLight);
  ctx.restore();
  brush.ellipse(1.5, -64.2, 17.6, 3.4, COLORS.hatShade);
  brush.ellipse(1.5, -65.3, 17.6, 2.7, COLORS.hat);
  for (let i = 0; i < 9; i++) {
    const bx = (-13.5 + i * 3.7);
    brush.line({ x: bx, y: -66.6 }, { x: bx + 1.4, y: -64 }, 0.45, COLORS.hatWeave);
  }
}

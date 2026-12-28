import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import { hutRoof } from './kelong';
import type { Layout, Point } from './layout';

/** The boats and decorations from the shop. They are only for looks. */

const FLAME: Rgb = [255, 186, 84];
/** Turns a colour into paint. In the game it gets darker at night, and in the shop it stays bright. */
type Tone = (color: Rgb) => string;
const bright: Tone = (color) => css(color);
const outside = (light: Daylight): Tone => (color) => css(mix(color, light.treeDark, 0.05 + light.night * 0.42));

const isBoat = (id: string) => id === 'sampan' || id === 'perahu';
/** The village boat at the jetty makes room for the player's own. */
export const hasOwnBoat = (shown: string[]): boolean => shown.some(isBoat);

/** Runs `paint` with 0,0 at a point and one unit as `size`. */
function at(brush: Brush, { x, y }: Point, size: number, turn: number, paint: () => void): void {
  const { ctx } = brush;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  paint();
  ctx.restore();
}

/** What is behind the dock: the kite in the sky and the boat on the water. */
export function drawFarDecor(brush: Brush, shown: string[], layout: Layout, light: Daylight, time: number): void {
  const { width, waterY, unit, dockEnd } = layout;
  const tone = outside(light);
  if (shown.includes('wau')) {
    const kite = {
      x: dockEnd + (width - dockEnd) * 0.42 + Math.sin(time * 0.5) * 9 * unit,
      y: waterY * 0.43 + Math.sin(time * 0.83) * 5 * unit,
    };
    // Tied to the far shore, so its string is not mistaken for the fishing line.
    const shore = light.place === 'ice' ? hutRoof(layout) : { x: width * 0.8, y: waterY - 22 * unit };
    const via = { x: (kite.x + shore.x) / 2 - 12 * unit, y: (kite.y + shore.y) / 2 + 26 * unit };
    brush.curve(kite, via, shore, 0.6 * unit, css(light.light, 0.45));
    at(brush, kite, 0.62 * unit, Math.sin(time * 0.9) * 0.12 - 0.12, () => paintWau(brush, tone, time));
  }
  const boat = shown.find(isBoat);
  if (!boat) return;
  // The floor of the kelong is in front of the boat, so there it floats a little further away.
  const isBehind = light.place === 'ice';
  const spot = { x: dockEnd + 47 * unit, y: waterY - (isBehind ? 15 : 4) * unit + Math.sin(time * 1.1) * unit };
  const roll = Math.sin(time * 0.9) * 0.02;
  if (!isBehind) {
    const post = { x: dockEnd - 7 * unit, y: waterY - 9 * unit };
    const stern = { x: spot.x - 31 * unit, y: spot.y - 8 * unit };
    brush.curve(post, { x: (post.x + stern.x) / 2, y: spot.y + 2 * unit }, stern, 1.1 * unit, tone([220, 197, 150]));
  }
  at(brush, spot, unit * 0.95, roll, () => {
    brush.ellipse(0, 2, 35, 2.6, css(light.waterDeep, 0.35));
    paintBoat(brush, boat, tone);
  });
}

/** Where the oil lamps stand, measured back from the end of the dock, between the things already there. */
const LAMPS = [6, 80, 127, 168];
const lampSpots = ({ dockEnd, waterY, unit }: Layout): Point[] =>
  LAMPS.map((back) => ({ x: dockEnd - back * unit, y: waterY - 14 * unit })).filter(({ x }) => x > 5 * unit);

/** What stands on the dock. The cat gets lively when a fish is on the line. */
export function drawDockDecor(brush: Brush, shown: string[], layout: Layout, light: Daylight, time: number, isLively: boolean): void {
  const { dockEnd, waterY, unit, anglerUnit } = layout;
  const tone = outside(light);
  if (shown.includes('pelita')) {
    lampSpots(layout).forEach((spot, i) => at(brush, spot, unit, 0, () => paintPelita(brush, tone, time + i * 7)));
  }
  if (shown.includes('cat')) {
    const spot = { x: dockEnd - 61 * unit, y: waterY - 14 * unit };
    brush.ellipse(spot.x, spot.y + unit, 10 * unit, 1.5 * unit, 'rgba(30, 20, 20, 0.3)');
    at(brush, spot, anglerUnit * 0.86, 0, () => paintCat(brush, tone, time, isLively));
  }
}

/** The light of the oil lamps, drawn after the evening tint so it stays bright. */
export function drawDecorLights(brush: Brush, shown: string[], layout: Layout, light: Daylight, time: number): void {
  if (!shown.includes('pelita')) return;
  const { unit } = layout;
  lampSpots(layout).forEach(({ x, y }, i) => {
    const flicker = 1 + Math.sin(time * 9 + i * 4) * 0.05 + Math.sin(time * 21 + i) * 0.03;
    brush.glow(x, y - 12 * unit, 34 * unit * flicker, FLAME, 0.12 + light.night * 0.42);
    if (light.night > 0.3) at(brush, { x, y }, unit, 0, () => paintFlame(brush, time + i * 7));
  });
}

/** Draws one of them alone for its card in the shop, about `size` wide, with its middle at x, y. */
export function drawDecorPicture(brush: Brush, id: string, x: number, y: number, size: number, time: number): void {
  switch (id) {
    case 'pelita':
      brush.glow(x, y - size * 0.12, size * 0.5, FLAME, 0.6);
      for (const dx of [-0.27, 0, 0.27]) {
        at(brush, { x: x + dx * size, y: y + size * 0.27 }, size / 28, 0, () => paintPelita(brush, bright, time + dx * 20));
      }
      break;
    case 'cat':
      at(brush, { x: x - size * 0.02, y: y + size * 0.33 }, size / 38, 0, () => paintCat(brush, bright, time, false));
      break;
    case 'wau':
      at(brush, { x, y: y - size * 0.04 }, size / 122, -0.1, () => paintWau(brush, bright, time));
      break;
    default:
      at(brush, { x: x - size * 0.02, y: y + size * 0.12 }, size / 82, 0, () => paintBoat(brush, id, bright));
  }
}

function paintFlame(brush: Brush, time: number): void {
  const lean = Math.sin(time * 7) * 0.5;
  brush.polygon([[-1.7, -10.6], [-1.2 + lean * 0.4, -13], [lean, -16], [1.3 + lean * 0.4, -13], [1.7, -10.6], [0, -9.4]], '#ffb238');
  brush.ellipse(lean * 0.2, -11.2, 0.9, 1.6, '#fff3c4');
}

/** A small oil lamp made from a tin, with an open flame. It stands on 0,0. */
function paintPelita(brush: Brush, tone: Tone, time: number): void {
  brush.rounded(-3.6, -7.4, 7.2, 7.6, 1.2, tone([168, 92, 52]));
  brush.rounded(-3.6, -7.4, 2, 7.6, 1, tone([126, 64, 38]));
  brush.rect(-3.6, -5, 7.2, 0.9, tone([232, 178, 82]));
  brush.rounded(-2.4, -8.8, 4.8, 1.8, 0.7, tone([206, 146, 68]));
  brush.rect(-0.6, -10.2, 1.2, 1.8, tone([70, 56, 48]));
  paintFlame(brush, time);
}

/** A ginger cat with white paws, sitting on 0,0 and looking out to the right. */
function paintCat(brush: Brush, tone: Tone, time: number, isLively: boolean): void {
  const fur = tone([226, 146, 74]);
  const stripe = tone([186, 104, 48]);
  const white = tone([252, 243, 230]);
  // The tail curls up behind, and swings faster when something happens.
  const swing = Math.sin(time * (isLively ? 7 : 1.7)) * (isLively ? 3.4 : 2);
  brush.curve({ x: -6, y: -2 }, { x: -15, y: -2 }, { x: -13 + swing, y: -12 }, 3, stripe);
  brush.curve({ x: -6, y: -2.2 }, { x: -14.4, y: -2.4 }, { x: -13 + swing, y: -11.4 }, 2.2, fur);
  // Body, chest and front legs.
  brush.ellipse(-2.6, -5.4, 6.6, 5.6, fur);
  brush.ellipse(0.6, -10, 4.8, 7, fur);
  for (const [sx, sy] of [[-7.4, -7.6], [-5.6, -10], [-3.4, -12.4]] as const) {
    brush.line({ x: sx, y: sy }, { x: sx + 3, y: sy + 1.6 }, 0.9, stripe);
  }
  brush.ellipse(3.2, -9.6, 2, 4.4, white);
  brush.rounded(1.6, -8, 2.6, 8, 1.2, fur);
  brush.rounded(3.8, -8, 2.6, 8, 1.2, fur);
  brush.ellipse(3.4, -0.7, 2, 1.1, white);
  brush.ellipse(5.8, -0.7, 2, 1.1, white);
  brush.ellipse(-2, -0.8, 3.8, 1.3, fur);
  // The head looks up a little when a fish is on the line.
  const lift = isLively ? -1 : 0;
  const twitch = time % 5.3 > 5.1 ? 0.8 : 0;
  brush.polygon([[-1.6, -19 + lift], [-2 - twitch, -24.6 + lift], [2.4, -21.4 + lift]], stripe);
  brush.polygon([[3.6, -21.6 + lift], [7 + twitch, -24.8 + lift], [7.4, -19.4 + lift]], fur);
  brush.polygon([[4.6, -21.4 + lift], [6.6 + twitch, -23.4 + lift], [6.8, -20.2 + lift]], tone([240, 170, 160]));
  brush.ellipse(3, -17.6 + lift, 5.4, 4.8, fur);
  for (const dx of [0.6, 2.4, 4.2]) brush.line({ x: dx, y: -22 + lift }, { x: dx + 0.2, y: -20 + lift }, 0.8, stripe);
  brush.ellipse(6, -15.9 + lift, 2.7, 2, white);
  brush.ellipse(7.9, -17 + lift, 0.8, 0.6, tone([214, 110, 104]));
  const isBlinking = time % 3.7 > 3.55;
  brush.ellipse(4.9, -18.3 + lift, 0.95, isBlinking ? 0.2 : 1.25, tone([44, 58, 46]));
  for (const dy of [-0.6, 0.7]) brush.line({ x: 6.6, y: -15.6 + lift + dy * 0.4 }, { x: 11, y: -15.6 + lift + dy * 2 }, 0.3, white);
  // A red collar with a bell.
  brush.curve({ x: -1, y: -14 + lift }, { x: 2.6, y: -12 + lift }, { x: 5.8, y: -13.6 + lift }, 1.3, tone([200, 58, 50]));
  brush.circle(3.8, -11.9 + lift, 1.1, tone([244, 200, 76]));
}

/** The moon kite of Kelantan: wide wings above, and a half moon below. About 100 wide around 0,0. */
function paintWau(brush: Brush, tone: Tone, time: number): void {
  const { ctx } = brush;
  const red = tone([188, 42, 48]);
  const gold = tone([246, 196, 72]);
  const dark = tone([44, 34, 52]);
  const green = tone([52, 138, 96]);
  // Paper tassels wave at the tips.
  const wave = Math.sin(time * 5) * 3;
  for (const side of [-1, 1]) {
    brush.curve({ x: side * 49, y: -17 }, { x: side * 54, y: -8 }, { x: side * 51 + wave, y: 3 }, 2.2, gold);
    brush.curve({ x: side * 31, y: 13 }, { x: side * 37, y: 20 }, { x: side * 35 + wave, y: 29 }, 2.2, gold);
  }
  const wings = (grow: number) => {
    ctx.beginPath();
    ctx.moveTo(-50 * grow, -18);
    ctx.bezierCurveTo(-26 * grow, -18 - 20 * grow, 26 * grow, -18 - 20 * grow, 50 * grow, -18);
    ctx.bezierCurveTo(28 * grow, -18 + 22 * grow, -28 * grow, -18 + 22 * grow, -50 * grow, -18);
    ctx.fill();
  };
  const moon = (grow: number) => {
    ctx.beginPath();
    ctx.moveTo(-32 * grow, 24 - 13 * grow);
    ctx.bezierCurveTo(-30 * grow, 24 + 26 * grow, 30 * grow, 24 + 26 * grow, 32 * grow, 24 - 13 * grow);
    ctx.bezierCurveTo(18 * grow, 24 + 8 * grow, -18 * grow, 24 + 8 * grow, -32 * grow, 24 - 13 * grow);
    ctx.fill();
  };
  brush.line({ x: 0, y: -42 }, { x: 0, y: 40 }, 2.4, dark);
  brush.polygon([[-7, -8], [7, -8], [5, 28], [-5, 28]], red);
  for (const shape of [wings, moon]) {
    ctx.fillStyle = gold;
    shape(1);
    ctx.fillStyle = red;
    shape(0.92);
  }
  // Leaves and flowers cut from shiny paper.
  for (const side of [-1, 1]) {
    brush.curve({ x: side * 7, y: -18 }, { x: side * 20, y: -28 }, { x: side * 37, y: -19 }, 1.5, green);
    for (const [px, py, size] of [[15, -14.5, 3.2], [25, -21, 3.6], [36, -17, 2.6]] as const) paintFlower(brush, side * px, py, size, gold, dark);
    paintFlower(brush, side * 14, 33, 2.8, gold, dark);
    paintFlower(brush, side * 23, 26, 2.2, gold, dark);
  }
  paintFlower(brush, 0, -19, 5.6, gold, green);
  paintFlower(brush, 0, 36, 3.6, gold, green);
  // The bow at the top that hums in the wind.
  brush.curve({ x: -21, y: -37 }, { x: 0, y: -50 }, { x: 21, y: -37 }, 2, gold);
  brush.line({ x: -21, y: -37 }, { x: 21, y: -37 }, 0.8, dark);
}

function paintFlower(brush: Brush, x: number, y: number, size: number, petals: string, middle: string): void {
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.2566 - 1.57;
    brush.circle(x + Math.cos(angle) * size * 0.6, y + Math.sin(angle) * size * 0.6, size * 0.44, petals);
  }
  brush.circle(x, y, size * 0.36, middle);
}

/** A boat with its waterline at 0, about 70 wide. */
function paintBoat(brush: Brush, id: string, tone: Tone): void {
  if (id === 'perahu') paintPerahu(brush, tone);
  else paintSampan(brush, tone);
}

/** Fills the side of a boat between a curved upper edge and the waterline. `down` lowers the edge, for stripes. */
function paintHull(brush: Brush, left: Point, dip: number, right: Point, down: number, color: string): void {
  const { ctx } = brush;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(left.x + down * 0.5, left.y + down);
  ctx.quadraticCurveTo(0, dip + down, right.x - down * 0.6, right.y + down);
  ctx.quadraticCurveTo(right.x - 7, -1, right.x - 14, 2);
  ctx.lineTo(left.x + 9, 2);
  ctx.quadraticCurveTo(left.x + 3, -1, left.x + down * 0.5, left.y + down);
  ctx.fill();
}

/** A small wooden rowing boat, with a paddle and a basket in it. */
function paintSampan(brush: Brush, tone: Tone): void {
  const left = { x: -34, y: -11 };
  const right = { x: 37, y: -14 };
  brush.line({ x: -16, y: -6 }, { x: 19, y: -17 }, 1.6, tone([196, 156, 104]));
  brush.ellipse(21.5, -17.8, 4.6, 2, tone([214, 176, 122]));
  brush.rounded(-15, -14, 10, 9, 2, tone([190, 150, 88]));
  for (const y of [-11.6, -9]) brush.line({ x: -14.6, y }, { x: -5.4, y }, 0.8, tone([138, 100, 56]));
  paintHull(brush, left, 0.5, right, 0, tone([206, 160, 108]));
  paintHull(brush, left, 0.5, right, 2.2, tone([146, 98, 62]));
  paintHull(brush, left, 0.5, right, 5.6, tone([112, 72, 46]));
  brush.line({ x: -21, y: -3.4 }, { x: 22, y: -3.6 }, 0.5, tone([84, 54, 36]));
  // The ends are bound with rope.
  brush.line({ x: -30, y: -9.4 }, { x: -28, y: -3.4 }, 1.6, tone([224, 206, 160]));
  brush.line({ x: 32, y: -11 }, { x: 29.6, y: -4 }, 1.6, tone([224, 206, 160]));
}

/** A fishing boat of the east coast, painted all over, with high ends and a furled sail. */
function paintPerahu(brush: Brush, tone: Tone): void {
  const left = { x: -39, y: -20 };
  const right = { x: 41, y: -27 };
  const gold = tone([246, 196, 72]);
  const white = tone([250, 244, 230]);
  // The mast and flag, the sail tied along its pole, and the holder it rests on.
  brush.line({ x: 3, y: -6 }, { x: 3, y: -46 }, 1.7, tone([126, 84, 54]));
  brush.polygon([[3.6, -46], [15, -42.6], [3.6, -39]], tone([214, 58, 50]));
  brush.line({ x: 20, y: -8 }, { x: 22, y: -22 }, 1.8, tone([52, 138, 96]));
  brush.circle(22.4, -23, 1.9, gold);
  brush.line({ x: -23, y: -16 }, { x: 25, y: -21 }, 1.5, tone([126, 84, 54]));
  brush.line({ x: -19, y: -17.6 }, { x: 18, y: -21.4 }, 4.2, tone([240, 226, 196]));
  for (const x of [-13, -4, 5, 13]) brush.line({ x, y: -19.8 - x * 0.1 }, { x: x + 0.6, y: -15.8 - x * 0.1 }, 0.8, tone([190, 90, 62]));
  // Stripes from the top edge down.
  const stripes: [number, string][] = [
    [0, gold], [1.8, tone([200, 48, 46])], [5, white], [6.2, tone([34, 112, 150])], [11, white], [12, tone([40, 128, 92])],
  ];
  for (const [down, color] of stripes) paintHull(brush, left, 0, right, down, color);
  // Painted flowers along the blue band, and an eye at the front.
  for (const [x, y] of [[-29, -8.4], [-22, -5.6], [23, -7.4]] as const) paintFlower(brush, x, y, 2.3, gold, tone([200, 48, 46]));
  brush.ellipse(30.6, -13.6, 2.5, 1.9, white);
  brush.circle(31.2, -13.6, 1.05, tone([36, 34, 44]));
}

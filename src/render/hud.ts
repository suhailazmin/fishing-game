import { CONFIG } from '../config';
import type { CatchRecord, CaughtFish, Fight, FightMove, MissReason, Notice, Phase, PlaceId, Rarity, Screen, SoundMode, Spot } from '../game/types';
import { tideSpot } from '../game/waters';
import { say } from '../language';
import { moveProgress } from '../game/fight';
import { streakBonus } from '../game/progress';
import { beatTime, fullTime, landingOf } from '../game/landing';
import { drawBait } from './baitArt';
import { starPoints, type Brush } from './brush';
import { SHELLS } from '../game/mastery';
import { drawFish, fishReach } from './fishArt';
import type { Box, Layout } from './layout';
import { drawHat } from './styles';
import { COLORS, LINE_LOOKS, RARITY_COLORS, RARITY_NAMES, REEL_COLORS, ROD_LOOKS } from './theme';

const CATCH_MESSAGES: Record<CatchRecord, string> = {
  'new-species': 'New fish! Press to continue',
  trophy: 'Trophy fish! Press to continue',
  'new-heaviest': 'New heaviest! Press to continue',
  none: 'You caught a fish! Press to continue',
};

const MISS_MESSAGES: Record<MissReason, string> = {
  early: 'Too early! No fish yet',
  late: 'Too slow! It got away',
  snapped: 'The line snapped!',
  slipped: 'Line too loose! It slipped off',
};

export const isTooTight = (fight: Fight) => fight.tension > fight.tightLimit;
/** Seconds the "don't tap" warning stays after a yank. */
const YANK_WARNING = 0.9;
const isTooLoose = (fight: Fight) => fight.tension < CONFIG.reel.looseLimit;

const MOVE_MESSAGES: Record<FightMove, string> = {
  dash: "It's dashing! Let go",
  jump: "It's jumping! Reel in",
  dive: "It's diving! Go easy",
  rally: "It's not done yet!",
  hide: "It's hiding! Pull it out",
  puff: "It's puffed up! Let go",
  roll: "Rolling! Stay in the middle",
};

function promptFor(phase: Readonly<Phase>, place: PlaceId, canOpenMenu: boolean): { message: string; urgent?: boolean } {
  switch (phase.kind) {
    case 'idle':
      return { message: place === 'ice' ? 'Hold to choose a depth' : 'Hold to charge your cast' };
    case 'charging':
      return { message: place === 'ice' ? 'Release to drop' : 'Release to throw' };
    case 'waiting':
      return { message: 'Wait for a bite...' };
    case 'bite':
      return { message: 'Press now!', urgent: true };
    case 'reeling':
      // The sign in the middle says what to do.
      if (phase.paused || phase.tip) return { message: '' };
      if (phase.fight.sinceYank < YANK_WARNING) return { message: "Don't tap! Hold it", urgent: true };
      if (isTooTight(phase.fight)) return { message: 'Too tight! Let go', urgent: true };
      if (isTooLoose(phase.fight)) return { message: 'Too loose! Reel in', urgent: true };
      if (phase.fight.move) return { message: MOVE_MESSAGES[phase.fight.move.kind], urgent: true };
      return { message: 'Hold to reel, let go to ease off' };
    case 'caught':
      // Nothing to press yet, and it would give away the fish.
      return { message: phase.elapsed < phase.ready ? '' : CATCH_MESSAGES[phase.record] };
    case 'box':
      return { message: canOpenMenu ? 'Coins! Press to continue' : 'Pulling in the box...' };
    case 'missed':
      return { message: MISS_MESSAGES[phase.reason] };
    case 'casting':
    case 'menu':
    case 'boost':
    case 'daily':
    case 'trip-end':
      return { message: '' };
  }
}

/** A dark wooden board with a light edge, grain and a nail in each corner. */
function drawBoard(brush: Brush, x: number, y: number, w: number, h: number, unit: number, edge: string = COLORS.woodLight): void {
  const { ctx } = brush;
  const radius = 11 * unit;
  const border = 2.5 * unit;
  brush.rounded(x, y + 3.5 * unit, w, h, radius, COLORS.boardShadow);
  brush.rounded(x, y, w, h, radius, edge);
  brush.rounded(x + border, y + border, w - border * 2, h - border * 2, radius - border, COLORS.board);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + border, y + border, w - border * 2, h - border * 2, radius - border);
  ctx.clip();
  // Planks about as high as the ones of the dock, with a few long lines of grain.
  const planks = Math.max(1, Math.round(h / (27 * unit)));
  for (let i = 0; i < planks; i++) {
    const top = y + (h / planks) * i;
    if (i > 0) brush.rect(x, top - 0.8 * unit, w, 1.6 * unit, COLORS.boardGrain);
    for (const [part, from, to] of [[0.3, 0.04, 0.42], [0.55, 0.5, 0.97], [0.78, 0.12, 0.66]] as const) {
      const lineY = top + (h / planks) * part;
      const bend = { x: x + w * ((from + to) / 2), y: lineY + (i % 2 ? -3 : 3) * unit };
      brush.curve({ x: x + w * from, y: lineY }, bend, { x: x + w * to, y: lineY }, 1.1 * unit, COLORS.boardGrain);
    }
  }
  ctx.restore();
  for (const nailX of [x + 8 * unit, x + w - 8 * unit]) {
    for (const nailY of [y + 8 * unit, y + h - 8 * unit]) brush.circle(nailX, nailY, 1.5 * unit, COLORS.rope);
  }
}

/** The message at the top: a wooden sign on two ropes. It is painted light for a warning. `sway` is the time, or 0 to hang still. Without `hasRopes` it floats, because a phone's status bar would cut them off. */
export function drawPrompt(brush: Brush, phase: Readonly<Phase>, place: PlaceId, canOpenMenu: boolean, { width, unit }: Layout, sway: number, hasRopes: boolean): void {
  const { message, urgent } = promptFor(phase, place, canOpenMenu);
  if (!message) return;
  const { ctx } = brush;
  const size = (urgent ? 25 : 18) * unit;
  const weight = urgent ? 800 : 700;
  // Long messages make the sign wider, and shrink if the screen is too narrow.
  const textWidth = Math.min(brush.measure(message, size, weight), width - 56 * unit);
  const w = Math.max((urgent ? 280 : 0) * unit, textWidth + 44 * unit);
  const h = 41 * unit;
  const y = 13 * unit;
  ctx.save();
  // It hangs from above the screen, so it swings around a point up there.
  ctx.translate(width / 2, -120 * unit);
  ctx.rotate(Math.sin(sway * 1.3) * 0.006);
  ctx.translate(0, 120 * unit);
  for (const side of hasRopes ? [-1, 1] : []) {
    const ropeX = side * (w / 2 - 24 * unit);
    brush.line({ x: ropeX, y: -120 * unit }, { x: ropeX, y: y + 5 * unit }, 3.4 * unit, COLORS.woodDark);
    brush.line({ x: ropeX, y: -120 * unit }, { x: ropeX, y: y + 5 * unit }, 2 * unit, COLORS.rope);
  }
  drawBoard(brush, -w / 2, y, w, h, unit, urgent ? COLORS.alert : COLORS.woodLight);
  if (urgent) brush.rounded(-w / 2 + 3.5 * unit, y + 3.5 * unit, w - 7 * unit, h - 7 * unit, 8 * unit);
  brush.text(message, 0, y + h / 2 + 0.5 * unit, size, urgent ? COLORS.alert : COLORS.panel, weight, textWidth);
  ctx.restore();
}

/** One tip for each step, for players who have hardly caught anything yet. */
function hintFor(phase: Readonly<Phase>, catches: number): string | null {
  if (catches > 1) return null;
  if (catches === 1) return phase.kind === 'idle' ? 'Spend your coins in the Shop' : null;
  switch (phase.kind) {
    case 'idle':
      return 'Hold the mouse, a finger or Space';
    case 'charging':
      return 'Let go inside the box on the bar';
    case 'casting':
    case 'waiting':
      return 'Do not press until you see a red !';
    case 'reeling':
      return 'Keep the marker in the green part';
    default:
      return null;
  }
}

/** `tip` is shown when there is no beginner's hint to give. */
export function drawHint(
  brush: Brush,
  phase: Readonly<Phase>,
  catches: number,
  tip: string | null,
  { width, height, unit }: Layout,
  edge = COLORS.star,
): void {
  const hint = hintFor(phase, catches) ?? tip;
  if (!hint) return;
  const size = 15 * unit;
  const textWidth = Math.min(brush.measure(hint, size, 700), width - 56 * unit);
  const w = textWidth + 32 * unit;
  const h = 32 * unit;
  // Just above the bars and buttons at the bottom.
  const y = height - 124 * unit;
  brush.rounded((width - w) / 2 - 2 * unit, y - 2 * unit, w + 4 * unit, h + 4 * unit, 17 * unit, edge);
  brush.rounded((width - w) / 2, y, w, h, 15 * unit);
  brush.text(hint, width / 2, y + h / 2, size, COLORS.text, 700, textWidth);
}

/** A gold coin with an amount beside it, centred on `x`. */
export function drawCoins(brush: Brush, amount: string, x: number, y: number, size: number, color: string): void {
  const textWidth = brush.measure(amount, size, 700);
  const radius = size * 0.52;
  const left = x - (textWidth + radius * 2 + size * 0.3) / 2;
  drawCoin(brush, left + radius, y, radius);
  brush.text(amount, left + radius * 2 + size * 0.3 + textWidth / 2, y, size, color, 700);
}

export function drawCoin(brush: Brush, x: number, y: number, radius: number): void {
  brush.circle(x, y + radius * 0.1, radius, COLORS.coinShade);
  brush.circle(x, y - radius * 0.05, radius * 0.94, COLORS.coin);
  brush.circle(x, y - radius * 0.05, radius * 0.66, COLORS.coinShade);
  brush.circle(x, y, radius * 0.6, COLORS.coin);
  brush.ellipse(x - radius * 0.3, y - radius * 0.45, radius * 0.3, radius * 0.16, COLORS.coinLight);
}

/** The player's coins, in the top left corner. */
export function drawWallet(brush: Brush, coins: number, y: number, { unit }: Layout): void {
  const amount = coins.toLocaleString('en');
  const size = 16 * unit;
  const width = brush.measure(amount, size, 700) + 42 * unit;
  brush.rounded(10 * unit, y - 17 * unit, width, 34 * unit, 17 * unit, COLORS.glass);
  drawCoins(brush, amount, 10 * unit + width / 2, y, size, COLORS.textLight);
}

/** The bought bait in use and how many are left, below the time of day. */
export function drawBaitSign(brush: Brush, id: string, left: number, { unit }: Layout): void {
  if (!Number.isFinite(left)) return;
  const label = `x${left}`;
  const size = 13 * unit;
  const textWidth = brush.measure(label, size, 700);
  const y = 150 * unit;
  brush.rounded(10 * unit, y - 14 * unit, textWidth + 46 * unit, 28 * unit, 14 * unit, COLORS.glass);
  drawBait(brush, id, 28 * unit, y, 24 * unit);
  brush.text(label, 44 * unit + textWidth / 2, y, size, COLORS.textLight, 700);
}

/** A small flame, for fish caught in a row. */
function drawFlame(brush: Brush, x: number, y: number, size: number): void {
  const { ctx } = brush;
  for (const [scale, color] of [[1, COLORS.bobber], [0.55, COLORS.coinLight]] as const) {
    const s = size * scale;
    const bottom = y + size * 0.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.05, bottom - s);
    ctx.bezierCurveTo(x + s * 0.1, bottom - s * 0.68, x + s * 0.42, bottom - s * 0.58, x + s * 0.36, bottom - s * 0.25);
    ctx.bezierCurveTo(x + s * 0.32, bottom, x - s * 0.32, bottom, x - s * 0.36, bottom - s * 0.25);
    ctx.bezierCurveTo(x - s * 0.4, bottom - s * 0.55, x - s * 0.08, bottom - s * 0.62, x + s * 0.05, bottom - s);
    ctx.fill();
  }
}

/** Fish caught in a row and what that adds to the next one, below the other signs on the left. */
export function drawStreakSign(brush: Brush, streak: number, hasBaitSign: boolean, { unit }: Layout): void {
  const bonus = streakBonus(streak);
  if (bonus === 0) return;
  const label = say('{count} in a row: +{bonus}%', { count: streak, bonus });
  const size = 13 * unit;
  const textWidth = brush.measure(label, size, 700);
  const y = (hasBaitSign ? 182 : 150) * unit;
  brush.rounded(10 * unit, y - 14 * unit, textWidth + 42 * unit, 28 * unit, 14 * unit, COLORS.glass);
  drawFlame(brush, 27 * unit, y, 19 * unit);
  brush.text(label, 40 * unit + textWidth / 2, y, size, COLORS.textLight, 700);
}

/** A finished goal, a new medal or a warning, sliding in below the message at the top, or into `place` on one of the five screens. */
export function drawNotice(brush: Brush, { text: title, reward: coins, age, isWarning }: Notice, { width: fullWidth, height, unit }: Layout, place?: Box): void {
  const { ctx } = brush;
  const slide = Math.min(1, age / 0.25) * Math.min(1, Math.max(0, CONFIG.noticeTime - age) / 0.3);
  const width = place?.width ?? fullWidth;
  const isWide = place ? width >= 300 * unit : width > height;
  const size = 14 * unit;
  // A medal has no coins to show, so it fits on one line.
  const isOneLine = isWide || coins === 0;
  const reward = `+${coins}`;
  const rewardWidth = brush.measure(reward, size, 700) + 24 * unit;
  const room = width - 46 * unit - (isWide && coins > 0 ? rewardWidth + 10 * unit : 0);
  const titleWidth = Math.min(room, brush.measure(title, size, 700));
  const inner = coins === 0 ? titleWidth : isWide ? titleWidth + rewardWidth + 10 * unit : Math.max(titleWidth, rewardWidth);
  const w = Math.min(width - 16 * unit, inner + 30 * unit);
  const h = (isOneLine ? 32 : 50) * unit;
  const y = place ? place.y + (place.height - h) / 2 : (isWide ? 57 : 106) * unit;
  ctx.save();
  ctx.globalAlpha = slide;
  ctx.translate((place?.x ?? 0) + width / 2, y - (1 - slide) * 14 * unit);
  brush.rounded(-w / 2 - 2 * unit, -2 * unit, w + 4 * unit, h + 4 * unit, 16 * unit, isWarning ? COLORS.alert : COLORS.star);
  brush.rounded(-w / 2, 0, w, h, 14 * unit);
  if (coins === 0) {
    brush.text(title, 0, h / 2, size, COLORS.text, 700, titleWidth);
  } else if (isWide) {
    const left = -(titleWidth + rewardWidth + 10 * unit) / 2;
    brush.text(title, left + titleWidth / 2, h / 2, size, COLORS.text, 700, titleWidth);
    drawCoins(brush, reward, left + titleWidth + 10 * unit + rewardWidth / 2, h / 2, size, COLORS.text);
  } else {
    brush.text(title, 0, 16 * unit, size, COLORS.text, 700, titleWidth);
    drawCoins(brush, reward, 0, 35 * unit, size, COLORS.text);
  }
  ctx.restore();
}

const MENU_LABELS: Record<Screen, string> = { fish: 'Journal', shop: 'Shop', map: 'Map', goals: 'Goals', tank: 'Aquarium' };

/** A red dot: there is something new here. */
export function drawDot(brush: Brush, x: number, y: number, unit: number): void {
  brush.circle(x, y, 7.5 * unit, COLORS.panel);
  brush.circle(x, y, 5.5 * unit, COLORS.alert);
}

/** The buttons that open each screen. A dot means there is something new to afford. */
export function drawMenuButtons(brush: Brush, dots: Record<Screen, boolean>, rodId: string, layout: Layout): void {
  const { unit, menuButtons } = layout;
  for (const [screen, box] of Object.entries(menuButtons) as [Screen, Box][]) {
    const x = box.x + box.width / 2;
    brush.rounded(box.x, box.y + 3 * unit, box.width, box.height, 14 * unit, COLORS.glass);
    brush.button(box, 14 * unit);
    drawMenuIcon(brush, screen, rodId, x, box.y + box.height * 0.36, unit);
    brush.text(MENU_LABELS[screen], x, box.y + box.height * 0.78, 13 * unit, COLORS.text, 700, box.width * 0.92);
    if (!dots[screen]) continue;
    drawDot(brush, box.x + box.width - 5 * unit, box.y + 5 * unit, unit);
  }
}

function drawMenuIcon(brush: Brush, screen: Screen, rodId: string, x: number, y: number, unit: number): void {
  switch (screen) {
    case 'fish':
      drawFish(brush, 'golden-koi', { x: x + 2 * unit, y, length: 34 * unit });
      break;
    case 'shop':
      drawRod(brush, rodId, x, y, 38 * unit);
      break;
    case 'map':
      brush.ellipse(x, y + 9 * unit, 15 * unit, 4 * unit, '#7cc7c4');
      brush.polygon([[x - 6.6 * unit, y - 1 * unit], [x + 6.6 * unit, y - 1 * unit], [x, y + 9.5 * unit]], COLORS.alert);
      brush.circle(x, y - 4 * unit, 7.4 * unit, COLORS.alert);
      brush.circle(x, y - 4 * unit, 3 * unit, COLORS.panel);
      break;
    case 'goals':
      brush.polygon(starPoints(x, y, 12 * unit), COLORS.star);
      break;
    case 'tank':
      brush.rounded(x - 17 * unit, y - 12 * unit, 34 * unit, 24 * unit, 3.5 * unit, COLORS.metalDark);
      brush.rounded(x - 14.6 * unit, y - 8.6 * unit, 29.2 * unit, 18.4 * unit, 2 * unit, '#7cc7d4');
      brush.rect(x - 14.6 * unit, y + 6.4 * unit, 29.2 * unit, 3.4 * unit, COLORS.rope);
      drawFish(brush, 'clownfish', { x: x + unit, y: y - unit, length: 20 * unit });
      break;
  }
}

/** A rod lying across `length`, with its handle at the lower left. */
export function drawRod(brush: Brush, rodId: string, x: number, y: number, length: number): void {
  const look = ROD_LOOKS[rodId] ?? ROD_LOOKS.old!;
  const s = length / 100;
  const at = (px: number, py: number) => ({ x: x + px * s, y: y + py * s });
  brush.curve(at(-30, 16), at(8, -2), at(48, -28), 5 * s, look.rod);
  brush.curve(at(-30, 15), at(8, -3), at(48, -29), 1.8 * s, look.light);
  brush.curve(at(48, -28), at(52, -14), at(47, 0), 1.2 * s, COLORS.metalDark);
  brush.circle(at(47, 3).x, at(47, 3).y, 4 * s, COLORS.bobber);
  brush.line(at(-48, 25), at(-24, 13), 8.5 * s, look.grip);
  const reel = at(-17, 18);
  brush.circle(reel.x, reel.y, 9 * s, COLORS.metalDark);
  brush.circle(reel.x, reel.y, 7 * s, look.reel);
  brush.circle(reel.x, reel.y, 3 * s, COLORS.rope);
}

/** A fishing reel, seen from the side. */
export function drawReel(brush: Brush, reelId: string, x: number, y: number, size: number): void {
  const color = REEL_COLORS[reelId] ?? ROD_LOOKS.old!.reel;
  const s = size / 100;
  const at = (px: number, py: number) => ({ x: x + px * s, y: y + py * s });
  const dot = (px: number, py: number, radius: number, fill: string) => brush.circle(x + px * s, y + py * s, radius * s, fill);
  // The foot that holds it to the rod.
  brush.rounded(x - 34 * s, y - 50 * s, 60 * s, 9 * s, 4.5 * s, COLORS.metalDark);
  brush.line(at(-4, -44), at(-4, -20), 9 * s, COLORS.metalDark);
  dot(-4, 4, 37, COLORS.metalDark);
  dot(-4, 4, 32, color);
  dot(-4, 4, 23, 'rgba(255, 255, 255, 0.28)');
  dot(-4, 4, 19, COLORS.rope);
  dot(-4, 4, 12, color);
  for (let i = 0; i < 6; i++) dot(-4 + Math.cos(i * 1.047) * 27.5, 4 + Math.sin(i * 1.047) * 27.5, 2.6, COLORS.metalDark);
  // The handle.
  brush.line(at(-4, 4), at(34, 26), 7 * s, COLORS.metalDark);
  dot(-4, 4, 5.5, COLORS.metalDark);
  dot(36, 27, 9, COLORS.bobber);
  dot(33.5, 24, 3, 'rgba(255, 255, 255, 0.5)');
}

/** A spool of fishing line. */
export function drawSpool(brush: Brush, lineId: string, x: number, y: number, size: number): void {
  const { color, shade } = LINE_LOOKS[lineId] ?? LINE_LOOKS.basic!;
  const s = size / 100;
  const box = (px: number, py: number, w: number, h: number, radius: number, fill: string) =>
    brush.rounded(x + px * s, y + py * s, w * s, h * s, radius * s, fill);
  box(-24, -28, 48, 56, 4, color);
  for (let i = 0; i < 9; i++) brush.line({ x: x - 24 * s, y: y + (-21 + i * 6) * s }, { x: x + 24 * s, y: y + (-24 + i * 6) * s }, 1.6 * s, shade);
  for (const top of [-40, 27]) {
    box(-34, top, 68, 13, 6, COLORS.wood);
    box(-34, top, 68, 5, 2.5, COLORS.woodLight);
  }
  // The loose end.
  brush.curve({ x: x + 24 * s, y: y + 14 * s }, { x: x + 48 * s, y: y + 12 * s }, { x: x + 42 * s, y: y + 38 * s }, 2.4 * s, shade);
}


export function drawPowerBar(brush: Brush, power: number, place: PlaceId, spot: Spot | null, tide: number, { width, height, unit }: Layout): void {
  const barWidth = Math.min(width - 72 * unit, 270 * unit);
  const barHeight = 16 * unit;
  const x = (width - barWidth) / 2;
  const y = height - 46 * unit;
  drawBoard(brush, x - 18 * unit, y - 34 * unit, barWidth + 36 * unit, 64 * unit, unit);
  brush.text(place === 'ice' ? 'Depth' : 'Cast power', width / 2, y - 16 * unit, 14 * unit, COLORS.panel, 700);
  brush.rounded(x - 2 * unit, y - 2 * unit, barWidth + 4 * unit, barHeight + 4 * unit, 10 * unit, COLORS.groove);
  const filled = Math.max(barHeight, barWidth * power);
  brush.rounded(x, y, filled, barHeight, 8 * unit, COLORS.barFull);
  brush.rounded(x + 5 * unit, y + 3 * unit, filled - 10 * unit, 4 * unit, 2 * unit, COLORS.barFullLight);
  // The part to stop in to hit the spot. At Paya Bakau, the tide sets it when there is none.
  const byTide = place === 'mangrove' ? { at: tideSpot(tide), reach: CONFIG.waters.tide.reach } : null;
  const target = spot ? { at: spot.at, reach: CONFIG.waters.spot.reach } : byTide;
  if (!target) return;
  const { at, reach } = target;
  const { ctx } = brush;
  ctx.strokeStyle = spot && spot.kind !== 'lily' ? COLORS.coinLight : COLORS.tensionSafe;
  ctx.lineWidth = 3 * unit;
  ctx.beginPath();
  ctx.roundRect(x + barWidth * (at - reach), y - 3 * unit, barWidth * reach * 2, barHeight + 6 * unit, 5 * unit);
  ctx.stroke();
}

/** Shown over a fight that waits for the player to come back. */
export function drawPaused(brush: Brush, { width, height, unit }: Layout): void {
  const w = 250 * unit;
  const h = 96 * unit;
  const y = height * 0.42 - h / 2;
  brush.rounded((width - w) / 2, y, w, h, 18 * unit);
  brush.text('Paused', width / 2, y + 36 * unit, 30 * unit, COLORS.text, 800);
  brush.text('Press to go on', width / 2, y + 69 * unit, 17 * unit, COLORS.text, 600);
}

/** Explains a special move the first time. The last line shows once a press closes it. */
export function drawMoveTip(brush: Brush, { move, age }: { move: FightMove; age: number }, { width, height, unit }: Layout): void {
  const w = Math.min(330 * unit, width - 32 * unit);
  const room = w - 36 * unit;
  const size = 17 * unit;
  const lineHeight = 23 * unit;
  const lines = brush.wrap(CONFIG.moveTips.find(({ id }) => id === move)?.text ?? '', room, size, 600);
  const h = 92 * unit + lines.length * lineHeight;
  const x = width / 2;
  const y = height * 0.42 - h / 2;
  const edge = 3 * unit;
  brush.rounded(x - w / 2 - edge, y - edge, w + edge * 2, h + edge * 2, 20 * unit, COLORS.star);
  brush.rounded(x - w / 2, y, w, h, 17 * unit);
  brush.text(MOVE_MESSAGES[move], x, y + 29 * unit, 22 * unit, COLORS.alert, 800, room);
  lines.forEach((text, i) => brush.text(text, x, y + 62 * unit + i * lineHeight, size, COLORS.text, 600));
  if (age >= CONFIG.tipDelay) brush.text('Press to go on', x, y + h - 20 * unit, 15 * unit, COLORS.praise, 700, room);
}

/** How far the fish still is: a little fish that comes closer to the hand net. */
function drawFishTrack(brush: Brush, fight: Fight, x: number, y: number, w: number, unit: number, time: number): void {
  const metres = say('{metres} m to go', { metres: Math.ceil(fight.line) });
  const size = 13.5 * unit;
  // Room for the longest number of this fight, so the way does not change as the fish comes closer.
  const longest = say('{metres} m to go', { metres: Math.ceil(fight.startLine) });
  const words = Math.min(84 * unit, brush.measure(longest, size, 700));
  brush.text(metres, x + w - words / 2, y, size, COLORS.panel, 700, words);

  // The net, with its opening towards the fish.
  const net = { x: x + 9 * unit, y };
  brush.line({ x: x - 5 * unit, y: y + 5 * unit }, { x: net.x - 3 * unit, y: y + 1 * unit }, 2.6 * unit, COLORS.rope);
  brush.ellipse(net.x, y, 6 * unit, 8 * unit, COLORS.rope);
  brush.ellipse(net.x + 0.6 * unit, y, 4 * unit, 6 * unit, COLORS.board);
  for (const side of [-1, 1]) {
    brush.line({ x: net.x - 2.6 * unit, y: y + side * 4 * unit }, { x: net.x + 3.4 * unit, y: y - side * 4 * unit }, 0.8 * unit, COLORS.rope);
  }

  // Drops of water mark the way that is left.
  const from = net.x + 18 * unit;
  const to = x + w - words - 22 * unit;
  const fishX = from + (to - from) * (fight.line / fight.startLine);
  for (let dot = net.x + 12 * unit; dot < to + 8 * unit; dot += 9 * unit) {
    brush.circle(dot, y, 1.4 * unit, dot < fishX ? COLORS.rope : COLORS.boardGrain);
  }
  // Always the same fish, so it does not give away what is on the line. It looks at the net, and wags faster when it pulls.
  const wag = Math.sin(time * (5 + Math.max(0, fight.pull) * 22)) * 2.4 * unit;
  brush.polygon([[fishX + 5 * unit, y], [fishX + 13 * unit, y - 5.5 * unit + wag], [fishX + 13 * unit, y + 5.5 * unit + wag]], COLORS.barFull);
  brush.ellipse(fishX, y, 9 * unit, 5.6 * unit, COLORS.barFull);
  brush.ellipse(fishX - 0.5 * unit, y - 1.8 * unit, 6 * unit, 2 * unit, COLORS.barFullLight);
  brush.circle(fishX - 5 * unit, y - 0.8 * unit, 1.2 * unit, COLORS.text);
}

/** `downpour` goes from 0 to 1 and hides the colours, but never the marker. */
export function drawTensionBar(brush: Brush, fight: Fight, downpour: number, { width, height, unit }: Layout, time: number): void {
  const { ctx } = brush;
  const { looseLimit } = CONFIG.reel;
  const { tightLimit } = fight;
  const barWidth = Math.min(width - 56 * unit, 320 * unit);
  const barHeight = 24 * unit;
  const x = (width - barWidth) / 2;
  const y = height - 46 * unit;
  const radius = barHeight / 2;

  // The edge of the board shows the same as the message above: red or blue is wrong.
  const edge = isTooTight(fight) ? COLORS.alert : isTooLoose(fight) ? COLORS.tensionLoose : COLORS.woodLight;
  drawBoard(brush, x - 18 * unit, height - 87 * unit, barWidth + 36 * unit, 77 * unit, unit, edge);
  drawFishTrack(brush, fight, x, height - 67 * unit, barWidth, unit, time);

  // The line's tension, in a groove in the wood.
  brush.rounded(x - 3 * unit, y - 3 * unit, barWidth + 6 * unit, barHeight + 6 * unit, radius + 3 * unit, COLORS.groove);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, barWidth, barHeight, radius);
  ctx.clip();
  const safeX = x + barWidth * looseLimit;
  const tightX = x + barWidth * tightLimit;
  brush.rect(x, y, barWidth * looseLimit, barHeight, COLORS.tensionLoose);
  brush.rect(safeX, y, tightX - safeX, barHeight, COLORS.tensionSafe);
  brush.rect(tightX, y, x + barWidth - tightX, barHeight, COLORS.tensionTight);
  // Stripes warn of the end where the line snaps.
  for (let stripe = tightX; stripe < x + barWidth + barHeight; stripe += 13 * unit) {
    const left = Math.max(tightX, stripe - barHeight * 0.5);
    brush.polygon([[left, y + barHeight], [left + 5 * unit, y + barHeight], [stripe + 5 * unit, y], [stripe, y]], COLORS.tightStripe);
  }
  for (const at of [safeX, tightX]) brush.rect(at - 1 * unit, y, 2 * unit, barHeight, COLORS.barMark);
  brush.text('Loose', x + barWidth * looseLimit * 0.53, y + barHeight / 2, 12 * unit, COLORS.text, 800, barWidth * looseLimit * 0.74);
  // Room for the word at its usual size, also when a dive makes this part wider.
  const endWidth = barWidth * (1 - CONFIG.reel.tightLimit);
  brush.text('Tight', x + barWidth - endWidth * 0.53, y + barHeight / 2, 12 * unit, COLORS.panel, 800, endWidth * 0.74);
  if (downpour > 0) brush.rect(x, y, barWidth, barHeight, `rgba(196, 212, 222, ${downpour})`);

  // Some moves have a part of the bar to aim for. It fills up as a hiding fish comes loose.
  const { hide, roll } = CONFIG.moves;
  const aim = fight.move?.kind === 'hide' ? [hide.tension, tightLimit] : fight.move?.kind === 'roll' ? roll.middle : null;
  if (aim) {
    const [from, to] = aim as [number, number];
    const box = { x: x + barWidth * from, width: barWidth * (to - from) };
    brush.rect(box.x, y, box.width, barHeight, COLORS.aim);
    if (fight.move?.kind === 'hide') brush.rect(box.x, y, box.width * moveProgress(fight), barHeight, COLORS.coinLight);
    for (const at of [box.x, box.x + box.width]) brush.rect(at - 1.5 * unit, y, 3 * unit, barHeight, COLORS.coinLight);
  }
  // A shine along the top, like glass.
  brush.rounded(x + 6 * unit, y + 3 * unit, barWidth - 12 * unit, 4.5 * unit, 2.2 * unit, COLORS.barShine);
  ctx.restore();

  // The marker is a bobber. The thin needle shows the exact place.
  const marker = { x: x + barWidth * fight.tension, y: y + barHeight / 2 };
  const size = 13 * unit;
  brush.rounded(marker.x - 3 * unit, y - 8 * unit, 6 * unit, barHeight + 16 * unit, 3 * unit);
  brush.rect(marker.x - 1.2 * unit, y - 6 * unit, 2.4 * unit, barHeight + 12 * unit, COLORS.text);
  brush.circle(marker.x, marker.y, size, COLORS.text);
  brush.circle(marker.x, marker.y, size - 2 * unit, COLORS.panel);
  ctx.fillStyle = COLORS.bobber;
  ctx.beginPath();
  ctx.arc(marker.x, marker.y, size - 2 * unit, Math.PI, 0);
  ctx.fill();
  brush.rect(marker.x - size + 2 * unit, marker.y - 1 * unit, (size - 2 * unit) * 2, 2 * unit, COLORS.text);
  brush.circle(marker.x - 4 * unit, marker.y - 5 * unit, 2 * unit, COLORS.noseShine);
}

/** A red "!" badge whose ring shrinks as time runs out. `remaining` goes from 1 to 0. */
export function drawBiteAlert(
  brush: Brush,
  x: number,
  y: number,
  remaining: number,
  unit: number,
): void {
  const { ctx } = brush;
  brush.circle(x, y, 28 * unit, COLORS.panel);
  brush.circle(x, y, 18 * unit, COLORS.alert);
  brush.text('!', x, y, 26 * unit, COLORS.textLight, 800);
  ctx.strokeStyle = COLORS.alert;
  ctx.lineWidth = 4 * unit;
  ctx.beginPath();
  ctx.arc(x, y, 23 * unit, -Math.PI / 2, -Math.PI / 2 + remaining * Math.PI * 2);
  ctx.stroke();
}

/** Five stars in a row, filled up to the fish's rarity. `sizeOf` can hide or grow each filled star. */
export function drawStars(
  brush: Brush,
  rarity: Rarity,
  x: number,
  y: number,
  size: number,
  sizeOf: (star: number) => number = () => 1,
): void {
  for (let i = 0; i < 5; i++) {
    const centerX = x + (i - 2) * size * 2.3;
    const lit = i < CONFIG.rarityStars[rarity] ? sizeOf(i + 1) : 0;
    if (lit < 1) brush.polygon(starPoints(centerX, y, size), COLORS.starEmpty);
    if (lit > 0) brush.polygon(starPoints(centerX, y, size * lit), COLORS.star);
  }
}

/** A gold cup for a trophy fish, or a faint one for a trophy still to win. `size` is its height. */
export function drawTrophy(brush: Brush, x: number, y: number, size: number, isWon = true): void {
  const color = isWon ? COLORS.trophy : COLORS.trophyEmpty;
  const s = size / 20;
  const { ctx } = brush;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  // The bowl, the stem and the foot are one shape, so a faint cup has no darker overlaps.
  ctx.moveTo(-6, -10);
  ctx.lineTo(6, -10);
  ctx.bezierCurveTo(6, -2, 4, 2, 1.4, 3);
  ctx.lineTo(1.4, 6.5);
  ctx.lineTo(5, 7.5);
  ctx.lineTo(5, 10);
  ctx.lineTo(-5, 10);
  ctx.lineTo(-5, 7.5);
  ctx.lineTo(-1.4, 6.5);
  ctx.lineTo(-1.4, 3);
  ctx.bezierCurveTo(-4, 2, -6, -2, -6, -10);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 6.8, -8);
    ctx.bezierCurveTo(side * 11, -8, side * 10, -1.5, side * 5.6, -1);
    ctx.stroke();
  }
  ctx.restore();
  if (!isWon) return;
  brush.rounded(x - 5 * s, y + 8.6 * s, 10 * s, 1.4 * s, 0.5 * s, COLORS.trophyShade);
  brush.polygon(starPoints(x, y - 4.4 * s, 3.4 * s), COLORS.panel);
}

/** A sea shell, or a faint one still to win. `size` is its height. */
export function drawShell(brush: Brush, x: number, y: number, size: number, isWon = true): void {
  const s = size / 20;
  const { ctx } = brush;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // The fan and its foot are one shape, so a faint shell has no darker overlaps.
  ctx.beginPath();
  ctx.moveTo(-5, 10);
  ctx.lineTo(-3, 6);
  ctx.lineTo(-10.5, 0);
  ctx.quadraticCurveTo(-12, -5, -7.5, -6);
  ctx.quadraticCurveTo(-6.5, -10.5, -2.5, -9);
  ctx.quadraticCurveTo(0, -12, 2.5, -9);
  ctx.quadraticCurveTo(6.5, -10.5, 7.5, -6);
  ctx.quadraticCurveTo(12, -5, 10.5, 0);
  ctx.lineTo(3, 6);
  ctx.lineTo(5, 10);
  ctx.closePath();
  ctx.fillStyle = isWon ? COLORS.shell : COLORS.trophyEmpty;
  ctx.fill();
  if (isWon) {
    ctx.strokeStyle = COLORS.shellLine;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const [topX, topY] of [[-6.6, -2.5], [-2.4, -5.5], [2.4, -5.5], [6.6, -2.5]] as const) {
      ctx.moveTo(topX * 0.2, 5);
      ctx.lineTo(topX, topY);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** The shells of one fish in a row, `won` of them in colour. */
export function drawShells(brush: Brush, won: number, x: number, y: number, size: number): void {
  SHELLS.forEach((_, i) => drawShell(brush, x + (i - (SHELLS.length - 1) / 2) * size * 1.3, y, size, i < won));
}

/** A round medal on a ribbon, or a faint one still to win. `size` is its height. */
export function drawMedal(brush: Brush, medal: 'bronze' | 'silver' | 'gold', x: number, y: number, size: number, isWon: boolean): void {
  const s = size / 20;
  const middle = y + 4 * s;
  if (!isWon) {
    brush.circle(x, middle, 6 * s, COLORS.trophyEmpty);
    return;
  }
  brush.polygon([[x - 6 * s, y - 10 * s], [x - 1 * s, y - 10 * s], [x + 3 * s, y], [x - 2 * s, y]], COLORS.alert);
  brush.polygon([[x + 6 * s, y - 10 * s], [x + 1 * s, y - 10 * s], [x - 3 * s, y], [x + 2 * s, y]], COLORS.scarf);
  brush.circle(x, middle, 6.4 * s, COLORS[medal]);
  brush.polygon(starPoints(x, middle, 4 * s), COLORS.panel);
}

/** Slowly turning beams behind the catch card. Rarer fish shine more. */
function drawRays(brush: Brush, rarity: Rarity, time: number, unit: number): void {
  const { ctx } = brush;
  const stars = CONFIG.rarityStars[rarity];
  const reach = (165 + stars * 16) * unit;
  brush.glow(0, 0, reach * 1.2, [255, 236, 180], 0.35 + stars * 0.08);
  const beams = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
  beams.addColorStop(0.3, 'rgba(255, 244, 205, 0.55)');
  beams.addColorStop(1, 'rgba(255, 244, 205, 0)');
  ctx.fillStyle = beams;
  for (let i = 0; i < 12; i++) {
    const angle = time * 0.15 + (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, reach, angle - 0.11, angle + 0.11);
    ctx.fill();
  }
}

/** Size of something that appears big and then settles. `age` is seconds since it appeared. */
const popSize = (age: number) => (age < 0 ? 0 : 1 + 0.9 * (1 - Math.min(1, age / 0.22)) ** 2);

/** Pops or slams in once the fish has flown up. `elapsed` is seconds since it was landed. */
export function drawCatchCard(
  brush: Brush,
  caught: CaughtFish,
  coins: number,
  bonus: number,
  elapsed: number,
  time: number,
  { width, height, unit }: Layout,
  isCalm: boolean,
): void {
  const { ctx } = brush;
  const { species, weight, isTrophy } = caught;
  const landing = landingOf(caught);
  const age = elapsed - landing.card;
  const w = 250 * unit;
  const h = 206 * unit;
  const color = isTrophy ? COLORS.trophy : RARITY_COLORS[species.rarity];
  const grow = Math.min(1, age / 0.25);
  const left = (1 - grow) ** 3;
  const slams = landing.slams && !isCalm;
  const scale = slams ? 1 + left * 0.7 : 1 - left + Math.sin(grow * Math.PI) * 0.06;
  const beatSize = (beat: number) => popSize(elapsed - beatTime(caught, beat));

  ctx.save();
  if (slams) ctx.globalAlpha = Math.min(1, age / 0.08);
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  drawRays(brush, isTrophy ? 'legendary' : species.rarity, time, unit);
  const top = -h / 2;
  brush.rounded(-w / 2 - 4 * unit, top - 4 * unit, w + 8 * unit, h + 8 * unit, 20 * unit, color);
  brush.rounded(-w / 2, top, w, h, 16 * unit);

  // A little window of water behind the fish.
  const pad = 9 * unit;
  brush.rounded(-w / 2 + pad, top + pad, w - pad * 2, 94 * unit, 10 * unit, COLORS.slotWater);
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.8;
  for (let i = 0; i < 6; i++) {
    const rise = (time * 0.25 + i * 0.29) % 1;
    const bubbleY = top + pad + (88 - rise * 80) * unit;
    brush.circle((-96 + i * 38) * unit, bubbleY, (1.5 + (i % 3)) * unit, COLORS.foam);
  }
  ctx.globalAlpha = alpha;
  drawFish(brush, species.id, {
    x: 6 * unit,
    y: top + 58 * unit + Math.sin(time * 2) * 2 * unit,
    // Very tall fish shrink a little to stay inside the window.
    length: Math.min(158, 44 / fishReach(species.id)) * unit,
    swish: Math.sin(time * 5),
  });

  // Part of the coins, for fish caught in a row.
  if (bonus > 0) {
    brush.rounded(-w / 2 + 14 * unit, top + 14 * unit, 58 * unit, 20 * unit, 10 * unit, COLORS.glass);
    drawFlame(brush, -w / 2 + 25 * unit, top + 24 * unit, 14 * unit);
    brush.text(`+${bonus}%`, -w / 2 + 49 * unit, top + 24.5 * unit, 12 * unit, COLORS.textLight, 700);
  }

  brush.text(species.name, 0, top + 123 * unit, 24 * unit, COLORS.text, 800);
  // No coins for a fish of the Daily Trip from a place that is not open yet.
  brush.text(`${weight.toFixed(2)} kg`, coins > 0 ? -42 * unit : 0, top + 147 * unit, 17 * unit, COLORS.text, 600);
  if (coins > 0) drawCoins(brush, `+${coins}`, 44 * unit, top + 147 * unit, 17 * unit, COLORS.text);
  drawStars(brush, species.rarity, 0, top + 169 * unit, 6.5 * unit, beatSize);
  const rarity = say(RARITY_NAMES[species.rarity]);
  const rank = (isTrophy ? `${say('Trophy')} · ${rarity}` : rarity).toUpperCase();
  brush.text(rank, 0, top + 190 * unit, 12 * unit, RARITY_COLORS[species.rarity], 800);
  // The cup comes last, after the stars.
  const cup = popSize(elapsed - fullTime(caught));
  if (isTrophy && cup > 0) drawTrophy(brush, w / 2 - 28 * unit, top + 29 * unit, 30 * unit * cup);
  ctx.restore();
}

/** The angler's face in a round picture, for the profile. */
export function drawFace(brush: Brush, x: number, y: number, radius: number, hat: string): void {
  const { ctx } = brush;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(radius / 50, radius / 50);
  brush.rect(-50, -50, 100, 100, '#9fd3d2');
  brush.ellipse(0, 58, 40, 24, COLORS.shirt);
  brush.polygon([[-40, 60], [-30, 38], [-14, 36], [-10, 60]], COLORS.vest);
  brush.polygon([[40, 60], [30, 38], [14, 36], [10, 60]], COLORS.vest);
  brush.ellipse(-24, 6, 5, 7, COLORS.skinShade);
  brush.ellipse(24, 6, 5, 7, COLORS.skinShade);
  brush.ellipse(0, 4, 24, 26, COLORS.skin);
  // The beard, with a moustache over it.
  brush.polygon([[-25, 6], [-19, 13], [19, 13], [25, 6], [23, 26], [12, 40], [0, 45], [-12, 40], [-23, 26]], COLORS.beard);
  brush.ellipse(0, 24, 6, 3.4, '#b5614f');
  brush.ellipse(-8, 18, 10, 5, COLORS.beardShade);
  brush.ellipse(8, 18, 10, 5, COLORS.beardShade);
  brush.ellipse(-8, 16.6, 10, 4.6, COLORS.foam);
  brush.ellipse(8, 16.6, 10, 4.6, COLORS.foam);
  brush.ellipse(0, 9.5, 6, 5.4, COLORS.nose);
  brush.ellipse(-2, 7.6, 1.9, 1.5, COLORS.noseShine);
  for (const side of [-1, 1]) {
    brush.circle(side * 10, 2, 2.8, COLORS.text);
    brush.circle(side * 10 + 0.9, 1.1, 0.9, COLORS.foam);
    brush.curve({ x: side * 5.5, y: -4.5 }, { x: side * 10, y: -7.5 }, { x: side * 15, y: -4 }, 3, COLORS.beard);
  }
  if (hat !== 'straw') {
    // The same hat as in the game, moved from the angler's head to this larger one.
    ctx.scale(2.4, 2.4);
    ctx.translate(-1.5, 60.8);
    drawHat(brush, hat);
    ctx.restore();
    return;
  }
  // The straw hat, seen from the front.
  brush.rounded(-21, -38, 42, 30, 14, COLORS.hat);
  brush.rect(-21, -20, 42, 8, COLORS.hatBand);
  brush.ellipse(0, -9.5, 40, 7.5, COLORS.hatShade);
  brush.ellipse(0, -11, 40, 7, COLORS.hat);
  brush.rect(-21, -18.5, 42, 6, COLORS.hatBand);
  brush.curve({ x: 17, y: -16 }, { x: 25, y: -30 }, { x: 33, y: -36 }, 4, COLORS.feather);
  ctx.restore();
}

/** Opens the profile. A red dot means that the player must log in again. */
export function drawProfileButton(brush: Brush, needsAttention: boolean, hat: string, { profileButton: box }: Layout): void {
  const s = box.width / 54;
  brush.rounded(box.x, box.y + 3 * s, box.width, box.height, 14 * s, COLORS.glass);
  brush.button(box, 14 * s);
  const x = box.x + box.width / 2;
  drawFace(brush, x, box.y + 22 * s, 17 * s, hat);
  brush.text('Profile', x, box.y + 48 * s, 12 * s, COLORS.text, 700);
  if (!needsAttention) return;
  brush.circle(box.x + 5 * s, box.y + 5 * s, 7.5 * s, COLORS.panel);
  brush.circle(box.x + 5 * s, box.y + 5 * s, 5.5 * s, COLORS.alert);
}

/** Makes a picture of the catch to send to friends. */
export function drawShareButton(brush: Brush, { shareButton: box, unit }: Layout): void {
  brush.rounded(box.x, box.y + 3 * unit, box.width, box.height, 14 * unit, COLORS.glass);
  brush.button(box, 14 * unit, COLORS.button);
  const x = box.x + box.width / 2;
  const y = box.y + 23 * unit;
  // Three dots joined by lines.
  const from = { x: x - 9 * unit, y };
  for (const side of [-1, 1]) {
    const to = { x: x + 8 * unit, y: y + side * 9 * unit };
    brush.line(from, to, 2.6 * unit, COLORS.textLight);
    brush.circle(to.x, to.y, 4.6 * unit, COLORS.textLight);
  }
  brush.circle(from.x, from.y, 4.6 * unit, COLORS.textLight);
  brush.text('Share', x, box.y + 48 * unit, 13 * unit, COLORS.textLight, 700);
}

/** A speaker with waves, a buzzing phone, or a speaker with a cross. */
export function drawSoundButton(brush: Brush, mode: SoundMode, { soundButton: box }: Layout): void {
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  brush.button({ x: x - 18, y: y - 18, width: 36, height: 36 }, 18, COLORS.glass, box);
  if (mode === 'vibrate') {
    brush.rounded(x - 5, y - 9, 10, 18, 2.5, COLORS.textLight);
    brush.rounded(x - 3, y - 6.5, 6, 11, 1, COLORS.text);
    for (const side of [-1, 1]) {
      brush.line({ x: x + side * 8.5, y: y - 5 }, { x: x + side * 8.5, y: y + 5 }, 2, COLORS.textLight);
      brush.line({ x: x + side * 12, y: y - 2.5 }, { x: x + side * 12, y: y + 2.5 }, 2, COLORS.textLight);
    }
    return;
  }
  const speaker: [number, number][] = [
    [x - 9, y - 3], [x - 5, y - 3], [x, y - 8], [x, y + 8], [x - 5, y + 3], [x - 9, y + 3],
  ];
  brush.polygon(speaker, COLORS.textLight);
  if (mode === 'silent') {
    brush.line({ x: x + 4, y: y - 4 }, { x: x + 11, y: y + 4 }, 2, COLORS.textLight);
    brush.line({ x: x + 11, y: y - 4 }, { x: x + 4, y: y + 4 }, 2, COLORS.textLight);
  } else {
    brush.curve({ x: x + 4, y: y - 4 }, { x: x + 7, y }, { x: x + 4, y: y + 4 }, 2, COLORS.textLight);
    brush.curve({ x: x + 7, y: y - 8 }, { x: x + 13, y }, { x: x + 7, y: y + 8 }, 2, COLORS.textLight);
  }
}

/** Colour creeping in from the sides as the line gets close to snapping or slipping. */
export function drawDanger(brush: Brush, fight: Fight, { width, height, unit }: Layout): void {
  const tight = fight.tightTime / fight.snapTime;
  const loose = fight.looseTime / fight.slipTime;
  const danger = Math.min(1, Math.max(tight, loose));
  if (danger <= 0) return;
  const color = tight >= loose ? '226, 70, 50' : '60, 120, 190';
  const edge = Math.min(width * 0.28, 150 * unit);
  for (const [from, to] of [[0, edge], [width, width - edge]] as const) {
    const fade = brush.ctx.createLinearGradient(from, 0, to, 0);
    fade.addColorStop(0, `rgba(${color}, ${danger * 0.7})`);
    fade.addColorStop(1, `rgba(${color}, 0)`);
    brush.ctx.fillStyle = fade;
    brush.ctx.fillRect(Math.min(from, to), 0, edge, height);
  }
}

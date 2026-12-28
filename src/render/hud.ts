import { CONFIG } from '../config';
import type { CatchRecord, CaughtFish, Fight, FightMove, MissReason, Notice, Phase, PlaceId, Rarity, Screen, SoundMode, Spot } from '../game/types';
import { say } from '../language';
import { moveProgress } from '../game/fight';
import { beatTime, fullTime, landingOf } from '../game/landing';
import type { Brush } from './brush';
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
      if (phase.paused) return { message: '' };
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
      return { message: '' };
  }
}

export function drawPrompt(brush: Brush, phase: Readonly<Phase>, place: PlaceId, canOpenMenu: boolean, { width, unit }: Layout): void {
  const { message, urgent } = promptFor(phase, place, canOpenMenu);
  if (!message) return;
  if (urgent) {
    // A light panel keeps the warning readable over the sky and clouds.
    // Long ones make the panel wider, and shrink if the screen is too narrow.
    const edge = 14 * unit;
    const full = brush.measure(message, 27 * unit, 800);
    const textWidth = Math.min(full, width - 24 * unit - edge * 2);
    const panel = Math.max(290 * unit, textWidth + edge * 2);
    brush.rounded((width - panel) / 2, 12 * unit, panel, 44 * unit, 14 * unit);
    brush.text(message, width / 2, 35 * unit, (27 * unit * textWidth) / full, COLORS.alert, 800);
  } else {
    const textWidth = Math.min(brush.measure(message, 18 * unit, 600), width - 56 * unit);
    const pill = textWidth + 36 * unit;
    brush.rounded((width - pill) / 2, 15 * unit, pill, 38 * unit, 19 * unit, COLORS.glass);
    brush.text(message, width / 2, 34.5 * unit, 18 * unit, COLORS.textLight, 600, textWidth);
  }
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

/** Draws a bait about `size` wide, on the hook or on its card in the shop. */
export function drawBait(brush: Brush, id: string, x: number, y: number, size: number): void {
  const at = (dx: number, dy: number) => ({ x: x + dx * size, y: y + dy * size });
  switch (id) {
    case 'big': {
      // A small silver fish.
      brush.polygon([[x - 0.3 * size, y], [x - 0.58 * size, y - 0.2 * size], [x - 0.58 * size, y + 0.2 * size]], '#8fa6b5');
      brush.ellipse(x + 0.06 * size, y, 0.42 * size, 0.19 * size, '#b9cad4');
      brush.ellipse(x + 0.08 * size, y + 0.07 * size, 0.34 * size, 0.09 * size, '#e4edf1');
      brush.circle(x + 0.32 * size, y - 0.04 * size, 0.045 * size, COLORS.text);
      break;
    }
    case 'glow':
      brush.glow(x, y, 0.75 * size, [120, 240, 170], 0.75);
      brush.circle(x, y, 0.24 * size, '#5fd694');
      brush.circle(x - 0.07 * size, y - 0.08 * size, 0.09 * size, '#d9ffe6');
      break;
    case 'lucky':
      brush.polygon(starPoints(x, y, 0.4 * size), COLORS.coinShade);
      brush.polygon(starPoints(x, y - 0.03 * size, 0.33 * size), COLORS.coin);
      brush.circle(x - 0.07 * size, y - 0.1 * size, 0.06 * size, COLORS.coinLight);
      break;
    default:
      brush.curve(at(-0.4, 0.1), at(-0.12, -0.5), at(0.04, 0.02), 0.15 * size, '#d98a86');
      brush.curve(at(0.04, 0.02), at(0.18, 0.45), at(0.42, -0.1), 0.15 * size, '#d98a86');
  }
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

/** A finished goal or a new medal, sliding in below the message at the top. */
export function drawNotice(brush: Brush, { text: title, reward: coins, age }: Notice, { width, height, unit }: Layout): void {
  const { ctx } = brush;
  const slide = Math.min(1, age / 0.25) * Math.min(1, Math.max(0, CONFIG.noticeTime - age) / 0.3);
  const isWide = width > height;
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
  const y = (isWide ? 57 : 106) * unit;
  ctx.save();
  ctx.globalAlpha = slide;
  ctx.translate(width / 2, y - (1 - slide) * 14 * unit);
  brush.rounded(-w / 2 - 2 * unit, -2 * unit, w + 4 * unit, h + 4 * unit, 16 * unit, COLORS.star);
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

const MENU_LABELS: Record<Screen, string> = { fish: 'Journal', shop: 'Shop', map: 'Map', goals: 'Goals' };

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
    brush.rounded(box.x, box.y, box.width, box.height, 14 * unit);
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

function starPoints(x: number, y: number, size: number): [number, number][] {
  return Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? size : size * 0.45;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
}

export function drawPowerBar(brush: Brush, power: number, place: PlaceId, spot: Spot | null, { width, height, unit }: Layout): void {
  const barWidth = Math.min(width - 72 * unit, 270 * unit);
  const barHeight = 16 * unit;
  const x = (width - barWidth) / 2;
  const y = height - 46 * unit;
  brush.rounded(x - 14 * unit, y - 34 * unit, barWidth + 28 * unit, 64 * unit, 18 * unit, COLORS.glass);
  brush.text(place === 'ice' ? 'Depth' : 'Cast power', width / 2, y - 16 * unit, 14 * unit, COLORS.textLight, 600);
  brush.rounded(x, y, barWidth, barHeight, 8 * unit, COLORS.barEmpty);
  const filled = Math.max(barHeight, barWidth * power);
  brush.rounded(x, y, filled, barHeight, 8 * unit, COLORS.barFull);
  brush.rounded(x + 5 * unit, y + 3 * unit, filled - 10 * unit, 4 * unit, 2 * unit, COLORS.barFullLight);
  if (!spot) return;
  // The part to stop in to hit the spot.
  const { reach } = CONFIG.waters.spot;
  const { ctx } = brush;
  ctx.strokeStyle = spot.kind !== 'lily' ? COLORS.coinLight : COLORS.tensionSafe;
  ctx.lineWidth = 3 * unit;
  ctx.beginPath();
  ctx.roundRect(x + barWidth * (spot.at - reach), y - 3 * unit, barWidth * reach * 2, barHeight + 6 * unit, 5 * unit);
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

/** `downpour` goes from 0 to 1 and hides the colours, but never the marker. */
export function drawTensionBar(brush: Brush, fight: Fight, downpour: number, { width, height, unit }: Layout): void {
  const { looseLimit } = CONFIG.reel;
  const { tightLimit } = fight;
  const barWidth = Math.min(width - 48 * unit, 320 * unit);
  const barHeight = 22 * unit;
  const x = (width - barWidth) / 2;
  const y = height - 66 * unit;
  const border = 4 * unit;

  brush.rounded(x - 14 * unit, y - 16 * unit, barWidth + 28 * unit, 74 * unit, 18 * unit, COLORS.glass);
  brush.rounded(x - border, y - border, barWidth + border * 2, barHeight + border * 2, 8 * unit);
  brush.rect(x, y, barWidth * looseLimit, barHeight, COLORS.tensionLoose);
  const safeWidth = barWidth * (tightLimit - looseLimit);
  brush.rect(x + barWidth * looseLimit, y, safeWidth, barHeight, COLORS.tensionSafe);
  const tightX = barWidth * tightLimit;
  brush.rect(x + tightX, y, barWidth - tightX, barHeight, COLORS.tensionTight);

  if (downpour > 0) brush.rect(x, y, barWidth, barHeight, `rgba(196, 212, 222, ${downpour})`);

  // Some moves have a part of the bar to aim for. It fills up as a hiding fish comes loose.
  const { hide, roll } = CONFIG.moves;
  const aim = fight.move?.kind === 'hide' ? [hide.tension, tightLimit] : fight.move?.kind === 'roll' ? roll.middle : null;
  if (aim) {
    const [from, to] = aim as [number, number];
    const box = { x: x + barWidth * from, width: barWidth * (to - from) };
    brush.rect(box.x, y, box.width, barHeight, COLORS.aim);
    if (fight.move?.kind === 'hide') brush.rect(box.x, y, box.width * moveProgress(fight), barHeight, COLORS.coinLight);
    for (const edge of [box.x, box.x + box.width]) brush.rect(edge - 1.5 * unit, y, 3 * unit, barHeight, COLORS.coinLight);
  }

  const markerX = x + barWidth * fight.tension;
  brush.rounded(markerX - 5 * unit, y - 9 * unit, 10 * unit, barHeight + 18 * unit, 4 * unit);
  brush.rect(markerX - 2 * unit, y - 6 * unit, 4 * unit, barHeight + 12 * unit, COLORS.text);

  const labelY = y + barHeight + 20 * unit;
  brush.text('Loose', x + 20 * unit, labelY, 13 * unit, COLORS.textLight, 600);
  brush.text('Tight', x + barWidth - 18 * unit, labelY, 13 * unit, COLORS.textLight, 600);
  const metres = say('{metres} m to go', { metres: Math.ceil(fight.line) });
  brush.text(metres, width / 2, labelY, 14 * unit, COLORS.textLight, 700);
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

  brush.text(species.name, 0, top + 123 * unit, 24 * unit, COLORS.text, 800);
  brush.text(`${weight.toFixed(2)} kg`, -42 * unit, top + 147 * unit, 17 * unit, COLORS.text, 600);
  drawCoins(brush, `+${coins}`, 44 * unit, top + 147 * unit, 17 * unit, COLORS.text);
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
  brush.rounded(box.x, box.y, box.width, box.height, 14 * s);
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
  brush.rounded(box.x, box.y, box.width, box.height, 14 * unit, COLORS.button);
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
  brush.circle(x, y, 18, COLORS.glass);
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
  const { slipTime } = CONFIG.reel;
  const tight = fight.tightTime / fight.snapTime;
  const loose = fight.looseTime / slipTime;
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

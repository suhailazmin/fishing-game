import { CONFIG } from '../config';
import { fullTime } from '../game/landing';
import type { Boost, Phase, Trip, TripMark } from '../game/types';
import type { World } from '../game/world';
import { currentLanguage, say } from '../language';
import type { Brush } from './brush';
import { drawFish, fishReach } from './fishArt';
import { drawCoins, drawTrophy } from './hud';
import { computeTrip, type Box, type Layout } from './layout';
import { COLORS, RARITY_COLORS } from './theme';
import { TIME_NAMES } from './weather';

const number = (value: number) => value.toLocaleString('en');
const nameOf = (id: string) => say(CONFIG.trips.boosts.find((boost) => boost.id === id)?.name ?? '');

/** A date like 2026-12-31 as 31 Dec, or 31 Dis in Malay. */
export const shortDate = (date: string): string =>
  new Date(`${date}T12:00:00`).toLocaleDateString(currentLanguage() === 'ms' ? 'ms-MY' : 'en-GB', { day: 'numeric', month: 'short' });

/** Casts left and points, and the boosts below, where the bait and the fish in a row are at other times. */
export function drawTripSign(brush: Brush, trip: Trip, { width, unit }: Layout): void {
  const sign = (text: string, y: number, size: number) => {
    const textWidth = Math.min(brush.measure(text, size * unit, 700), width - 100 * unit);
    brush.rounded(10 * unit, (y - 14) * unit, textWidth + 24 * unit, 28 * unit, 14 * unit, COLORS.glass);
    brush.text(text, 22 * unit + textWidth / 2, y * unit, size * unit, COLORS.textLight, 700, textWidth);
  };
  sign(say('{count} casts left · {points} points', { count: trip.casts - trip.used, points: number(trip.points) }), 150, 13.5);
  if (trip.boosts.length > 0) sign(trip.boosts.map(nameOf).join(' · '), 182, 12.5);
}

/** The points of a catch, below its card. They wait until the card is complete. */
export function drawTripPoints(brush: Brush, phase: Extract<Phase, { kind: 'caught' }>, { width, height, unit }: Layout): void {
  if (phase.points === null || phase.elapsed < fullTime(phase.caught)) return;
  const text = say('+{points} points', { points: number(phase.points) });
  const w = brush.measure(text, 17 * unit, 800) + 32 * unit;
  const y = height / 2 + 125 * unit;
  brush.rounded(width / 2 - w / 2 - 2 * unit, y - 17 * unit, w + 4 * unit, 34 * unit, 17 * unit, COLORS.star);
  brush.rounded(width / 2 - w / 2, y - 15 * unit, w, 30 * unit, 15 * unit);
  brush.text(text, width / 2, y, 17 * unit, COLORS.text, 800);
}

function drawButton(brush: Brush, box: Box, text: string, color: string, textColor: string, unit: number): void {
  brush.rounded(box.x, box.y + 3 * unit, box.width, box.height, box.height / 2, COLORS.glass);
  brush.rounded(box.x, box.y, box.width, box.height, box.height / 2, color);
  brush.text(text, box.x + box.width / 2, box.y + box.height / 2, 16 * unit, textColor, 700, box.width * 0.88);
}

/** Ends the trip early. After the first press it asks once more. A Daily Trip can go on later, so it does not ask. */
export function drawEndTrip(brush: Brush, trip: Trip, layout: Layout): void {
  const isAsking = trip.askedToEnd > 0;
  drawButton(brush, computeTrip(layout).end, trip.daily ? 'Go on later' : isAsking ? 'Press again to end' : 'End trip', isAsking ? COLORS.alert : COLORS.panel, isAsking ? COLORS.textLight : COLORS.text, layout.unit);
}

function drawBoostCard(brush: Brush, { name, good, bad }: Boost, index: number, box: Box, unit: number): void {
  const x = box.x + box.width / 2;
  const room = box.width - 24 * unit;
  const middle = box.y + box.height / 2;
  brush.rounded(box.x - 3 * unit, box.y - 3 * unit, box.width + 6 * unit, box.height + 6 * unit, 17 * unit, COLORS.star);
  brush.rounded(box.x, box.y, box.width, box.height, 14 * unit);
  brush.text(name, x, middle - 25 * unit, 20 * unit, COLORS.text, 800, room - 30 * unit);
  brush.text(good, x, middle + 3 * unit, 14.5 * unit, COLORS.praise, 700, room);
  brush.text(bad, x, middle + 26 * unit, 14.5 * unit, COLORS.shellText, 700, room);
  // The key that picks it.
  brush.text(String(index + 1), box.x + 15 * unit, box.y + 15 * unit, 12 * unit, COLORS.timeOff, 700);
}

export function drawBoosts(brush: Brush, trip: Trip, { options }: Extract<Phase, { kind: 'boost' }>, layout: Layout): void {
  const { width, unit } = layout;
  const { title, boosts } = computeTrip(layout);
  brush.text('Pick a boost', width / 2, title, 26 * unit, COLORS.textLight, 800);
  const line = (text: string, y: number) => brush.text(text, width / 2, title + y * unit, 15 * unit, COLORS.textLight, 600, width - 28 * unit);
  if (trip.used === 0) line(say('For all {count} casts', { count: trip.casts }), 30);
  else {
    line(say('{count} casts left · {points} points', { count: trip.casts - trip.used, points: number(trip.points) }), 28);
    line(say('You have: {boosts}', { boosts: trip.boosts.map(nameOf).join(' · ') }), 48);
  }
  options.forEach((boost, i) => drawBoostCard(brush, boost, i, boosts[i]!, unit));
}

/** What became of each cast: a dot in the colour of the rarity, a cup, or an empty ring. */
function drawMarks(brush: Brush, marks: TripMark[], x: number, y: number, unit: number): void {
  marks.forEach((mark, i) => {
    const at = x + (i - (marks.length - 1) / 2) * 21 * unit;
    if (mark === 'trophy') drawTrophy(brush, at, y, 17 * unit);
    else if (mark === 'lost') {
      brush.circle(at, y, 7 * unit, COLORS.starEmpty);
      brush.circle(at, y, 4.6 * unit, COLORS.panel);
    } else brush.circle(at, y, 7 * unit, RARITY_COLORS[mark]);
  });
}

/** Today's Daily Trip, before it starts. */
export function drawDailyStart(brush: Brush, trip: Trip, world: World, isOpen: boolean, layout: Layout): void {
  const { unit } = layout;
  const { card, again, done } = computeTrip(layout);
  const x = card.x + card.width / 2;
  const line = (text: string, y: number, size: number, color = COLORS.text, weight = 600) =>
    brush.text(text, x, card.y + y * unit, size * unit, color, weight, card.width - 28 * unit);
  brush.rounded(card.x - 4 * unit, card.y - 4 * unit, card.width + 8 * unit, card.height + 8 * unit, 20 * unit, COLORS.star);
  brush.rounded(card.x, card.y, card.width, card.height, 16 * unit);
  line(say('Daily Trip, {date}', { date: shortDate(trip.daily ?? '') }), 24, 17, COLORS.timeOff, 700);
  line(CONFIG.places.find(({ id }) => id === trip.place)?.name ?? '', 53, 27, COLORS.text, 800);
  line(world.times.map((time) => say(TIME_NAMES[time])).join(' · '), 80, 15, COLORS.praise, 700);
  line('One try, the same for every player', 108, 14.5);
  const { rod, reel, line: fishingLine } = CONFIG.trips.daily;
  const names = [[CONFIG.rods, rod], [CONFIG.reels, reel], [CONFIG.lines, fishingLine]] as const;
  line('You borrow:', 131, 13, COLORS.timeOff);
  line(names.map(([goods, id]) => say(goods.find((item) => item.id === id)?.name ?? '')).join(' · '), 149, 13.5);
  const left = say('{count} casts left · {points} points', { count: trip.casts - trip.used, points: number(trip.points) });
  if (trip.used > 0) line(left, 177, 14, COLORS.praise, 700);
  else line(isOpen ? 'Your fish count as always' : 'Not open yet, so fish only give points', 177, 14, isOpen ? COLORS.praise : COLORS.shellText, 700);
  drawButton(brush, done, 'Back', COLORS.buttonOff, COLORS.text, unit);
  drawButton(brush, again, trip.used > 0 ? 'Go on' : 'Start', COLORS.button, COLORS.textLight, unit);
}

/** The score at the end of a trip. `reward` is in coins, for the Daily Trip. */
export function drawTripEnd(brush: Brush, trip: Trip, reward: number, layout: Layout, time: number): void {
  const { unit } = layout;
  const { card, again, done } = computeTrip(layout);
  const x = card.x + card.width / 2;
  const room = card.width - 28 * unit;
  const isBest = trip.points > trip.before;
  const line = (text: string, y: number, size: number, color = COLORS.text, weight = 700) =>
    brush.text(text, x, card.y + y * unit, size * unit, color, weight, room);
  brush.rounded(card.x - 4 * unit, card.y - 4 * unit, card.width + 8 * unit, card.height + 8 * unit, 20 * unit, isBest ? COLORS.trophy : COLORS.star);
  brush.rounded(card.x, card.y, card.width, card.height, 16 * unit);
  line(trip.daily ? say('Daily Trip, {date}', { date: shortDate(trip.daily) }) : 'Trip finished', 24, 17, COLORS.timeOff);
  line(say('{points} points', { points: number(trip.points) }), 54, 30, COLORS.text, 800);
  line(isBest ? 'New best score!' : say(trip.daily ? 'Best Daily Trip: {points}' : 'Best here: {points}', { points: number(trip.before) }), 82, 15, isBest ? COLORS.praise : COLORS.text);

  const water = { x: card.x + 14 * unit, y: card.y + 98 * unit, width: room, height: 70 * unit };
  brush.rounded(water.x, water.y, water.width, water.height, 10 * unit, COLORS.slotWater);
  const { bestFish } = trip;
  if (bestFish) {
    const length = Math.min(100, 30 / fishReach(bestFish.id)) * unit;
    drawFish(brush, bestFish.id, { x: water.x + 64 * unit, y: water.y + water.height / 2, length, swish: Math.sin(time * 4) });
    const textX = water.x + 120 * unit + (water.width - 126 * unit) / 2;
    const textRoom = water.width - 130 * unit;
    brush.text('Best fish', textX, water.y + 15 * unit, 12.5 * unit, COLORS.timeOff, 700, textRoom);
    brush.text(CONFIG.fish.find(({ id }) => id === bestFish.id)?.name ?? '', textX, water.y + 35 * unit, 17 * unit, COLORS.text, 800, textRoom);
    brush.text(say('{points} points', { points: number(bestFish.points) }), textX, water.y + 55 * unit, 13 * unit, COLORS.text, 600, textRoom);
  } else brush.text('No fish this time', x, water.y + water.height / 2, 16 * unit, COLORS.text, 600, room);
  if (trip.daily) drawMarks(brush, trip.marks, x, card.y + 184 * unit, unit);
  else line(trip.boosts.map(nameOf).join(' · '), 185, 13, COLORS.timeOff, 600);
  drawButton(brush, done, 'Done', COLORS.buttonOff, COLORS.text, unit);
  drawButton(brush, again, trip.daily ? 'Share' : 'Try again', COLORS.button, COLORS.textLight, unit);
  if (!trip.daily) return;
  const below = card.y + card.height;
  drawCoins(brush, `+${reward}`, x, below + 21 * unit, 16 * unit, COLORS.textLight);
  brush.text('A new trip comes tomorrow', x, below + 42 * unit, 14 * unit, COLORS.textLight, 600);
}

import { CONFIG } from '../config';
import { fullTime } from '../game/landing';
import type { Boost, Phase, Trip } from '../game/types';
import { say } from '../language';
import type { Brush } from './brush';
import { drawFish, fishReach } from './fishArt';
import { computeTrip, type Box, type Layout } from './layout';
import { COLORS } from './theme';

const number = (value: number) => value.toLocaleString('en');
const nameOf = (id: string) => say(CONFIG.trips.boosts.find((boost) => boost.id === id)?.name ?? '');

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

/** Ends the trip early. After the first press it asks once more. */
export function drawEndTrip(brush: Brush, trip: Trip, layout: Layout): void {
  const isAsking = trip.askedToEnd > 0;
  drawButton(brush, computeTrip(layout).end, isAsking ? 'Press again to end' : 'End trip', isAsking ? COLORS.alert : COLORS.panel, isAsking ? COLORS.textLight : COLORS.text, layout.unit);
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

/** The score at the end of a trip. */
export function drawTripEnd(brush: Brush, trip: Trip, layout: Layout, time: number): void {
  const { unit } = layout;
  const { card, again, done } = computeTrip(layout);
  const x = card.x + card.width / 2;
  const room = card.width - 28 * unit;
  const isBest = trip.points > trip.before;
  const line = (text: string, y: number, size: number, color = COLORS.text, weight = 700) =>
    brush.text(text, x, card.y + y * unit, size * unit, color, weight, room);
  brush.rounded(card.x - 4 * unit, card.y - 4 * unit, card.width + 8 * unit, card.height + 8 * unit, 20 * unit, isBest ? COLORS.trophy : COLORS.star);
  brush.rounded(card.x, card.y, card.width, card.height, 16 * unit);
  line('Trip finished', 24, 17, COLORS.timeOff);
  line(say('{points} points', { points: number(trip.points) }), 54, 30, COLORS.text, 800);
  line(isBest ? 'New best score!' : say('Best here: {points}', { points: number(trip.before) }), 82, 15, isBest ? COLORS.praise : COLORS.text);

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
  line(trip.boosts.map(nameOf).join(' · '), 185, 13, COLORS.timeOff, 600);
  drawButton(brush, done, 'Done', COLORS.buttonOff, COLORS.text, unit);
  drawButton(brush, again, 'Try again', COLORS.button, COLORS.textLight, unit);
}

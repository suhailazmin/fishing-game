import type { World } from '../game/world';
import type { BiteTime, PlaceId } from '../game/types';
import type { Brush } from './brush';
import { css, type Daylight } from './daylight';
import type { Layout } from './layout';
import { scatter } from './scene';
import { COLORS } from './theme';

const TIME_NAMES: Record<BiteTime, string> = {
  evening: 'Evening',
  night: 'Night',
  dawn: 'Dawn',
  day: 'Day',
  rain: 'Rain',
};

/** Rain falls as snow in Frost Bay, so it gets another name there. */
export const timeName = (time: BiteTime, place: PlaceId): string =>
  time === 'rain' && place === 'ice' ? 'Snow' : TIME_NAMES[time];

/** Falling rain and the marks it makes on the water. Frost Bay gets more snow instead. */
export function drawRain(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { rain, place } = light;
  if (rain <= 0) return;
  const { width, height, unit, waterY } = layout;
  const { ctx } = brush;
  // Everything gets a little darker under the clouds.
  brush.rect(0, 0, width, height, css([38, 58, 82], rain * (0.2 - light.night * 0.08)));
  if (place === 'ice') return;

  const count = Math.min(190, Math.round(width / (4.5 * unit)));
  ctx.lineCap = 'round';
  ctx.strokeStyle = css([215, 232, 245], 0.5 * rain);
  ctx.lineWidth = 1.1 * unit;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const fall = (scatter(i + 900) + time * (1.3 + scatter(i + 910) * 0.6)) % 1;
    const long = (11 + scatter(i + 920) * 10) * unit;
    const y = fall * (waterY + long) - long;
    const x = scatter(i + 930) * (width + 70 * unit) - y * 0.16;
    ctx.moveTo(x, y);
    ctx.lineTo(x - long * 0.16, Math.min(waterY, y + long));
  }
  ctx.stroke();

  // Small splashes along the waterline.
  ctx.beginPath();
  for (let i = 0; i < count / 3; i++) {
    const beat = time * 2.4 + scatter(i + 940) * 9;
    const age = beat % 1;
    const x = scatter(i * 7 + Math.floor(beat)) * width;
    const reach = (2 + age * 4) * unit;
    const up = Math.sin(age * Math.PI) * 5 * unit;
    ctx.moveTo(x - reach, waterY - up);
    ctx.lineTo(x - reach * 0.5, waterY);
    ctx.moveTo(x + reach, waterY - up);
    ctx.lineTo(x + reach * 0.5, waterY);
  }
  ctx.stroke();
}

/** A small sign with the time of day and the weather, below the coins. */
export function drawWorldSign(brush: Brush, world: World, place: PlaceId, { unit }: Layout): void {
  const { part, weather } = world;
  const label = weather === 'rain' ? `${timeName(part, place)}, ${timeName('rain', place).toLowerCase()}` : timeName(part, place);
  const size = 13 * unit;
  const textWidth = brush.measure(label, size, 600);
  const x = 10 * unit;
  const y = 118 * unit;
  brush.rounded(x, y - 14 * unit, textWidth + 42 * unit, 28 * unit, 14 * unit, COLORS.glass);
  drawSkyIcon(brush, world, place, x + 17 * unit, y, unit);
  brush.text(label, x + 30 * unit + textWidth / 2, y, size, COLORS.textLight, 600);
}

function drawSkyIcon(brush: Brush, { part, weather }: World, place: PlaceId, x: number, y: number, unit: number): void {
  if (weather === 'rain') {
    for (const [dx, r] of [[-4, 3.6], [0.5, 5], [5, 3.4]] as const) brush.circle(x + dx * unit, y - 2 * unit, r * unit, '#dfe9ee');
    for (const dx of [-4, 0.5, 5]) {
      if (place === 'ice') brush.circle(x + dx * unit, y + 6 * unit, 1.3 * unit, COLORS.foam);
      else brush.line({ x: x + dx * unit, y: y + 4 * unit }, { x: x + (dx - 1) * unit, y: y + 8 * unit }, 1.5 * unit, '#8fc6ea');
    }
    return;
  }
  if (part === 'night') {
    const { ctx } = brush;
    ctx.fillStyle = '#f4efd8';
    ctx.beginPath();
    ctx.arc(x, y, 7 * unit, -Math.PI / 2, Math.PI / 2);
    ctx.quadraticCurveTo(x + 5 * unit, y, x, y - 7 * unit);
    ctx.fill();
    return;
  }
  const color = part === 'day' ? '#ffe08a' : '#ffb27a';
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const at = (reach: number) => ({ x: x + Math.cos(angle) * reach * unit, y: y + Math.sin(angle) * reach * unit });
    brush.line(at(6.5), at(8.5), 1.4 * unit, color);
  }
  brush.circle(x, y, 4.8 * unit, color);
}

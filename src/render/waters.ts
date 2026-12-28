import { CONFIG } from '../config';
import type { Fight, Phase, PlaceId, Spot } from '../game/types';
import { isEvent, tideSpot } from '../game/waters';
import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import type { Layout, Point } from './layout';
import { scatter } from './scene';
import { COLORS } from './theme';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const GOLD: Rgb = [255, 214, 96];
/** Half the width of the opening in the kelong's floor, in size units. */
export const OPENING = 30;

/** Where the line goes into the water. On the kelong that is always the opening in the floor. */
export const landingX = ({ castNearX, castFarX }: Layout, place: PlaceId, distance: number): number =>
  lerp(castNearX, castFarX, place === 'ice' ? 0.3 : distance);

/** How far below the surface the hook hangs. On the kelong the player chooses it. */
export function hookDepth({ height, waterY, unit }: Layout, place: PlaceId, distance: number): number {
  const depth = height - waterY;
  if (place !== 'ice') return Math.min(58 * unit, depth * 0.3);
  return lerp(26 * unit, Math.max(56 * unit, depth - 112 * unit), distance);
}

/** The spot to aim for, and the reef's deep water. `at` is where the spot has drifted to. */
export function drawWaters(brush: Brush, place: PlaceId, spot: Spot | null, at: number, layout: Layout, light: Daylight, time: number): void {
  const { width, height, unit, waterY } = layout;
  const { ctx } = brush;
  if (place === 'reef') {
    const left = landingX(layout, place, CONFIG.waters.deepFrom);
    const shade = ctx.createLinearGradient(left - 30 * unit, 0, left + 30 * unit, 0);
    shade.addColorStop(0, css(light.waterDeep, 0));
    shade.addColorStop(1, css(mix(light.waterDeep, [4, 26, 60], 0.5), 0.5));
    ctx.fillStyle = shade;
    ctx.fillRect(left - 30 * unit, waterY + 4 * unit, width, height - waterY);
  }
  if (place === 'mangrove') drawFeeding(brush, landingX(layout, place, tideSpot(light.tide)), layout, light, time);
  if (!spot || isEvent(spot)) return;

  const x = landingX(layout, place, at);
  const reach = place === 'ice' ? 26 * unit : (layout.castFarX - layout.castNearX) * CONFIG.waters.spot.reach;
  if (spot.kind === 'golden') {
    const y = place === 'ice' ? waterY + hookDepth(layout, place, at) : waterY + 6 * unit;
    brush.glow(x, y, Math.max(reach * 2, 44 * unit), GOLD, 0.55 + Math.sin(time * 3) * 0.12);
    for (let i = 0; i < 9; i++) {
      const rise = (scatter(i + 300) + time * 0.35) % 1;
      const size = Math.sin(rise * Math.PI) * 2.4 * unit;
      brush.circle(x + (scatter(i + 310) - 0.5) * reach * 2, y + (18 - rise * 40) * unit, size, css(GOLD));
    }
    return;
  }
  const leaf = mix([84, 148, 78], light.waterDeep, light.night * 0.35);
  for (let i = 0; i < 5; i++) {
    const side = (i - 2) / 2;
    const leafX = x + side * reach * 0.85;
    const y = waterY + Math.sin(time * 1.3 + i) * 1.2 * unit;
    const size = (9 + scatter(i + 320) * 4) * unit;
    brush.curve({ x: leafX, y }, { x: leafX + 6 * unit, y: y + 24 * unit }, { x: x + side * 6 * unit, y: y + 48 * unit }, 1.4 * unit, css(leaf, 0.6));
    brush.ellipse(leafX, y + 1.5 * unit, size, 3.4 * unit, css(mix(leaf, light.waterDeep, 0.35)));
    brush.ellipse(leafX, y, size, 2.8 * unit, css(leaf));
    if (i % 2 === 0) continue;
    for (const [dx, tilt] of [[-3, 3], [3, 3], [0, 5]] as const) {
      brush.ellipse(leafX + dx * unit, y - tilt * unit, 2.4 * unit, 4 * unit, dx ? '#f2a9bf' : '#fbd9e2');
    }
  }
}

/** Rings and bubbles where the fish of the swamp feed at this tide. */
function drawFeeding(brush: Brush, x: number, { castNearX, castFarX, unit, waterY }: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const reach = (castFarX - castNearX) * CONFIG.waters.tide.reach;
  ctx.strokeStyle = css(light.light);
  ctx.lineWidth = 1.2 * unit;
  for (let i = 0; i < 4; i++) {
    const age = (time * 0.45 + i / 4) % 1;
    const turn = Math.floor(time * 0.45 + i / 4);
    const at = x + (scatter(turn * 4 + i + 340) - 0.5) * 2 * reach;
    ctx.globalAlpha = (1 - age) * 0.75;
    ctx.beginPath();
    ctx.ellipse(at, waterY + 2 * unit, (3 + age * 15) * unit, (1 + age * 2.6) * unit, 0, 0, Math.PI * 2);
    ctx.stroke();
    brush.circle(at, waterY + (26 - age * 22) * unit, 1.8 * unit, css(light.light, 0.6));
  }
  ctx.globalAlpha = 1;
}

/** Streaks in the water that show which way the current runs. */
export function drawCurrent(brush: Brush, { current }: Fight, layout: Layout, time: number): void {
  const strength = Math.abs(current);
  if (strength < 0.05) return;
  const { width, height, unit, waterY } = layout;
  const dir = Math.sign(current);
  const { ctx } = brush;
  ctx.globalAlpha = strength * 0.55;
  for (let i = 0; i < 14; i++) {
    const long = (26 + scatter(i + 400) * 34) * unit;
    const span = width + long * 2;
    const travelled = (scatter(i + 410) * span + time * (110 + scatter(i + 420) * 70) * unit) % span;
    const x = (dir > 0 ? travelled : span - travelled) - long;
    const y = waterY + 14 * unit + scatter(i + 430) * Math.max(20 * unit, height - waterY - 110 * unit);
    const via: Point = { x: x - (dir * long) / 2, y: y - 4 * unit };
    brush.curve({ x: x - dir * long, y }, via, { x, y }, 2 * unit, COLORS.foam);
  }
  ctx.globalAlpha = 1;
}

/** Monsoon rain in heavy gusts. It hides the fish and the scenery, but not the messages. */
export function drawMonsoon(brush: Brush, { width, height, unit, waterY }: Layout, rain: number, time: number): void {
  if (rain <= 0) return;
  const gust = 0.5 + 0.5 * Math.sin(time * 0.8);
  brush.rect(0, 0, width, height, css([150, 170, 184], rain * (0.3 + gust * 0.22)));
  const { ctx } = brush;
  ctx.lineCap = 'round';
  // Near drops are longer, brighter and faster than far ones.
  for (const [row, count, speed, long, thick] of [[0, 110, 1.7, 26, 1.1], [1, 45, 2.3, 44, 1.9]] as const) {
    ctx.strokeStyle = css([226, 238, 246], rain * (0.34 + row * 0.14 + gust * 0.12));
    ctx.lineWidth = thick * unit;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const index = i + row * 200;
      const fall = (scatter(index + 520) + time * speed * (0.85 + scatter(index + 510) * 0.3)) % 1;
      const y = fall * (waterY + long * unit) - long * unit;
      const x = scatter(index + 500) * (width + waterY * 0.4) - y * 0.36;
      ctx.moveTo(x, y);
      ctx.lineTo(x - long * 0.36 * unit, Math.min(waterY, y + long * unit));
    }
    ctx.stroke();
  }
}

/** What makes this place different, said while the player aims. */
export function aimTip(phase: Readonly<Phase>, place: PlaceId, spot: Spot | null, tide: number): string | null {
  if (phase.kind !== 'charging') return null;
  if (spot?.kind === 'golden') return 'Aim for the golden water!';
  if (place === 'lake') return 'Aim for the lily pads';
  if (place === 'mangrove') {
    if (tide > 0.7) return 'High tide! Fish are far, in the roots';
    return tide < 0.3 ? 'Low tide! Fish are near, in the channel' : 'Stop inside the green box';
  }
  return place === 'reef' ? 'Heavy fish live in the deep, far out' : 'Hold longer to go deeper';
}

/** Which way the current runs, or null when the water is calm. */
export function currentTip(phase: Readonly<Phase>): { text: string; helps: boolean } | null {
  if (phase.kind !== 'reeling' || Math.abs(phase.fight.current) < 0.3) return null;
  return phase.fight.current < 0
    ? { text: '← Current helps! Reel in', helps: true }
    : { text: 'Strong current! Go easy →', helps: false };
}

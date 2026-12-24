import { CONFIG } from '../config';
import type { Fight, Phase, PlaceId, Spot } from '../game/types';
import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import type { Layout, Point } from './layout';
import { scatter } from './scene';
import { COLORS } from './theme';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const ICE: Rgb = [226, 241, 248];
const GOLD: Rgb = [255, 214, 96];
/** Half the width of the hole in the ice, in size units. */
const HOLE = 30;

/** Where the line goes into the water. In Frost Bay that is always the hole. */
export const landingX = ({ castNearX, castFarX }: Layout, place: PlaceId, distance: number): number =>
  lerp(castNearX, castFarX, place === 'ice' ? 0.3 : distance);

/** How far below the surface the hook hangs. In Frost Bay the player chooses it. */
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
  if (place === 'ice') drawIceSheet(brush, layout, light);
  if (!spot) return;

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

/** Solid ice over the bay, with one hole to fish through. */
function drawIceSheet(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit, waterY } = layout;
  const hole = landingX(layout, 'ice', 0);
  const top = css(mix(ICE, light.waterDeep, light.night * 0.25));
  const side = css(mix([150, 200, 222], light.waterDeep, light.night * 0.3), 0.92);
  for (const [from, to] of [[-10 * unit, hole - HOLE * unit], [hole + HOLE * unit, width + 10 * unit]] as const) {
    brush.rounded(from, waterY - 5 * unit, to - from, 17 * unit, 5 * unit, side);
    brush.rounded(from, waterY - 6 * unit, to - from, 7 * unit, 3.5 * unit, top);
  }
  // Snow scraped to both sides of the hole.
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      brush.ellipse(hole + dir * (HOLE + 5 + i * 8) * unit, waterY - 5 * unit, (9 - i * 1.5) * unit, (6 - i * 1.4) * unit, top);
    }
  }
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

/** Blowing snow. It hides the fish and the scenery, but not the messages. */
export function drawSnowstorm(brush: Brush, { width, height, unit }: Layout, rain: number, time: number): void {
  if (rain <= 0) return;
  const gust = 0.5 + 0.5 * Math.sin(time * 0.8);
  brush.rect(0, 0, width, height, css([225, 236, 243], rain * (0.34 + gust * 0.24)));
  const { ctx } = brush;
  ctx.strokeStyle = css([255, 255, 255], rain * 0.7);
  ctx.lineWidth = 2 * unit;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 60; i++) {
    const x = width - ((scatter(i + 500) + time * (0.5 + scatter(i + 510) * 0.4)) % 1) * (width + 40 * unit);
    const y = ((scatter(i + 520) + time * 0.16) % 1) * height;
    ctx.moveTo(x, y);
    ctx.lineTo(x + 11 * unit, y - 4 * unit);
  }
  ctx.stroke();
}

/** What makes this place different, said while the player aims. */
export function aimTip(phase: Readonly<Phase>, place: PlaceId, spot: Spot | null): string | null {
  if (phase.kind !== 'charging') return null;
  if (spot?.kind === 'golden') return 'Aim for the golden water!';
  if (place === 'lake') return 'Aim for the lily pads';
  return place === 'reef' ? 'Heavy fish live in the deep, far out' : 'Hold longer to go deeper';
}

/** Which way the current runs, or null when the water is calm. */
export function currentTip(phase: Readonly<Phase>): { text: string; helps: boolean } | null {
  if (phase.kind !== 'reeling' || Math.abs(phase.fight.current) < 0.3) return null;
  return phase.fight.current < 0
    ? { text: '← Current helps! Reel in', helps: true }
    : { text: 'Strong current! Go easy →', helps: false };
}

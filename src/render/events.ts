import { CONFIG } from '../config';
import type { EventKind, Phase, PlaceId, Spot } from '../game/types';
import { isEvent } from '../game/waters';
import { say } from '../language';
import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import { drawFish, fishReach } from './fishArt';
import { drawCoin, drawCoins } from './hud';
import type { Layout, Point } from './layout';
import { scatter } from './scene';
import { COLORS } from './theme';
import { hookDepth, landingX } from './waters';

const SHADOW: Rgb = [6, 20, 32];
const GOLD: Rgb = [255, 214, 96];

/** Words that pop up when an event starts, and when a cast lands on it. */
export const EVENT_WORDS: Record<EventKind, { start: string; hit: string }> = {
  school: { start: 'School of fish!', hit: 'In the school!' },
  box: { start: 'A coin box!', hit: 'Got the box!' },
  giant: { start: 'Giant shadow!', hit: 'Right on top of it!' },
};

/** What is in the water now and how long it stays, said between casts. */
export function eventTip(phase: Readonly<Phase>, spot: Spot | null): string | null {
  if ((phase.kind !== 'idle' && phase.kind !== 'charging') || !isEvent(spot)) return null;
  const name = { school: say('School of {fish}', { fish: spot.fish?.name ?? '' }), box: say('Coin box'), giant: say('Giant shadow') }[spot.kind];
  return `${name}: ${spot.casts === 1 ? say('last cast') : say('{count} casts left', { count: spot.casts })}`;
}

/** Draws the event at the cast distance `at`. `arrived` goes from 0 to 1 as it comes in. */
export function drawEvent(brush: Brush, place: PlaceId, spot: Spot & { kind: EventKind }, at: number, arrived: number, layout: Layout, light: Daylight, time: number): void {
  const { width, height, unit, waterY } = layout;
  const x = landingX(layout, place, at);
  const hook = waterY + hookDepth(layout, place, at);
  const ease = 1 - (1 - arrived) ** 3;
  if (spot.kind === 'box') {
    // It floats, but under the kelong it hangs in the water at the depth to aim for.
    const y = place === 'ice' ? hook + Math.sin(time * 1.4) * 3 * unit : waterY - 3 * unit + Math.sin(time * 1.6) * 2 * unit;
    brush.glow(x, y, 46 * unit, GOLD, 0.45 * ease);
    drawBox(brush, x, y + (1 - ease) * 60 * unit, 34 * unit, Math.sin(time * 1.2) * 0.08, 0);
    drawGlints(brush, x, y, unit, time);
    return;
  }
  if (!spot.fish) return;
  const { id } = spot.fish;
  brush.ctx.save();
  brush.ctx.beginPath();
  brush.ctx.rect(0, waterY, width, height - waterY);
  brush.ctx.clip();
  if (spot.kind === 'school') {
    // They circle around the place to aim for. Far ones first, so near ones pass in front.
    const fish = Array.from({ length: 13 }, (_, i) => {
      const angle = (i / 13) * Math.PI * 2 + scatter(i + 700) + time * 0.9;
      return { i, angle, near: Math.sin(angle) };
    }).sort((a, b) => a.near - b.near);
    const ring = (30 + (1 - ease) * 260) * unit;
    for (const { i, angle, near } of fish) {
      const far = ring * (0.75 + scatter(i + 710) * 0.5);
      drawFish(brush, id, {
        x: x + Math.cos(angle) * far,
        y: hook + near * 15 * unit + (scatter(i + 720) - 0.5) * 30 * unit,
        length: (25 + near * 4) * unit,
        silhouette: css(mix(light.waterMiddle, light.waterDeep, 0.5)),
        reveal: 0.72 + near * 0.18 - light.night * 0.15,
        swish: Math.sin(time * 11 + i * 2),
        heading: near > 0 ? Math.PI : 0,
      });
    }
  } else {
    // A huge dark shape that swims up and down below the place to aim for, always with its middle near it.
    const turn = time * 0.35;
    const goesLeft = Math.cos(turn) < 0;
    // Tall fish are smaller where the water is not deep, so they stay under the surface.
    const length = Math.min(210 * unit, width * 0.5, ((height - waterY) * 0.27) / fishReach(id));
    const y = Math.min(hook + 34 * unit, height - 105 * unit);
    const from = goesLeft ? width + length : -length;
    drawFish(brush, id, {
      x: from + (x + Math.sin(turn) * 26 * unit - from) * ease,
      y: y + Math.sin(time * 0.8) * 5 * unit,
      length,
      silhouette: css(mix(mix(light.waterMiddle, light.waterDeep, 0.75), SHADOW, 0.35)),
      // Just enough to see that it is alive.
      reveal: 0.14,
      swish: Math.sin(time * 1.8),
      heading: goesLeft ? Math.PI : 0,
    });
  }
  brush.ctx.restore();
  // Rings on the water show where to cast.
  const speed = spot.kind === 'giant' ? 0.3 : 0.7;
  const widest = place === 'ice' ? 26 : spot.kind === 'giant' ? 60 : 34;
  for (const shift of [0, 0.5]) brush.ripple({ x, y: waterY + 2 * unit }, (time * speed + shift) % 1, widest * unit, 1.8 * unit);
}

function drawGlints(brush: Brush, x: number, y: number, unit: number, time: number): void {
  for (let i = 0; i < 4; i++) {
    const size = Math.max(0, Math.sin(time * 2.4 + i * 1.7)) ** 3 * 5 * unit;
    const at = { x: x + (scatter(i + 740) - 0.5) * 44 * unit, y: y + (scatter(i + 750) - 0.6) * 34 * unit };
    if (size < 0.3) continue;
    brush.line({ x: at.x - size, y: at.y }, { x: at.x + size, y: at.y }, 1.3 * unit, COLORS.coinLight);
    brush.line({ x: at.x, y: at.y - size }, { x: at.x, y: at.y + size }, 1.3 * unit, COLORS.coinLight);
  }
}

/** A wooden chest about `size` wide, with its middle at `x`, `y`. `open` goes from 0 to 1. */
function drawBox(brush: Brush, x: number, y: number, size: number, tilt: number, open: number): void {
  const { ctx } = brush;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size / 100, size / 100);
  const lidTop = -44 - open * 30;
  if (open > 0) {
    // The inside of the lid, tipped back, and the coins in front of it.
    brush.rounded(-48, lidTop, 96, 40 + open * 14, 12, COLORS.woodDark);
    brush.rounded(-41, lidTop + 7, 82, 30 + open * 14, 8, '#5a4232');
    brush.glow(0, -14, 95, GOLD, 0.8 * open);
    for (const [cx, cy] of [[-30, -14], [30, -14], [-11, -20], [12, -20], [-22, -8], [22, -8], [0, -10]] as const) drawCoin(brush, cx, cy, 12);
  } else {
    brush.rounded(-50, -44, 100, 42, 16, COLORS.woodDark);
    brush.rounded(-46, -41, 92, 34, 13, COLORS.wood);
    brush.rounded(-42, -38, 84, 8, 4, COLORS.woodLight);
  }
  brush.rounded(-50, -8, 100, 48, 7, COLORS.woodDark);
  brush.rounded(-46, -5, 92, 41, 5, COLORS.wood);
  brush.rect(-46, 13, 92, 2.5, COLORS.woodDark);
  for (const band of [-34, 24]) {
    brush.rect(band, -8, 10, 48, COLORS.coinShade);
    brush.rect(band + 2, -8, 4, 48, COLORS.coin);
    if (open > 0) continue;
    brush.rect(band, -43, 10, 37, COLORS.coinShade);
    brush.rect(band + 2, -43, 4, 37, COLORS.coin);
  }
  brush.rounded(-10, -14, 20, 24, 5, COLORS.coinShade);
  brush.rounded(-8, -12, 16, 20, 4, COLORS.coin);
  brush.circle(0, -4, 3.4, COLORS.text);
  brush.rect(-1.4, -4, 2.8, 8, COLORS.text);
  ctx.restore();
}

/** The box on the line, below the bobber. */
export function drawPulledBox(brush: Brush, at: Point, unit: number, time: number): void {
  brush.glow(at.x, at.y, 46 * unit, GOLD, 0.45);
  drawBox(brush, at.x, at.y, 34 * unit, Math.sin(time * 9) * 0.12, 0);
}

/** The open box with what was inside. */
export function drawBoxCard(brush: Brush, coins: number, elapsed: number, { width, height, unit }: Layout): void {
  const { ctx } = brush;
  const grow = Math.min(1, (elapsed - CONFIG.events.boxPull) / 0.25);
  const scale = 1 - (1 - grow) ** 3 + Math.sin(grow * Math.PI) * 0.06;
  const w = 230 * unit;
  const h = 180 * unit;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  brush.glow(0, 0, 220 * unit, [255, 236, 180], 0.6);
  brush.rounded(-w / 2 - 4 * unit, -h / 2 - 4 * unit, w + 8 * unit, h + 8 * unit, 20 * unit, COLORS.trophy);
  brush.rounded(-w / 2, -h / 2, w, h, 16 * unit);
  drawBox(brush, 0, -15 * unit, 92 * unit, 0, Math.min(1, Math.max(0, (elapsed - CONFIG.events.boxPull - 0.1) / 0.25)));
  brush.text('Coin box', 0, 42 * unit, 22 * unit, COLORS.text, 800);
  drawCoins(brush, `+${coins}`, 0, 69 * unit, 22 * unit, COLORS.text);
  ctx.restore();
}

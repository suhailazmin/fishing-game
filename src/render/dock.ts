import type { PlaceId } from '../game/types';
import type { Brush } from './brush';
import { css, mix, type Daylight, type Rgb } from './daylight';
import { StillLayer } from './layer';
import type { Layout, Point } from './layout';
import { drawFish } from './fishArt';
import { WHITE_LAMP } from './jeti';
import { paintKelongFloor, paintKelongLegs } from './kelong';
import { drawFireflyTrees } from './mangrove';
import { scatter } from './scene';
import { COLORS } from './theme';

const LAMP: Rgb = [255, 205, 120];
const WET_WOOD: Rgb = [96, 88, 84];
const WET_CONCRETE: Rgb = [138, 142, 136];

function lampAt({ dockEnd, unit, waterY }: Layout, place: PlaceId): Point {
  // The jetty has tall street lamps.
  if (place === 'reef') return { x: Math.max(12 * unit, dockEnd - 92 * unit), y: waterY - 118 * unit };
  return { x: Math.max(16 * unit, dockEnd - 92 * unit), y: waterY - 72 * unit };
}

const still = new StillLayer();

export function drawDock(brush: Brush, layout: Layout, light: Daylight): void {
  const { unit, waterY, dockEnd, height } = layout;
  const top = Math.max(0, waterY - 125 * unit);
  // The floor of the kelong goes on past the angler.
  const width = light.place === 'ice' ? layout.width : dockEnd + 6 * unit;
  const area = { x: 0, y: top, width, height: height - top };
  still.draw(brush, layout, area, light.step, () => [(layer) => {
    if (light.place === 'ice') {
      paintKelongLegs(layer, layout, light);
      paintKelongFloor(layer, layout, light);
      drawGear(layer, layout, waterY - 14 * unit);
      paintLantern(layer, layout);
      return;
    }
    paintLegs(layer, layout, light);
    if (light.place === 'reef') paintJetty(layer, layout);
    else paintDeck(layer, layout);
  }]);
}

/** The dock's legs under water. */
function paintLegs(brush: Brush, layout: Layout, light: Daylight): void {
  const { unit, waterY, dockEnd, height } = layout;
  const material = light.place === 'reef' ? WET_CONCRETE : WET_WOOD;
  const deep = css(mix(material, light.waterDeep, 0.85));
  const near = css(mix(material, light.waterMiddle, 0.35));
  for (const x of [dockEnd * 0.28, dockEnd - 20 * unit]) {
    brush.fade(x, waterY - 8 * unit, 10 * unit, height - waterY, [[0, near], [1, deep]]);
    const legHeight = height - waterY - 8 * unit;
    brush.rect(x, waterY, 2.4 * unit, legHeight, css(light.waterDeep, 0.35));
    brush.rect(x + 7 * unit, waterY, 1.2 * unit, legHeight, css(light.light, 0.14));
    for (let i = 0; i * 17 * unit < legHeight - 20 * unit; i++) {
      const y = waterY + (6 + i * 17 + scatter(i + x) * 9) * unit;
      brush.line({ x: x + 4.5 * unit, y }, { x: x + 4.5 * unit, y: y + 7 * unit }, 0.8 * unit, css(light.waterDeep, 0.5));
      // Moss and barnacles.
      if (scatter(i * 3 + x) > 0.55) {
        const side = scatter(i + 70) > 0.5 ? 0.8 : 9;
        const moss = css(mix(light.weed, light.waterDeep, 0.45));
        brush.ellipse(x + side * unit, y, 1.6 * unit, (3 + scatter(i + 90) * 6) * unit, moss);
        brush.ellipse(x + side * unit, y + 5 * unit, 2.2 * unit, 2.6 * unit, moss);
      }
      if (i % 3 === 0) brush.circle(x + 6.5 * unit, y + 4 * unit, 1.1 * unit, css(mix([220, 215, 200], light.waterDeep, 0.45)));
    }
  }
}

function paintDeck(brush: Brush, layout: Layout): void {
  const { unit, waterY, dockEnd } = layout;
  const top = waterY - 14 * unit;
  for (const x of [dockEnd * 0.28, dockEnd - 20 * unit]) {
    brush.rect(x, top, 10 * unit, 14 * unit, COLORS.woodDark);
  }
  brush.rect(0, top + 5 * unit, dockEnd - 3 * unit, 6 * unit, COLORS.woodDark);
  brush.rounded(-10, top, dockEnd + 10, 7 * unit, 2 * unit, COLORS.wood);
  brush.rect(0, top, dockEnd - 2 * unit, 2 * unit, COLORS.woodLight);
  for (let x = dockEnd - 18 * unit; x > 0; x -= 18 * unit) {
    brush.rect(x, top, 1.4 * unit, 7 * unit, COLORS.woodDark);
    brush.circle(x + 4 * unit, top + 4 * unit, 0.8 * unit, COLORS.woodDark);
  }
  // Uneven planks and wood grain.
  for (let i = 0; i * 18 * unit < dockEnd; i++) {
    const left = Math.max(0, dockEnd - (18 * (i + 1) - 1.4) * unit);
    const right = dockEnd - 18 * i * unit - (i === 0 ? 3 * unit : 0);
    if (i % 3 === 1) brush.rect(left, top + 2 * unit, right - left, 5 * unit, 'rgba(60, 35, 20, 0.16)');
    for (let grain = 0; grain < 2; grain++) {
      const y = top + (3.2 + grain * 1.9) * unit;
      const from = left + (2 + scatter(i * 2 + grain) * 6) * unit;
      brush.line({ x: from, y }, { x: Math.min(right, from + 7 * unit), y }, 0.5 * unit, 'rgba(70, 42, 26, 0.5)');
    }
  }
  drawGear(brush, layout, top);
  // Rope around the end post.
  for (let i = 0; i < 3; i++) {
    brush.rounded(dockEnd - 21 * unit, top + (8 + i * 2.6) * unit, 12 * unit, 2 * unit, unit, COLORS.rope);
  }

  paintLantern(brush, layout);
}

/** An old lantern on a wooden post. */
function paintLantern(brush: Brush, layout: Layout): void {
  const { unit, waterY } = layout;
  const top = waterY - 14 * unit;
  const lamp = lampAt(layout, 'lake');
  brush.rounded(lamp.x - 2 * unit, lamp.y - 6 * unit, 4 * unit, top - lamp.y + 6 * unit, 2 * unit, COLORS.woodDark);
  brush.curve({ x: lamp.x, y: lamp.y - 4 * unit }, { x: lamp.x + 8 * unit, y: lamp.y - 9 * unit }, { x: lamp.x + 13 * unit, y: lamp.y }, 2.5 * unit, COLORS.woodDark);
  const box = { x: lamp.x + 8 * unit, y: lamp.y };
  brush.rounded(box.x - unit, box.y, 12 * unit, 3 * unit, unit, COLORS.metalDark);
  brush.rect(box.x, box.y + 3 * unit, 10 * unit, 11 * unit, COLORS.lampGlass);
  brush.rounded(box.x - unit, box.y + 14 * unit, 12 * unit, 3 * unit, unit, COLORS.metalDark);
  brush.rect(box.x + 4.6 * unit, box.y + 3 * unit, 0.8 * unit, 11 * unit, COLORS.metalDark);
  brush.ellipse(box.x + 5 * unit, box.y + 10 * unit, 1.8 * unit, 3 * unit, '#fff6d8');
  brush.line({ x: lamp.x - 0.8 * unit, y: lamp.y }, { x: lamp.x - 0.8 * unit, y: top - 3 * unit }, 0.7 * unit, COLORS.woodLight);
}

/** A concrete jetty with white railings and a street lamp. */
function paintJetty(brush: Brush, layout: Layout): void {
  const { unit, waterY, dockEnd } = layout;
  const top = waterY - 14 * unit;
  for (const x of [dockEnd * 0.28, dockEnd - 20 * unit]) {
    brush.rect(x, top, 10 * unit, 14 * unit, COLORS.concreteDark);
    brush.rect(x + 6 * unit, top, 4 * unit, 14 * unit, COLORS.concreteShade);
  }
  brush.rect(0, top + 5 * unit, dockEnd - 3 * unit, 5 * unit, COLORS.concreteDark);
  brush.rounded(-10, top, dockEnd + 10, 7.4 * unit, 1.2 * unit, COLORS.concrete);
  brush.rect(0, top, dockEnd - unit, 1.8 * unit, COLORS.concreteLight);
  // Joints between the slabs, stains and small chips.
  for (let i = 0; i * 46 * unit < dockEnd; i++) brush.rect(dockEnd - (46 * i + 34) * unit, top, 1.1 * unit, 7.4 * unit, COLORS.concreteDark);
  for (let i = 0; i * 13 * unit < dockEnd - 8 * unit; i++) {
    const x = dockEnd - (i * 13 + 6 + scatter(i + 900) * 9) * unit;
    if (i % 3 === 0) brush.rect(x, top + 2.6 * unit, (1 + scatter(i + 910)) * unit, 4.8 * unit, 'rgba(70, 66, 58, 0.2)');
    else brush.ellipse(x, top + (3.4 + scatter(i + 920) * 2.6) * unit, 1.2 * unit, 0.5 * unit, 'rgba(70, 66, 58, 0.3)');
  }

  // The railing stops before the end, where the angler stands.
  const railEnd = dockEnd - 34 * unit;
  for (let x = railEnd; x > -4 * unit; x -= 30 * unit) {
    brush.rect(x - 2.6 * unit, top - 2 * unit, 7.6 * unit, 2 * unit, COLORS.concreteShade);
    brush.rect(x, top - 27 * unit, 2.6 * unit, 26 * unit, COLORS.railing);
    brush.rect(x, top - 27 * unit, 0.8 * unit, 26 * unit, COLORS.railingShade);
  }
  brush.rounded(-10, top - 28.4 * unit, railEnd + 14 * unit, 2.8 * unit, 1.4 * unit, COLORS.railing);
  brush.rect(0, top - 26.4 * unit, railEnd + 2 * unit, 0.8 * unit, COLORS.railingShade);
  brush.rect(0, top - 15 * unit, railEnd + 2 * unit, 1.8 * unit, COLORS.railing);
  brush.rect(0, top - 13.6 * unit, railEnd + 2 * unit, 0.6 * unit, COLORS.railingShade);

  const lamp = lampAt(layout, 'reef');
  brush.rect(lamp.x - 3 * unit, top - 3 * unit, 7.4 * unit, 3 * unit, COLORS.concreteShade);
  brush.rect(lamp.x - 0.8 * unit, lamp.y, 3 * unit, top - lamp.y, COLORS.railing);
  brush.rect(lamp.x - 0.8 * unit, lamp.y, unit, top - lamp.y, COLORS.railingShade);
  brush.line({ x: lamp.x + 0.6 * unit, y: lamp.y + 1.2 * unit }, { x: lamp.x + 13 * unit, y: lamp.y - 1.6 * unit }, 2.2 * unit, COLORS.railing);
  brush.polygon(
    [[lamp.x + 9 * unit, lamp.y - 3 * unit], [lamp.x + 25 * unit, lamp.y - 6 * unit], [lamp.x + 25 * unit, lamp.y - 3.6 * unit], [lamp.x + 9 * unit, lamp.y + 0.4 * unit]],
    COLORS.metal,
  );
  brush.line({ x: lamp.x + 11.5 * unit, y: lamp.y }, { x: lamp.x + 23.5 * unit, y: lamp.y - 2.8 * unit }, 1.2 * unit, COLORS.lampWhite);

  drawGear(brush, layout, top);
  // An old tyre, so boats do not scrape the concrete.
  const { ctx } = brush;
  ctx.strokeStyle = COLORS.tyre;
  ctx.lineWidth = 3.6 * unit;
  ctx.beginPath();
  ctx.ellipse(dockEnd - 3 * unit, top + 9.5 * unit, 4 * unit, 5.4 * unit, 0, 0, Math.PI * 2);
  ctx.stroke();
  brush.line({ x: dockEnd - 3 * unit, y: top + unit }, { x: dockEnd - 3 * unit, y: top + 5 * unit }, 1.2 * unit, COLORS.rope);
}

/** A bucket with the day's catch and a tackle box, where there is room. */
function drawGear(brush: Brush, { dockEnd, unit }: Layout, top: number): void {
  const bucket = dockEnd - 122 * unit;
  if (bucket < 4 * unit) return;
  brush.ellipse(bucket + 10 * unit, top + unit, 14 * unit, 1.6 * unit, 'rgba(30, 20, 20, 0.3)');
  for (const [dx, tilt] of [[7, -1.2], [13, -1.9]] as const) {
    drawFish(brush, 'sardine', { x: bucket + dx * unit, y: top - 19 * unit, length: 21 * unit, heading: tilt + Math.PI });
  }
  brush.polygon(
    [[bucket, top - 18 * unit], [bucket + 20 * unit, top - 18 * unit], [bucket + 17 * unit, top + unit], [bucket + 3 * unit, top + unit]],
    COLORS.metal,
  );
  brush.polygon(
    [[bucket, top - 18 * unit], [bucket + 6 * unit, top - 18 * unit], [bucket + 7 * unit, top + unit], [bucket + 3 * unit, top + unit]],
    COLORS.metalDark,
  );
  brush.rect(bucket + 1.4 * unit, top - 11 * unit, 17.4 * unit, 1.4 * unit, COLORS.metalDark);
  brush.rounded(bucket - unit, top - 19.5 * unit, 22 * unit, 3 * unit, 1.5 * unit, COLORS.metal);

  const box = dockEnd - 160 * unit;
  if (box < 2 * unit) return;
  brush.rounded(box, top - 13 * unit, 27 * unit, 14 * unit, 2 * unit, COLORS.shirtShade);
  brush.rounded(box - unit, top - 15 * unit, 29 * unit, 6 * unit, 2 * unit, COLORS.shirt);
  brush.rounded(box + 11 * unit, top - 11 * unit, 5 * unit, 4 * unit, unit, COLORS.star);
  brush.curve({ x: box + 8 * unit, y: top - 15 * unit }, { x: box + 13.5 * unit, y: top - 23 * unit }, { x: box + 19 * unit, y: top - 15 * unit }, 1.8 * unit, COLORS.metalDark);
}

/** Lamp light and fireflies, drawn after the evening tint so they stay bright. */
export function drawNightLights(brush: Brush, layout: Layout, light: Daylight, time: number): void {
  const { ctx } = brush;
  const { unit, waterY, width } = layout;
  const lamp = lampAt(layout, light.place);
  if (light.place === 'reef') {
    brush.glow(lamp.x + 17 * unit, lamp.y, 130 * unit, WHITE_LAMP, light.night * 0.6);
  } else {
    const flicker = 1 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23) * 0.02;
    brush.glow(lamp.x + 13 * unit, lamp.y + 9 * unit, 115 * unit * flicker, LAMP, 0.15 + light.night * 0.6);
  }

  if (light.place === 'mangrove') drawFireflyTrees(brush, layout, light, time);
  // Fireflies stay near the jungle.
  if (light.night < 0.4 || light.place !== 'lake') return;
  for (let i = 0; i < 12; i++) {
    const x = width * ((i * 0.083 + 0.04 + Math.sin(time * 0.17 + i * 2) * 0.03) % 1);
    const y = waterY - (22 + ((i * 17) % 50) + Math.sin(time * 0.6 + i) * 8) * unit;
    const pulse = Math.max(0, Math.sin(time * 1.4 + i * 1.9)) * (light.night - 0.4);
    brush.glow(x, y, 9 * unit, [225, 255, 150], pulse);
    ctx.globalAlpha = Math.min(1, pulse * 1.6);
    brush.circle(x, y, 1.3 * unit, '#f4ffc4');
    ctx.globalAlpha = 1;
  }
}

import type { Brush } from './brush';
import { css, mix, type Daylight } from './daylight';
import type { Layout } from './layout';
import { scatter } from './scene';

/** The open sea behind the jetty and the kelong. */

/** The sea starts behind them, a little above the waterline. */
export const farShoreY = ({ waterY, unit }: Layout) => waterY - 21 * unit;

/** The surface of the sea between the far shore and the waterline. */
export function drawSea(brush: Brush, layout: Layout, light: Daylight): void {
  const { width, unit, waterY } = layout;
  const top = farShoreY(layout) + 2 * unit;
  const deep = waterY + 5 * unit - top;
  const water = mix(light.waterTop, light.waterMiddle, 0.55);
  brush.fade(0, top, width, deep, [[0, css(mix(water, light.skyLow, 0.35))], [0.45, css(water)], [1, css(mix(water, light.waterMiddle, 0.3))]]);
  // Small waves, longer and further apart near the front.
  for (let row = 0; row < 5; row++) {
    const y = top + deep * (0.1 + row * 0.18);
    const gap = (15 + row * 7) * unit;
    for (let i = 0; i * gap < width; i++) {
      const index = 5700 + row * 173 + i;
      if (scatter(index) < 0.4) continue;
      const x = (i + scatter(index + 7) * 0.7) * gap;
      const long = (3 + row * 1.6) * (0.7 + scatter(index + 13) * 0.6) * unit;
      const color = i % 2 ? mix(water, light.light, 0.45) : mix(water, light.waterDeep, 0.4);
      brush.curve({ x, y }, { x: x + long, y: y - (0.4 + row * 0.25) * unit }, { x: x + long * 2, y }, (0.6 + row * 0.12) * unit, css(color, 0.7));
    }
  }
}

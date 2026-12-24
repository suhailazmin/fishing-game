import type { Brush } from './brush';
import type { Point } from './layout';
import { COLORS } from './theme';

interface Drop extends Point {
  speedX: number;
  speedY: number;
  size: number;
}

interface Ring extends Point {
  age: number;
  radius: number;
}

/** A tall burst of water that rises and falls back. */
interface Column extends Point {
  age: number;
  height: number;
}

const COLUMN_TIME = 0.95;
const GRAVITY = 420;
const RING_TIME = 0.8;

/** Water drops and rings. Only for looks: the game rules never see them. */
export class Splashes {
  private drops: Drop[] = [];
  private rings: Ring[] = [];
  private columns: Column[] = [];

  /** `power` is about 0.3 for a small plop and 1 for a big splash. */
  add(at: Point, power: number, unit: number): void {
    const count = Math.round(4 + power * 12);
    for (let i = 0; i < count; i++) {
      this.drops.push({
        x: at.x,
        y: at.y,
        speedX: (Math.random() * 2 - 1) * 70 * unit * (0.5 + power),
        speedY: -(60 + Math.random() * 110) * unit * (0.5 + power * 0.6),
        size: (1.2 + Math.random() * 1.8) * unit,
      });
    }
    this.rings.push({ x: at.x, y: at.y, age: 0, radius: (20 + power * 40) * unit });
  }

  addColumn(at: Point, height: number): void {
    this.columns.push({ x: at.x, y: at.y, age: 0, height });
  }

  clear(): void {
    this.drops = [];
    this.columns = [];
    this.rings = [];
  }

  draw(brush: Brush, dt: number, waterY: number, unit: number): void {
    for (const drop of this.drops) {
      drop.speedY += GRAVITY * unit * dt;
      drop.x += drop.speedX * dt;
      drop.y += drop.speedY * dt;
    }
    this.drops = this.drops.filter((drop) => drop.y < waterY + 4 * unit || drop.speedY < 0);
    for (const ring of this.rings) ring.age += dt;
    this.rings = this.rings.filter((ring) => ring.age < RING_TIME);

    for (const column of this.columns) column.age += dt;
    this.columns = this.columns.filter((column) => column.age < COLUMN_TIME);
    for (const column of this.columns) drawColumn(brush, column, unit);
    for (const ring of this.rings) brush.ripple(ring, ring.age / RING_TIME, ring.radius, 2 * unit);
    for (const { x, y, size } of this.drops) brush.circle(x, y, size, COLORS.foam);
  }
}

/** A fan of water jets, the middle one tallest. */
function drawColumn(brush: Brush, { x, y, age, height }: Column, unit: number): void {
  const { ctx } = brush;
  const t = age / COLUMN_TIME;
  // Shoots up fast, then sinks back.
  const rise = Math.sin(Math.sqrt(t) * Math.PI);
  ctx.save();
  ctx.fillStyle = COLORS.foam;
  for (const [lean, tall, wide] of [[-52, 0.5, 20], [52, 0.58, 20], [-22, 0.8, 24], [24, 0.74, 24], [0, 1, 32]] as const) {
    const top = y - height * tall * rise;
    const tip = x + lean * (0.6 + t) * unit;
    const base = x + lean * 0.35 * unit;
    const half = wide * unit;
    const neck = half * 0.3;
    ctx.globalAlpha = 0.5 * (1 - t ** 3);
    ctx.beginPath();
    ctx.moveTo(base - half * 1.5, y);
    ctx.quadraticCurveTo(base - neck, y - (y - top) * 0.3, tip - neck, top);
    ctx.arc(tip, top, neck, Math.PI, 0);
    ctx.quadraticCurveTo(base + neck, y - (y - top) * 0.3, base + half * 1.5, y);
    ctx.fill();
  }
  ctx.restore();
}

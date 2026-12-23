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

const GRAVITY = 420;
const RING_TIME = 0.8;

/** Water drops and rings. Only for looks: the game rules never see them. */
export class Splashes {
  private drops: Drop[] = [];
  private rings: Ring[] = [];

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

  clear(): void {
    this.drops = [];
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

    for (const ring of this.rings) brush.ripple(ring, ring.age / RING_TIME, ring.radius, 2 * unit);
    for (const { x, y, size } of this.drops) brush.circle(x, y, size, COLORS.foam);
  }
}

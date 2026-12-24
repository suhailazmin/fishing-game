import type { Brush } from './brush';
import type { Layout, Point } from './layout';
import { COLORS } from './theme';

interface Confetti extends Point {
  speedX: number;
  speedY: number;
  spin: number;
  size: number;
  color: string;
  age: number;
}

interface Popup {
  text: string;
  x: number;
  y: number;
  color: string;
  age: number;
}

const CONFETTI_TIME = 2.4;
const POPUP_TIME = 1;

/** Short, showy extras: shaking, confetti and pop-up words. Only for looks. */
export class Effects {
  private shakeLeft = 0;
  private confetti: Confetti[] = [];
  private popups: Popup[] = [];
  /** Some people feel unwell from shaking screens and tell their device so. */
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  get isCalm(): boolean {
    return this.calm.matches;
  }

  /** `power` is from 0 to 1. A stronger shake replaces a weaker one. */
  shake(power: number): void {
    this.shakeLeft = Math.max(this.shakeLeft, power);
  }

  popup(text: string, at: Point, color: string): void {
    this.popups.push({ text, x: at.x, y: at.y, color, age: 0 });
  }

  burst(at: Point, count: number, unit: number, colors: string[]): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (110 + Math.random() * 260) * unit;
      this.confetti.push({
        x: at.x,
        y: at.y,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed - 120 * unit,
        spin: Math.random() * 6,
        size: (3 + Math.random() * 4) * unit,
        color: colors[i % colors.length] ?? COLORS.star,
        age: 0,
      });
    }
  }

  clear(): void {
    this.shakeLeft = 0;
    this.confetti = [];
    this.popups = [];
  }

  /** Moves the picture for this frame. Call between ctx.save() and ctx.restore(). */
  applyShake(brush: Brush, { width, height, unit }: Layout, time: number, dt: number): void {
    this.shakeLeft = Math.max(0, this.shakeLeft - dt * 1.8);
    if (this.shakeLeft === 0 || this.calm.matches) return;
    const reach = this.shakeLeft ** 2 * 12 * unit;
    const x = Math.sin(time * 61) * reach;
    const y = Math.cos(time * 53) * reach * 0.7;
    // Zoom in just enough that the edges never show.
    const zoom = 1 + (reach * 2) / Math.min(width, height);
    brush.ctx.translate(width / 2 + x, height / 2 + y);
    brush.ctx.scale(zoom, zoom);
    brush.ctx.translate(-width / 2, -height / 2);
  }

  draw(brush: Brush, { unit, width }: Layout, dt: number): void {
    const { ctx } = brush;
    for (const piece of this.confetti) {
      piece.age += dt;
      piece.speedY += 330 * unit * dt;
      piece.speedX *= 1 - dt * 1.2;
      piece.x += piece.speedX * dt;
      piece.y += piece.speedY * dt;
    }
    this.confetti = this.confetti.filter((piece) => piece.age < CONFETTI_TIME);
    for (const { x, y, size, spin, color, age } of this.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (CONFETTI_TIME - age) * 2);
      ctx.translate(x, y);
      ctx.rotate(spin + age * 5);
      brush.rect(-size / 2, -size / 2, size, size * Math.abs(Math.cos(age * 7 + spin)), color);
      ctx.restore();
    }

    for (const popup of this.popups) popup.age += dt;
    this.popups = this.popups.filter((popup) => popup.age < POPUP_TIME);
    for (const { text, x, y, color, age } of this.popups) {
      const grow = Math.min(1, age / 0.14);
      const size = (18 + grow * 12 + Math.sin(grow * Math.PI) * 8) * unit;
      const half = brush.measure(text, size, 900) / 2 + 8 * unit;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (POPUP_TIME - age) * 3);
      ctx.translate(Math.min(width - half, Math.max(half, x)), y - age * 34 * unit);
      ctx.rotate(-0.06);
      brush.outlinedText(text, 0, 0, size, color);
      ctx.restore();
    }
  }
}

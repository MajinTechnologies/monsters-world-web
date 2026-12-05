import type Phaser from 'phaser';
import type { PowerUpKind } from '../data/campaigns';

export const PLAYER_MAX_HP = 100;
export const HEAL_FRACTION = 0.25;
export const STRENGTH_MULTIPLIER = 1.25;
export const STRENGTH_PERCENT = 25;
export const STRENGTH_DURATION_MS = 10_000;
export const PICKUP_RADIUS = 48;
export const PICKUP_DRAW_RADIUS = 28;

export function computeDamage(speed: number, strengthActive: boolean): number {
  if (speed < 3) return 0; // conserva el corte histórico de BattleScene
  return Math.max(1, Math.floor(speed * (strengthActive ? STRENGTH_MULTIPLIER : 1)));
}

export function applyHeal(hp: number, maxHp: number): number {
  return Math.min(maxHp, hp + Math.round(maxHp * HEAL_FRACTION));
}

export function drawHeart(scene: Phaser.Scene, x: number, y: number, r: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const w = r;
  const h = r;

  // Dark silhouette (slightly larger) for contrast.
  g.fillStyle(0x14532d, 1);
  g.fillCircle(-w * 0.35, -h * 0.2, w * 0.42);
  g.fillCircle(w * 0.35, -h * 0.2, w * 0.42);
  g.fillTriangle(-w * 0.78, -h * 0.02, w * 0.78, -h * 0.02, 0, h * 0.92);

  // Main green heart.
  g.fillStyle(0x22c55e, 1);
  g.fillCircle(-w * 0.34, -h * 0.2, w * 0.36);
  g.fillCircle(w * 0.34, -h * 0.2, w * 0.36);
  g.fillTriangle(-w * 0.7, -h * 0.02, w * 0.7, -h * 0.02, 0, h * 0.82);

  // Light highlight.
  g.fillStyle(0x86efac, 0.9);
  g.fillCircle(-w * 0.28, -h * 0.28, w * 0.14);
  g.fillEllipse(w * 0.18, -h * 0.05, w * 0.16, h * 0.28);

  g.lineStyle(2, 0x14532d, 1);
  g.strokeCircle(-w * 0.34, -h * 0.2, w * 0.36);
  g.strokeCircle(w * 0.34, -h * 0.2, w * 0.36);
  g.beginPath();
  g.moveTo(-w * 0.7, -h * 0.02);
  g.lineTo(0, h * 0.82);
  g.lineTo(w * 0.7, -h * 0.02);
  g.strokePath();

  g.setPosition(x, y);
  return g;
}

export function drawFlame(scene: Phaser.Scene, x: number, y: number, r: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const w = r;
  const h = r;

  // Dark outer silhouette.
  g.fillStyle(0x7f1d1d, 1);
  g.beginPath();
  g.moveTo(0, -h * 1.02);
  g.lineTo(w * 0.28, -h * 0.45);
  g.lineTo(w * 0.55, -h * 0.62);
  g.lineTo(w * 0.62, -h * 0.08);
  g.lineTo(w * 0.86, h * 0.1);
  g.lineTo(w * 0.56, h * 0.72);
  g.lineTo(0, h * 0.98);
  g.lineTo(-w * 0.56, h * 0.72);
  g.lineTo(-w * 0.86, h * 0.1);
  g.lineTo(-w * 0.62, -h * 0.08);
  g.lineTo(-w * 0.55, -h * 0.62);
  g.lineTo(-w * 0.28, -h * 0.45);
  g.closePath();
  g.fillPath();

  // Red body.
  g.fillStyle(0xef4444, 1);
  g.beginPath();
  g.moveTo(0, -h * 0.9);
  g.lineTo(w * 0.22, -h * 0.4);
  g.lineTo(w * 0.48, -h * 0.52);
  g.lineTo(w * 0.52, -h * 0.06);
  g.lineTo(w * 0.74, h * 0.1);
  g.lineTo(w * 0.48, h * 0.64);
  g.lineTo(0, h * 0.86);
  g.lineTo(-w * 0.48, h * 0.64);
  g.lineTo(-w * 0.74, h * 0.1);
  g.lineTo(-w * 0.52, -h * 0.06);
  g.lineTo(-w * 0.48, -h * 0.52);
  g.lineTo(-w * 0.22, -h * 0.4);
  g.closePath();
  g.fillPath();

  // Orange inner flame.
  g.fillStyle(0xf97316, 1);
  g.beginPath();
  g.moveTo(0, -h * 0.55);
  g.lineTo(w * 0.2, -h * 0.18);
  g.lineTo(w * 0.42, h * 0.05);
  g.lineTo(w * 0.28, h * 0.52);
  g.lineTo(0, h * 0.68);
  g.lineTo(-w * 0.28, h * 0.52);
  g.lineTo(-w * 0.42, h * 0.05);
  g.lineTo(-w * 0.2, -h * 0.18);
  g.closePath();
  g.fillPath();

  // Yellow core.
  g.fillStyle(0xfacc15, 1);
  g.beginPath();
  g.moveTo(0, -h * 0.2);
  g.lineTo(w * 0.14, h * 0.08);
  g.lineTo(w * 0.16, h * 0.42);
  g.lineTo(0, h * 0.56);
  g.lineTo(-w * 0.16, h * 0.42);
  g.lineTo(-w * 0.14, h * 0.08);
  g.closePath();
  g.fillPath();

  // Small spark tongue.
  g.fillStyle(0xfde68a, 0.95);
  g.fillEllipse(0, h * 0.28, w * 0.18, h * 0.22);

  g.lineStyle(2, 0x7f1d1d, 0.9);
  g.beginPath();
  g.moveTo(0, -h * 0.9);
  g.lineTo(w * 0.22, -h * 0.4);
  g.lineTo(w * 0.48, -h * 0.52);
  g.lineTo(w * 0.52, -h * 0.06);
  g.lineTo(w * 0.74, h * 0.1);
  g.lineTo(w * 0.48, h * 0.64);
  g.lineTo(0, h * 0.86);
  g.lineTo(-w * 0.48, h * 0.64);
  g.lineTo(-w * 0.74, h * 0.1);
  g.lineTo(-w * 0.52, -h * 0.06);
  g.lineTo(-w * 0.48, -h * 0.52);
  g.lineTo(-w * 0.22, -h * 0.4);
  g.closePath();
  g.strokePath();

  g.setPosition(x, y);
  return g;
}

export function addPickup(
  scene: Phaser.Scene,
  x: number,
  y: number,
  kind: PowerUpKind,
): Phaser.GameObjects.Graphics {
  const g = kind === 'health'
    ? drawHeart(scene, x, y, PICKUP_DRAW_RADIUS)
    : drawFlame(scene, x, y, PICKUP_DRAW_RADIUS);

  g.setDepth(5);
  scene.tweens.add({
    targets: g,
    scaleX: 1.06,
    scaleY: 1.06,
    duration: 900,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  return g;
}

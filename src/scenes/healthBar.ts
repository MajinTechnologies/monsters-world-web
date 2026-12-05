import type Phaser from 'phaser';

export const HEALTH_GREEN = 0x22c55e;
export const HEALTH_YELLOW = 0xfacc15;
export const HEALTH_RED = 0xef4444;

export function healthColor(pct: number): number {
  if (pct > 50) return HEALTH_GREEN;
  if (pct > 20) return HEALTH_YELLOW;
  return HEALTH_RED;
}

export class HealthBar {
  private readonly x: number;
  private readonly y: number;
  private readonly width: number;
  private readonly height: number;
  private readonly track: Phaser.GameObjects.Graphics;
  private readonly fill: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;

    this.track = scene.add.graphics();
    this.fill = scene.add.graphics();
    this.track.setDepth(100);
    this.fill.setDepth(100);

    this.drawTrack();
    this.setPercent(100);
  }

  private drawTrack(): void {
    this.track.clear();
    this.track.fillStyle(0x0f172a, 1);
    this.track.fillRoundedRect(this.x, this.y, this.width, this.height, 6);
    this.track.lineStyle(1, 0xffffff, 0.2);
    this.track.strokeRoundedRect(this.x, this.y, this.width, this.height, 6);
  }

  setPercent(pct: number): void {
    const clamped = Math.max(0, Math.min(100, pct));
    const margin = 3;
    const innerW = this.width - margin * 2;
    const innerH = this.height - margin * 2;
    const fillH = (innerH * clamped) / 100;

    this.fill.clear();
    if (fillH <= 0) return;

    const radius = Math.min(innerW / 2, fillH / 2);
    const fillX = this.x + margin;
    const fillY = this.y + this.height - margin - fillH;

    this.fill.fillStyle(healthColor(clamped), 1);
    this.fill.fillRoundedRect(fillX, fillY, innerW, fillH, radius);
  }
}

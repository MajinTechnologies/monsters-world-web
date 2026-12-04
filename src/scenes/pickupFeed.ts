import type Phaser from 'phaser';
import type { PowerUpKind } from '../data/campaigns';
import { STRENGTH_DURATION_MS, STRENGTH_PERCENT } from './powerUps';

export const FEED_MAX_ENTRIES = 3;
export const FEED_DURATION_MS = 3000;
export const HEALTH_TEXT_COLOR = '#22c55e';
export const STRENGTH_TEXT_COLOR = '#fb923c';

export function formatPickupMessage(kind: PowerUpKind, healed: number): string {
  if (kind === 'health') {
    if (healed > 0) return `Corazón +${healed} HP`;
    return 'Corazón: vida al máximo';
  }
  return `Llama: +${STRENGTH_PERCENT}% fuerza (${STRENGTH_DURATION_MS / 1000}s)`;
}

interface FeedEntry {
  text: Phaser.GameObjects.Text;
  expiresAt: number;
}

export class PickupFeed {
  private readonly scene: Phaser.Scene;
  private readonly x: number;
  private readonly y: number;
  private readonly panel: Phaser.GameObjects.Graphics;
  private readonly entries: FeedEntry[] = [];
  private readonly padding = 8;
  private readonly slotHeight = 28;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
    this.scene = scene;
    this.x = x;
    this.y = y;

    this.panel = scene.add.graphics();
    this.panel.fillStyle(0x0f172a, 0.85);
    this.panel.fillRoundedRect(x, y, width, height, 12);
    this.panel.lineStyle(1, 0xffffff, 0.15);
    this.panel.strokeRoundedRect(x, y, width, height, 12);
    this.panel.setDepth(105);
    this.panel.setVisible(false);
  }

  push(message: string, color: string): void {
    if (this.entries.length >= FEED_MAX_ENTRIES) {
      const oldest = this.entries.shift();
      oldest?.text.destroy();
    }

    const text = this.scene.add.text(0, 0, message, {
      fontFamily: 'Arial',
      fontSize: '22px',
      color,
      fontStyle: 'bold',
    });
    text.setOrigin(0, 0.5);
    text.setDepth(110);

    this.entries.push({
      text,
      expiresAt: this.scene.time.now + FEED_DURATION_MS,
    });

    this.panel.setVisible(true);
    this.layout();
  }

  update(): void {
    const now = this.scene.time.now;
    let changed = false;

    // Remove expired entries from the front/middle as needed.
    for (let i = this.entries.length - 1; i >= 0; i--) {
      if (now >= this.entries[i].expiresAt) {
        this.entries[i].text.destroy();
        this.entries.splice(i, 1);
        changed = true;
      }
    }

    if (this.entries.length === 0) {
      this.panel.setVisible(false);
      return;
    }

    if (changed) {
      this.layout();
    }
  }

  private layout(): void {
    // Newest entry goes at the bottom slot; older entries go up.
    // With 3 slots total, bottom slot index is 2 (0-based from top).
    const slotCount = FEED_MAX_ENTRIES;
    const baseX = this.x + this.padding + 2;

    for (let i = 0; i < this.entries.length; i++) {
      const entry = this.entries[i];
      // i=0 is oldest, i=last is newest. Newest should be at bottom.
      const slotFromBottom = this.entries.length - 1 - i; // newest -> 0
      const slotIndex = slotCount - 1 - slotFromBottom; // newest -> bottom slot
      const slotTop = this.y + this.padding + slotIndex * this.slotHeight;
      const centerY = slotTop + this.slotHeight / 2;
      entry.text.setPosition(baseX, centerY);
      entry.text.setVisible(true);
    }

    this.panel.setVisible(this.entries.length > 0);
  }
}

import type Phaser from 'phaser';
import type { BossShape } from '../data/campaigns';

/** Draws the boss silhouette. The Matter hitbox stays a circle (radius) for all shapes. */
export function addBossShape(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  color: number,
  kind: BossShape,
): Phaser.GameObjects.Shape {
  switch (kind) {
    case 'star':
      return scene.add.star(x, y, 5, radius * 0.58, radius, color);
    case 'square':
      return scene.add.rectangle(x, y, radius * 1.75, radius * 1.75, color);
    default:
      // Points must be 0-based (0..2r): Phaser subtracts the polygon's displayOrigin
      // (see FillPathWebGL), so negative coordinates would offset the drawn shape.
      return scene.add.polygon(
        x,
        y,
        [radius, 0, radius * 2, radius, radius, radius * 2, 0, radius],
        color,
      );
  }
}

import { describe, it, expect } from 'vitest';
import { getBossShape, getLevelConfig, type LevelConfig } from './campaigns';

/**
 * Level id -> boss shape mapping for the demo campaign.
 * Guards the visual-only boss shape contract (hitbox stays circular).
 */
describe('campaigns: boss shape mapping', () => {
  it('maps nivel-vacio to diamond', () => {
    const level = getLevelConfig('demo', 'nivel-vacio');
    expect(level).toBeDefined();
    expect(getBossShape(level)).toBe('diamond');
  });

  it('maps nivel-obstaculos to square', () => {
    expect(getBossShape(getLevelConfig('demo', 'nivel-obstaculos'))).toBe('square');
  });

  it('maps nivel-extras to star', () => {
    expect(getBossShape(getLevelConfig('demo', 'nivel-extras'))).toBe('star');
  });

  it('assigns a distinct shape to each demo level', () => {
    const ids = ['nivel-vacio', 'nivel-obstaculos', 'nivel-extras'];
    const shapes = ids.map((id) => getBossShape(getLevelConfig('demo', id)));
    expect(new Set(shapes).size).toBe(3);
  });

  it('falls back to diamond when level is undefined', () => {
    expect(getBossShape(undefined)).toBe('diamond');
  });

  it('falls back to diamond when level has no bossShape', () => {
    const level: LevelConfig = { id: 'x', name: 'x', obstacles: [] };
    expect(getBossShape(level)).toBe('diamond');
  });
});

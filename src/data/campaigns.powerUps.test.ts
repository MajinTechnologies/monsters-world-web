import { describe, it, expect } from 'vitest';
import {
  CAMPAIGNS,
  EXTRAS_POWER_UPS,
  type ObstacleShape,
  type PowerUpConfig,
} from './campaigns';

/**
 * Data contract for power-up pickups on the demo levels.
 * Guards placement safety (arena bounds, obstacle/boss/booster clearance,
 * player-spawn clearance and booster-area exclusion) without touching data.
 */

// Arena bounds must match BattleScene: x=60, y=110, w=960, h=1700.
const ARENA = { x: 60, y: 110, width: 960, height: 1700 };
const VISUAL_MARGIN = 28;

const BOSS = { x: 540, y: 260, radius: 48 };
const BOOSTER = { x: 540, y: 1350, width: 140, height: 36 };
const PLAYER_SPAWN = { x: 540, y: 1610 };

const EMPTY_CLEARANCE = 88;
const SPAWN_CLEARANCE = 60;

/** Distance from a point to the edge of an obstacle (0 if inside). */
function distanceToObstacle(px: number, py: number, o: ObstacleShape): number {
  if (o.kind === 'circle') {
    return Math.hypot(px - o.x, py - o.y) - o.radius;
  }
  return distanceToRect(px, py, o.x, o.y, o.width, o.height, o.angleDeg ?? 0);
}

/** Distance from a point to the edge of an (optionally rotated) rect. */
function distanceToRect(
  px: number,
  py: number,
  x: number,
  y: number,
  width: number,
  height: number,
  angleDeg: number,
): number {
  const dx = px - x;
  const dy = py - y;
  const rad = (-angleDeg * Math.PI) / 180;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
  const ox = Math.max(Math.abs(lx) - width / 2, 0);
  const oy = Math.max(Math.abs(ly) - height / 2, 0);
  return Math.hypot(ox, oy);
}

function allLevels() {
  return CAMPAIGNS.flatMap((c) => c.levels.map((level) => ({ campaign: c, level })));
}

const extras = CAMPAIGNS.flatMap((c) => c.levels).find((l) => l.id === 'nivel-extras');

describe('campaigns: powerUps data presence', () => {
  it('defines powerUps only on nivel-extras', () => {
    for (const { campaign, level } of allLevels()) {
      const where = `${campaign.id}/${level.id}`;
      if (level.id === 'nivel-extras') {
        expect(level.powerUps, where).toBeDefined();
      } else {
        expect(level.powerUps, where).toBeUndefined();
      }
    }
  });

  it('nivel-extras has exactly 3 health and 3 strength pickups', () => {
    expect(extras?.powerUps).toBeDefined();
    const powerUps = extras?.powerUps ?? [];
    expect(powerUps).toHaveLength(6);
    expect(powerUps.filter((p) => p.kind === 'health')).toHaveLength(3);
    expect(powerUps.filter((p) => p.kind === 'strength')).toHaveLength(3);
  });

  it('EXTRAS_POWER_UPS is the same dataset exposed on nivel-extras', () => {
    expect(extras?.powerUps).toBe(EXTRAS_POWER_UPS);
  });

  it('has no duplicated pickup positions', () => {
    const seen = new Set<string>();
    for (const p of EXTRAS_POWER_UPS) {
      const key = `${p.x},${p.y}`;
      expect(seen.has(key), `duplicate pickup @${key}`).toBe(false);
      seen.add(key);
    }
  });
});

describe('campaigns: powerUps placement safety', () => {
  const pickups = EXTRAS_POWER_UPS;

  it('keeps every pickup inside the arena with visual margin', () => {
    const minX = ARENA.x + VISUAL_MARGIN;
    const maxX = ARENA.x + ARENA.width - VISUAL_MARGIN;
    const minY = ARENA.y + VISUAL_MARGIN;
    const maxY = ARENA.y + ARENA.height - VISUAL_MARGIN;
    for (const p of pickups) {
      const label = `${p.kind} @${p.x},${p.y}`;
      expect(p.x, label).toBeGreaterThanOrEqual(minX);
      expect(p.x, label).toBeLessThanOrEqual(maxX);
      expect(p.y, label).toBeGreaterThanOrEqual(minY);
      expect(p.y, label).toBeLessThanOrEqual(maxY);
    }
  });

  it('keeps every pickup clear of nivel-extras obstacles', () => {
    const obstacles = extras?.obstacles ?? [];
    expect(obstacles.length).toBeGreaterThan(0);
    for (const p of pickups) {
      for (const o of obstacles) {
        const dist = distanceToObstacle(p.x, p.y, o);
        expect(dist, `${p.kind} @${p.x},${p.y} vs ${o.kind} @${o.x},${o.y}`).
          toBeGreaterThanOrEqual(EMPTY_CLEARANCE);
      }
    }
  });

  it('keeps every pickup clear of the boss', () => {
    for (const p of pickups) {
      const dist = Math.hypot(p.x - BOSS.x, p.y - BOSS.y) - BOSS.radius;
      expect(dist, `${p.kind} @${p.x},${p.y} vs boss`).toBeGreaterThanOrEqual(EMPTY_CLEARANCE);
    }
  });

  it('keeps every pickup clear of the booster', () => {
    for (const p of pickups) {
      const dist = distanceToRect(
        p.x,
        p.y,
        BOOSTER.x,
        BOOSTER.y,
        BOOSTER.width,
        BOOSTER.height,
        0,
      );
      expect(dist, `${p.kind} @${p.x},${p.y} vs booster`).toBeGreaterThanOrEqual(EMPTY_CLEARANCE);
    }
  });

  it('keeps every pickup clear of the player spawn', () => {
    for (const p of pickups) {
      const dist = Math.hypot(p.x - PLAYER_SPAWN.x, p.y - PLAYER_SPAWN.y);
      expect(dist, `${p.kind} @${p.x},${p.y} vs spawn`).toBeGreaterThanOrEqual(SPAWN_CLEARANCE);
    }
  });

  it('never places a pickup inside the booster area', () => {
    // Booster half extents are 70 / 18 for 140x36; being outside either axis is enough.
    for (const p of pickups) {
      const dx = Math.abs(p.x - BOOSTER.x);
      const dy = Math.abs(p.y - BOOSTER.y);
      const isOutside = dx > 70 || dy > 18;
      expect(isOutside, `${p.kind} @${p.x},${p.y} inside booster`).toBe(true);
    }
  });
});

describe('campaigns: powerUp config shape', () => {
  it('every pickup has a valid kind, x and y', () => {
    const validKinds = new Set(['health', 'strength']);
    for (const p of EXTRAS_POWER_UPS as PowerUpConfig[]) {
      expect(validKinds.has(p.kind), `${p.kind} @${p.x},${p.y}`).toBe(true);
      expect(Number.isFinite(p.x), `${p.kind} @${p.x},${p.y}`).toBe(true);
      expect(Number.isFinite(p.y), `${p.kind} @${p.x},${p.y}`).toBe(true);
    }
  });
});

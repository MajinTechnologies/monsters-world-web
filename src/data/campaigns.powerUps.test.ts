import { describe, it, expect } from 'vitest';
import {
  CAMPAIGNS,
  EXTRAS_POWER_UPS,
  type LevelConfig,
  type ObstacleShape,
  type PowerUpConfig,
} from './campaigns';

/**
 * Data contract for power-up pickups on the demo levels.
 * Guards placement safety (arena bounds, obstacle/boss/minion/booster clearance,
 * player-spawn clearance and booster-area exclusion) without touching data.
 * Every geometric check is parameterized per level so new levels (nivel-0)
 * are validated against their own obstacles/spawns, not nivel-extras'.
 */

// Arena bounds must match BattleScene: x=60, y=110, w=960, h=1700.
const ARENA = { x: 60, y: 110, width: 960, height: 1700 };
const VISUAL_MARGIN = 28;

const BOSS_RADIUS = 48;
const DEFAULT_BOSS = { x: 540, y: 260 };
const DEFAULT_PLAYER_SPAWN = { x: 540, y: 1610 };

// Booster lives only on nivel-extras.
const BOOSTER = { x: 540, y: 1350, width: 140, height: 36 };

const EMPTY_CLEARANCE = 88;
const SPAWN_CLEARANCE = 60;

/** Levels that are expected to define powerUps. */
const POWER_UP_LEVEL_IDS = ['nivel-extras', 'nivel-0'];

/** Expected pickup counts per level with powerUps. */
const EXPECTED_COUNTS: Record<string, { total: number; health: number; strength: number }> = {
  'nivel-extras': { total: 6, health: 3, strength: 3 },
  'nivel-0': { total: 8, health: 5, strength: 3 },
};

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

function levelById(id: string): LevelConfig | undefined {
  return CAMPAIGNS.flatMap((c) => c.levels).find((l) => l.id === id);
}

function pickupsOf(level: LevelConfig): PowerUpConfig[] {
  return level.powerUps ?? [];
}

/** Levels that actually define powerUps, with their pickups. */
function levelsWithPowerUps() {
  return allLevels()
    .filter(({ level }) => level.powerUps !== undefined)
    .map(({ level }) => ({ level, pickups: pickupsOf(level) }));
}

function bossOf(level: LevelConfig) {
  const bossStart = level.bossStart ?? DEFAULT_BOSS;
  return { ...bossStart, radius: BOSS_RADIUS };
}

function playerSpawnOf(level: LevelConfig) {
  return level.playerStart ?? DEFAULT_PLAYER_SPAWN;
}

describe('campaigns: powerUps data presence', () => {
  it('defines powerUps only on nivel-extras and nivel-0', () => {
    for (const { campaign, level } of allLevels()) {
      const where = `${campaign.id}/${level.id}`;
      if (POWER_UP_LEVEL_IDS.includes(level.id)) {
        expect(level.powerUps, where).toBeDefined();
      } else {
        expect(level.powerUps, where).toBeUndefined();
      }
    }
    expect(levelsWithPowerUps().map(({ level }) => level.id).sort()).toEqual(
      [...POWER_UP_LEVEL_IDS].sort(),
    );
  });

  for (const id of POWER_UP_LEVEL_IDS) {
    const expected = EXPECTED_COUNTS[id];
    it(`${id} has exactly ${expected.total} pickups: ${expected.health} health + ${expected.strength} strength`, () => {
      const level = levelById(id);
      expect(level, id).toBeDefined();
      const powerUps = pickupsOf(level as LevelConfig);
      expect(powerUps, id).toHaveLength(expected.total);
      expect(powerUps.filter((p) => p.kind === 'health'), `${id} health`).toHaveLength(
        expected.health,
      );
      expect(powerUps.filter((p) => p.kind === 'strength'), `${id} strength`).toHaveLength(
        expected.strength,
      );
    });
  }

  it('EXTRAS_POWER_UPS is the same dataset exposed on nivel-extras', () => {
    expect(levelById('nivel-extras')?.powerUps).toBe(EXTRAS_POWER_UPS);
  });

  it('has no duplicated pickup positions within any level', () => {
    for (const { level, pickups } of levelsWithPowerUps()) {
      const seen = new Set<string>();
      for (const p of pickups) {
        const key = `${p.x},${p.y}`;
        expect(seen.has(key), `${level.id} duplicate pickup @${key}`).toBe(false);
        seen.add(key);
      }
    }
  });
});

describe('campaigns: powerUps placement safety', () => {
  for (const { level, pickups } of levelsWithPowerUps()) {
    const id = level.id;

    it(`${id}: keeps every pickup inside the arena with visual margin`, () => {
      const minX = ARENA.x + VISUAL_MARGIN;
      const maxX = ARENA.x + ARENA.width - VISUAL_MARGIN;
      const minY = ARENA.y + VISUAL_MARGIN;
      const maxY = ARENA.y + ARENA.height - VISUAL_MARGIN;
      for (const p of pickups) {
        const label = `${id} ${p.kind} @${p.x},${p.y}`;
        expect(p.x, label).toBeGreaterThanOrEqual(minX);
        expect(p.x, label).toBeLessThanOrEqual(maxX);
        expect(p.y, label).toBeGreaterThanOrEqual(minY);
        expect(p.y, label).toBeLessThanOrEqual(maxY);
      }
    });

    it(`${id}: keeps every pickup clear of its own obstacles`, () => {
      expect(level.obstacles.length, `${id} obstacles`).toBeGreaterThan(0);
      for (const p of pickups) {
        for (const o of level.obstacles) {
          const dist = distanceToObstacle(p.x, p.y, o);
          expect(
            dist,
            `${id} ${p.kind} @${p.x},${p.y} vs ${o.kind} @${o.x},${o.y}`,
          ).toBeGreaterThanOrEqual(EMPTY_CLEARANCE);
        }
      }
    });

    it(`${id}: keeps every pickup clear of the boss`, () => {
      const boss = bossOf(level);
      for (const p of pickups) {
        const dist = Math.hypot(p.x - boss.x, p.y - boss.y) - boss.radius;
        expect(dist, `${id} ${p.kind} @${p.x},${p.y} vs boss @${boss.x},${boss.y}`).
          toBeGreaterThanOrEqual(EMPTY_CLEARANCE);
      }
    });

    const minions = level.minions;
    if (minions !== undefined) {
      it(`${id}: keeps every pickup clear of its own minions`, () => {
        for (const p of pickups) {
          for (const m of minions) {
            const dist = Math.hypot(p.x - m.x, p.y - m.y) - m.radius;
            expect(
              dist,
              `${id} ${p.kind} @${p.x},${p.y} vs minion @${m.x},${m.y}`,
            ).toBeGreaterThanOrEqual(EMPTY_CLEARANCE);
          }
        }
      });
    }

    it(`${id}: keeps every pickup clear of the player spawn`, () => {
      const spawn = playerSpawnOf(level);
      for (const p of pickups) {
        const dist = Math.hypot(p.x - spawn.x, p.y - spawn.y);
        expect(dist, `${id} ${p.kind} @${p.x},${p.y} vs spawn @${spawn.x},${spawn.y}`).
          toBeGreaterThanOrEqual(SPAWN_CLEARANCE);
      }
    });
  }

  describe('booster (nivel-extras only)', () => {
    const extras = levelById('nivel-extras');

    it('nivel-extras defines the booster zone', () => {
      expect(extras?.boosters ?? []).toHaveLength(1);
    });

    it('keeps every pickup clear of the booster', () => {
      for (const p of pickupsOf(extras as LevelConfig)) {
        const dist = distanceToRect(
          p.x,
          p.y,
          BOOSTER.x,
          BOOSTER.y,
          BOOSTER.width,
          BOOSTER.height,
          0,
        );
        expect(dist, `nivel-extras ${p.kind} @${p.x},${p.y} vs booster`).
          toBeGreaterThanOrEqual(EMPTY_CLEARANCE);
      }
    });

    it('never places a pickup inside the booster area', () => {
      // Booster half extents are 70 / 18 for 140x36; being outside either axis is enough.
      for (const p of pickupsOf(extras as LevelConfig)) {
        const dx = Math.abs(p.x - BOOSTER.x);
        const dy = Math.abs(p.y - BOOSTER.y);
        const isOutside = dx > 70 || dy > 18;
        expect(isOutside, `nivel-extras ${p.kind} @${p.x},${p.y} inside booster`).toBe(true);
      }
    });
  });
});

describe('campaigns: powerUp config shape', () => {
  it('every pickup has a valid kind, x and y', () => {
    const validKinds = new Set(['health', 'strength']);
    for (const { level, pickups } of levelsWithPowerUps()) {
      for (const p of pickups as PowerUpConfig[]) {
        const label = `${level.id} ${p.kind} @${p.x},${p.y}`;
        expect(validKinds.has(p.kind), label).toBe(true);
        expect(Number.isFinite(p.x), label).toBe(true);
        expect(Number.isFinite(p.y), label).toBe(true);
      }
    }
  });
});

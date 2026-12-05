import { describe, it, expect } from 'vitest';
import { CAMPAIGNS, type LevelConfig, type MinionConfig, type ObstacleShape } from './campaigns';

/**
 * Data contract for the minions of the "Nivel 0" demo level.
 * Guards spawn safety (arena bounds, obstacle/boss/player clearance)
 * and the minion stat/position contract without touching data.
 */

// Arena bounds must match BattleScene: x=60, y=110, w=960, h=1700.
const ARENA = { x: 60, y: 110, width: 960, height: 1700 };

const MINION_RADIUS = 22;
const MINION_HP = 50;
const BOSS_RADIUS = 48;
const PLAYER_RADIUS = 36;

/** Minions must not overlap any obstacle edge. */
const OBSTACLE_CLEARANCE = MINION_RADIUS;
/** No overlap with the boss: radii add up (48 + 22). */
const BOSS_CLEARANCE = BOSS_RADIUS + MINION_RADIUS;
/** No overlap with the player spawn: radii add up (36 + 22). */
const SPAWN_CLEARANCE = PLAYER_RADIUS + MINION_RADIUS;

const MINION_LEVEL_ID = 'nivel-0';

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

const level0 = levelById(MINION_LEVEL_ID) as LevelConfig;
const minions: MinionConfig[] = level0?.minions ?? [];

describe('campaigns: minions data presence', () => {
  it(`defines minions only on ${MINION_LEVEL_ID}`, () => {
    for (const { campaign, level } of allLevels()) {
      const where = `${campaign.id}/${level.id}`;
      if (level.id === MINION_LEVEL_ID) {
        expect(level.minions, where).toBeDefined();
      } else {
        expect(level.minions, where).toBeUndefined();
      }
    }
  });

  it(`${MINION_LEVEL_ID} has exactly 4 minions`, () => {
    expect(level0, MINION_LEVEL_ID).toBeDefined();
    expect(minions).toHaveLength(4);
  });

  it('every minion has radius 22 and hp 50', () => {
    for (const m of minions) {
      const label = `${MINION_LEVEL_ID} minion @${m.x},${m.y}`;
      expect(m.radius, label).toBe(MINION_RADIUS);
      expect(m.hp, label).toBe(MINION_HP);
    }
  });

  it('has unique minion positions', () => {
    const seen = new Set<string>();
    for (const m of minions) {
      const key = `${m.x},${m.y}`;
      expect(seen.has(key), `${MINION_LEVEL_ID} duplicate minion @${key}`).toBe(false);
      seen.add(key);
    }
  });
});

describe('campaigns: minions placement safety', () => {
  it('keeps every minion inside the arena with its radius as margin', () => {
    const minX = ARENA.x + MINION_RADIUS;
    const maxX = ARENA.x + ARENA.width - MINION_RADIUS;
    const minY = ARENA.y + MINION_RADIUS;
    const maxY = ARENA.y + ARENA.height - MINION_RADIUS;
    for (const m of minions) {
      const label = `${MINION_LEVEL_ID} minion @${m.x},${m.y}`;
      expect(m.x, label).toBeGreaterThanOrEqual(minX);
      expect(m.x, label).toBeLessThanOrEqual(maxX);
      expect(m.y, label).toBeGreaterThanOrEqual(minY);
      expect(m.y, label).toBeLessThanOrEqual(maxY);
    }
  });

  it('keeps every minion clear of the level obstacles', () => {
    expect(level0.obstacles.length, `${MINION_LEVEL_ID} obstacles`).toBeGreaterThan(0);
    for (const m of minions) {
      for (const o of level0.obstacles) {
        const dist = distanceToObstacle(m.x, m.y, o);
        expect(
          dist,
          `${MINION_LEVEL_ID} minion @${m.x},${m.y} vs ${o.kind} @${o.x},${o.y}`,
        ).toBeGreaterThanOrEqual(OBSTACLE_CLEARANCE);
      }
    }
  });

  it('keeps every minion clear of the boss', () => {
    const boss = level0.bossStart;
    expect(boss, `${MINION_LEVEL_ID} bossStart`).toBeDefined();
    for (const m of minions) {
      const dist = Math.hypot(m.x - boss!.x, m.y - boss!.y);
      expect(dist, `${MINION_LEVEL_ID} minion @${m.x},${m.y} vs boss @${boss!.x},${boss!.y}`).
        toBeGreaterThanOrEqual(BOSS_CLEARANCE);
    }
  });

  it('keeps every minion clear of the player spawn', () => {
    const spawn = level0.playerStart;
    expect(spawn, `${MINION_LEVEL_ID} playerStart`).toBeDefined();
    for (const m of minions) {
      const dist = Math.hypot(m.x - spawn!.x, m.y - spawn!.y);
      expect(dist, `${MINION_LEVEL_ID} minion @${m.x},${m.y} vs spawn @${spawn!.x},${spawn!.y}`).
        toBeGreaterThanOrEqual(SPAWN_CLEARANCE);
    }
  });
});

describe(`campaigns: ${MINION_LEVEL_ID} spawns and boss shape`, () => {
  it('defines bossStart inside the arena with the boss radius as margin', () => {
    const boss = level0.bossStart;
    expect(boss, `${MINION_LEVEL_ID} bossStart`).toBeDefined();
    expect(boss!.x, `${MINION_LEVEL_ID} bossStart x`).toBeGreaterThanOrEqual(
      ARENA.x + BOSS_RADIUS,
    );
    expect(boss!.x, `${MINION_LEVEL_ID} bossStart x`).toBeLessThanOrEqual(
      ARENA.x + ARENA.width - BOSS_RADIUS,
    );
    expect(boss!.y, `${MINION_LEVEL_ID} bossStart y`).toBeGreaterThanOrEqual(
      ARENA.y + BOSS_RADIUS,
    );
    expect(boss!.y, `${MINION_LEVEL_ID} bossStart y`).toBeLessThanOrEqual(
      ARENA.y + ARENA.height - BOSS_RADIUS,
    );
  });

  it('defines playerStart inside the arena with the player radius as margin', () => {
    const spawn = level0.playerStart;
    expect(spawn, `${MINION_LEVEL_ID} playerStart`).toBeDefined();
    expect(spawn!.x, `${MINION_LEVEL_ID} playerStart x`).toBeGreaterThanOrEqual(
      ARENA.x + PLAYER_RADIUS,
    );
    expect(spawn!.x, `${MINION_LEVEL_ID} playerStart x`).toBeLessThanOrEqual(
      ARENA.x + ARENA.width - PLAYER_RADIUS,
    );
    expect(spawn!.y, `${MINION_LEVEL_ID} playerStart y`).toBeGreaterThanOrEqual(
      ARENA.y + PLAYER_RADIUS,
    );
    expect(spawn!.y, `${MINION_LEVEL_ID} playerStart y`).toBeLessThanOrEqual(
      ARENA.y + ARENA.height - PLAYER_RADIUS,
    );
  });

  it(`uses the diamond boss shape on ${MINION_LEVEL_ID}`, () => {
    expect(level0.bossShape).toBe('diamond');
  });
});

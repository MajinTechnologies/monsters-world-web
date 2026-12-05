/**
 * Campaign and level definitions for "Eventos de la historia".
 * Centralizes names/ids/config to avoid hardcoding in UI/scenes.
 */

export type ObstacleShape =
  | { kind: 'circle'; x: number; y: number; radius: number }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; angleDeg?: number };

/** Green trigger zone: doubles ball velocity once on entry (no physics body). */
export interface BoosterZone {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PowerUpKind = 'health' | 'strength';

export interface PowerUpConfig {
  kind: PowerUpKind;
  x: number;
  y: number;
}

export type BossShape = 'diamond' | 'square' | 'star';

export interface MinionConfig { x: number; y: number; radius: number; hp: number; }
export interface PointConfig { x: number; y: number; }

export interface LevelConfig {
  id: string;
  name: string;
  /** Pinball-style obstacles (static). Empty for Nivel Vacío. */
  obstacles: ObstacleShape[];
  /** Optional speed-boost trigger zones. Absent on all levels except Nivel con Extras. */
  boosters?: BoosterZone[];
  powerUps?: PowerUpConfig[];
  minions?: MinionConfig[];
  /** Optional per-level boss and player spawn positions. Defaults are (540,260) and (540,1610). */
  bossStart?: PointConfig;
  playerStart?: PointConfig;
  /** Visual-only boss shape. Hitbox stays circular. */
  bossShape?: BossShape;
}

export interface CampaignConfig {
  id: string;
  name: string;
  locked: boolean;
  levels: LevelConfig[];
}

// Arena bounds (must match BattleScene): x=60, y=110, w=960, h=1700
export const DEMO_PINBALL_OBSTACLES: ObstacleShape[] = [
  // Bumpers (top/mid)
  { kind: 'circle', x: 300, y: 520, radius: 42 },
  { kind: 'circle', x: 540, y: 420, radius: 46 },
  { kind: 'circle', x: 780, y: 520, radius: 42 },
  // Mid lane guides
  { kind: 'circle', x: 260, y: 820, radius: 34 },
  { kind: 'circle', x: 820, y: 820, radius: 34 },
  // Flipper-like angled guards (lower)
  { kind: 'rect', x: 330, y: 1180, width: 220, height: 26, angleDeg: 28 },
  { kind: 'rect', x: 750, y: 1180, width: 220, height: 26, angleDeg: -28 },
  // Center kicker
  { kind: 'circle', x: 540, y: 980, radius: 38 },
];

/** Independent copy so future extras-only edits never mutate DEMO_PINBALL_OBSTACLES. */
export const EXTRAS_PINBALL_OBSTACLES: ObstacleShape[] = DEMO_PINBALL_OBSTACLES.map((o) => ({ ...o }));

export const EXTRAS_POWER_UPS: PowerUpConfig[] = [
  { kind: 'health', x: 540, y: 1500 },
  { kind: 'health', x: 200, y: 1300 },
  { kind: 'health', x: 880, y: 1300 },
  { kind: 'strength', x: 540, y: 700 },
  { kind: 'strength', x: 200, y: 350 },
  { kind: 'strength', x: 880, y: 350 },
];

export const MINION_LEVEL_OBSTACLES: ObstacleShape[] = [
  { kind: 'rect', x: 226, y: 725, width: 328, height: 22, angleDeg: 59 },
  { kind: 'rect', x: 839, y: 692, width: 362, height: 22, angleDeg: 121 },
  { kind: 'rect', x: 354, y: 1157, width: 248, height: 22, angleDeg: 15 },
  { kind: 'rect', x: 727, y: 1375, width: 317, height: 22, angleDeg: -29 },
];

export const MINION_LEVEL_MINIONS: MinionConfig[] = [
  { x: 335, y: 437, radius: 22, hp: 50 },
  { x: 443, y: 528, radius: 22, hp: 50 },
  { x: 613, y: 534, radius: 22, hp: 50 },
  { x: 764, y: 424, radius: 22, hp: 50 },
];

export const MINION_LEVEL_POWER_UPS: PowerUpConfig[] = [
  { kind: 'health', x: 140, y: 1000 },
  { kind: 'health', x: 900, y: 1050 },
  { kind: 'health', x: 580, y: 1200 },
  { kind: 'health', x: 300, y: 1600 },
  { kind: 'health', x: 780, y: 1600 },
  { kind: 'strength', x: 150, y: 420 },
  { kind: 'strength', x: 900, y: 420 },
  { kind: 'strength', x: 540, y: 700 },
];

export const CAMPAIGNS: CampaignConfig[] = [
  {
    id: 'demo',
    name: 'Demo',
    locked: false,
    levels: [
      {
        id: 'nivel-vacio',
        name: 'Nivel Vacío',
        obstacles: [],
        bossShape: 'diamond',
      },
      {
        id: 'nivel-obstaculos',
        name: 'Nivel con Obstáculos',
        obstacles: DEMO_PINBALL_OBSTACLES,
        bossShape: 'square',
      },
      {
        id: 'nivel-extras',
        name: 'Nivel con Extras',
        obstacles: EXTRAS_PINBALL_OBSTACLES,
        boosters: [{ x: 540, y: 1350, width: 140, height: 36 }],
        powerUps: EXTRAS_POWER_UPS,
        bossShape: 'star',
      },
      {
        id: 'nivel-0',
        name: 'Nivel 0',
        obstacles: MINION_LEVEL_OBSTACLES,
        minions: MINION_LEVEL_MINIONS,
        powerUps: MINION_LEVEL_POWER_UPS,
        bossStart: { x: 532, y: 306 },
        playerStart: { x: 513, y: 1616 },
        bossShape: 'diamond',
      },
    ],
  },
  {
    id: 'historia-principal',
    name: 'Historia principal',
    locked: true,
    levels: [],
  },
];

export function getCampaignById(id: string): CampaignConfig | undefined {
  return CAMPAIGNS.find((c) => c.id === id);
}

export function getLevelConfig(campaignId: string, levelId: string): LevelConfig | undefined {
  return getCampaignById(campaignId)?.levels.find((l) => l.id === levelId);
}

export function getBossShape(level?: LevelConfig): BossShape {
  return level?.bossShape ?? 'diamond';
}

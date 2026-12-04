import { describe, it, expect } from 'vitest';
import { computeDamage, applyHeal, PLAYER_MAX_HP, HEAL_FRACTION } from './powerUps';

/**
 * Pure combat helpers for power-ups.
 * computeDamage preserves the historical speed<3 no-damage cut;
 * applyHeal restores a fixed fraction of max HP, capped at max.
 */
describe('computeDamage', () => {
  it.each<[string, number, boolean, number]>([
    ['speed10_withoutStrength_returns10', 10, false, 10],
    ['speed10_withStrength_returns12', 10, true, 12],
    ['speed2_withoutStrength_returns0', 2, false, 0],
    ['speed2_withStrength_returns0', 2, true, 0],
    ['speed3_withStrength_returns3', 3, true, 3],
    ['speed4_withStrength_returns5', 4, true, 5],
  ])('test_computeDamage_%s', (_case, speed, strengthActive, expected) => {
    expect(computeDamage(speed, strengthActive)).toBe(expected);
  });

  it('never returns negative damage', () => {
    expect(computeDamage(0, true)).toBeGreaterThanOrEqual(0);
  });
});

describe('applyHeal', () => {
  it.each<[string, number, number, number]>([
    ['hp100_max100_returns100', 100, 100, 100],
    ['hp50_max100_returns75', 50, 100, 75],
    ['hp80_max100_returns100', 80, 100, 100],
    ['hp95_max100_returns100', 95, 100, 100],
    ['hp0_max100_returns25', 0, 100, 25],
  ])('test_applyHeal_%s', (_case, hp, maxHp, expected) => {
    expect(applyHeal(hp, maxHp)).toBe(expected);
  });

  it('restores exactly HEAL_FRACTION of max HP', () => {
    expect(applyHeal(0, PLAYER_MAX_HP)).toBe(Math.round(PLAYER_MAX_HP * HEAL_FRACTION));
  });
});

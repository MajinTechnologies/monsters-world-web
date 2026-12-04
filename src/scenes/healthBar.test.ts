import { describe, it, expect } from 'vitest';
import { healthColor, HEALTH_GREEN, HEALTH_YELLOW, HEALTH_RED } from './healthBar';

/**
 * Pure color mapping for the battle health bar.
 * Thresholds: >50 green, >20 yellow, otherwise red.
 */
describe('healthColor', () => {
  it('test_healthColor_100_returnsGreen', () => {
    expect(healthColor(100)).toBe(HEALTH_GREEN);
  });

  it('test_healthColor_51_returnsGreen', () => {
    expect(healthColor(51)).toBe(HEALTH_GREEN);
  });

  it('test_healthColor_50_returnsYellow', () => {
    expect(healthColor(50)).toBe(HEALTH_YELLOW);
  });

  it('test_healthColor_21_returnsYellow', () => {
    expect(healthColor(21)).toBe(HEALTH_YELLOW);
  });

  it('test_healthColor_20_returnsRed', () => {
    expect(healthColor(20)).toBe(HEALTH_RED);
  });

  it('test_healthColor_0_returnsRed', () => {
    expect(healthColor(0)).toBe(HEALTH_RED);
  });

  it('exposes distinct health color constants', () => {
    expect(new Set([HEALTH_GREEN, HEALTH_YELLOW, HEALTH_RED]).size).toBe(3);
  });
});

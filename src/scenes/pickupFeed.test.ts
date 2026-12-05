import { describe, it, expect } from 'vitest';
import { formatPickupMessage } from './pickupFeed';
import { STRENGTH_PERCENT, STRENGTH_DURATION_MS } from './powerUps';

/**
 * Formato de los mensajes del log de pickups (NIT de Caronte).
 * formatPickupMessage es puro: solo depende del tipo y del HP curado.
 */
describe('formatPickupMessage', () => {
  it('test_formatPickupMessage_health_stillMissing_returnsHealedAmount', () => {
    expect(formatPickupMessage('health', 25)).toBe('Corazón +25 HP');
  });

  it('test_formatPickupMessage_health_lowHeal_returnsHealedAmount', () => {
    expect(formatPickupMessage('health', 7)).toBe('Corazón +7 HP');
  });

  it('test_formatPickupMessage_health_fullHp_returnsAtMaxMessage', () => {
    expect(formatPickupMessage('health', 0)).toBe('Corazón: vida al máximo');
  });

  it('test_formatPickupMessage_strength_returnsFixedBonusMessage', () => {
    expect(formatPickupMessage('strength', 0)).toBe('Llama: +25% fuerza (10s)');
  });

  it('test_formatPickupMessage_strength_matchesPowerUpConstants', () => {
    const expected = `Llama: +${STRENGTH_PERCENT}% fuerza (${STRENGTH_DURATION_MS / 1000}s)`;
    expect(formatPickupMessage('strength', 0)).toBe(expected);
  });
});

import { describe, expect, it } from 'vitest';
import { DoublePressGate } from '@/core/confirmKey';

describe('DoublePressGate', () => {
  it('arms on first press and confirms on second press within windowMs', () => {
    const gate = new DoublePressGate(2000);

    expect(gate.isArmed).toBe(false);
    expect(gate.press(1000)).toBe('armed');
    expect(gate.isArmed).toBe(true);

    expect(gate.press(2500)).toBe('confirmed');
    expect(gate.isArmed).toBe(false);
  });

  it('re-arms instead of confirming when windowMs has elapsed', () => {
    const gate = new DoublePressGate(2000);

    expect(gate.press(1000)).toBe('armed');
    expect(gate.press(3001)).toBe('armed');
    expect(gate.isArmed).toBe(true);
  });

  it('cancels pending confirmation', () => {
    const gate = new DoublePressGate(2000);

    gate.press(1000);
    gate.cancel();

    expect(gate.isArmed).toBe(false);
    expect(gate.press(1200)).toBe('armed');
  });

  it('expires only after windowMs has passed', () => {
    const gate = new DoublePressGate(2000);

    gate.press(1000);
    expect(gate.expireIfNeeded(2500)).toBe(false);
    expect(gate.isArmed).toBe(true);

    expect(gate.expireIfNeeded(3001)).toBe(true);
    expect(gate.isArmed).toBe(false);
  });
});

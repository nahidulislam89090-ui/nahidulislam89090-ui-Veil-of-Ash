import { describe, expect, it } from 'vitest';
import { AiGuard } from '@/ai/guard';

describe('AiGuard', () => {
  it('blocks concurrent requests while one is in flight', () => {
    const guard = new AiGuard({ minGapMs: 0 });

    expect(guard.beginRequest(1000)).toBe(true);
    expect(guard.isInFlight).toBe(true);
    expect(guard.beginRequest(1010)).toBe(false);

    guard.recordSuccess();
    expect(guard.isInFlight).toBe(false);
    expect(guard.beginRequest(1020)).toBe(true);
  });

  it('enforces a minimum gap between requests', () => {
    const guard = new AiGuard({ minGapMs: 3000 });

    expect(guard.beginRequest(1000)).toBe(true);
    guard.recordSuccess();

    expect(guard.beginRequest(2500)).toBe(false);
    expect(guard.beginRequest(4000)).toBe(true);
  });

  it('opens the circuit for cooldownAfterFailuresMs after 2 consecutive failures', () => {
    const guard = new AiGuard({
      maxConsecutiveFailures: 2,
      cooldownAfterFailuresMs: 60_000,
      minGapMs: 3000,
    });

    expect(guard.beginRequest(1000)).toBe(true);
    guard.recordFailure(1100);
    expect(guard.failures).toBe(1);

    expect(guard.beginRequest(5000)).toBe(true);
    guard.recordFailure(5100);
    expect(guard.failures).toBe(2);

    // Circuit is now open for 60s (until 65_100).
    expect(guard.beginRequest(20_000)).toBe(false);
    expect(guard.beginRequest(65_099)).toBe(false);

    // Cooldown elapsed: circuit closes and failure count resets.
    expect(guard.beginRequest(65_100)).toBe(true);
    expect(guard.failures).toBe(0);
  });

  it('resets consecutive failures on success', () => {
    const guard = new AiGuard({ maxConsecutiveFailures: 2, minGapMs: 1000 });

    expect(guard.beginRequest(1000)).toBe(true);
    guard.recordFailure(1100);
    expect(guard.failures).toBe(1);

    expect(guard.beginRequest(3000)).toBe(true);
    guard.recordSuccess();
    expect(guard.failures).toBe(0);

    // One more failure does not open the circuit because success reset it.
    expect(guard.beginRequest(5000)).toBe(true);
    guard.recordFailure(5100);
    expect(guard.beginRequest(7000)).toBe(true);
  });
});

export interface AiGuardOptions {
  maxConsecutiveFailures?: number;
  cooldownAfterFailuresMs?: number;
  minGapMs?: number;
}

/**
 * Pure rate-limiter and circuit-breaker for optional AI requests.
 *
 * Ensures:
 *  - at most one request is in flight at a time
 *  - a minimum gap between consecutive requests
 *  - after N consecutive failures, further requests are suppressed for a cooldown
 */
export class AiGuard {
  private readonly maxConsecutiveFailures: number;
  private readonly cooldownAfterFailuresMs: number;
  private readonly minGapMs: number;

  private inFlight = false;
  private consecutiveFailures = 0;
  private circuitOpenUntil: number | null = null;
  private lastRequestAt: number | null = null;

  constructor(options: AiGuardOptions = {}) {
    this.maxConsecutiveFailures = options.maxConsecutiveFailures ?? 2;
    this.cooldownAfterFailuresMs = options.cooldownAfterFailuresMs ?? 60_000;
    this.minGapMs = options.minGapMs ?? 3_000;
  }

  get isInFlight(): boolean {
    return this.inFlight;
  }

  get failures(): number {
    return this.consecutiveFailures;
  }

  canRequest(nowMs: number): boolean {
    if (this.inFlight) return false;

    if (this.circuitOpenUntil !== null) {
      if (nowMs < this.circuitOpenUntil) return false;
      this.circuitOpenUntil = null;
      this.consecutiveFailures = 0;
    }

    if (this.lastRequestAt !== null && nowMs - this.lastRequestAt < this.minGapMs) {
      return false;
    }

    return true;
  }

  beginRequest(nowMs: number): boolean {
    if (!this.canRequest(nowMs)) return false;
    this.inFlight = true;
    this.lastRequestAt = nowMs;
    return true;
  }

  recordSuccess(): void {
    this.inFlight = false;
    this.consecutiveFailures = 0;
    this.circuitOpenUntil = null;
  }

  recordFailure(nowMs: number): void {
    this.inFlight = false;
    this.consecutiveFailures += 1;
    if (this.consecutiveFailures >= this.maxConsecutiveFailures) {
      this.circuitOpenUntil = nowMs + this.cooldownAfterFailuresMs;
    }
  }
}

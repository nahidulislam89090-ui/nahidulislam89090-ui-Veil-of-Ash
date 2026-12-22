/**
 * Pure double-press confirmation gate for destructive shortcuts (like `R`).
 *
 * First press arms the gate; a second press within `windowMs` confirms it.
 */
export class DoublePressGate {
  private armedAt: number | null = null;

  constructor(private readonly windowMs = 2000) {}

  get isArmed(): boolean {
    return this.armedAt !== null;
  }

  /**
   * Record a press at `nowMs`.
   * Returns `'armed'` on the first press (or if the previous arm expired),
   * and `'confirmed'` when pressed again within `windowMs`.
   */
  press(nowMs: number): 'armed' | 'confirmed' {
    if (this.armedAt !== null && nowMs - this.armedAt <= this.windowMs) {
      this.armedAt = null;
      return 'confirmed';
    }
    this.armedAt = nowMs;
    return 'armed';
  }

  /** Clear armed state if `windowMs` has elapsed. Returns true when expired. */
  expireIfNeeded(nowMs: number): boolean {
    if (this.armedAt !== null && nowMs - this.armedAt > this.windowMs) {
      this.armedAt = null;
      return true;
    }
    return false;
  }

  /** Cancel any pending confirmation. */
  cancel(): void {
    this.armedAt = null;
  }
}

/**
 * Pure multi-touch pointer tracker keyed by pointer ID.
 *
 * Isolates simultaneous fingers so releasing one button never drops another
 * active input, and supports sliding/canceling/blur cleanup cleanly.
 */

export type TouchMoveAction = 'left' | 'right' | 'jump';

export class TouchPointerTracker {
  private readonly active = new Map<number, TouchMoveAction>();
  private readonly synthetic = new Set<TouchMoveAction>();
  private jumpQueuedCount = 0;

  /** Bind a pointer ID to an action. Returns true when a jump press was queued. */
  press(pointerId: number, action: TouchMoveAction): boolean {
    const previous = this.active.get(pointerId);
    this.active.set(pointerId, action);
    if (action === 'jump' && previous !== 'jump') {
      this.jumpQueuedCount += 1;
      return true;
    }
    return false;
  }

  /** Release a specific pointer ID. Returns the action it released, if any. */
  release(pointerId: number): TouchMoveAction | undefined {
    const action = this.active.get(pointerId);
    if (action !== undefined) this.active.delete(pointerId);
    return action;
  }

  /**
   * Legacy boolean setter (kept for callers without pointer IDs).
   * Does not interfere with tracked pointer IDs.
   */
  setAction(action: TouchMoveAction, down: boolean): boolean {
    if (down) {
      const wasDown = this.isDown(action);
      this.synthetic.add(action);
      if (action === 'jump' && !wasDown) {
        this.jumpQueuedCount += 1;
        return true;
      }
      return false;
    }
    this.synthetic.delete(action);
    return false;
  }

  isDown(action: TouchMoveAction): boolean {
    if (this.synthetic.has(action)) return true;
    for (const current of this.active.values()) {
      if (current === action) return true;
    }
    return false;
  }

  /** True if any pointer or synthetic state is currently holding the action. */
  consumeJump(): boolean {
    if (this.jumpQueuedCount <= 0) return false;
    this.jumpQueuedCount -= 1;
    return true;
  }

  /** Pointer IDs currently holding a given action (useful for visual state). */
  countFor(action: TouchMoveAction): number {
    let count = this.synthetic.has(action) ? 1 : 0;
    for (const current of this.active.values()) {
      if (current === action) count += 1;
    }
    return count;
  }

  get activeCount(): number {
    return this.active.size + this.synthetic.size;
  }

  clear(): void {
    this.active.clear();
    this.synthetic.clear();
    this.jumpQueuedCount = 0;
  }
}

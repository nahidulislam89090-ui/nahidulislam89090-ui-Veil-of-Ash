/**
 * One global input abstraction: keyboard today, touch (and whatever you add)
 * behind the same four intents.
 *
 * Game code never asks "is Space down?" — it asks for the *intent*:
 * `input.left`, `input.right`, `input.jumpHeld`, `input.consumeJump()`.
 */

import { TouchPointerTracker, type TouchMoveAction } from '@/systems/touchTracker';

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const JUMP_KEYS = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];
const INTERACT_KEYS = ['KeyE'];

const CAPTURED = new Set([...LEFT_KEYS, ...RIGHT_KEYS, ...DOWN_KEYS, ...JUMP_KEYS, ...INTERACT_KEYS]);

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private interactQueued = false;
  private enabled = false;
  private readonly touchTracker = new TouchPointerTracker();

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('pagehide', this.onBlur);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!this.enabled || event.ctrlKey || event.altKey || event.metaKey) return;
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      if (event.repeat) return;
      this.held.add(event.code);
      if (JUMP_KEYS.includes(event.code)) this.jumpQueued = true;
      if (INTERACT_KEYS.includes(event.code)) this.interactQueued = true;
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (CAPTURED.has(event.code)) {
      if (this.enabled && !event.ctrlKey && !event.altKey && !event.metaKey) event.preventDefault();
      this.held.delete(event.code);
    }
  };

  private onBlur = (): void => {
    this.clearTransient();
  };

  private onVisibilityChange = (): void => {
    if (typeof document !== 'undefined' && document.hidden) {
      this.clearTransient();
    }
  };

  get left(): boolean {
    return this.touchTracker.isDown('left') || LEFT_KEYS.some((k) => this.held.has(k));
  }

  get right(): boolean {
    return this.touchTracker.isDown('right') || RIGHT_KEYS.some((k) => this.held.has(k));
  }

  get down(): boolean {
    return DOWN_KEYS.some((k) => this.held.has(k));
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.touchTracker.isDown('jump') || JUMP_KEYS.some((k) => this.held.has(k));
  }

  /**
   * Returns true exactly once per jump press. The player calls this every
   * frame; the result feeds the jump buffer.
   */
  consumeJump(): boolean {
    if (this.touchTracker.consumeJump()) {
      this.jumpQueued = false;
      return true;
    }
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  consumeInteract(): boolean {
    if (!this.interactQueued) return false;
    this.interactQueued = false;
    return true;
  }

  requestInteract(): void {
    if (this.enabled) this.interactQueued = true;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.clearTransient();
  }

  /** Called by on-screen touch buttons without a pointer ID. */
  setTouch(action: TouchMoveAction, down: boolean): void {
    if (this.touchTracker.setAction(action, down)) {
      this.jumpQueued = true;
    }
  }

  /** Bind a specific pointer ID to a movement/jump touch action. */
  setTouchPointer(pointerId: number, action: TouchMoveAction, down: boolean): void {
    if (down) {
      if (this.touchTracker.press(pointerId, action)) {
        this.jumpQueued = true;
      }
    } else {
      this.touchTracker.release(pointerId);
    }
  }

  /** Release a specific pointer ID regardless of which button it started on. */
  releaseTouchPointer(pointerId: number): TouchMoveAction | undefined {
    return this.touchTracker.release(pointerId);
  }

  /** Release all active touch pointers (used on pause, blur, cancel, shutdown). */
  clearTouch(): void {
    this.touchTracker.clear();
  }

  /** Drop transient state between levels so a held key or touch does not leak. */
  clearTransient(): void {
    this.jumpQueued = false;
    this.interactQueued = false;
    this.held.clear();
    this.touchTracker.clear();
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pagehide', this.onBlur);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
  }
}

export const input = new InputManager();

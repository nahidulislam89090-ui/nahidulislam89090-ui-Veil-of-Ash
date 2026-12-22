import { describe, expect, it } from 'vitest';
import { TouchPointerTracker } from '@/systems/touchTracker';
import { input } from '@/systems/InputManager';

describe('TouchPointerTracker', () => {
  it('supports simultaneous movement and jump with distinct pointer IDs', () => {
    const tracker = new TouchPointerTracker();

    expect(tracker.press(1, 'right')).toBe(false);
    expect(tracker.press(2, 'jump')).toBe(true);

    expect(tracker.isDown('right')).toBe(true);
    expect(tracker.isDown('jump')).toBe(true);
    expect(tracker.isDown('left')).toBe(false);
    expect(tracker.consumeJump()).toBe(true);
    expect(tracker.consumeJump()).toBe(false);

    // Releasing jump must not drop right movement.
    expect(tracker.release(2)).toBe('jump');
    expect(tracker.isDown('jump')).toBe(false);
    expect(tracker.isDown('right')).toBe(true);

    expect(tracker.release(1)).toBe('right');
    expect(tracker.isDown('right')).toBe(false);
    expect(tracker.activeCount).toBe(0);
  });

  it('queues a second jump tap for double jump while moving', () => {
    const tracker = new TouchPointerTracker();

    tracker.press(10, 'right');
    tracker.press(20, 'jump');
    expect(tracker.consumeJump()).toBe(true);

    tracker.release(20);
    expect(tracker.isDown('right')).toBe(true);
    expect(tracker.isDown('jump')).toBe(false);

    tracker.press(21, 'jump');
    expect(tracker.consumeJump()).toBe(true);
    expect(tracker.isDown('right')).toBe(true);
  });

  it('keeps an action held if one of two fingers on the same action lifts', () => {
    const tracker = new TouchPointerTracker();

    tracker.press(1, 'left');
    tracker.press(2, 'left');
    expect(tracker.countFor('left')).toBe(2);

    tracker.release(1);
    expect(tracker.isDown('left')).toBe(true);
    expect(tracker.countFor('left')).toBe(1);

    tracker.release(2);
    expect(tracker.isDown('left')).toBe(false);
  });

  it('switches cleanly when the same pointer ID moves between actions', () => {
    const tracker = new TouchPointerTracker();

    tracker.press(5, 'left');
    expect(tracker.isDown('left')).toBe(true);

    tracker.press(5, 'right');
    expect(tracker.isDown('left')).toBe(false);
    expect(tracker.isDown('right')).toBe(true);
  });

  it('clears all held actions and queued jumps on clear()', () => {
    const tracker = new TouchPointerTracker();

    tracker.press(1, 'right');
    tracker.press(2, 'jump');
    tracker.setAction('left', true);

    tracker.clear();

    expect(tracker.isDown('left')).toBe(false);
    expect(tracker.isDown('right')).toBe(false);
    expect(tracker.isDown('jump')).toBe(false);
    expect(tracker.consumeJump()).toBe(false);
    expect(tracker.activeCount).toBe(0);
  });
});

describe('InputManager touch integration', () => {
  it('handles simultaneous pointer movement + jump and cleans up on clearTransient', () => {
    input.setEnabled(true);

    input.setTouchPointer(1, 'right', true);
    input.setTouchPointer(2, 'jump', true);

    expect(input.right).toBe(true);
    expect(input.jumpHeld).toBe(true);
    expect(input.consumeJump()).toBe(true);

    // Release jump pointer while movement continues.
    input.releaseTouchPointer(2);
    expect(input.jumpHeld).toBe(false);
    expect(input.right).toBe(true);

    // Focus loss / scene change cleanup.
    input.clearTransient();
    expect(input.left).toBe(false);
    expect(input.right).toBe(false);
    expect(input.jumpHeld).toBe(false);
    expect(input.consumeJump()).toBe(false);
  });

  it('clears touch inputs when disabled between scenes', () => {
    input.setEnabled(true);
    input.setTouchPointer(3, 'left', true);
    input.setTouchPointer(4, 'jump', true);

    input.setEnabled(false);

    expect(input.left).toBe(false);
    expect(input.jumpHeld).toBe(false);
    expect(input.consumeJump()).toBe(false);
  });

  it('preserves legacy setTouch behavior without breaking pointer-tracked input', () => {
    input.setEnabled(true);
    input.setTouchPointer(7, 'right', true);
    input.setTouch('jump', true);

    expect(input.right).toBe(true);
    expect(input.jumpHeld).toBe(true);
    expect(input.consumeJump()).toBe(true);

    input.setTouch('jump', false);
    expect(input.jumpHeld).toBe(false);
    expect(input.right).toBe(true);

    input.clearTransient();
    expect(input.right).toBe(false);
  });
});

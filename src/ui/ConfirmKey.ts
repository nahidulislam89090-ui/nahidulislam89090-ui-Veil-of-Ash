import Phaser from 'phaser';
import { DoublePressGate } from '@/core/confirmKey';

export interface ConfirmKeyOptions {
  /** KeyboardEvent.code to confirm, e.g. `'KeyR'`. */
  code: string;
  windowMs?: number;
  shouldIgnore?: () => boolean;
  onArm: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface ConfirmKeyHandle {
  isArmed: () => boolean;
  cancel: () => void;
}

/**
 * Binds a double-press confirmation key to a Phaser Scene and cleans up
 * timers and keyboard listeners automatically on scene shutdown.
 */
export function bindConfirmKey(scene: Phaser.Scene, options: ConfirmKeyOptions): ConfirmKeyHandle {
  const windowMs = options.windowMs ?? 2000;
  const gate = new DoublePressGate(windowMs);
  let timer: Phaser.Time.TimerEvent | undefined;

  const cancel = () => {
    if (!gate.isArmed) return;
    gate.cancel();
    timer?.remove(false);
    timer = undefined;
    options.onCancel();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (options.shouldIgnore?.()) return;

    if (event.code === options.code) {
      if (event.repeat) return;
      if (gate.press(scene.time.now) === 'confirmed') {
        timer?.remove(false);
        timer = undefined;
        options.onConfirm();
      } else {
        timer?.remove(false);
        timer = scene.time.delayedCall(windowMs, cancel);
        options.onArm();
      }
      return;
    }

    if (gate.isArmed) {
      cancel();
    }
  };

  scene.input.keyboard?.on('keydown', onKeyDown);

  scene.events.once('shutdown', () => {
    gate.cancel();
    timer?.remove(false);
    timer = undefined;
    scene.input.keyboard?.off('keydown', onKeyDown);
  });

  return {
    isArmed: () => gate.isArmed,
    cancel,
  };
}

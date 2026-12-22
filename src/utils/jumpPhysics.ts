import { GAME } from '@/config/game';
import { TUNING } from '@/config/physics';

export interface JumpReach {
  /** Time from take-off until the player descends through the target height. */
  timeSeconds: number;
  /** Best-case horizontal travel while holding a direction at max run speed. */
  distancePx: number;
}

/**
 * Simulate the controller's maximum-height jump sequence at the game's physics
 * rate. The air jump is spent at the first apex, exactly as Player permits it.
 * A positive `risePx` means the destination is above the launch surface.
 * The result assumes the player can reach maxRun before take-off; maps provide
 * at least a tile of runway on their supported routes.
 */
export function jumpReach(risePx: number, doubleJump: boolean): JumpReach | null {
  const dt = 1 / GAME.FPS;
  const targetY = -risePx;
  let y = 0;
  let velocityY = -TUNING.jumpVelocity;
  let usedAirJump = false;
  let timeSeconds = 0;
  let highestRisePx = 0;
  const maxSteps = GAME.FPS * 8;

  for (let frame = 0; frame < maxSteps; frame += 1) {
    // Player.update spends its one air jump after the first arc reaches its apex.
    if (doubleJump && !usedAirJump && velocityY >= 0) {
      velocityY = -TUNING.jumpVelocity * 0.9;
      usedAirJump = true;
    }

    velocityY = Math.min(TUNING.maxFall, velocityY + TUNING.gravity * dt);
    y += velocityY * dt;
    timeSeconds += dt;
    highestRisePx = Math.max(highestRisePx, -y);

    if (y <= targetY || highestRisePx + 0.01 < risePx) continue;
    if (velocityY <= 0) continue;

    return { timeSeconds, distancePx: TUNING.maxRun * timeSeconds };
  }

  return null;
}

/** Highest destination surface that the frame-stepped controller can clear. */
export function maximumJumpRise(doubleJump: boolean): number {
  let low = 0;
  let high = JUMP_PHYSICS.doubleJumpRisePx + 16;
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    if (jumpReach(mid, doubleJump)) low = mid;
    else high = mid;
  }
  return low;
}

export const JUMP_PHYSICS = {
  oneJumpRisePx: (TUNING.jumpVelocity ** 2) / (2 * TUNING.gravity),
  doubleJumpRisePx:
    (TUNING.jumpVelocity ** 2 + (TUNING.jumpVelocity * 0.9) ** 2) /
    (2 * TUNING.gravity),
  bodyWidthPx: 16,
} as const;

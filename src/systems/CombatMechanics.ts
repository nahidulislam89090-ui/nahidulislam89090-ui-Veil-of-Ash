export interface CombatRect { x: number; y: number; width: number; height: number }

export interface DamageableTarget {
  alive: boolean;
  interactive: boolean;
  hp: number;
  takeHit(amount: number, time: number): boolean;
}

/** Shared cooldown clock used by keyboard and touch-triggered abilities. */
export class CooldownLedger<Ability extends string> {
  private readonly readyAt = new Map<Ability, number>();

  constructor(private readonly durations: Record<Ability, number>) {}

  tryUse(ability: Ability, time: number): boolean {
    if (time < (this.readyAt.get(ability) ?? 0)) return false;
    this.readyAt.set(ability, time + this.durations[ability]);
    return true;
  }

  remaining(ability: Ability, time: number): number {
    return Math.max(0, (this.readyAt.get(ability) ?? 0) - time);
  }
}

/** 72px frontal reach, centered on the torso with a 50px vertical window. */
export function katanaHitbox(x: number, y: number, direction: number): CombatRect {
  return {
    x: direction >= 0 ? x + 5 : x - 77,
    y: y - 25,
    width: 72,
    height: 50,
  };
}

/** Swept projectile bounds prevent a fast shuriken tunnelling through a target. */
export function projectileSweep(fromX: number, toX: number, y: number, radius = 8): CombatRect {
  return {
    x: Math.min(fromX, toX) - radius,
    y: y - radius,
    width: Math.abs(toX - fromX) + radius * 2,
    height: radius * 2,
  };
}

export function intersectsRect(a: CombatRect, b: CombatRect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y;
}

/** Applies damage through the enemy's own invulnerability/defeat behavior. */
export function applyCombatDamage(target: DamageableTarget, amount: number, time: number): {
  hit: boolean;
  defeated: boolean;
} {
  if (!target.alive || !target.interactive) return { hit: false, defeated: false };
  const hp = target.hp;
  const defeated = target.takeHit(amount, time);
  return { hit: target.hp < hp || defeated, defeated };
}

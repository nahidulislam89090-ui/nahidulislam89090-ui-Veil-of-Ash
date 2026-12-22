import { describe, expect, it } from 'vitest';
import {
  applyCombatDamage,
  CooldownLedger,
  intersectsRect,
  katanaHitbox,
  projectileSweep,
} from '@/systems/CombatMechanics';

describe('combat mechanics', () => {
  it('uses J/K attack cooldowns without consuming an early repeat', () => {
    const cooldowns = new CooldownLedger({ katana: 420, shuriken: 560 });
    expect(cooldowns.tryUse('katana', 1000)).toBe(true);
    expect(cooldowns.remaining('katana', 1100)).toBe(320);
    expect(cooldowns.tryUse('katana', 1419)).toBe(false);
    expect(cooldowns.tryUse('katana', 1420)).toBe(true);
    expect(cooldowns.tryUse('shuriken', 2000)).toBe(true);
    expect(cooldowns.remaining('shuriken', 2559)).toBe(1);
    expect(cooldowns.tryUse('shuriken', 2560)).toBe(true);
  });

  it('creates a bounded katana hitbox in front of the player in either direction', () => {
    const right = katanaHitbox(100, 200, 1);
    const left = katanaHitbox(100, 200, -1);
    expect(right).toEqual({ x: 105, y: 175, width: 72, height: 50 });
    expect(left).toEqual({ x: 23, y: 175, width: 72, height: 50 });
    expect(intersectsRect(right, { x: 150, y: 190, width: 20, height: 26 })).toBe(true);
    expect(intersectsRect(right, { x: 180, y: 190, width: 20, height: 26 })).toBe(false);
    expect(intersectsRect(left, { x: 40, y: 190, width: 20, height: 26 })).toBe(true);
  });

  it('sweeps fast shuriken movement so a thin target cannot be skipped', () => {
    const forward = projectileSweep(100, 136, 80);
    const backward = projectileSweep(136, 100, 80);
    const thinTarget = { x: 116, y: 76, width: 4, height: 8 };
    expect(intersectsRect(forward, thinTarget)).toBe(true);
    expect(intersectsRect(backward, thinTarget)).toBe(true);
    expect(intersectsRect(forward, { x: 160, y: 76, width: 4, height: 8 })).toBe(false);
  });

  it('applies enemy damage once per accepted hit and reports defeat', () => {
    const enemy = {
      alive: true,
      interactive: true,
      hp: 2,
      takeHit(amount: number) {
        this.hp -= amount;
        if (this.hp <= 0) this.alive = false;
        return !this.alive;
      },
    };
    expect(applyCombatDamage(enemy, 1, 100)).toEqual({ hit: true, defeated: false });
    expect(enemy.hp).toBe(1);
    expect(applyCombatDamage(enemy, 1, 600)).toEqual({ hit: true, defeated: true });
    expect(enemy.alive).toBe(false);
    expect(applyCombatDamage(enemy, 1, 1200)).toEqual({ hit: false, defeated: false });
  });
});

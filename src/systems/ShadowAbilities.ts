import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { playSfx } from '@/core/sfx';
import { gameState } from '@/systems/GameState';
import {
  applyCombatDamage,
  CooldownLedger,
  intersectsRect,
  katanaHitbox,
  projectileSweep,
  type CombatRect,
} from '@/systems/CombatMechanics';
import type { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

export type Ability = 'pulse' | 'dash' | 'echo' | 'surge' | 'katana' | 'shuriken';
const COOLDOWN: Record<Ability, number> = {
  pulse: 360,
  dash: 1200,
  echo: 1000,
  surge: 6000,
  katana: 420,
  shuriken: 560,
};
const ABILITY_LIST: readonly Ability[] = Object.keys(COOLDOWN) as Ability[];

interface Echo { x: number; y: number; dir: number; life: number; hit: Set<Enemy> }
interface Shuriken { x: number; y: number; dir: number; life: number; rotation: number }
interface AbilityEffect { x: number; y: number; dir: number; until: number; kind: 'pulse' | 'surge' | 'katana' }

/** Combat input, cooldowns, hit areas and short-lived visual effects. */
export class ShadowAbilities {
  private readonly cooldowns = new CooldownLedger(COOLDOWN);
  private readonly keys: Record<Ability, Phaser.Input.Keyboard.Key>;
  private readonly queued = new Set<Ability>();
  private echoes: Echo[] = [];
  private shurikens: Shuriken[] = [];
  private readonly graphics: Phaser.GameObjects.Graphics;
  private effect?: AbilityEffect;

  constructor(private readonly scene: GameScene) {
    const keyboard = scene.input.keyboard!;
    this.keys = {
      pulse: keyboard.addKey('F'),
      dash: keyboard.addKey('Q'),
      echo: keyboard.addKey('G'),
      surge: keyboard.addKey('H'),
      katana: keyboard.addKey('J'),
      shuriken: keyboard.addKey('K'),
    };
    this.graphics = scene.add.graphics().setDepth(DEPTH.effects);
  }

  request(ability: Ability): void { this.queued.add(ability); }
  remaining(ability: Ability, time: number): number { return this.cooldowns.remaining(ability, time); }

  update(time: number, delta: number): void {
    for (let i = 0; i < ABILITY_LIST.length; i += 1) {
      const ability = ABILITY_LIST[i];
      const pressed = Phaser.Input.Keyboard.JustDown(this.keys[ability]);
      if ((pressed || this.queued.has(ability)) && this.cooldowns.tryUse(ability, time)) {
        this.activate(ability, time);
      }
    }
    this.queued.clear();
    this.graphics.clear();
    this.drawEffect(time);
    this.updateEchoes(time, delta);
    this.updateShurikens(time, delta);
  }

  private drawEffect(time: number): void {
    const effect = this.effect;
    if (!effect || time >= effect.until) return;
    const progress = 1 - (effect.until - time) / (effect.kind === 'katana' ? 170 : 180);
    const alpha = Math.max(0, 1 - progress);
    if (effect.kind === 'surge') {
      this.graphics.lineStyle(4, 0xe6b37c, alpha);
      this.graphics.strokeCircle(effect.x, effect.y, 130 * (1 - alpha * 0.35));
    } else if (effect.kind === 'pulse') {
      this.graphics.lineStyle(4, 0xe6b37c, alpha);
      this.graphics.strokeEllipse(effect.x + effect.dir * 32, effect.y, 58, 40);
    } else {
      const start = -1.25 + progress * 0.35;
      const end = 0.85 + progress * 0.35;
      this.graphics.lineStyle(5, 0xf4d9a2, alpha);
      let prevX = 0;
      let prevY = 0;
      for (let i = 0; i <= 10; i += 1) {
        const angle = start + (end - start) * (i / 10);
        const px = effect.x + effect.dir * Math.cos(angle) * 62;
        const py = effect.y + Math.sin(angle) * 43;
        if (i > 0) this.graphics.lineBetween(prevX, prevY, px, py);
        prevX = px;
        prevY = py;
      }
    }
  }

  private updateEchoes(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.echoes = this.echoes.filter((echo) => {
      const previous = echo.x;
      echo.x += echo.dir * 430 * dt;
      echo.life -= delta;
      const zone = projectileSweep(previous, echo.x, echo.y, 8);
      for (const enemy of this.scene.groups.enemies.getChildren() as Enemy[]) {
        if (!enemy.alive || !enemy.interactive || echo.hit.has(enemy)) continue;
        if (intersectsRect(zone, enemy.body)) {
          echo.hit.add(enemy);
          this.damage(enemy, 1, time);
          return false;
        }
      }
      if (this.scene.hitMaster(zone as Phaser.Geom.Rectangle, 1, time)) return false;
      this.graphics.lineStyle(2, 0xd59968, 0.8).strokeCircle(echo.x, echo.y, 7);
      this.graphics.fillStyle(0xb14a43, 0.8).fillCircle(echo.x, echo.y, 4);
      return echo.life > 0;
    });
  }

  private updateShurikens(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.shurikens = this.shurikens.filter((projectile) => {
      const previousX = projectile.x;
      projectile.x += projectile.dir * 720 * dt;
      projectile.rotation += projectile.dir * delta * 0.025;
      projectile.life -= delta;
      const zone = projectileSweep(previousX, projectile.x, projectile.y, 8);
      for (const enemy of this.scene.groups.enemies.getChildren() as Enemy[]) {
        if (!enemy.alive || !enemy.interactive || !intersectsRect(zone, enemy.body)) continue;
        this.damage(enemy, 1, time);
        return false;
      }
      if (this.hitsPlatform(zone)) return false;
      if (this.scene.hitMaster(zone as Phaser.Geom.Rectangle, 1, time)) return false;
      this.drawShuriken(projectile);
      return projectile.life > 0 && projectile.x >= 0 && projectile.x <= this.scene.level.widthPx;
    });
  }

  private drawShuriken(projectile: Shuriken): void {
    this.graphics.lineStyle(2, 0xdce8ed, 0.95);
    for (let i = 0; i < 4; i += 1) {
      const angle = projectile.rotation + (Math.PI * i) / 4;
      const dx = Math.cos(angle) * 8;
      const dy = Math.sin(angle) * 8;
      this.graphics.lineBetween(projectile.x - dx, projectile.y - dy, projectile.x + dx, projectile.y + dy);
    }
    this.graphics.fillStyle(0xf5d9a2, 1).fillCircle(projectile.x, projectile.y, 2.2);
  }

  private hitsPlatform(zone: CombatRect): boolean {
    const platforms = [
      ...this.scene.level.solids.getChildren(),
      ...this.scene.level.oneways.getChildren(),
      ...this.scene.groups.platforms.getChildren(),
      ...this.scene.groups.fixedPlatforms.getChildren(),
    ];
    return platforms.some((platform) => {
      const body = (platform as Phaser.GameObjects.GameObject & { body?: Phaser.Physics.Arcade.Body }).body;
      return Boolean(body?.enable && intersectsRect(zone, body));
    });
  }

  private activate(ability: Ability, time: number): void {
    const player = this.scene.player;
    const dir = player.direction;
    const x = player.x;
    const y = player.y;
    if (ability === 'dash') {
      player.dash(time);
      playSfx(this.scene, 'dash');
      return;
    }
    if (ability === 'echo') {
      this.echoes.push({ x: x + dir * 15, y, dir, life: 550, hit: new Set() });
      playSfx(this.scene, 'echo');
      return;
    }
    if (ability === 'shuriken') {
      this.shurikens.push({ x: x + dir * 18, y: y - 5, dir, life: 1000, rotation: 0 });
      this.animateAttack(dir * -12, 55);
      playSfx(this.scene, 'shuriken');
      return;
    }
    if (ability === 'katana') {
      const zone = katanaHitbox(x, y, dir);
      this.effect = { x, y, dir, until: time + 170, kind: 'katana' };
      this.animateAttack(dir * 24, 65);
      for (const enemy of this.scene.groups.enemies.getChildren() as Enemy[]) {
        if (enemy.alive && enemy.interactive && intersectsRect(zone, enemy.body)) this.damage(enemy, 1, time);
      }
      this.scene.hitMaster(zone as Phaser.Geom.Rectangle, 1, time);
      playSfx(this.scene, 'katana');
      return;
    }

    this.effect = { x, y, dir, until: time + 180, kind: ability };
    const zone: CombatRect = ability === 'surge'
      ? { x: x - 130, y: y - 100, width: 260, height: 200 }
      : { x: dir > 0 ? x + 4 : x - 62, y: y - 20, width: 58, height: 40 };
    for (const enemy of this.scene.groups.enemies.getChildren() as Enemy[]) {
      if (enemy.alive && enemy.interactive && intersectsRect(zone, enemy.body)) this.damage(enemy, ability === 'surge' ? 2 : 1, time);
    }
    this.scene.hitMaster(zone as Phaser.Geom.Rectangle, ability === 'surge' ? 2 : 1, time);
    playSfx(this.scene, ability);
  }

  private animateAttack(angle: number, duration: number): void {
    const player = this.scene.player;
    this.scene.tweens.add({
      targets: player,
      angle,
      duration,
      yoyo: true,
      onComplete: () => { if (player.active) player.setAngle(0); },
    });
  }

  private damage(enemy: Enemy, amount: number, time: number): void {
    const result = applyCombatDamage(enemy, amount, time);
    if (result.defeated) gameState.addScore(enemy.points);
  }

  destroy(): void {
    this.graphics.destroy();
    this.echoes = [];
    this.shurikens = [];
  }
}

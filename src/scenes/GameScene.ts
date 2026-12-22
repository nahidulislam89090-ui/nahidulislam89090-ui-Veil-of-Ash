import { ShadowAbilities } from '@/systems/ShadowAbilities';
import Phaser from 'phaser';
import { ShadowMaster } from '@/entities/ShadowMaster';
import { setMusicMode } from '@/core/music';
import { askLines } from '@/ai/client';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { initSfxUnlock, playSfx, toggleMute } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { bindConfirmKey, type ConfirmKeyHandle } from '@/ui/ConfirmKey';
import { TuningPanel } from '@/ui/TuningPanel';
import { isTouchDevice, particleScale } from '@/utils/mobile';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  fixedPlatforms: Phaser.Physics.Arcade.StaticGroup;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  abilities?: ShadowAbilities;
  private master?: ShadowMaster;
  private lastGateHint = -10000;
  private npcPrompt?: Phaser.GameObjects.Text;
  private finished = false;
  private dying = false;
  private pauseRequested = false;
  private aliveInScene = true;
  private tuning?: TuningPanel;
  private confirmRestart?: ConfirmKeyHandle;
  private restartNotice?: Phaser.GameObjects.Text;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.pauseRequested = false;
    this.aliveInScene = true;
    this.platformPrev.clear();
    gameState.startLevel(def.id);
    input.setEnabled(true);

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE, def.id);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      fixedPlatforms: this.physics.add.staticGroup(),
    };

    this.level = new LevelManager(this, def);
    this.level.build();
    this.master = def.id === "1-10" ? new ShadowMaster(this) : undefined;
    this.lastGateHint = -10000;

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);
    const useTouch = isTouchDevice();
    this.npcPrompt = this.add.text(0, 0, useTouch ? 'Tap · Talk' : 'E · Talk', {
      fontFamily: GAME.MONO, fontSize: useTouch ? '14px' : '13px', color: '#f4d3a7',
      backgroundColor: '#211820ee', padding: useTouch ? { x: 12, y: 8 } : { x: 7, y: 4 },
    }).setOrigin(0.5, 1).setDepth(DEPTH.npcs + 2).setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.npcPrompt.on('pointerdown', () => input.requestInteract());

    const suspendInput = () => input.setEnabled(false);
    const resumeInput = () => { this.pauseRequested = false; input.setEnabled(true); };
    this.events.on('pause', suspendInput);
    this.events.on('resume', resumeInput);

    this.setupCamera();
    this.setupCollisions();
    this.abilities = new ShadowAbilities(this);

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });


    this.bindKeys();
    initSfxUnlock();

    const deaths = Math.max(0, 3 - gameState.lives);
    if (deaths >= 2 && this.groups.npcs.getLength() > 0) {
      void this.fetchAiNpcHint(deaths).catch(() => {});
    }

    this.events.once('shutdown', () => {
      input.setEnabled(false);
      this.events.off('pause', suspendInput);
      this.events.off('resume', resumeInput);
      this.npcPrompt = undefined;
      this.aliveInScene = false;
      setMusicMode('journey');
      this.master = undefined;
      this.abilities?.destroy();
      this.abilities = undefined;
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
      this.restartNotice?.destroy();
      this.restartNotice = undefined;
      this.confirmRestart = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;


    this.player.update(time, delta);
    this.updateNpcInteraction(time);
    this.abilities?.update(time, delta);
    this.master?.update(time, delta);
    this.carryRiders();

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    const useTouch = isTouchDevice();
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    // Keep the player slightly higher on touch screens so ground/hazards stay above controls.
    if (useTouch) {
      cam.setFollowOffset(0, -28);
      cam.setDeadzone(115, 72);
    } else {
      cam.setDeadzone(150, 90);
    }
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(this.player, this.groups.fixedPlatforms);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.fixedPlatforms);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });


    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        if (this.master && !this.master.defeated) {
          if (this.time.now - this.lastGateHint > 2500) {
            this.lastGateHint = this.time.now;
            bus.emit('toast', { text: 'Defeat the Shadow Master to open the gate.' });
          }
          return;
        }
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.restartNotice = this.add
      .text(GAME.WIDTH / 2, 74, 'Restart level? Press R again to confirm, Esc to cancel.', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#ffe9a8',
        backgroundColor: '#0b1220dd',
        padding: { x: 14, y: 7 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setVisible(false);

    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.confirmRestart?.isArmed()) {
        this.confirmRestart.cancel();
        return;
      }
      this.requestPause();
    });
    this.input.keyboard?.on('keydown-P', () => this.requestPause());

    this.confirmRestart = bindConfirmKey(this, {
      code: 'KeyR',
      windowMs: 2000,
      shouldIgnore: () => this.finished,
      onArm: () => this.restartNotice?.setVisible(true),
      onCancel: () => this.restartNotice?.setVisible(false),
      onConfirm: () => {
        this.restartNotice?.setVisible(false);
        this.scene.restart({ levelId: this.levelDef.id });
      },
    });

    this.input.keyboard?.on('keydown-M', () => {
      const nowMuted = toggleMute();
      bus.emit('toast', { text: nowMuted ? 'Audio muted (M)' : 'Audio unmuted (M)' });
    });

    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------- interaction */

  private updateNpcInteraction(time: number): void {
    let nearest: Npc | undefined;
    let bestDistance = 56 * 56;
    for (const object of this.groups.npcs.getChildren()) {
      const npc = object as Npc;
      if (!npc.active || !npc.visible || !npc.body.enable) continue;
      const dx = npc.x - this.player.x;
      const dy = npc.y - this.player.y;
      if (Math.abs(dy) > 40) continue;
      const distance = dx*dx + dy*dy;
      if (distance < bestDistance) {
        nearest = npc;
        bestDistance = distance;
      }
    }
    if (nearest) this.npcPrompt?.setPosition(nearest.x, nearest.y - 25).setVisible(true);
    else this.npcPrompt?.setVisible(false);

    // Consume even when nobody is nearby, so a press cannot trigger later.
    if (input.consumeInteract()) nearest?.talk(time);
  }

  hitMaster(zone: Phaser.Geom.Rectangle, damage: number, time: number): boolean {
    if (!this.master || this.master.defeated || !this.master.intersects(zone)) return false;
    return this.master.takeHit(damage, time);
  }

  hurtFromMaster(x: number, time: number): void {
    if (this.finished || this.dying || !this.player.hurt(x, time)) return;
    playSfx(this, 'hurt');
    this.burst(this.player.x, this.player.y, 0xca5748, 6);
    if (!gameState.loseLife()) this.gameOver();
  }

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    gameState.addCoin();
    playSfx(this, 'coin');
    this.burst(coin.x, coin.y, 0xffd166, 8);
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive || !enemy.interactive) return;

    const player = this.player;
    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      enemy.kill();
      player.bounce();
      gameState.addScore(enemy.points);
      playSfx(this, 'stomp');
      this.burst(enemy.x, enemy.y, 0x9a6cff, 10);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    playSfx(this, 'hurt');
    this.burst(player.x, player.y, 0xff6b6b, 5);
    if (!gameState.loseLife()) this.gameOver();
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    playSfx(this, 'death');
    this.burst(this.player.x, this.player.y, 0xff6b6b, 12);
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    playSfx(this, 'complete');
    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private async fetchAiNpcHint(deaths: number): Promise<void> {
    const npc = (this.groups.npcs.getChildren() as Npc[])[0];
    if (!npc) return;

    const lines = await askLines(
      `The player died ${deaths} times on level "${this.levelDef.name}" (${this.levelDef.id}). ` +
        `Give 1 or 2 short encouraging platformer hint lines (under 12 words each) as ${npc.npcName}.`,
      {
        system:
          'You are a friendly NPC in a 2D platformer called Veil of Ash. Reply with 1-2 short plain lines.',
        temperature: 0.7,
      },
    );

    if (!this.aliveInScene || !lines || lines.length === 0) return;
    if (!npc.scene || !npc.active) return;
    npc.setLines(lines.slice(0, 2));
  }

  requestPause(): void {
    if (this.finished || this.dying || this.pauseRequested || !this.scene.isActive()) return;
    this.pauseRequested = true;
    input.setEnabled(false);
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const scaled = Math.max(2, Math.round(quantity * particleScale()));
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(scaled);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}


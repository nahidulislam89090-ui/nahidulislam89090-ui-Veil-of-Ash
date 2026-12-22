import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';
import type { Ability } from '@/systems/ShadowAbilities';
import { TouchControls } from '@/ui/TouchControls';
import { isTouchDevice } from '@/utils/mobile';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private deathsText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';
  private elapsedMs = 0;
  private abilityText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    this.elapsedMs = 0;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.65)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(24, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(42, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(102, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);


    this.add
      .text(GAME.WIDTH / 2, 27, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.timerText = this.add
      .text(640, 27, '00:00.0', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.deathsText = this.add
      .text(746, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#ffb4b4' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.livesText = this.add
      .text(GAME.WIDTH - 70, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    const pauseBg = this.add
      .rectangle(GAME.WIDTH - 30, 27, 44, 38, 0x211820, 0.85)
      .setStrokeStyle(1.5, 0xe4ad80, 0.55)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive(new Phaser.Geom.Rectangle(-6, -6, 56, 50), Phaser.Geom.Rectangle.Contains);

    const pauseLabel = this.add
      .text(GAME.WIDTH - 30, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#fff0dd',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 1);

    pauseBg.on('pointerdown', () => {
      pauseBg.setFillStyle(0x963e3a, 0.95);
      pauseLabel.setScale(0.92);
      this.pauseGame();
    });
    pauseBg.on('pointerup', () => {
      pauseBg.setFillStyle(0x211820, 0.85);
      pauseLabel.setScale(1);
    });
    pauseBg.on('pointerout', () => {
      pauseBg.setFillStyle(0x211820, 0.85);
      pauseLabel.setScale(1);
    });

    const useTouch = isTouchDevice();

    this.toast = this.add
      .text(GAME.WIDTH / 2, useTouch ? 88 : GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#ffffff',
        backgroundColor: '#0b1220dd',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: useTouch ? 560 : 620 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.abilityText = this.add.text(GAME.WIDTH-16, GAME.HEIGHT-16, '', {
      fontFamily: GAME.MONO, fontSize: '13px', color: '#e5bc89',
      backgroundColor: '#211820cc', padding: { x: 8, y: 5 },
    }).setOrigin(1,1).setDepth(DEPTH.hud).setVisible(!useTouch);
    this.refreshStats();
    this.showIntroCard(level?.id ?? this.levelId, level?.name ?? '');

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('toast', ({ text }) => this.showToast(text)),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(level.hint ?? ''));
    }

    if (useTouch) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  override update(_time: number, delta: number): void {
    this.elapsedMs += delta;
    this.timerText.setText(formatTime(this.elapsedMs));
    if (this.touch) {
      this.touch.update(this.time.now);
      return;
    }
    const game = this.scene.get(SCENES.GAME) as GameScene;
    const abilities = game.abilities;
    if (abilities) {
      const labels: [Ability,string][] = [
        ['katana','J katana'], ['shuriken','K shuriken'],
        ['pulse','F pulse'], ['dash','Q dash'], ['echo','G echo'], ['surge','H surge'],
      ];
      const text = labels.map(([key,label]) => {
        const ms = abilities.remaining(key, this.time.now);
        return label + (ms > 0 ? ' ' + (ms/1000).toFixed(1) : ' ready');
      }).join('  ·  ');
      if (this.abilityText.text !== text) this.abilityText.setText(text);
    }
  }


  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const deaths = Math.max(0, 3 - gameState.lives);
    this.deathsText.setText(`☠ ${deaths}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private showIntroCard(levelId: string, levelName: string): void {
    if (!levelName) return;
    const label = levelId ? `${levelId} · ${levelName}` : levelName;
    const card = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT * 0.3, label, {
        fontFamily: GAME.FONT,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#0b1220dd',
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 1)
      .setAlpha(0)
      .setShadow(0, 3, '#00000088', 6);

    this.tweens.add({
      targets: card,
      alpha: 1,
      duration: 200,
      onComplete: () => {
        this.time.delayedCall(1400, () => {
          this.tweens.add({
            targets: card,
            alpha: 0,
            duration: 350,
            onComplete: () => card.destroy(),
          });
        });
      },
    });
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    (this.scene.get(SCENES.GAME) as GameScene).requestPause();
  }
}

function formatTime(ms: number): string {
  const totalTenths = Math.floor(ms / 100);
  const tenths = totalTenths % 10;
  const totalSec = Math.floor(totalTenths / 10);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

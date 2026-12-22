import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';
import type { Ability } from '@/systems/ShadowAbilities';
import { input } from '@/systems/InputManager';

/**
 * On-screen controls for touch devices.
 *
 * They talk to the same InputManager as the keyboard, so the player code does
 * not know or care which one is in use. Add buttons here for new actions.
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene) {
    scene.input.addPointer(3);

    this.makeButton(76, GAME.HEIGHT - 76, 38, '◀', 'left');
    this.makeButton(168, GAME.HEIGHT - 76, 38, '▶', 'right');
    this.makeButton(GAME.WIDTH - 84, GAME.HEIGHT - 92, 46, '⤒', 'jump');
    const actions: [Ability,string][] = [
      ['pulse','F'], ['dash','Q'], ['echo','G'], ['surge','H'], ['katana','J'], ['shuriken','K'],
    ];
    actions.forEach(([ability,label], i) => {
      const x = GAME.WIDTH-40-i*64, y = GAME.HEIGHT-165;
      const button = scene.add.circle(x,y,26,0x9a433b,0.65).setStrokeStyle(2,0xe4ad80)
        .setScrollFactor(0).setDepth(DEPTH.hud).setInteractive();
      const text = scene.add.text(x,y,label,{fontSize:'18px',color:'#fff0dd'})
        .setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.hud);
      button.on('pointerdown', () => (scene.scene.get('Game') as GameScene).abilities?.request(ability));
      this.objects.push(button,text);
    });
  }

  private makeButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: 'left' | 'right' | 'jump',
  ): void {
    const circle = this.scene.add
      .circle(x, y, radius, 0xffffff, 0.16)
      .setStrokeStyle(2, 0xffffff, 0.35)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false });

    const label = this.scene.add
      .text(x, y, glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.8)}px`,
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    const press = (down: boolean) => {
      input.setTouch(action, down);
      circle.setFillStyle(0xffffff, down ? 0.34 : 0.16);
    };

    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));

    this.objects.push(circle, label);
  }

  destroy(): void {
    input.setTouch('left', false);
    input.setTouch('right', false);
    input.setTouch('jump', false);
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
  }
}

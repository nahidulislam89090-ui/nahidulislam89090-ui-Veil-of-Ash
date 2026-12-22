import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface NpcOptions {
  name: string;
  lines: string[];
  /** Optional texture key. Defaults to the built-in robot. */
  texture?: string;
}

/**
 * A friendly NPC with a speech bubble.
 *
 * This is the smallest possible "my own content" example: give it a name and
 * some lines in level JSON and it is alive. See docs/CHALLENGES.md.
 */
export class Npc extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly npcName: string;
  private lines: string[];
  private lineIndex = 0;
  private nextTalkAt = 0;
  private bubble?: Phaser.GameObjects.Text;
  private label: Phaser.GameObjects.Text;
  private patrol?: Phaser.Tweens.Tween;

  constructor(scene: GameScene, x: number, y: number, options: NpcOptions) {
    super(scene, x, y, options.texture ?? TEX.npc);
    if (!options.texture) {
      this.setTexture('npc-idle-sheet', 0);
      this.play('npc-idle');
    }
    this.npcName = options.name;
    this.lines = options.lines.length > 0 ? options.lines : ['...'];

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.npcs);
    this.body.setSize(26, 28);
    this.body.setOffset(3, 4);
    scene.groups.npcs.add(this);
    scene.tweens.add({ targets: this, angle: 2, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.label = scene.add
      .text(x, y + 19, this.npcName, {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        color: '#dbe7ff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.npcs);

    let left = x;
    let right = x;
    for (let distance = 4; distance <= 20; distance += 4) {
      if (!scene.level.canStandNpcAt(x-distance, y)) break;
      left = x-distance;
    }
    for (let distance = 4; distance <= 20; distance += 4) {
      if (!scene.level.canStandNpcAt(x+distance, y)) break;
      right = x+distance;
    }
    if (right-left >= 8) {
      this.x = left;
      this.body.reset(this.x, this.y);
      this.label.x = this.x;
      this.patrol = scene.tweens.add({
        targets: this, x: right, duration: (right-left)*100, ease: 'Sine.easeInOut',
        yoyo: true, repeat: -1, repeatDelay: 900, hold: 900,
        onYoyo: () => this.setFlipX(true),
        onRepeat: () => this.setFlipX(false),
        onUpdate: () => {
          this.body.reset(this.x, this.y);
          this.label.x = this.x;
        },
      });
    }

    this.once('destroy', () => {
      this.patrol?.stop();
      this.label.destroy();
      this.bubble?.destroy();
    });
  }

  /**
   * Replace the dialogue and restart at the first line.
   *
   * Use this for dynamic dialogue: give the NPC fallback lines in level JSON,
   * then swap in generated lines when (and if) they arrive. See docs/AI.md.
   */
  setLines(lines: string[]): void {
    if (lines.length === 0) return;
    this.lines = lines;
    this.lineIndex = 0;
  }

  /** Show the next line. Ignored if the player is still reading. */
  talk(time: number): void {
    if (time < this.nextTalkAt) return;
    this.nextTalkAt = time + 1200;
    this.patrol?.pause();

    const line = this.lines[this.lineIndex % this.lines.length];
    this.lineIndex += 1;
    this.showBubble(line);
  }

  private showBubble(line: string): void {
    this.bubble?.destroy();

    const bubble = this.scene.add
      .text(this.x, this.y - 24, line, {
        fontFamily: GAME.FONT,
        fontSize: '12px',
        color: '#0d1117',
        backgroundColor: '#f4f8ff',
        padding: { x: 8, y: 6 },
        align: 'center',
        wordWrap: { width: 200 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.npcs + 1)
      .setAlpha(0);

    this.bubble = bubble;

    this.scene.tweens.add({
      targets: bubble,
      alpha: 1,
      y: bubble.y - 6,
      duration: 140,
      ease: 'Back.easeOut',
    });

    this.scene.time.delayedCall(3600, () => {
      if (this.bubble !== bubble) return;
      this.scene.tweens.add({
        targets: bubble,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          if (this.bubble === bubble) this.bubble = undefined;
          bubble.destroy();
          if (this.bubble === undefined && this.active) this.patrol?.resume();
        },
      });
    });
  }
}

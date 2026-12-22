import { playSfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * The simplest enemy: walks, turns at walls, turns at ledges.
 *
 * It queries the level's solid grid instead of raycasting, which is cheap and
 * easy to reason about. Copy this class to make your own patrol enemy.
 */
export class Walker extends Enemy {
  private dir = -1;
  private behavior: 'patrol' | 'warn' | 'lunge' | 'rest' = 'patrol';
  private until = 0;
  private walkAnimation: string;

  constructor(scene: GameScene, x: number, y: number, texture: string = TEX.walker, animation = 'walker-walk') {
    super(scene, x, y, texture, 0);
    this.walkAnimation = animation;
    this.body.setSize(24, 26);
    this.body.setOffset(4, 6);
    this.speed = 62;
    this.play(this.walkAnimation);
    scene.groups.enemies.add(this);
  }

  protected tick(time: number, _delta: number): void {
    const scene = this.scene as GameScene;
    const player = scene.player;
    if (!player) return;
    const level = scene.level;
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;
    const floorAhead = () => level.isWalkableAt(this.x+this.dir*(this.body.halfWidth+4),this.body.bottom+4);
    const near = Math.abs(player.x-this.x)<115 && Math.abs(player.y-this.y)<38 && player.x !== this.x;
    if (this.behavior === 'patrol' && near && time >= this.until) {
      this.dir = player.x < this.x ? -1 : 1;
      this.behavior = 'warn'; this.until = time+420;
      playSfx(scene, 'pulse');
    } else if (this.behavior === 'warn' && time >= this.until) {
      this.behavior = 'lunge'; this.until = time+180;
    } else if (this.behavior === 'lunge' && time >= this.until) {
      this.behavior = 'rest'; this.until = time+750;
    } else if (this.behavior === 'rest' && time >= this.until) this.behavior = 'patrol';
    if (!floorAhead()) {
      if (this.behavior === 'lunge') { this.behavior='rest'; this.until=time+750; }
      if (this.behavior === 'patrol') this.dir *= -1;
    }
    this.setVelocityX(this.behavior === 'patrol' ? this.dir*this.speed :
      this.behavior === 'lunge' && floorAhead() ? this.dir*175 : 0);
    this.setFlipX(this.dir > 0);
    this.setAngle(this.behavior === 'warn' ? -this.dir*9 : this.behavior === 'lunge' ? this.dir*12 : 0);
    if (this.behavior === 'patrol' || this.behavior === 'lunge') this.anims.play(this.walkAnimation,true);
    else { this.anims.stop(); this.setFrame(0); }
  }
}


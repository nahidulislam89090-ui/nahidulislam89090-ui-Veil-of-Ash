import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { gameState } from '@/systems/GameState';
import { playSfx } from '@/core/sfx';
import { setMusicMode } from '@/core/music';
import type { GameScene } from '@/scenes/GameScene';

type Stage = 'waiting' | 'intro' | 'ready' | 'warn' | 'attack' | 'rest' | 'defeated';
interface Wave { x: number; velocity: number; age: number }

/** The arena encounter uses the same descending-stomp rule as regular patrols. */
export class ShadowMaster {
  hp = 5;
  private stage: Stage = 'waiting';
  private until = 0;
  private attack = 0;
  private echoReleased = false;
  private lastHit = -1000;
  private waves: Wave[] = [];
  private sprite: Phaser.GameObjects.Image;
  private effects: Phaser.GameObjects.Graphics;
  private bar: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private intro: Phaser.GameObjects.Text;
  private readonly ground: number;
  private readonly center: number;

  constructor(private scene: GameScene) {
    this.ground = 15 * scene.level.tileSize;
    this.center = 77 * scene.level.tileSize;
    this.sprite = scene.add.image(this.center, this.ground, 'shadow-master')
      .setOrigin(0.5,1).setScale(1.35).setDepth(DEPTH.enemies);
    this.effects = scene.add.graphics().setDepth(DEPTH.effects);
    this.bar = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.overlay);
    this.label = scene.add.text(GAME.WIDTH/2, 63, 'THE SHADOW MASTER', {
      fontFamily: GAME.MONO, fontSize: '14px', color: '#f0c38e',
      backgroundColor: '#211820', padding: { x: 8, y: 2 },
    }).setOrigin(0.5,0).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.intro = scene.add.text(GAME.WIDTH/2, GAME.HEIGHT*0.32, '', {
      fontFamily: 'Georgia, serif', fontSize: '40px', color: '#f5d3a2',
      stroke: '#211820', strokeThickness: 6, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.overlay+1);
    this.setVisible(false);
  }

  private setVisible(visible: boolean): void {
    this.bar.setVisible(visible);
    this.label.setVisible(visible);
    this.intro.setVisible(false);
  }

  update(time: number, delta: number): void {
    const player = this.scene.player;
    if (this.stage === 'defeated') return;
    if (this.stage === 'waiting') {
      if (player.x < 68 * this.scene.level.tileSize) return;
      this.stage = 'intro';
      this.until = time + 1700;
      this.setVisible(true);
      this.intro.setText('The Shadow Master').setVisible(true);
      setMusicMode('boss');
    }
    this.bar.clear();
    this.bar.fillStyle(0x201720, 0.95).fillRect(320, 87, 320, 12);
    this.bar.fillStyle(0x9d403e, 1).fillRect(322, 89, 316*this.hp/5, 8);
    const elapsed = Math.max(0, Math.min(delta, 50))/1000;
    if (time >= this.until) {
      switch (this.stage) {
        case 'intro':
          this.intro.setVisible(false);
          this.stage = 'ready'; this.until = time + 500; break;
        case 'ready':
          this.stage = 'warn'; this.until = time + (this.hp <= 2 ? 650 : 950); break;
        case 'warn':
          this.stage = 'attack'; this.until = time + 700;
          this.attack++;
          this.echoReleased = false;
          if (this.attack % 2 === 1 || this.hp <= 2) {
            this.waves.push({ x: this.sprite.x, velocity: -250, age: 0 },
              { x: this.sprite.x, velocity: 250, age: 0 });
          }
          playSfx(this.scene, 'surge'); break;
        case 'attack':
          this.stage = 'rest'; this.until = time + (this.hp <= 2 ? 850 : 1250); break;
        case 'rest':
          this.stage = 'ready'; this.until = time + 250; break;
      }
    }
    if (this.stage === 'attack' && this.hp <= 2 && !this.echoReleased && this.until-time < 340) {
      this.echoReleased = true;
      this.waves.push({ x: this.sprite.x, velocity: -330, age: 0 },
        { x: this.sprite.x, velocity: 330, age: 0 });
    }
    const move = this.stage === 'attack' ? Math.sin((this.until-time)/700*Math.PI)*90 : 0;
    this.sprite.setPosition(this.center + Math.sin(time/650)*(this.hp <= 2 ? 125 : 75),
      this.ground - move - Math.abs(Math.sin(time/190))*2);
    this.sprite.setFlipX(player.x < this.sprite.x);
    this.sprite.setAlpha(time-this.lastHit < 180 ? 0.45 : 1);
    this.effects.clear();
    if (this.stage === 'warn') {
      const radius = 50 + 100 * Math.min(1, Math.max(0, 1-(this.until-time)/950));
      this.effects.lineStyle(3, this.hp <= 2 ? 0xff5148 : 0xef8755, 0.85);
      this.effects.strokeEllipse(this.sprite.x, this.ground-3, radius*2, 18);
    }
    this.waves = this.waves.filter(w => {
      w.x += w.velocity*elapsed; w.age += delta;
      if (w.age > 1800 || Math.abs(w.x-this.center)>490) return false;
      this.effects.fillStyle(0xe06e46, 0.8).fillEllipse(w.x, this.ground-9, 28, 18);
      const zone = new Phaser.Geom.Rectangle(w.x-12,this.ground-18,24,18);
      if (overlaps(zone, player.body)) {
        this.scene.hurtFromMaster(w.x, time);
        return false;
      }
      return true;
    });
    if (this.stage === 'intro') return;
    const bounds = this.sprite.getBounds();
    bounds.setTo(bounds.x+12, bounds.y+7, bounds.width-24, bounds.height-14);
    if (!overlaps(bounds, player.body)) return;
    if (player.body.velocity.y > 40 && player.body.bottom <= bounds.top+22 && time-this.lastHit > 650) {
      if (this.takeHit(1, time)) player.bounce(540);

    } else if (time-this.lastHit > 180) {
      this.scene.hurtFromMaster(this.sprite.x, time);
    }
  }

  takeHit(amount: number, time: number): boolean {
    if (this.stage === 'waiting' || this.stage === 'intro' || this.stage === 'defeated' || time-this.lastHit <= 650) return false;
    this.lastHit = time;
    this.hp = Math.max(0, this.hp-amount);
    playSfx(this.scene, 'stomp');
    this.scene.cameras.main.shake(90, 0.003);
    if (this.hp === 0) {
      this.stage = 'defeated';
      this.waves = [];
      this.effects.clear();
      this.setVisible(false);
      gameState.addScore(1000);
      setMusicMode('journey');
      this.scene.tweens.add({ targets: this.sprite, alpha: 0, scaleY: 0.15,
        duration: 900, ease: 'Sine.easeIn', onComplete: () => this.sprite.destroy() });
    }
    return true;
  }

  intersects(zone: Phaser.Geom.Rectangle): boolean {
    return overlaps(zone, this.sprite.getBounds());
  }

  get defeated(): boolean { return this.hp === 0; }
}

function overlaps(a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }): boolean {
  return a.x < b.x+b.width && a.x+a.width > b.x && a.y < b.y+b.height && a.y+a.height > b.y;
}

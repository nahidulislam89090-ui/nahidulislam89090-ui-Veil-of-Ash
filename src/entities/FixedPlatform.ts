import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { platformMaterial, platformTexture } from '@/core/platformArt';
import type { GameScene } from '@/scenes/GameScene';

export interface FixedPlatformOptions {
  w?: number;
  h?: number;
}

/**
 * A permanent, solid stone or timber platform.
 */
export class FixedPlatform extends Phaser.GameObjects.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;


  constructor(scene: GameScene, x: number, y: number, options: FixedPlatformOptions) {
    const tilesW = Math.max(1, options.w ?? 1);
    const tilesH = Math.max(1, options.h ?? 1);
    const width = tilesW * GAME.TILE_SIZE;
    const height = tilesH * GAME.TILE_SIZE;

    // LevelManager passes the center of (tx, ty); shift so (x, y) is the top-left tile.
    const cx = x + ((tilesW - 1) * GAME.TILE_SIZE) / 2;
    const cy = y + ((tilesH - 1) * GAME.TILE_SIZE) / 2;

    const material = platformMaterial(scene.levelDef.theme, x, y);
    const texture = platformTexture(scene, width, height, material);
    super(scene, cx, cy, texture);

    this.setDepth(DEPTH.platforms);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    scene.groups.fixedPlatforms.add(this);
    this.body.setSize(width, height);
    this.body.updateFromGameObject();
  }

}

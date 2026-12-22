import Phaser from 'phaser';
import { TEX } from '@/core/textures';
import type { PlayerSpec } from '@/content/player';

/**
 * Animation definitions, built from the player spec so that swapping the hero
 * sheet is a data change rather than a code change.
 */
export function registerAnimations(scene: Phaser.Scene, spec: PlayerSpec): void {
  for (const [texture, prefix] of [[spec.texture, 'player'], ['hero-dawn', 'dawn']]) {
    const frames = (indices: number[]) => indices.map(frame => ({ key: texture, frame }));
    create(scene, prefix+'-idle', frames(spec.anims.idle), 3, -1);
    create(scene, prefix+'-run', frames(spec.anims.run), spec.runFrameRate, -1);
    create(scene, prefix+'-jump', frames(spec.anims.jump), 1, 0);
    create(scene, prefix+'-fall', frames(spec.anims.fall), 1, 0);
    create(scene, prefix+'-hurt', frames(spec.anims.hurt), 1, 0);
  }

  create(
    scene,
    'walker-walk',
    [
      { key: TEX.walker, frame: 0 },
      { key: TEX.walker, frame: 1 },
    ],
    6,
    -1,
  );
  create(scene, 'npc-idle', [0,1,0,1].map(frame => ({ key: 'npc-idle-sheet', frame })), 2, -1);
  create(scene, 'shade-walk', [0,1].map(frame => ({ key: 'shade-walker', frame })), 6, -1);

}

function create(
  scene: Phaser.Scene,
  key: string,
  frames: Phaser.Types.Animations.AnimationFrame[],
  frameRate: number,
  repeat: number,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({ key, frames, frameRate, repeat });
}

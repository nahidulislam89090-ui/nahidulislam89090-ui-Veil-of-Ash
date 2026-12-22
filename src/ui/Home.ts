import { SCENES } from '@/config/game';
import { save } from '@/systems/SaveManager';
import { WORLDS } from '@/levels/worlds';
import type Phaser from 'phaser';
import './home.css';

export function showHome(scene: Phaser.Scene): void {
  const root = document.createElement('main');
  root.className = 'veil-home';
  root.innerHTML = `<div class="veil-home-scene" aria-hidden="true">
      <div class="veil-mist"></div>
      <div class="veil-patrol patrol-one"></div><div class="veil-patrol patrol-two"></div>
      <div class="veil-embers"></div>
    </div>
    <div class="veil-home-center"><h1>Veil of Ash</h1>
      <button class="veil-start" type="button">START GAME <span aria-hidden="true">→</span></button>
    </div>`;
  document.body.append(root);
  let starting = false;
  const start = () => {
    if (starting) return;
    starting = true;
    root.querySelector('button')!.disabled = true;
    const levels = WORLDS.flatMap(w => w.levels);
    const id = [...levels].reverse().find(l => save.isUnlocked(l.id))?.id ?? levels[0].id;
    scene.scene.start(SCENES.LEVEL_SELECT, { preferredLevelId: id });
  };
  root.querySelector('button')!.addEventListener('click', start);
  const key = (e: KeyboardEvent) => {
    if (!e.repeat && e.key === 'Enter' && document.activeElement === document.body) start();
  };
  window.addEventListener('keydown', key);
  scene.events.once('shutdown', () => {
    window.removeEventListener('keydown', key);
    root.remove();
  });
}

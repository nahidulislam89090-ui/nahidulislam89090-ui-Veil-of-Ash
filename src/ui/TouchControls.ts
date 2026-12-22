import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';
import type { Ability } from '@/systems/ShadowAbilities';
import { input } from '@/systems/InputManager';
import type { TouchMoveAction } from '@/systems/touchTracker';

interface MoveControl {
  action: TouchMoveAction;
  circle: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  pointers: Set<number>;
}

interface AbilityControl {
  ability: Ability;
  circle: Phaser.GameObjects.Arc;
  icon: Phaser.GameObjects.Text;
  caption: Phaser.GameObjects.Text;
  defaultIcon: string;
  baseFill: number;
  lastText: string;
  lastCooling: boolean;
}

const ABILITY_LAYOUT: ReadonlyArray<{
  ability: Ability;
  x: number;
  y: number;
  radius: number;
  icon: string;
  caption: string;
  fill: number;
}> = [
  { ability: 'katana', x: GAME.WIDTH - 190, y: GAME.HEIGHT - 64, radius: 30, icon: '⚔', caption: 'SLASH', fill: 0x963e3a },
  { ability: 'shuriken', x: GAME.WIDTH - 178, y: GAME.HEIGHT - 142, radius: 30, icon: '✦', caption: 'STAR', fill: 0x7c3e40 },
  { ability: 'dash', x: GAME.WIDTH - 96, y: GAME.HEIGHT - 188, radius: 30, icon: '»', caption: 'DASH', fill: 0x5c3c45 },
  { ability: 'pulse', x: GAME.WIDTH - 266, y: GAME.HEIGHT - 64, radius: 28, icon: '◎', caption: 'PULSE', fill: 0x613537 },
  { ability: 'echo', x: GAME.WIDTH - 254, y: GAME.HEIGHT - 142, radius: 28, icon: '◈', caption: 'ECHO', fill: 0x4b3546 },
  { ability: 'surge', x: GAME.WIDTH - 178, y: GAME.HEIGHT - 216, radius: 28, icon: '✹', caption: 'SURGE', fill: 0x87473a },
];

/**
 * Multi-touch controls for mobile devices.
 *
 * Uses pointer IDs via InputManager so simultaneous movement, jumping,
 * double-jumping, and ability activations remain responsive without conflicts.
 * Styled to match Veil of Ash's lacquer-and-gold Japanese pixel palette.
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private moveControls: MoveControl[] = [];
  private abilityControls: AbilityControl[] = [];
  private pointerToAction = new Map<number, TouchMoveAction>();
  private cleanupListeners: Array<() => void> = [];

  constructor(private scene: Phaser.Scene) {
    // Allow simultaneous thumbs (left/right + jump + multiple abilities).
    scene.input.addPointer(4);

    this.makeMoveButton(74, GAME.HEIGHT - 74, 44, '◀', 'left', 0x211820, 0.56);
    this.makeMoveButton(178, GAME.HEIGHT - 74, 44, '▶', 'right', 0x211820, 0.56);
    this.makeMoveButton(GAME.WIDTH - 78, GAME.HEIGHT - 84, 52, '▲', 'jump', 0x9a433b, 0.58);

    for (const def of ABILITY_LAYOUT) {
      this.makeAbilityButton(def);
    }

    const onSceneRelease = (pointer: Phaser.Input.Pointer) => this.releasePointer(pointer.id);
    const onReleaseAll = () => this.releaseAll();

    scene.input.on('pointerup', onSceneRelease);
    scene.input.on('pointerupoutside', onSceneRelease);
    scene.input.on('pointercancel', onSceneRelease);
    scene.input.on('gameout', onReleaseAll);

    const onBlur = () => this.releaseAll();
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.hidden) this.releaseAll();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('blur', onBlur);
      window.addEventListener('pagehide', onBlur);
      this.cleanupListeners.push(() => {
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('pagehide', onBlur);
      });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
      this.cleanupListeners.push(() => {
        document.removeEventListener('visibilitychange', onVisibility);
      });
    }

    const gameScene = scene.scene.get(SCENES.GAME);
    gameScene?.events.on('pause', onReleaseAll);
    gameScene?.events.on('shutdown', onReleaseAll);
    this.cleanupListeners.push(() => {
      scene.input.off('pointerup', onSceneRelease);
      scene.input.off('pointerupoutside', onSceneRelease);
      scene.input.off('pointercancel', onSceneRelease);
      scene.input.off('gameout', onReleaseAll);
      gameScene?.events.off('pause', onReleaseAll);
      gameScene?.events.off('shutdown', onReleaseAll);
    });
  }

  private makeMoveButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: TouchMoveAction,
    baseFill: number,
    baseAlpha: number,
  ): void {
    const circle = this.scene.add
      .circle(x, y, radius, baseFill, baseAlpha)
      .setStrokeStyle(2.5, 0xe4ad80, 0.62)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive(new Phaser.Geom.Circle(0, 0, radius + 12), Phaser.Geom.Circle.Contains);

    const label = this.scene.add
      .text(x, y - (action === 'jump' ? 3 : 0), glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.72)}px`,
        color: '#fff0dd',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 1);

    const control: MoveControl = { action, circle, label, pointers: new Set() };
    this.moveControls.push(control);

    const updateVisual = () => {
      const pressed = control.pointers.size > 0;
      circle.setFillStyle(pressed ? 0xb34e43 : baseFill, pressed ? 0.85 : baseAlpha);
      circle.setStrokeStyle(pressed ? 3 : 2.5, 0xf5d9a2, pressed ? 0.98 : 0.62);
      circle.setScale(pressed ? 0.93 : 1);
      label.setScale(pressed ? 0.93 : 1);
    };

    circle.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // If this pointer was holding another move button, release it cleanly first.
      const prev = this.pointerToAction.get(pointer.id);
      if (prev && prev !== action) this.releasePointer(pointer.id);

      this.pointerToAction.set(pointer.id, action);
      control.pointers.add(pointer.id);
      input.setTouchPointer(pointer.id, action, true);
      updateVisual();
    });

    const release = (pointer: Phaser.Input.Pointer) => {
      if (!control.pointers.delete(pointer.id)) return;
      if (this.pointerToAction.get(pointer.id) === action) {
        this.pointerToAction.delete(pointer.id);
      }
      input.releaseTouchPointer(pointer.id);
      updateVisual();
    };

    circle.on('pointerup', release);
    circle.on('pointerupoutside', release);
    circle.on('pointercancel', release);
    circle.on('pointerout', release);

    this.objects.push(circle, label);
    if (action === 'jump') {
      const hint = this.scene.add
        .text(x, y + radius * 0.48, 'JUMP', {
          fontFamily: GAME.MONO,
          fontSize: '10px',
          color: '#f4d3a7',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud + 1)
        .setAlpha(0.85);
      this.objects.push(hint);
    }
  }

  private makeAbilityButton(def: (typeof ABILITY_LAYOUT)[number]): void {
    const circle = this.scene.add
      .circle(def.x, def.y, def.radius, def.fill, 0.56)
      .setStrokeStyle(2, 0xe4ad80, 0.68)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive(
        new Phaser.Geom.Circle(0, 0, def.radius + 8),
        Phaser.Geom.Circle.Contains,
      );

    const icon = this.scene.add
      .text(def.x, def.y - 5, def.icon, {
        fontFamily: GAME.FONT,
        fontSize: '19px',
        color: '#fff0dd',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 1);

    const caption = this.scene.add
      .text(def.x, def.y + 12, def.caption, {
        fontFamily: GAME.MONO,
        fontSize: '8.5px',
        color: '#f4d3a7',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 1);

    const control: AbilityControl = {
      ability: def.ability,
      circle,
      icon,
      caption,
      defaultIcon: def.icon,
      baseFill: def.fill,
      lastText: def.icon,
      lastCooling: false,
    };
    this.abilityControls.push(control);

    const setPressed = (pressed: boolean) => {
      circle.setScale(pressed ? 0.9 : 1);
      icon.setScale(pressed ? 0.9 : 1);
      caption.setScale(pressed ? 0.9 : 1);
      circle.setStrokeStyle(pressed ? 3 : 2, 0xf5d9a2, pressed ? 1 : 0.68);
      if (pressed) {
        circle.setFillStyle(0xb34e43, 0.9);
      } else {
        circle.setFillStyle(control.lastCooling ? 0x211820 : control.baseFill, control.lastCooling ? 0.42 : 0.56);
      }
    };

    circle.on('pointerdown', () => {
      setPressed(true);
      const gameScene = this.scene.scene.get(SCENES.GAME) as GameScene | undefined;
      gameScene?.abilities?.request(def.ability);
    });
    circle.on('pointerup', () => setPressed(false));
    circle.on('pointerupoutside', () => setPressed(false));
    circle.on('pointercancel', () => setPressed(false));
    circle.on('pointerout', () => setPressed(false));

    this.objects.push(circle, icon, caption);
  }

  /** Sync cooldown indicators without allocating objects each frame. */
  update(time: number): void {
    const gameScene = this.scene.scene.get(SCENES.GAME) as GameScene | undefined;
    const abilities = gameScene?.abilities;
    if (!abilities) return;

    for (let i = 0; i < this.abilityControls.length; i += 1) {
      const ctrl = this.abilityControls[i];
      const remaining = abilities.remaining(ctrl.ability, time);
      const cooling = remaining > 0;
      const text = cooling ? (remaining / 1000).toFixed(1) : ctrl.defaultIcon;

      if (text !== ctrl.lastText) {
        ctrl.lastText = text;
        ctrl.icon.setText(text);
        ctrl.icon.setFontSize(cooling ? 13 : 19);
      }
      if (cooling !== ctrl.lastCooling) {
        ctrl.lastCooling = cooling;
        ctrl.circle.setFillStyle(cooling ? 0x211820 : ctrl.baseFill, cooling ? 0.42 : 0.56);
        ctrl.icon.setAlpha(cooling ? 0.72 : 1);
        ctrl.caption.setAlpha(cooling ? 0.55 : 0.95);
      }
    }
  }

  private releasePointer(pointerId: number): void {
    const action = this.pointerToAction.get(pointerId);
    if (!action) return;
    this.pointerToAction.delete(pointerId);
    input.releaseTouchPointer(pointerId);

    for (const control of this.moveControls) {
      if (control.action !== action) continue;
      if (control.pointers.delete(pointerId)) {
        const pressed = control.pointers.size > 0;
        const baseFill = action === 'jump' ? 0x9a433b : 0x211820;
        const baseAlpha = action === 'jump' ? 0.58 : 0.56;
        control.circle.setFillStyle(pressed ? 0xb34e43 : baseFill, pressed ? 0.85 : baseAlpha);
        control.circle.setStrokeStyle(pressed ? 3 : 2.5, 0xf5d9a2, pressed ? 0.98 : 0.62);
        control.circle.setScale(pressed ? 0.93 : 1);
        control.label.setScale(pressed ? 0.93 : 1);
      }
    }
  }

  releaseAll(): void {
    this.pointerToAction.clear();
    input.clearTouch();
    for (const control of this.moveControls) {
      control.pointers.clear();
      const baseFill = control.action === 'jump' ? 0x9a433b : 0x211820;
      const baseAlpha = control.action === 'jump' ? 0.58 : 0.56;
      control.circle.setFillStyle(baseFill, baseAlpha);
      control.circle.setStrokeStyle(2.5, 0xe4ad80, 0.62);
      control.circle.setScale(1);
      control.label.setScale(1);
    }
  }

  destroy(): void {
    this.releaseAll();
    for (const off of this.cleanupListeners) off();
    this.cleanupListeners = [];
    for (const object of this.objects) object.destroy();
    this.objects = [];
    this.moveControls = [];
    this.abilityControls = [];
  }
}

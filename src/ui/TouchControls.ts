import type Phaser from 'phaser';
import { SCENES } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';
import type { Ability } from '@/systems/ShadowAbilities';
import { input } from '@/systems/InputManager';
import type { TouchMoveAction } from '@/systems/touchTracker';
import './touchControls.css';

interface AbilityControl {
  ability: Ability;
  button: HTMLButtonElement;
  iconEl: HTMLSpanElement;
  defaultIcon: string;
  lastText: string;
  lastCooling: boolean;
}

interface MoveControl {
  action: TouchMoveAction;
  button: HTMLButtonElement;
  pointers: Set<number>;
}

const ABILITY_DEFS: ReadonlyArray<{
  ability: Ability;
  icon: string;
  label: string;
  className: string;
  aria: string;
}> = [
  { ability: 'katana', icon: '⚔', label: 'SLASH', className: 'vt-katana', aria: 'Katana slash' },
  { ability: 'shuriken', icon: '✦', label: 'STAR', className: 'vt-shuriken', aria: 'Throw shuriken' },
  { ability: 'dash', icon: '»', label: 'DASH', className: 'vt-dash', aria: 'Shadow dash' },
  { ability: 'pulse', icon: '◎', label: 'PULSE', className: 'vt-pulse', aria: 'Shadow pulse' },
  { ability: 'echo', icon: '◈', label: 'ECHO', className: 'vt-echo', aria: 'Shadow echo' },
  { ability: 'surge', icon: '✹', label: 'SURGE', className: 'vt-surge', aria: 'Shadow surge' },
];

type FullscreenDoc = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

/**
 * Edge-anchored multi-touch DOM controls for mobile devices.
 *
 * Mounting controls in a fixed viewport overlay lets them use the natural
 * side-bar gutters on ultra-wide landscape phones (e.g., 844x390, 932x430,
 * 800x360) without cramping or obscuring the centered pixel-art canvas.
 */
export class TouchControls {
  private root: HTMLDivElement;
  private moveControls: MoveControl[] = [];
  private abilityControls: AbilityControl[] = [];
  private pointerToAction = new Map<number, TouchMoveAction>();
  private cleanupListeners: Array<() => void> = [];
  private fullscreenBtn?: HTMLButtonElement;

  constructor(private scene: Phaser.Scene) {
    this.root = document.createElement('div');
    this.root.className = 'veil-touch-layer';
    this.root.setAttribute('aria-label', 'Touch controls');

    // Bottom-left movement cluster.
    const moveGroup = document.createElement('div');
    moveGroup.className = 'veil-touch-move';
    moveGroup.append(
      this.createMoveButton('left', '◀', 'Move left'),
      this.createMoveButton('right', '▶', 'Move right'),
    );
    this.root.append(moveGroup);

    // Bottom-right jump + ability cluster.
    const actionGroup = document.createElement('div');
    actionGroup.className = 'veil-touch-actions';
    for (const def of ABILITY_DEFS) {
      actionGroup.append(this.createAbilityButton(def));
    }
    actionGroup.append(this.createMoveButton('jump', '▲', 'Jump / Double jump', 'vt-jump', 'JUMP'));
    this.root.append(actionGroup);

    // User-initiated fullscreen toggle when the browser supports it.
    this.setupFullscreenButton();

    document.body.append(this.root);

    const onBlur = () => this.releaseAll();
    const onPause = () => {
      this.releaseAll();
      this.root.style.display = 'none';
    };
    const onResume = () => {
      this.root.style.display = '';
    };
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.hidden) this.releaseAll();
    };
    const onFullscreenChange = () => this.syncFullscreenIcon();

    window.addEventListener('blur', onBlur);
    window.addEventListener('pagehide', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    const gameScene = scene.scene.get(SCENES.GAME);
    gameScene?.events.on('pause', onPause);
    gameScene?.events.on('resume', onResume);
    gameScene?.events.on('shutdown', onPause);

    this.cleanupListeners.push(() => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      gameScene?.events.off('pause', onPause);
      gameScene?.events.off('resume', onResume);
      gameScene?.events.off('shutdown', onPause);
    });
  }

  private createMoveButton(
    action: TouchMoveAction,
    glyph: string,
    ariaLabel: string,
    extraClass = '',
    subLabel = '',
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = extraClass ? `veil-touch-btn ${extraClass}` : 'veil-touch-btn';
    btn.setAttribute('aria-label', ariaLabel);

    const icon = document.createElement('span');
    icon.className = 'vt-icon';
    icon.textContent = glyph;
    btn.append(icon);

    if (subLabel) {
      const label = document.createElement('span');
      label.className = 'vt-label';
      label.textContent = subLabel;
      btn.append(label);
    }

    const control: MoveControl = { action, button: btn, pointers: new Set() };
    this.moveControls.push(control);

    const syncVisual = () => {
      btn.classList.toggle('is-pressed', control.pointers.size > 0);
    };

    btn.addEventListener('pointerdown', (event: PointerEvent) => {
      event.preventDefault();
      try {
        btn.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic events or unsupported browsers fall back to window cleanup.
      }
      const prev = this.pointerToAction.get(event.pointerId);
      if (prev && prev !== action) this.releasePointer(event.pointerId);

      this.pointerToAction.set(event.pointerId, action);
      control.pointers.add(event.pointerId);
      input.setTouchPointer(event.pointerId, action, true);
      syncVisual();
    });

    const release = (event: PointerEvent) => {
      event.preventDefault();
      if (!control.pointers.delete(event.pointerId)) return;
      if (this.pointerToAction.get(event.pointerId) === action) {
        this.pointerToAction.delete(event.pointerId);
      }
      input.releaseTouchPointer(event.pointerId);
      syncVisual();
    };

    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);

    return btn;
  }

  private createAbilityButton(def: (typeof ABILITY_DEFS)[number]): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `veil-touch-btn ${def.className}`;
    btn.setAttribute('aria-label', def.aria);

    const icon = document.createElement('span');
    icon.className = 'vt-icon';
    icon.textContent = def.icon;

    const label = document.createElement('span');
    label.className = 'vt-label';
    label.textContent = def.label;

    btn.append(icon, label);

    const control: AbilityControl = {
      ability: def.ability,
      button: btn,
      iconEl: icon,
      defaultIcon: def.icon,
      lastText: def.icon,
      lastCooling: false,
    };
    this.abilityControls.push(control);

    btn.addEventListener('pointerdown', (event: PointerEvent) => {
      event.preventDefault();
      btn.classList.add('is-pressed');
      const gameScene = this.scene.scene.get(SCENES.GAME) as GameScene | undefined;
      gameScene?.abilities?.request(def.ability);
    });

    const release = () => btn.classList.remove('is-pressed');
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('lostpointercapture', release);

    return btn;
  }

  private setupFullscreenButton(): void {
    const doc = document as FullscreenDoc;
    const supported = Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
    if (!supported) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'veil-fullscreen-btn';
    btn.setAttribute('aria-label', 'Toggle fullscreen');
    btn.textContent = '⛶';
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      this.toggleFullscreen();
    });

    this.fullscreenBtn = btn;
    this.root.append(btn);
    this.syncFullscreenIcon();
  }

  private toggleFullscreen(): void {
    const doc = document as FullscreenDoc;
    const el = document.documentElement as FullscreenEl;
    const isFull = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

    try {
      if (isFull) {
        if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => {});
        else if (doc.webkitExitFullscreen) void doc.webkitExitFullscreen();
      } else {
        if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
        else if (el.webkitRequestFullscreen) void el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore browsers that reject fullscreen in restricted contexts.
    }
  }

  private syncFullscreenIcon(): void {
    if (!this.fullscreenBtn) return;
    const doc = document as FullscreenDoc;
    const isFull = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
    this.fullscreenBtn.textContent = isFull ? '✕' : '⛶';
    this.fullscreenBtn.setAttribute('aria-label', isFull ? 'Exit fullscreen' : 'Enter fullscreen');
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
        ctrl.iconEl.textContent = text;
      }
      if (cooling !== ctrl.lastCooling) {
        ctrl.lastCooling = cooling;
        ctrl.button.classList.toggle('is-cooling', cooling);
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
        control.button.classList.toggle('is-pressed', control.pointers.size > 0);
      }
    }
  }

  releaseAll(): void {
    this.pointerToAction.clear();
    input.clearTouch();
    for (const control of this.moveControls) {
      control.pointers.clear();
      control.button.classList.remove('is-pressed');
    }
    for (const ctrl of this.abilityControls) {
      ctrl.button.classList.remove('is-pressed');
    }
  }

  destroy(): void {
    this.releaseAll();
    for (const off of this.cleanupListeners) off();
    this.cleanupListeners = [];
    this.root.remove();
    this.moveControls = [];
    this.abilityControls = [];
    this.fullscreenBtn = undefined;
  }
}

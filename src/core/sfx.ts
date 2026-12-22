import type Phaser from 'phaser';
import { bus } from '@/core/EventBus';

export type SfxKey = 'pulse' | 'dash' | 'echo' | 'surge' | 'katana' | 'shuriken' | 'jump' | 'coin' | 'stomp' | 'complete' | 'death' | 'hurt';

const MUTE_KEY = 'decodify.muted.v1';

let audioCtx: AudioContext | null = null;
let unlocked = false;
let unlockBound = false;
let muted = readMuted();

function readMuted(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    }
  } catch {
    // Ignore storage errors in private mode.
  }
  bus.emit('mute:changed', { muted });
}

export function toggleMute(): boolean {
  setMuted(!muted);
  return muted;
}

/**
 * Arm audio playback after the first user gesture so browsers never warn
 * about autoplay before interaction.
 */
export function initSfxUnlock(): void {
  if (unlockBound || typeof window === 'undefined') return;
  unlockBound = true;

  const unlock = () => {
    unlocked = true;
    const ctx = getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('pointerdown', unlock);
  };

  window.addEventListener('keydown', unlock, { passive: true });
  window.addEventListener('pointerdown', unlock, { passive: true });
}

function getContext(): AudioContext | null {
  if (!unlocked || typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  type: OscillatorType,
  startHz: number,
  endHz: number,
  durationSec: number,
  gainPeak: number,
  delaySec = 0,
): void {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(startHz, now);
  if (endHz !== startHz) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Play a short sound effect.
 *
 * Uses a loaded Phaser audio asset if present, otherwise falls back to a
 * lightweight WebAudio oscillator synth. Never throws if audio is unavailable.
 */
export function playSfx(scene: Phaser.Scene, key: SfxKey): void {
  initSfxUnlock();
  if (muted || !unlocked) return;

  try {
    if (scene.sound?.get(key)) {
      scene.sound.play(key, { volume: 0.55 });
      return;
    }

    const ctx = getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    switch (key) {
      case 'pulse':
        playTone(ctx, 'triangle', 420, 125, 0.12, 0.12); break;
      case 'dash':
        playTone(ctx, 'sine', 180, 680, 0.14, 0.10); break;
      case 'echo':
        playTone(ctx, 'sine', 720, 310, 0.18, 0.10); break;
      case 'surge':
        playTone(ctx, 'triangle', 110, 55, 0.34, 0.15);
        playTone(ctx, 'sine', 440, 220, 0.24, 0.08, 0.04); break;
      case 'katana':
        playTone(ctx, 'sawtooth', 980, 260, 0.11, 0.07);
        break;
      case 'shuriken':
        playTone(ctx, 'sine', 1200, 480, 0.12, 0.065);
        break;
      case 'jump':
        playTone(ctx, 'triangle', 260, 540, 0.09, 0.14);
        break;
      case 'coin':
        playTone(ctx, 'sine', 880, 880, 0.06, 0.12, 0);
        playTone(ctx, 'sine', 1320, 1320, 0.09, 0.12, 0.055);
        break;
      case 'stomp':
        playTone(ctx, 'square', 220, 75, 0.11, 0.11);
        break;
      case 'hurt':
        playTone(ctx, 'sawtooth', 190, 105, 0.11, 0.1);
        break;
      case 'death':
        playTone(ctx, 'triangle', 340, 110, 0.28, 0.16);
        break;
      case 'complete':
        playTone(ctx, 'triangle', 523.25, 523.25, 0.09, 0.14, 0);
        playTone(ctx, 'triangle', 659.25, 659.25, 0.09, 0.14, 0.08);
        playTone(ctx, 'triangle', 783.99, 1046.5, 0.18, 0.16, 0.16);
        break;
    }
  } catch {
    // Never let audio issues break gameplay.
  }
}

/**
 * Lightweight device / viewport helpers for mobile playability.
 * Safe to import in headless / Vitest environments (guards `window` / `navigator`).
 */

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouchPoints = (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) || false;
  const hasTouchEvent = 'ontouchstart' in window;
  return coarse || hasTouchPoints || hasTouchEvent;
}

export function isPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const width = window.visualViewport?.width ?? window.innerWidth;
  const height = window.visualViewport?.height ?? window.innerHeight;
  return height > width;
}

export function isLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const lowCores = typeof cores === 'number' && cores > 0 && cores <= 4;
  const lowMemory = typeof memory === 'number' && memory > 0 && memory <= 4;
  return lowCores || lowMemory;
}

/** Particle multiplier tuned to keep 60 FPS on mid-range / weaker phones. */
export function particleScale(): number {
  if (isLowEndDevice()) return 0.55;
  if (isTouchDevice()) return 0.75;
  return 1;
}

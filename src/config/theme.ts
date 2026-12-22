import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes. A level picks one with `"theme": "cave"`.
 *
 * Colours are plain numbers so you can pass them straight to Phaser.
 * Add a theme here and it is instantly usable in any level JSON.
 */
export const THEMES: Record<ThemeName, Theme> = {
  // TODO(workshop): add your own theme here (challenge 7).
  meadow: { sky: 0x49353d, hillFar: 0x594149, hillNear: 0x372930, cloud: 0x946b60, accent: 0xbb7055 },
  cave: { sky: 0x25202b, hillFar: 0x372b36, hillNear: 0x251f29, cloud: 0x6f5150, accent: 0xb4654c },
  dusk: { sky: 0x50343a, hillFar: 0x664047, hillNear: 0x402c34, cloud: 0xa36a59, accent: 0xce8058 },
  shadow: { sky: 0x211d2b, hillFar: 0x342a3a, hillNear: 0x251e2d, cloud: 0x76515a, accent: 0xb35a49 },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}

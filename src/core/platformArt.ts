import Phaser from 'phaser';
import type { ThemeName } from '@/types';

export type PlatformMaterial = 'wood' | 'stone' | 'roof' | 'suspension';

/** Deterministic material choice keeps adjacent platforms visually varied. */
export function platformMaterial(theme: ThemeName | undefined, x: number, y: number): PlatformMaterial {
  const choices: PlatformMaterial[] = theme === 'cave'
    ? ['stone', 'stone', 'wood']
    : theme === 'shadow'
      ? ['roof', 'stone', 'suspension']
      : ['wood', 'roof', 'suspension', 'stone'];
  return choices[Math.abs(Math.floor(x / 32) + Math.floor(y / 32)) % choices.length]!;
}

const INK = '#21171a';
const GOLD = '#c09a61';

function polygon(ctx: CanvasRenderingContext2D, fill: string, points: number[][]): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x!, y!) : ctx.moveTo(x!, y!));
  ctx.closePath();
  ctx.fill();
}

function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function line(ctx: CanvasRenderingContext2D, color: string, points: number[][]): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x!, y!) : ctx.moveTo(x!, y!));
  ctx.stroke();
}

/**
 * Create a cached texture at the exact collision size. Decorative details stay
 * inside the body bounds so the visible top matches the landing surface.
 */
export function platformTexture(
  scene: Phaser.Scene, width: number, height: number, material: PlatformMaterial,
): string {
  const key = 'ash-platform-' + material + '-' + width + 'x' + height + '-';
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) throw new Error('Could not create platform texture: ' + key);
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;

  const stone = material === 'stone';
  const roof = material === 'roof';
  const base = stone ? '#403b3c' : roof ? '#34363b' : '#58332b';
  const mid = stone ? '#5e5550' : roof ? '#48464a' : '#794438';
  const light = stone ? '#8b7966' : roof ? '#716465' : '#a7684d';
  const accent = '#914235';

  rect(ctx, INK, 0, 0, width, height);
  rect(ctx, base, 2, 3, width - 4, height - 5);
  // Layered masonry, roof tiles, or timber grain.
  if (stone) {
    for (let y = 7, row = 0; y < height - 3; y += 11, row++) {
      rect(ctx, INK, 2, y + 9, width - 4, 2);
      for (let x = 3 - (row % 2) * 10; x < width - 3; x += 22) {
        const left = Math.max(3, x);
        const right = Math.min(width - 3, x + 20);
        if (right <= left) continue;
        const bottom = Math.min(height - 3, y + 8);
        polygon(ctx, mid, [[left, y + 2], [left + 2, y], [right, y],
          [right - 1, bottom], [left, bottom]]);
        line(ctx, light, [[left + 1, y + 2], [left + 3, y + 1], [right - 2, y + 1]]);
        rect(ctx, '#4c4441', left + 3, y + 5, Math.min(6, right - left - 3), 1);
      }
    }
  } else if (roof) {
    // Curved tile courses and a vermilion fascia under the eaves.
    for (let x = 3; x < width - 3; x += 12) {
      const right = Math.min(width - 3, x + 11);
      polygon(ctx, mid, [[x, 5], [right, 5], [right - 2, height - 7], [x, height - 7]]);
      line(ctx, light, [[x + 2, 6], [x + 3, 9], [x + 2, height - 8]]);
      line(ctx, INK, [[right, 6], [right - 2, height - 7]]);
      rect(ctx, '#76605a', x + 1, height - 9, Math.min(6, right - x), 1);
    }
    rect(ctx, '#6e302b', 2, height - 6, width - 4, 3);
  } else {
    rect(ctx, mid, 3, 6, width - 6, height - 10);
    for (let x = 8; x < width - 5; x += 20) {
      rect(ctx, '#5b3029', x, 9, Math.min(11, width - x - 3), 1);
      rect(ctx, '#9a5a43', x + 3, 13, Math.min(7, width - x - 6), 1);
    }
    // Braced timber bays, with lashings on suspended spans.
    for (let x = 4; x < width - 7; x += 24) {
      const right = Math.min(width - 4, x + 22);
      line(ctx, '#38231f', [[x, height - 7], [right, 7]]);
      line(ctx, '#a2674c', [[x + 1, height - 7], [right, 8]]);
      rect(ctx, '#492820', x, 6, 3, height - 9);
      if (material === 'suspension') {
        rect(ctx, '#a08055', x + 1, 3, 2, height - 5);
        for (let y = 7; y < height - 4; y += 4) rect(ctx, '#61472e', x, y, 4, 1);
      }
    }
    rect(ctx, '#42251f', 3, height - 6, width - 6, 3);
  }

  // A bright, narrow cap identifies the landing edge in every material.
  rect(ctx, light, 1, 1, width - 2, 3);
  rect(ctx, accent, 2, 4, width - 4, 2);
  rect(ctx, '#28191a', 2, height - 3, width - 4, 2);
  for (const x of [5, width - 7]) {
    rect(ctx, '#24191a', x - 1, 7, 4, 5);
    rect(ctx, GOLD, x, 8, 2, 2);
  }

  texture.refresh();
  return key;
}

import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * All art in the starter is **generated at runtime** with the canvas API.
 *
 * That is a deliberate choice:
 *  - no external asset downloads, no licensing questions
 *  - every pixel is replaceable — see docs/ASSETS.md
 *  - participants can read exactly how a sprite is made
 *
 * To use your own art, drop a PNG in `public/assets/` and either load it in
 * PreloadScene or replace a generator here.
 */

export const TEX = {
  hero: 'hero',
  walker: 'walker',
  npc: 'npc',
  coin: 'coin',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
} as const;

/** The hero sheet is 8 frames of 32×32, laid out left to right. */
export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#39303a';
  ctx.fillRect(0, 0, 32, 32);

  // subtle banding so large ground masses do not look flat
  ctx.fillStyle = 'rgba(0, 0, 0, 0.10)';
  ctx.fillRect(0, 22, 32, 10);

  const rand = seededRandom(7);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 10 + Math.floor(rand() * 20), 3, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 4 + Math.floor(rand() * 16), 2, 2);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#86403c';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#bd6751';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.fillRect(0, 9, 32, 2);

  // little blades poking down into the dirt
  ctx.fillStyle = '#86403c';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 9, 3, 3);
    ctx.fillRect(x + 1, 12, 1, 2);
  }
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#75433a';
  ctx.fillRect(0, 6, 32, 8);
  ctx.fillStyle = '#b46a4d';
  ctx.fillRect(0, 6, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 12, 32, 2);
  // a hint of support so the platform reads as solid
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(6, 14, 3, 4);
  ctx.fillRect(23, 14, 3, 4);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3d4450';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#c9d1d9';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 12);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 16, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // base
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(3, 27, 26, 5);
  // coil
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  // top plate
  ctx.fillStyle = '#ef476f';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ff7a99';
  ctx.fillRect(6, 11, 20, 3);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#b07a3c';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#d79a55';
  ctx.fillRect(2, 3, 92, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(2, 17, 92, 3);
  ctx.fillStyle = '#5d3d1c';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#c98a12';
  ctx.fill();
  circle(ctx, 12, 12, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  circle(ctx, 12, 12, 5);
  ctx.fillStyle = '#f2b632';
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(9, 8, 3, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8790a';
  ctx.fillRect(11, 7, 2, 10);
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // pole
  ctx.fillStyle = '#b9c2cc';
  ctx.fillRect(13, 6, 6, 90);
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(13, 6, 2, 90);
  // ball on top
  circle(ctx, 16, 6, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // flag
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(31, 18);
  ctx.lineTo(19, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff8ba5';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(26, 14);
  ctx.lineTo(19, 18);
  ctx.closePath();
  ctx.fill();
}

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0,0,32,32);
  ctx.fillStyle='#51404a'; rounded(ctx,8,14,16,16,4); ctx.fill();
  ctx.fillStyle='#b47b53'; ctx.fillRect(9,22,14,3);
  ctx.fillStyle='#c99774'; circle(ctx,16,12,7); ctx.fill();
  ctx.fillStyle='#59464a';
  ctx.beginPath(); ctx.moveTo(3,12); ctx.lineTo(15,2); ctx.lineTo(29,12); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#ae7557'; ctx.fillRect(4,11,24,2);
  ctx.fillStyle='#30252a'; ctx.fillRect(13,15,2,2); ctx.fillRect(19,15,2,2);
}

function drawWalker(ctx: Ctx, shade = false): void {
  for (let frame=0; frame<2; frame++) {
    ctx.save(); ctx.translate(frame*32,0); ctx.clearRect(0,0,32,32);
    ctx.fillStyle='#25202b';
    rounded(ctx,8,14,16,14,5); ctx.fill();
    ctx.fillStyle=shade ? '#554567' : '#4c3b44';
    rounded(ctx,10,6+frame,14,14,6); ctx.fill();
    ctx.fillStyle='#c28b69';
    ctx.fillRect(12,11+frame,11,4);
    ctx.fillStyle='#201a23'; ctx.fillRect(18,11+frame,4,2);
    ctx.fillStyle='#302631'; ctx.fillRect(10,15+frame,13,4);
    ctx.fillStyle=shade ? '#af91c5' : '#a24c43'; ctx.fillRect(8,19,16,3);
    ctx.fillRect(4,17,6,3);
    ctx.fillStyle='#201b23';
    rounded(ctx,7+frame,26,8,5,2); ctx.fill();
    rounded(ctx,18-frame,26,8,5,2); ctx.fill();
    ctx.restore();
  }
}

function drawHero(ctx: Ctx, dawn = false): void {
  const poly = (color: string, points: number[][]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath(); ctx.fill();
  };
  for (let i=0; i<HERO_FRAME_COUNT; i++) {
    ctx.save(); ctx.translate(i*32, 0); ctx.clearRect(0,0,32,32);
    const run = i>=1 && i<=4;
    const stride = run ? [0,2,0,-2][i-1] : 0;
    const lift = i===5 ? 2 : 0;
    poly('#181820', [[11,22],[17,22],[15+stride,29-lift],[8+stride,30-lift],[8+stride,27-lift]]);
    poly('#29252e', [[17,21],[22,22],[22-stride,28-lift],[16-stride,30-lift],[15-stride,27-lift]]);
    poly(dawn ? '#c18b56' : '#a74d43', [[13,15],[7,16],[2,13+(run?stride:0)],[0,14],[6,20],[14,19]]);
    poly('#292832', [[12,13],[21,13],[24,21],[22,25],[10,25],[9,20]]);
    poly(dawn ? '#6d6660' : '#45404a', [[13,15],[17,16],[13,23],[10,22]]);
    poly(dawn ? '#b48a5e' : '#9b493e', [[10,21],[23,20],[23,23],[10,24]]);
    poly('#aa7553', [[16,21],[19,21],[19,23],[16,23]]);
    poly('#39333c', [[11,15],[14,16],[11,21],[8,21],[8,19]]);
    poly('#312c36', [[21,15],[24,16],[26,21],[23,22],[20,18]]);
    poly('#211f29', [[10,7],[14,5],[20,5],[23,8],[24,13],[21,16],[13,16],[9,12]]);
    poly('#74564b', [[10,10],[15,8],[22,9],[23,11],[15,10],[10,12]]);
    poly('#c59876', [[14,11],[21,10],[23,12],[21,14],[14,14]]);
    poly('#37313b', [[10,13],[16,12],[23,13],[21,16],[14,17]]);
    ctx.fillStyle='#201b23'; ctx.fillRect(19,11,3,1);
    if(i===7) { ctx.fillStyle='#d17a60'; ctx.fillRect(12,8,9,2); }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, 'npc-idle-sheet', 64, 32, ctx => {
    drawNpc(ctx);
    ctx.save(); ctx.translate(32, 1); drawNpc(ctx); ctx.restore();
  });
  addStripFrames(scene, 'npc-idle-sheet', 2, 32);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Hero and walker are strips, so we slice them into frames manually.
  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);
  makeCanvas(scene, 'hero-dawn', HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, ctx => drawHero(ctx, true));
  addStripFrames(scene, 'hero-dawn', HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  addStripFrames(scene, TEX.walker, 2, 32);
  makeCanvas(scene, 'shade-walker', 64, 32, ctx => drawWalker(ctx, true));
  addStripFrames(scene, 'shade-walker', 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}

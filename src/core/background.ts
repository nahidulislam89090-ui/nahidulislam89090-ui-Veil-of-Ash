import type Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { Theme } from '@/types';
import { isLowEndDevice } from '@/utils/mobile';
import { seededRandom } from '@/utils/math';

/** Layered silhouettes are drawn once and scroll at different rates. */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number, levelId = '1-1'): void {
  scene.cameras.main.setBackgroundColor(theme.sky);
  const index = Number(levelId.split('-')[1]) || 1;
  const rand = seededRandom(21+index*17);
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.background);
  sky.fillStyle(0xf0c18c, 0.9).fillCircle(GAME.WIDTH-170, 115, 58);
  sky.fillStyle(theme.sky, 0.35);
  sky.fillEllipse(GAME.WIDTH-188, 101, 74, 5);
  sky.fillEllipse(GAME.WIDTH-146, 135, 58, 4);
  sky.fillStyle(0xe7bf9a, 0.55);
  const starCount = isLowEndDevice() ? 30 : 60;
  for (let i=0; i<starCount; i++) sky.fillCircle(rand()*GAME.WIDTH, 10+rand()*210, rand()>0.9 ? 1.5 : 0.8);

  const far = scene.add.graphics().setScrollFactor(0.18).setDepth(DEPTH.hills);
  const farWidth = widthPx*0.18+GAME.WIDTH;
  far.fillStyle(theme.hillFar, 1);
  far.beginPath(); far.moveTo(0,GAME.HEIGHT);
  for (let x=0; x<farWidth+160; x+=90) {
    far.lineTo(x, 245+rand()*95);
    far.lineTo(x+45, 205+rand()*95);
  }
  far.lineTo(farWidth+160,GAME.HEIGHT); far.closePath(); far.fillPath();

  const near = scene.add.graphics().setScrollFactor(0.42).setDepth(DEPTH.hills+1);
  const nearWidth = widthPx*0.42+GAME.WIDTH;
  near.fillStyle(theme.hillNear, 1);
  near.fillRect(0,395,nearWidth+160,145);
  for (let x=0; x<nearWidth+160; x+=46) {
    const y=355+rand()*38;
    near.fillStyle(theme.hillNear, 1);
    near.fillTriangle(x-20,400,x,y-40,x+20,400);
    near.fillTriangle(x-16,382,x,y-54,x+16,382);
  }
  // Each stage has its own silhouette rhythm.
  for (let x=180; x<nearWidth+100; x+=310+index*13) {
    const y=310+rand()*18;
    if (index === 5) {
      // Ash village: layered tiled roofs and narrow eaves.
      near.fillStyle(0x302428,1); near.fillRect(x-50,y-4,100,94);
      near.fillStyle(0x87473a,1); near.fillTriangle(x-66,y+2,x,y-33,x+66,y+2);
      near.fillTriangle(x-51,y+18,x,y-10,x+51,y+18);
      near.fillRect(x-63,y+1,126,5); near.fillRect(x-47,y+17,94,5);
    } else if (index === 6) {
      // Mountain pass: stacked ridge and pale torii gate.
      near.fillStyle(0x342a31,1); near.fillTriangle(x-72,y+78,x,y-42,x+72,y+78);
      near.fillStyle(0x9b5140,1); near.fillRect(x-37,y-14,7,82); near.fillRect(x+30,y-14,7,82);
      near.fillRect(x-52,y-21,104,8); near.fillRect(x-44,y-12,88,5);
    } else if (index === 7) {
      // Castle wall: crenellations and a dark timber watch tower.
      near.fillStyle(0x343039,1); near.fillRect(x-54,y+15,108,75);
      for (let i=0;i<7;i++) near.fillRect(x-54+i*18,y+4,11,18);
      near.fillStyle(0x71453d,1); near.fillRect(x-22,y-35,44,53);
      near.fillTriangle(x-36,y-33,x,y-54,x+36,y-33);
    } else if (index === 8) {
      // Moonlit grove: tall bamboo stems with distinct leaf fans.
      near.fillStyle(0x514a39,1);
      for(let i=-2;i<=2;i++){const bx=x+i*17;near.fillRect(bx,y-46-Math.abs(i%2)*16,4,132);near.lineStyle(2,0x85724b,0.8).lineBetween(bx-3,y+8,bx+7,y+2);near.lineBetween(bx-3,y+32,bx-12,y+26);}
    } else if (index === 9) {
      // Cinder cavern: stalactites and a stepped stone arch.
      near.fillStyle(0x302834,1); near.fillTriangle(x-66,y-2,x-46,y-62,x-27,y-2); near.fillTriangle(x+20,y-2,x+43,y-72,x+64,y-2);
      near.fillStyle(0x625052,1); near.fillRect(x-38,y+12,76,66); near.fillTriangle(x-46,y+14,x,y-17,x+46,y+14);
      near.fillStyle(0x211d27,1); near.fillRect(x-23,y+32,46,48);
    } else if (index === 10) {
      // Eclipse arena: a broad ceremonial gate beneath a broken sun disk.
      near.fillStyle(0x33262d,1); near.fillRect(x-48,y-18,10,100); near.fillRect(x+38,y-18,10,100);
      near.fillRect(x-61,y-24,122,9); near.fillRect(x-43,y-9,86,6);
      near.lineStyle(4,0xc47c50,0.8); near.strokeCircle(x,y-45,25);
    } else if (index % 4 === 1) {
      near.fillStyle(0x2a2229,1);
      near.fillRect(x-7,y-36,14,118);
      for (let tier=0;tier<4;tier++) {
        const ty=y-25+tier*19, w=18+tier*9;
        near.fillTriangle(x-w,ty+16,x,ty-25,x+w,ty+16);
      }
    } else if (index % 4 === 2) {
      near.fillStyle(0x59332f,1);
      near.fillRect(x-43,y,8,94); near.fillRect(x+35,y,8,94);
      near.fillRect(x-56,y+6,112,8); near.fillRect(x-42,y+28,84,5);
      near.fillStyle(0x2b2028,1);
      near.fillRect(x-61,y-4,122,7);
    } else if (index % 4 === 3) {
      near.fillStyle(0x30232b,1);
      near.fillRect(x-38,y,76,90);
      near.fillStyle(0x684039,0.8);
      near.fillRect(x-27,y+9,5,74); near.fillRect(x+22,y+9,5,74);
      near.fillRect(x-8,y+11,16,28);
      for (let tier=0;tier<3;tier++) {
        const ty=y+18-tier*25, w=57-tier*10;
        near.fillStyle(0x2b202a,1);
        near.fillTriangle(x-w,ty,x,ty-19,x+w,ty);
        near.fillRect(x-w,ty,w*2,5);
        near.lineStyle(2,0x845043,0.85).lineBetween(x-w,ty,x+w,ty);
      }
    } else {
      near.fillStyle(0x35272d,1);
      near.fillRect(x-48,y-12,96,100);
      near.fillStyle(0x744036,0.9);
      near.fillRect(x-42,y-7,5,86); near.fillRect(x+36,y-7,5,86);
      near.fillRect(x-52,y-15,104,7);
      near.fillStyle(0xd1905b,0.7);
      near.fillEllipse(x-26,y+20,9,15); near.fillEllipse(x+26,y+20,9,15);
    }
  }
  const mist = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  mist.fillStyle(theme.cloud, 0.22);
  for (let x=0; x<widthPx*0.1+GAME.WIDTH; x+=270) {
    mist.fillEllipse(x, 176+rand()*65, 160+rand()*90, 5);
  }
}

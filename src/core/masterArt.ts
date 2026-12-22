import type Phaser from 'phaser';

export function createMasterTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists('shadow-master')) return;
  const tex = scene.textures.createCanvas('shadow-master', 64, 80);
  if (!tex) return;
  const c = tex.getContext();
  const poly = (color: string, points: number[][]) => {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.closePath(); c.fill();
  };
  poly('#15151e', [[15,26],[47,25],[57,70],[43,76],[9,74],[3,67]]);
  poly('#48404a', [[17,35],[46,34],[53,58],[43,69],[16,66],[10,54]]);
  poly('#28232e', [[19,54],[32,56],[27,72],[22,79],[9,79],[12,73]]);
  poly('#34303b', [[32,55],[44,53],[50,74],[56,77],[55,80],[40,79]]);
  poly('#9c4341', [[13,49],[49,47],[50,55],[17,59]]);
  poly('#b87550', [[28,50],[35,49],[38,55],[30,57]]);
  poly('#39343e', [[14,33],[7,38],[1,53],[8,58],[18,47],[22,38]]);
  poly('#39343e', [[45,33],[54,37],[63,52],[57,58],[44,47],[39,38]]);
  poly('#a94c45', [[23,25],[14,28],[1,24],[7,33],[23,37],[40,30]]);
  poly('#201d28', [[18,10],[25,3],[38,2],[48,9],[49,23],[42,34],[24,35],[15,24]]);
  poly('#8b6354', [[17,15],[26,9],[43,10],[48,15],[44,20],[18,22]]);
  poly('#d0a078', [[19,19],[30,15],[45,17],[43,23],[23,26]]);
  poly('#27232c', [[17,23],[30,20],[45,21],[42,30],[33,35],[22,31]]);
  poly('#e3a657', [[29,8],[34,6],[38,9],[34,13]]);
  c.fillStyle='#1a1720'; c.fillRect(24,18,6,2); c.fillRect(36,17,6,2);
  c.fillStyle='#a66751'; c.fillRect(19,37,4,8); c.fillRect(42,37,4,8);
  tex.refresh();
}

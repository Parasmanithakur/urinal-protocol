import Phaser from 'phaser';
import art from './art.json';

type Spot = [number, number, string];
const PAL = art.palette as Record<string, string>;

function paint(scene: Phaser.Scene, key: string, rows: string[], pal: Record<string, string> = PAL, spots: Spot[] = []) {
  const w = Math.max(...rows.map((r) => r.length));
  const tex = scene.textures.createCanvas(key, w, rows.length);
  if (!tex) return;
  const ctx = tex.context;
  const dot = (x: number, y: number, c: string) => {
    const col = pal[c];
    if (!col) return;
    ctx.fillStyle = col;
    ctx.fillRect(x, y, 1, 1);
  };
  rows.forEach((r, y) => [...r].forEach((c, x) => dot(x, y, c)));
  spots.forEach(([x, y, c]) => dot(x, y, c));
  tex.refresh();
}

/** Builds every pixel-art texture from the grids in art.json. */
export function makeTextures(scene: Phaser.Scene) {
  paint(scene, 'urinal_clean', art.urinal);
  for (const [k, spots] of Object.entries(art.dirt)) paint(scene, `urinal_${k}`, art.urinal, PAL, spots as Spot[]);
  art.shirts.forEach((c, i) => paint(scene, `man_${i}`, art.man, { ...PAL, r: c }));
  paint(scene, 'player', art.man, { ...PAL, r: art.playerShirt });
  paint(scene, 'star', art.star);
  paint(scene, 'star_empty', art.star, { ...PAL, S: PAL.e });
  paint(scene, 'heart', art.heart);
  paint(scene, 'heart_empty', art.heart, { ...PAL, r: PAL.e });
  paint(scene, 'fly', art.fly);
  paint(scene, 'stink', art.stink);
  paint(scene, 'puddle', art.puddle);
}

export const SHIRT_COUNT = art.shirts.length;

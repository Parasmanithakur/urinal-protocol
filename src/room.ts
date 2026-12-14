import Phaser from 'phaser';
import type { Face, Level, Urinal } from './scoring';
import { W, H, FONT } from './ui';

export const TOP = 64; // HUD height
export const BOTTOM = 190; // area reserved for the info / result panel

const DIR: Record<Face, [number, number]> = { down: [0, 1], up: [0, -1], right: [1, 0], left: [-1, 0] };
/** Unit vector pointing from the wall into the room. */
export const dirOf = (f?: Face) => DIR[f ?? 'down'];

export interface Geo {
  scale: number; // pixel-art scale
  cell: number; // size of one grid cell on screen
  cx: (x: number) => number;
  cy: (y: number) => number;
}

/** Picks the biggest sprite scale that fits the layout and centres it, so every room fills the screen. */
export function layoutRoom(level: Level): Geo {
  const cols = Math.max(...level.urinals.map((u) => u.x)) + 1;
  const rows = Math.max(...level.urinals.map((u) => u.y)) + 1;
  const availH = H - TOP - BOTTOM - 16;
  let scale = 2;
  for (const s of [6, 5, 4, 3, 2]) {
    const c = 16 * s + 14;
    if (cols * c <= W - 16 && rows * c <= availH) {
      scale = s;
      break;
    }
  }
  const cell = 16 * scale + 14;
  const left = (W - cols * cell) / 2 + cell / 2;
  const topY = rows === 1 ? TOP + 8 + availH * 0.36 + cell / 2 : TOP + 8 + (availH - rows * cell) / 2 + cell / 2;
  return { scale, cell, cx: (x) => left + x * cell, cy: (y) => topY + y * cell };
}

/** Where a person using this urinal stands. */
export function standPos(u: Urinal, geo: Geo): [number, number] {
  const [dx, dy] = dirOf(u.face);
  const d = geo.cell * 0.8;
  return [geo.cx(u.x) + dx * d, geo.cy(u.y) + dy * d];
}

const T = 24;

function wall(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, skirt: Face) {
  // The bottom wall (skirt 'up') gets its own colour so two facing rows never read as one wall.
  const near = skirt === 'up';
  g.fillStyle(near ? 0xb98d6a : 0xa9c7d3).fillRect(x, y, w, h);
  g.fillStyle(near ? 0xe3bd98 : 0xcfe6ee);
  for (let yy = y; yy < y + h; yy += T)
    for (let xx = x; xx < x + w; xx += T) g.fillRect(xx + 1, yy + 1, Math.min(T, x + w - xx) - 2, Math.min(T, y + h - yy) - 2);
  // thick wall edge plus a shadow on the floor in front of it
  const strip = (at: number, size: number) =>
    skirt === 'down' ? g.fillRect(x, y + h + at, w, size)
    : skirt === 'up' ? g.fillRect(x, y - at - size, w, size)
    : skirt === 'right' ? g.fillRect(x + w + at, y, size, h)
    : g.fillRect(x - at - size, y, size, h);
  g.fillStyle(near ? 0x6b4a32 : 0x3f5260);
  strip(-10, 10);
  g.fillStyle(0x000000, 0.18);
  strip(0, 8);
}

/** A dashed line down the middle of the aisle, so it's obvious the two rows look at each other. */
function aisle(scene: Phaser.Scene, y: number) {
  const g = scene.add.graphics().setDepth(1);
  g.fillStyle(0xe0a020);
  for (let x = 4; x < W; x += 20) if (Math.abs(x + 6 - W / 2) > 66) g.fillRect(x, y - 2, 12, 4);
  scene.add
    .text(W / 2, y, 'FACE TO FACE', { fontFamily: FONT, fontSize: '8px', color: '#8a5a10' })
    .setOrigin(0.5)
    .setDepth(1);
}

/** Checkered floor over the whole screen, tiled walls behind each row of urinals, and privacy dividers. */
export function drawRoom(scene: Phaser.Scene, level: Level, geo: Geo) {
  const g = scene.add.graphics().setDepth(0);
  for (let r = 0; r * T < H; r++)
    for (let c = 0; c * T < W; c++) g.fillStyle((r + c) % 2 === 0 ? 0xe9e4d8 : 0xd8d1c1).fillRect(c * T, r * T, T, T);

  const half = 9 * geo.scale; // half the height of a urinal sprite
  const edge: Partial<Record<Face, number>> = {};
  for (const f of new Set(level.urinals.map((u) => u.face ?? 'down'))) {
    const us = level.urinals.filter((u) => (u.face ?? 'down') === f);
    if (f === 'down') {
      edge.down = Math.max(...us.map((u) => geo.cy(u.y))) + half + 8;
      wall(g, 0, 0, W, edge.down, 'down');
    } else if (f === 'up') {
      edge.up = Math.min(...us.map((u) => geo.cy(u.y))) - half - 8;
      wall(g, 0, edge.up, W, H - edge.up, 'up');
    } else if (f === 'right') {
      edge.right = Math.max(...us.map((u) => geo.cx(u.x))) + half + 8;
      wall(g, 0, 0, edge.right, H, 'right');
    } else {
      edge.left = Math.min(...us.map((u) => geo.cx(u.x))) - half - 8;
      wall(g, edge.left, 0, W - edge.left, H, 'left');
    }
  }

  if (edge.down !== undefined && edge.up !== undefined) aisle(scene, (edge.down + edge.up) / 2);

  // privacy dividers between neighbours on the same wall
  const len = geo.cell * 0.55;
  const d = scene.add.graphics().setDepth(1);
  d.fillStyle(0x8fa6b3).lineStyle(2, 0x3f5260);
  level.urinals.forEach((u, i) =>
    level.urinals.slice(i + 1).forEach((o) => {
      const f = u.face ?? 'down';
      if (f !== (o.face ?? 'down') || Math.abs(o.x - u.x) + Math.abs(o.y - u.y) !== 1) return;
      const mx = (geo.cx(u.x) + geo.cx(o.x)) / 2;
      const my = (geo.cy(u.y) + geo.cy(o.y)) / 2;
      const e = edge[f]!;
      const r = f === 'down' ? [mx - 3, e, 6, len] : f === 'up' ? [mx - 3, e - len, 6, len] : f === 'right' ? [e, my - 3, len, 6] : [e - len, my - 3, len, 6];
      d.fillRect(r[0], r[1], r[2], r[3]).strokeRect(r[0], r[1], r[2], r[3]);
    }),
  );
}

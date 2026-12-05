import Phaser from 'phaser';
import { W, H } from './ui';

export const WALL_TOP = 64;
export const FLOOR_Y = 262; // where wall meets floor
export const URINAL_Y = 250; // urinal bottom edge (mounted on the wall)
export const STAND_Y = 286; // feet of someone using a urinal
export const DOOR_Y = H - 24;

/** Tiled back wall, checkered floor and the door. */
export function drawRoom(scene: Phaser.Scene, door: 'left' | 'right') {
  const g = scene.add.graphics();
  const T = 24;
  // wall tiles
  g.fillStyle(0xa9c7d3).fillRect(0, WALL_TOP, W, FLOOR_Y - WALL_TOP);
  for (let y = WALL_TOP; y < FLOOR_Y; y += T)
    for (let x = 0; x < W; x += T) g.fillStyle(0xcfe6ee).fillRect(x + 1, y + 1, T - 2, T - 2);
  // skirting
  g.fillStyle(0x5d7380).fillRect(0, FLOOR_Y - 6, W, 6);
  // floor
  for (let r = 0; FLOOR_Y + r * T < H; r++)
    for (let c = 0; c * T < W; c++)
      g.fillStyle((r + c) % 2 === 0 ? 0xe9e4d8 : 0xd8d1c1).fillRect(c * T, FLOOR_Y + r * T, T, T);
  // side shadow for depth
  g.fillStyle(0x000000, 0.08).fillRect(0, FLOOR_Y, W, 10);
  // door in the bottom wall
  const dx = door === 'left' ? 24 : W - 24 - 72;
  g.fillStyle(0x5a3a22).fillRect(dx, H - 16, 72, 16);
  g.fillStyle(0x8a5a32).fillRect(dx + 4, H - 12, 64, 12);
  g.fillStyle(0xffd23f).fillRect(dx + 56, H - 8, 4, 4);
  return { doorX: dx + 36 };
}

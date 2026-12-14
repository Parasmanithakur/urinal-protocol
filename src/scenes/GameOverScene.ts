import Phaser from 'phaser';
import { W, txt, button, saveBest, loadBest } from '../ui';
import { sfx } from '../audio';
import type { Mode } from './RoundScene';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }
  create(d: { mode: Mode; score: number; round: number }) {
    this.cameras.main.setBackgroundColor('#1d2b35');
    const isNew = saveBest(d.mode, d.score);
    if (isNew) sfx.newBest();
    else sfx.gameOver();
    const best = loadBest()[d.mode] ?? d.score;

    txt(this, W / 2, 110, 'GAME OVER', 24, '#d94040');
    txt(this, W / 2, 160, d.mode === 'rush' ? 'RUSH' : 'ENDLESS', 8, '#8fa6b3');
    txt(this, W / 2, 240, 'SCORE', 8, '#8fa6b3');
    const sc = txt(this, W / 2, 278, String(d.score), 32, '#ffd23f');
    this.tweens.add({ targets: sc, scale: { from: 0.5, to: 1 }, duration: 400, ease: 'Back.out' });
    if (isNew) {
      const n = txt(this, W / 2, 322, 'NEW BEST!', 16, '#3fbf5f');
      this.tweens.add({ targets: n, alpha: 0.3, duration: 450, yoyo: true, repeat: -1 });
    } else {
      txt(this, W / 2, 322, `BEST ${best}`, 8, '#cfe6ee');
    }
    txt(this, W / 2, 370, `ROUNDS REACHED: ${d.round}`, 8, '#cfe6ee');

    this.time.delayedCall(250, () => {
      button(this, W / 2, 460, 240, 44, 'PLAY AGAIN', () => this.scene.start('Round', { mode: d.mode }));
      button(this, W / 2, 524, 240, 44, 'MENU', () => this.scene.start('Menu'), 0x4f6b7a);
    });
  }
}

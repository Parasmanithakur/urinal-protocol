import Phaser from 'phaser';
import { LEVELS, WORLDS } from '../levels';
import { W, H, txt, loadStars, ready, markOpened } from '../ui';
import { sfx } from '../audio';

export class SelectScene extends Phaser.Scene {
  constructor() {
    super('Select');
  }
  create() {
    this.cameras.main.setBackgroundColor('#1d2b35');
    markOpened(this);
    txt(this, W / 2, 36, 'PICK A LEVEL', 16, '#ffd23f');
    txt(this, 22, 36, '<', 16, '#ffd23f').setInteractive({ useHandCursor: true }).on('pointerup', () => this.scene.start('Menu'));
    const stars = loadStars();

    const tw = 104;
    const th = 62;
    const gx = 8;
    const x0 = W / 2 - (3 * tw + 2 * gx) / 2 + tw / 2;
    const rowH = Math.min(112, (H - 130) / WORLDS.length);

    WORLDS.forEach((name, r) => {
      const y0 = 78 + r * rowH;
      this.add.text(x0 - tw / 2, y0, name, { fontFamily: '"Press Start 2P", monospace', fontSize: '8px', color: '#8fa6b3' });
      for (let c = 0; c < 3; c++) {
        const i = r * 3 + c;
        if (i >= LEVELS.length) continue;
        const lvl = LEVELS[i];
        const x = x0 + c * (tw + gx);
        const y = y0 + 18 + th / 2;
        const unlocked = i === 0 || (stars[LEVELS[i - 1].id] ?? 0) >= 1;
        const got = stars[lvl.id] ?? 0;
        this.add.rectangle(x, y + 4, tw, th, 0x000000, 0.45);
        const card = this.add.rectangle(x, y, tw, th, unlocked ? 0x2e4757 : 0x26323a).setStrokeStyle(3, 0x1b1f2a);
        txt(this, x, y - 12, String(i + 1), 16, unlocked ? '#ffd23f' : '#566b78');
        if (unlocked) {
          for (let s = 0; s < 3; s++) this.add.image(x - 22 + s * 22, y + 16, s < got ? 'star' : 'star_empty').setScale(2);
          card.setInteractive({ useHandCursor: true }).on('pointerup', () => {
            if (!ready(this)) return;
            sfx.click();
            this.scene.start('Round', { mode: 'level', idx: i });
          });
        } else {
          txt(this, x, y + 16, 'LOCKED', 8, '#566b78');
        }
      }
    });
  }
}

import Phaser from 'phaser';
import { LEVELS } from '../levels';
import { W, H, txt, loadStars, ready, markOpened } from '../ui';

export class SelectScene extends Phaser.Scene {
  constructor() {
    super('Select');
  }
  create() {
    this.cameras.main.setBackgroundColor('#1d2b35');
    txt(this, W / 2, 56, 'PICK A LEVEL', 16, '#ffd23f');
    const stars = loadStars();
    markOpened(this);

    LEVELS.forEach((lvl, i) => {
      const y = 130 + i * 84;
      const unlocked = i === 0 || (stars[LEVELS[i - 1].id] ?? 0) >= 1;
      const got = stars[lvl.id] ?? 0;
      this.add.rectangle(W / 2, y + 4, 300, 64, 0x000000, 0.45);
      const card = this.add.rectangle(W / 2, y, 300, 64, unlocked ? 0x2e4757 : 0x26323a).setStrokeStyle(3, 0x1b1f2a);
      txt(this, 54, y, String(i + 1), 16, unlocked ? '#ffd23f' : '#566b78');
      this.add.text(84, y - 12, lvl.title.toUpperCase(), { fontFamily: '"Press Start 2P", monospace', fontSize: '8px', color: unlocked ? '#ffffff' : '#566b78' });
      if (unlocked) {
        for (let s = 0; s < 3; s++) this.add.image(92 + s * 26, y + 12, s < got ? 'star' : 'star_empty').setScale(2);
        card.setInteractive({ useHandCursor: true }).on('pointerup', () => ready(this) && this.scene.start('Level', { idx: i }));
      } else {
        this.add.text(84, y + 6, 'LOCKED', { fontFamily: '"Press Start 2P", monospace', fontSize: '8px', color: '#566b78' });
      }
    });

    txt(this, W / 2, H - 40,'More worlds coming in phase 2', 8, '#566b78');
  }
}

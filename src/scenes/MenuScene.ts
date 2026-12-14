import Phaser from 'phaser';
import { W, H, txt, loadBest, ready, markOpened } from '../ui';
import { LEVELS } from '../levels';
import { sfx, isMuted, setMuted } from '../audio';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }
  create() {
    this.cameras.main.setBackgroundColor('#1d2b35');
    markOpened(this);
    txt(this, W / 2, 56, 'CHOOSE MODE', 16, '#ffd23f');
    const best = loadBest();

    const modes = [
      { label: 'LEVELS', sub: `${LEVELS.length} hand-made rooms\nEarn up to 3 stars`, color: 0x3fa34d, key: '', go: () => this.scene.start('Select') },
      { label: 'RUSH', sub: 'Beat the clock!\nLess time every round', color: 0xd9822e, key: 'rush', go: () => this.scene.start('Round', { mode: 'rush' }) },
      { label: 'ENDLESS', sub: 'Unlimited random rooms\nNo clock. 3 strikes.', color: 0x4f7fd9, key: 'endless', go: () => this.scene.start('Round', { mode: 'endless' }) },
    ];

    const gap = Math.min(150, (H - 170) / 3);
    modes.forEach((m, i) => {
      const y = 140 + i * gap;
      this.add.rectangle(W / 2, y + 5, 316, 104, 0x000000, 0.45);
      const card = this.add.rectangle(W / 2, y, 316, 104, m.color).setStrokeStyle(3, 0x1b1f2a);
      this.add.text(36, y - 26, m.label, { fontFamily: '"Press Start 2P", monospace', fontSize: '16px', color: '#ffffff' }).setOrigin(0, 0.5);
      this.add.text(36, y + 12, m.sub, { fontFamily: '"Press Start 2P", monospace', fontSize: '8px', color: '#1b1f2a', lineSpacing: 6 }).setOrigin(0, 0.5);
      if (m.key) this.add.text(W - 36, y - 26, `BEST ${best[m.key] ?? 0}`, { fontFamily: '"Press Start 2P", monospace', fontSize: '8px', color: '#1b1f2a' }).setOrigin(1, 0.5);
      card.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (!ready(this)) return;
        sfx.click();
        m.go();
      });
    });

    const back = txt(this, 22, 32, '<', 16, '#ffd23f').setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('Title'));

    const label = () => (isMuted() ? 'SOUND OFF' : 'SOUND ON');
    const snd = this.add
      .text(W - 14, 32, label(), { fontFamily: '"Press Start 2P", monospace', fontSize: '8px', color: isMuted() ? '#566b78' : '#3fbf5f', padding: { x: 6, y: 10 } })
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true });
    snd.on('pointerup', () => {
      setMuted(!isMuted());
      snd.setText(label()).setColor(isMuted() ? '#566b78' : '#3fbf5f');
      sfx.click();
    });
  }
}

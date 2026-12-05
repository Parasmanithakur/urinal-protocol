import Phaser from 'phaser';
import { W, H, SCALE, txt, goFullscreen } from '../ui';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }
  create() {
    this.cameras.main.setBackgroundColor('#1d2b35');
    txt(this, W / 2, 110, 'URINAL', 32, '#ffd23f');
    txt(this, W / 2, 152, 'PROTOCOL', 24, '#cfe6ee');
    txt(this, W / 2, 196, 'The unwritten rules,\nnow a game.', 8, '#8fa6b3');

    // Three urinals, the first one taken: the classic.
    const xs = [100, 180, 260];
    xs.forEach((x) => this.add.image(x, 340, 'urinal_clean').setScale(SCALE).setOrigin(0.5, 1));
    this.add.image(xs[0], 390, 'man_0').setScale(SCALE).setOrigin(0.5, 1);
    const arrow = txt(this, xs[2], 262, 'v', 16, '#3fbf5f');
    this.tweens.add({ targets: arrow, y: 270, duration: 400, yoyo: true, repeat: -1 });

    const tap = txt(this, W / 2, 480, 'TAP TO PLAY', 16, '#ffffff');
    this.tweens.add({ targets: tap, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
    txt(this, W / 2, H - 30, 'v0.1  phase 1 test build', 8, '#566b78');

    this.input.once('pointerup', () => {
      goFullscreen(this);
      this.scene.start('Select');
    });
  }
}

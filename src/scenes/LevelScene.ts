import Phaser from 'phaser';
import { LEVELS } from '../levels';
import { scoreRoom, grade, CAPTIONS, type Level, type Scored } from '../scoring';
import { SHIRT_COUNT } from '../sprites';
import { drawRoom, URINAL_Y, STAND_Y, DOOR_Y, FLOOR_Y } from '../room';
import { W, H, SCALE, FONT, txt, button, saveStars, vibrate, ready, markOpened } from '../ui';

export class LevelScene extends Phaser.Scene {
  private idx = 0;
  private level!: Level;
  private scores!: Scored[];
  private xs: number[] = [];
  private picked = false;
  private player!: Phaser.GameObjects.Image;
  private idle?: Phaser.Tweens.Tween;

  constructor() {
    super('Level');
  }

  init(data: { idx?: number }) {
    this.idx = data.idx ?? 0;
    this.picked = false;
    this.xs = [];
  }

  create() {
    this.level = LEVELS[this.idx];
    this.scores = scoreRoom(this.level);
    markOpened(this);
    const { doorX } = drawRoom(this, this.level.door);

    // HUD
    this.add.rectangle(W / 2, 32, W, 64, 0x1d2b35);
    const back = txt(this, 22, 32, '<', 16, '#ffd23f').setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('Select'));
    txt(this, W / 2 + 10, 22, `${this.idx + 1}. ${this.level.title.toUpperCase()}`, 8, '#ffd23f');
    txt(this, W / 2 + 10, 44, this.level.hint, 8, '#cfe6ee').setWordWrapWidth(290);

    // Urinals, one row (phase 1)
    const n = this.level.urinals.length;
    const gap = Math.min(80, Math.floor(320 / n));
    const x0 = Math.round(W / 2 - (gap * (n - 1)) / 2);
    this.level.urinals.forEach((u, i) => {
      const x = x0 + gap * i;
      this.xs[i] = x;
      const key = u.state === 'occupied' || u.state === 'broken' ? 'urinal_clean' : `urinal_${u.state}`;
      const img = this.add.image(x, URINAL_Y, key).setScale(SCALE).setOrigin(0.5, 1);
      if (u.state === 'dirty3') this.addGrime(x);
      if (u.state === 'occupied') this.add.image(x, STAND_Y, `man_${(i * 3 + this.idx) % SHIRT_COUNT}`).setScale(SCALE).setOrigin(0.5, 1).setDepth(2);
      const zone = this.add.zone(x, URINAL_Y - 20, gap - 4, 150).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => this.pick(i, img));
    });

    // You, waiting at the door
    this.player = this.add.image(doorX, DOOR_Y, 'player').setScale(SCALE).setOrigin(0.5, 1).setDepth(3);
    const you = txt(this, doorX, DOOR_Y - 84, 'YOU', 8, '#3fbf5f').setDepth(3);
    this.idle = this.tweens.add({ targets: [you], y: you.y - 6, duration: 400, yoyo: true, repeat: -1 });
    this.player.setData('label', you);
  }

  private addGrime(x: number) {
    this.add.image(x, FLOOR_Y + 14, 'puddle').setScale(SCALE).setAlpha(0.85);
    const stink = this.add.image(x + 22, URINAL_Y - 70, 'stink').setScale(SCALE);
    this.tweens.add({ targets: stink, y: stink.y - 10, alpha: 0.3, duration: 900, yoyo: true, repeat: -1 });
    for (let f = 0; f < 3; f++) {
      const fly = this.add.image(x, URINAL_Y - 30, 'fly').setScale(2).setDepth(4);
      this.tweens.add({
        targets: fly,
        x: { from: x - 20 + f * 10, to: x + 20 - f * 8 },
        y: { from: URINAL_Y - 50 + f * 12, to: URINAL_Y - 20 - f * 6 },
        duration: 300 + f * 120,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
  }

  private pick(i: number, img: Phaser.GameObjects.Image) {
    if (this.picked || !ready(this)) return;
    const s = this.scores[i];
    if (!s.pickable) {
      vibrate(60);
      this.tweens.add({ targets: img, x: img.x + 4, duration: 50, yoyo: true, repeat: 3 });
      const t = txt(this, img.x, URINAL_Y - 70, 'TAKEN!', 8, '#ff6b6b').setDepth(10);
      this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 800, onComplete: () => t.destroy() });
      return;
    }
    this.picked = true;
    this.idle?.stop();
    (this.player.getData('label') as Phaser.GameObjects.Text).destroy();

    const tx = this.xs[i];
    const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, tx, STAND_Y);
    const duration = Math.max(500, dist * 4);
    const waddle = this.tweens.add({ targets: this.player, angle: { from: -6, to: 6 }, duration: 140, yoyo: true, repeat: -1 });
    this.tweens.add({
      targets: this.player,
      x: tx,
      y: STAND_Y,
      duration,
      ease: 'Sine.inOut',
      onComplete: () => {
        waddle.stop();
        this.player.setAngle(0);
        this.reveal(i);
      },
    });
  }

  private reveal(chosen: number) {
    const s = this.scores[chosen];
    const g = grade(s.pct);
    vibrate(g.stars >= 2 ? 30 : [80, 60, 80]);
    saveStars(this.level.id, g.stars);

    // Score chip above every pickable urinal: the "spectrum".
    this.scores.forEach((sc, j) => {
      if (!sc.pickable) return;
      const cg = grade(sc.pct);
      const y = URINAL_Y - 74;
      const chip = this.add.container(this.xs[j], y).setDepth(8).setScale(0);
      const bg = this.add.rectangle(0, 0, 44, 20, cg.color).setStrokeStyle(j === chosen ? 3 : 2, j === chosen ? 0xffffff : 0x1b1f2a);
      chip.add([bg, txt(this, 0, 1, `${sc.pct}`, 8, '#1b1f2a')]);
      this.tweens.add({ targets: chip, scale: 1, duration: 220, delay: 120 * j, ease: 'Back.out' });
    });

    // Result panel
    const top = 344;
    const panel = this.add.container(0, H).setDepth(20);
    panel.add(this.add.rectangle(W / 2, top + (H - top) / 2, W - 16, H - top - 8, 0x1d2b35).setStrokeStyle(3, 0x0f171d));
    panel.add(txt(this, W / 2, top + 26, g.name, 16, g.css));
    for (let k = 0; k < 3; k++) panel.add(this.add.image(W / 2 - 40 + k * 40, top + 62, k < g.stars ? 'star' : 'star_empty').setScale(3));
    const cap = Phaser.Utils.Array.GetRandom(CAPTIONS[g.name]) as string;
    panel.add(txt(this, W / 2, top + 100, cap, 8, '#ffffff').setWordWrapWidth(310));

    const lines = s.reasons.length ? s.reasons.map((r) => `${r.delta > 0 ? '+' : ''}${r.delta}  ${r.label}`) : ['+0  Nothing special'];
    panel.add(
      this.add
        .text(28, top + 128, [...lines, `= ${s.score}  (${s.pct}% of best)`].join('\n'), { fontFamily: FONT, fontSize: '8px', color: '#8fa6b3', lineSpacing: 6 })
        .setOrigin(0, 0),
    );

    const last = this.idx >= LEVELS.length - 1;
    const by = H - 40;
    panel.add(button(this, W / 2 - 80, by, 140, 40, 'RETRY', () => this.scene.restart({ idx: this.idx }), 0x4f6b7a));
    panel.add(
      button(this, W / 2 + 80, by, 140, 40, last ? 'MENU' : g.stars >= 1 ? 'NEXT' : 'SKIP', () =>
        last ? this.scene.start('Select') : this.scene.restart({ idx: this.idx + 1 }),
      ),
    );
    this.tweens.add({ targets: panel, y: 0, duration: 350, delay: 400, ease: 'Cubic.out' });
  }
}

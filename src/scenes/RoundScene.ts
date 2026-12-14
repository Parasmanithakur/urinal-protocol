import Phaser from 'phaser';
import { LEVELS } from '../levels';
import { randomLevel } from '../generator';
import { scoreRoom, grade, CAPTIONS, TRAITS, type Grade, type Level, type Scored } from '../scoring';
import { SHIRT_COUNT } from '../sprites';
import { layoutRoom, drawRoom, standPos, dirOf, BOTTOM, type Geo } from '../room';
import { W, H, FONT, txt, button, saveStars, loadBest, vibrate, ready, markOpened } from '../ui';
import { sfx, playGrade } from '../audio';
import * as fx from '../fx';

export type Mode = 'level' | 'rush' | 'endless';
export interface RunData {
  mode?: Mode;
  idx?: number;
  round?: number;
  lives?: number;
  score?: number;
  streak?: number;
}

const START_LIVES = 3;
const STRIKE_BELOW = 50; // a pick scoring under this % of the best loses a life
/** Rush: seconds per round, shrinking every round down to a floor (5s → 1.2s by round 12). */
export const roundSeconds = (round: number) => Math.max(1.2, 5 - 0.35 * (round - 1));
/** After a pick in Rush / Endless the next round starts by itself; a tap skips the wait. */
const AUTO_NEXT_MS = { rush: 1000, endless: 1600 };

export class RoundScene extends Phaser.Scene {
  private mode: Mode = 'level';
  private idx = 0;
  private round = 1;
  private lives = START_LIVES;
  private score = 0;
  private streak = 0;

  private level!: Level;
  private scores!: Scored[];
  private geo!: Geo;
  private picked = false;
  private advanced = false;
  private remain = 0;
  private total = 0;
  private bar?: Phaser.GameObjects.Graphics;
  private hearts: Phaser.GameObjects.Image[] = [];
  private scoreText?: Phaser.GameObjects.Text;
  private info?: Phaser.GameObjects.Container;
  private imgs: Phaser.GameObjects.Image[] = [];
  private men = new Map<number, Phaser.GameObjects.Image>();
  private revealedAt = 0;
  private lastTick = -1;

  constructor() {
    super('Round');
  }

  init(d: RunData) {
    this.mode = d.mode ?? 'level';
    this.idx = d.idx ?? 0;
    this.round = d.round ?? 1;
    this.lives = d.lives ?? START_LIVES;
    this.score = d.score ?? 0;
    this.streak = d.streak ?? 0;
    this.picked = false;
    this.advanced = false;
    this.hearts = [];
    this.imgs = [];
    this.men.clear();
    this.revealedAt = 0;
    this.lastTick = -1;
  }

  create() {
    this.level = this.mode === 'level' ? LEVELS[this.idx] : randomLevel(this.round);
    this.scores = scoreRoom(this.level);
    this.geo = layoutRoom(this.level);
    markOpened(this);
    drawRoom(this, this.level, this.geo);
    this.drawUrinals();
    this.drawHud();
    this.drawInfo();
    fx.doorsOpen(this);
    if (this.mode === 'rush') {
      this.total = this.remain = roundSeconds(this.round) * 1000;
      this.bar = this.add.graphics().setDepth(30);
    }
    if (this.mode !== 'level') {
      // One tap per round: once the result is showing, tapping anywhere below the HUD moves on.
      this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (this.picked && p.y > 64 && this.time.now - this.revealedAt > 300) this.next();
      });
    }
  }

  update(_t: number, dt: number) {
    if (this.mode !== 'rush' || this.picked || !this.bar || !ready(this)) return;
    this.remain -= dt;
    const f = Math.max(0, this.remain / this.total);
    this.bar.clear().fillStyle(0x0f171d).fillRect(0, 64, W, 8);
    this.bar.fillStyle(f > 0.5 ? 0x3fbf5f : f > 0.25 ? 0xd9c23f : 0xd94040).fillRect(0, 64, W * f, 8);
    const sec = Math.ceil(this.remain / 1000);
    if (this.remain < 3000 && sec > 0 && sec !== this.lastTick) {
      this.lastTick = sec;
      sfx.tick(sec <= 1);
    }
    if (this.remain <= 0) {
      this.picked = true;
      vibrate([80, 60, 80]);
      this.reveal(-1);
    }
  }

  // ---- drawing -------------------------------------------------------------

  private drawHud() {
    this.add.rectangle(W / 2, 32, W, 64, 0x1d2b35).setDepth(30);
    const back = txt(this, 22, 32, '<', 16, '#ffd23f').setDepth(31).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start(this.mode === 'level' ? 'Select' : 'Menu'));

    if (this.mode === 'level') {
      txt(this, W / 2 + 6, 22, `${this.idx + 1}. ${this.level.title.toUpperCase()}`, 8, '#ffd23f').setDepth(31);
      txt(this, W / 2 + 6, 44, this.level.hint, 8, '#cfe6ee').setDepth(31).setWordWrapWidth(280);
      return;
    }
    txt(this, W / 2, 22, `${this.mode === 'rush' ? 'RUSH' : 'ENDLESS'}  ROUND ${this.round}`, 8, '#ffd23f').setDepth(31);
    this.scoreText = txt(this, W / 2, 44, `SCORE ${this.score}`, 8, '#ffffff').setDepth(31);
    for (let i = 0; i < START_LIVES; i++)
      this.hearts.push(this.add.image(W - 20 - i * 20, 32, i < this.lives ? 'heart' : 'heart_empty').setScale(2).setDepth(31));
  }

  private drawUrinals() {
    const { geo } = this;
    this.level.urinals.forEach((u, i) => {
      const x = geo.cx(u.x);
      const y = geo.cy(u.y);
      const [dx, dy] = dirOf(u.face);
      const key = u.state === 'occupied' || u.state === 'broken' ? 'urinal_clean' : `urinal_${u.state}`;
      const img = this.add.image(x, y, key).setScale(geo.scale).setDepth(2);
      if (u.face === 'up') img.setFlipY(true).setDepth(6); // in front of whoever stands there
      else if (u.face === 'right') img.setAngle(-90);
      else if (u.face === 'left') img.setAngle(90);
      this.imgs.push(img);

      if (u.state === 'occupied') {
        const [mx, my] = standPos(u, geo);
        const man = this.add.image(mx, my, `man_${u.who ?? (i * 3 + this.idx + this.round) % SHIRT_COUNT}${u.face === 'up' ? '_front' : ''}`).setScale(geo.scale).setDepth(5);
        this.men.set(i, man);
        fx.idle(this, man, u.who, geo.scale);
        if (u.who) {
          // In facing rooms the tag goes on the wall side, so it never covers the aisle label.
          const facingRoom = this.level.urinals.some((o) => o.face === 'up');
          const ty = facingRoom ? y - dy * (9 * geo.scale + 10) : my + (u.face === 'up' ? -1 : 1) * (11 * geo.scale + 9);
          fx.nameTag(this, mx, ty, TRAITS[u.who].name);
        }
      } else if (u.state === 'broken') {
        img.setTint(0x666666);
        txt(this, x, y, 'X', 16, '#d94040').setDepth(6);
      } else if (u.state === 'dirty2' || u.state === 'dirty3') {
        this.addGrime(x, y, dx, dy, u.state === 'dirty3');
      }
      this.add
        .zone(x, y, geo.cell, geo.cell)
        .setDepth(20)
        .setInteractive({ useHandCursor: true })
        .on('pointerup', () => this.pick(i));
    });
  }

  private addGrime(x: number, y: number, dx: number, dy: number, bad: boolean) {
    const s = this.geo.scale;
    for (let f = 0; f < (bad ? 3 : 2); f++) {
      const fly = this.add.image(x, y, 'fly').setScale(2).setDepth(6);
      this.tweens.add({
        targets: fly,
        x: { from: x - 22 + f * 9, to: x + 22 - f * 7 },
        y: { from: y - 20 + f * 12, to: y + 14 - f * 8 },
        duration: 300 + f * 130,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
    if (!bad) return;
    this.add.image(x + dx * this.geo.cell * 0.7, y + dy * this.geo.cell * 0.7, 'puddle').setScale(s * 0.7).setAlpha(0.85).setDepth(1);
    const stink = this.add.image(x + 26, y - 30, 'stink').setScale(s * 0.8).setDepth(6);
    this.tweens.add({ targets: stink, y: stink.y - 10, alpha: 0.3, duration: 900, yoyo: true, repeat: -1 });
  }

  private drawInfo() {
    const top = H - BOTTOM;
    const c = (this.info = this.add.container(0, 0).setDepth(35));
    c.add(this.add.rectangle(W / 2, top + BOTTOM / 2, W, BOTTOM, 0x1d2b35));
    c.add(this.add.rectangle(W / 2, top, W, 3, 0x0f171d));
    const prompt = txt(this, W / 2, top + 44, this.mode === 'rush' ? 'PICK FAST!' : 'PICK THE BEST SPOT', 16, '#ffd23f');
    this.tweens.add({ targets: prompt, alpha: 0.4, duration: 500, yoyo: true, repeat: -1 });
    const rules =
      this.mode === 'level'
        ? 'Neighbours, dirt and eye contact\ncost points. Walls and space win them.'
        : this.mode === 'rush'
          ? 'Less time every round.\nSlow or awkward picks cost a life.'
          : 'Unlimited rooms, no clock.\nAwkward picks cost a life.';
    // Explain whoever is in the room; otherwise the general rules.
    const tips = [...new Set(this.level.urinals.flatMap((u) => (u.who ? [TRAITS[u.who].tip] : [])))].slice(0, 4);
    c.add([prompt, txt(this, W / 2, top + 100, tips.length ? tips.join('\n') : rules, 8, tips.length ? '#cfe6ee' : '#8fa6b3')]);
    if (this.mode !== 'level') {
      const best = loadBest()[this.mode] ?? 0;
      c.add(txt(this, W / 2, top + 156, `BEST ${best}   STREAK ${this.streak}`, 8, '#cfe6ee'));
    }
  }

  // ---- playing -------------------------------------------------------------

  private pick(i: number) {
    if (this.picked || !ready(this)) return;
    const img = this.imgs[i];
    if (!this.scores[i].pickable) {
      vibrate(60);
      sfx.taken();
      this.tweens.add({ targets: img, x: img.x + 4, duration: 50, yoyo: true, repeat: 3 });
      const t = txt(this, img.x, img.y, 'TAKEN!', 8, '#ff6b6b').setDepth(40);
      this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 800, onComplete: () => t.destroy() });
      return;
    }
    this.picked = true;
    fx.squash(this, img);
    this.reveal(i);
  }

  private reveal(chosen: number) {
    const { geo } = this;
    const timeUp = chosen < 0;
    const s = timeUp ? null : this.scores[chosen];
    const pct = s ? s.pct : 0;
    const g: Grade = timeUp ? { name: 'TIME UP', stars: 0, color: 0xd94040, css: '#d94040' } : grade(pct);
    vibrate(g.stars >= 2 ? 30 : [80, 60, 80]);
    playGrade(g.name);

    // Score chip on every free urinal (the "spectrum"), outlines on your pick and on the best spots.
    this.level.urinals.forEach((u, j) => {
      const sc = this.scores[j];
      if (!sc.pickable) return;
      const [dx, dy] = dirOf(u.face);
      const x = geo.cx(u.x);
      const y = geo.cy(u.y);
      const cg = grade(sc.pct);
      const chip = this.add.container(x + dx * geo.cell * 0.62, y + dy * geo.cell * 0.62).setDepth(25).setScale(0);
      chip.add([this.add.rectangle(0, 0, 44, 20, cg.color).setStrokeStyle(2, 0x1b1f2a), txt(this, 0, 1, `${sc.pct}`, 8, '#1b1f2a')]);
      this.tweens.add({ targets: chip, scale: 1, duration: 220, delay: 90 * j, ease: 'Back.out' });
      if (sc.pct === 100 && j !== chosen) this.add.rectangle(x, y, geo.cell - 4, geo.cell - 4).setStrokeStyle(3, 0x3fbf5f).setDepth(24);
      if (j === chosen) this.add.rectangle(x, y, geo.cell - 4, geo.cell - 4).setStrokeStyle(4, 0xffffff).setDepth(24);
    });

    this.celebrate(chosen, g);

    // points, strikes, streak
    let pts = 0;
    if (this.mode !== 'level') {
      if (s) {
        pts = Math.round(pct * (1 + Math.min(this.streak, 10) * 0.1));
        if (this.mode === 'rush' && pct >= 70) pts += Math.round((50 * Math.max(0, this.remain)) / this.total);
      }
      this.streak = pct >= 70 ? this.streak + 1 : 0;
      this.score += pts;
      if (pct < STRIKE_BELOW) {
        this.lives--;
        this.hearts[this.lives]?.setTexture('heart_empty');
      }
      const show = () => {
        this.scoreText?.setText(`SCORE ${this.score}`);
        if (this.scoreText) fx.bump(this, this.scoreText);
        if (this.streak >= 3) fx.flame(this, W / 2, 46);
      };
      if (pts > 0) fx.flyScore(this, geo.cx(this.level.urinals[chosen].x), geo.cy(this.level.urinals[chosen].y), W / 2, 44, `+${pts}`, show);
      else show();
    } else {
      saveStars(this.level.id, g.stars);
    }
    this.showResult(g, s, pts);
  }

  /** Reactions from the people you crowded, plus sparkles or a comic shout. */
  private celebrate(chosen: number, g: Grade) {
    const { geo } = this;
    if (chosen >= 0) {
      const me = this.level.urinals[chosen];
      this.men.forEach((man, i) => {
        const o = this.level.urinals[i];
        const beside = Math.abs(o.x - me.x) + Math.abs(o.y - me.y) === 1;
        const across = o.face !== me.face && (o.x === me.x || o.y === me.y);
        if ((beside || across) && o.who !== 'sleeper' && o.who !== 'phone') fx.startle(this, man);
      });
      if (g.name === 'PERFECT') fx.sparkle(this, geo.cx(me.x), geo.cy(me.y));
    }
    if (g.name === 'PERFECT') fx.shout(this, 'NICE!', '#3fbf5f');
    else if (g.name === 'DISASTER') fx.shout(this, 'NOPE!', '#d94040');
    else if (g.name === 'TIME UP') fx.shout(this, 'TOO SLOW!', '#d94040');
    if (g.stars === 0) this.cameras.main.shake(350, 0.018);
    else if (g.stars === 1) this.cameras.main.shake(180, 0.008);
  }

  /** Swing the doors shut, then go to the next room. */
  private leave(go: () => void) {
    fx.doorsClose(this, go);
  }

  private showResult(g: Grade, s: Scored | null, pts: number) {
    this.info?.destroy();
    const top = H - BOTTOM;
    const p = (this.info = this.add.container(0, BOTTOM).setDepth(40));
    p.add(this.add.rectangle(W / 2, top + BOTTOM / 2, W, BOTTOM, 0x1d2b35));
    p.add(this.add.rectangle(W / 2, top, W, 3, 0x0f171d));
    p.add(txt(this, W / 2, top + 20, g.name, 16, g.css));

    if (this.mode === 'level') for (let k = 0; k < 3; k++) p.add(this.add.image(W / 2 - 40 + k * 40, top + 46, k < g.stars ? 'star' : 'star_empty').setScale(3));
    else p.add(txt(this, W / 2, top + 46, `+${pts}${this.streak > 1 ? `   STREAK ${this.streak}` : ''}`, 8, '#ffffff'));

    p.add(txt(this, W / 2, top + 72, Phaser.Utils.Array.GetRandom(CAPTIONS[g.name]) as string, 8, '#ffffff').setWordWrapWidth(320));

    const lines = s
      ? [...s.reasons].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3).map((r) => `${r.delta > 0 ? '+' : ''}${r.delta}  ${r.label}`)
      : ['You ran out of time.'];
    if (s && !lines.length) lines.push('+0  Nothing special');
    p.add(this.add.text(24, top + 98, lines.join('\n'), { fontFamily: FONT, fontSize: '8px', color: '#8fa6b3', lineSpacing: 6 }));

    const by = top + BOTTOM - 26;
    if (this.mode === 'level') {
      const last = this.idx >= LEVELS.length - 1;
      p.add(button(this, W / 2 - 80, by, 140, 36, 'RETRY', () => this.leave(() => this.scene.restart({ mode: 'level', idx: this.idx })), 0x4f6b7a));
      p.add(
        button(this, W / 2 + 80, by, 140, 36, last ? 'MENU' : g.stars >= 1 ? 'NEXT' : 'SKIP', () =>
          this.leave(() => (last ? this.scene.start('Select') : this.scene.restart({ mode: 'level', idx: this.idx + 1 }))),
        ),
      );
    } else {
      const hint = txt(this, W / 2, by, this.lives <= 0 ? 'TAP TO FINISH' : 'TAP TO CONTINUE', 8, '#ffd23f');
      this.tweens.add({ targets: hint, alpha: 0.3, duration: 400, yoyo: true, repeat: -1 });
      p.add(hint);
      this.revealedAt = this.time.now;
      this.time.delayedCall(AUTO_NEXT_MS[this.mode], () => this.next());
    }
    this.tweens.add({ targets: p, y: 0, duration: 300, delay: 350, ease: 'Cubic.out' });
  }

  private next() {
    if (this.advanced || !this.scene.isActive()) return;
    this.advanced = true;
    this.leave(() => {
      if (this.lives <= 0) this.scene.start('GameOver', { mode: this.mode, score: this.score, round: this.round });
      else this.scene.restart({ mode: this.mode, round: this.round + 1, lives: this.lives, score: this.score, streak: this.streak });
    });
  }
}

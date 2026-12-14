// Animations: idle life, reactions, impact effects and the swing-door transition.
import Phaser from 'phaser';
import type { Who } from './scoring';
import { W, H, txt } from './ui';

type Scene = Phaser.Scene;
const rnd = Phaser.Math.Between;

/** Small label under (or over) a special character. */
export function nameTag(scene: Scene, x: number, y: number, name: string) {
  scene.add.rectangle(x, y, name.length * 8 + 6, 13, 0x1b1f2a, 0.9).setDepth(8);
  txt(scene, x, y + 1, name, 8, '#ffd23f').setDepth(9);
}

/** Everyone sways; characters also get their own habit. */
export function idle(scene: Scene, man: Phaser.GameObjects.Image, who: Who | undefined, s: number) {
  scene.tweens.add({ targets: man, angle: { from: -2, to: 2 }, duration: rnd(600, 1100), delay: rnd(0, 500), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  const { x, y } = man;

  if (who === 'talker') {
    const b = scene.add.container(x + 7 * s, y - 10 * s).setDepth(10);
    b.add([scene.add.rectangle(0, 0, 34, 18, 0xffffff).setStrokeStyle(2, 0x1b1f2a), txt(scene, 0, 1, 'BLA', 8, '#1b1f2a')]);
    scene.tweens.add({ targets: b, scale: { from: 0.2, to: 1 }, duration: 250, hold: 700, yoyo: true, repeat: -1, repeatDelay: 250, ease: 'Back.out' });
  } else if (who === 'splasher') {
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const drop = scene.add.rectangle(x + side * 4 * s, y + 2 * s, 4, 6, 0xe6c437).setDepth(6);
      scene.tweens.add({ targets: drop, x: drop.x + side * rnd(12, 24), y: drop.y + rnd(14, 30), alpha: 0, duration: 500, delay: i * 160, repeat: -1 });
    }
  } else if (who === 'phone') {
    const phone = scene.add.rectangle(x + 6 * s, y, 2.5 * s, 4 * s, 0x7fc8e8).setStrokeStyle(2, 0x1b1f2a).setDepth(7);
    scene.tweens.add({ targets: phone, alpha: 0.45, duration: 350, yoyo: true, repeat: -1 });
  } else if (who === 'sleeper') {
    for (let i = 0; i < 2; i++) {
      const z = txt(scene, x + 5 * s, y - 8 * s, 'Z', 8, '#2f4a7a').setDepth(10).setAlpha(0);
      scene.tweens.add({ targets: z, x: z.x + 18, y: z.y - 30, alpha: { from: 1, to: 0 }, duration: 1500, delay: i * 750, repeat: -1 });
    }
  } else if (who === 'boss') {
    // the boss looks over now and then
    scene.tweens.add({ targets: man, scale: s * 1.08, duration: 200, yoyo: true, hold: 500, repeat: -1, repeatDelay: 1400 });
  }
}

/** Squash and stretch on the chosen urinal. */
export function squash(scene: Scene, img: Phaser.GameObjects.Image) {
  scene.tweens.add({ targets: img, scaleX: img.scaleX * 1.25, scaleY: img.scaleY * 0.75, duration: 90, yoyo: true, ease: 'Quad.out' });
}

/** A neighbour jumps and shows "!". */
export function startle(scene: Scene, man: Phaser.GameObjects.Image) {
  scene.tweens.add({ targets: man, y: man.y - 10, duration: 110, yoyo: true, ease: 'Quad.out' });
  const bang = txt(scene, man.x, man.y - man.displayHeight / 2 - 6, '!', 24, '#d94040').setDepth(26).setStroke('#ffffff', 5).setScale(0);
  scene.tweens.add({ targets: bang, scale: 1, duration: 200, ease: 'Back.out' });
}

export function sparkle(scene: Scene, x: number, y: number) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const st = scene.add.image(x, y, 'star').setScale(2).setDepth(28);
    scene.tweens.add({ targets: st, x: x + Math.cos(a) * 70, y: y + Math.sin(a) * 70, angle: 180, alpha: 0, duration: 650, ease: 'Cubic.out', onComplete: () => st.destroy() });
  }
}

/** Big comic word that slams in and fades. */
export function shout(scene: Scene, word: string, color: string) {
  const t = txt(scene, W / 2, 120, word, word.length > 6 ? 24 : 32, color).setStroke('#1b1f2a', 8).setDepth(45).setScale(3).setAngle(rnd(-8, 8)).setAlpha(0);
  scene.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: 'Back.out' });
  scene.tweens.add({ targets: t, alpha: 0, y: 96, delay: 750, duration: 250, onComplete: () => t.destroy() });
}

/** Points fly from the urinal up to the score. */
export function flyScore(scene: Scene, x: number, y: number, tx: number, ty: number, label: string, done: () => void) {
  const t = txt(scene, x, y, label, 16, '#ffd23f').setStroke('#1b1f2a', 6).setDepth(46);
  scene.tweens.add({
    targets: t,
    x: tx,
    y: ty,
    scale: 0.6,
    delay: 250,
    duration: 450,
    ease: 'Cubic.in',
    onComplete: () => {
      t.destroy();
      done();
    },
  });
}

export function bump(scene: Scene, target: Phaser.GameObjects.Text) {
  scene.tweens.add({ targets: target, scale: 1.4, duration: 110, yoyo: true });
}

/** Little flames around the score while you're on a streak. */
export function flame(scene: Scene, x: number, y: number) {
  for (let i = 0; i < 24; i++) {
    const f = scene.add.rectangle(x + rnd(-70, 70), y + 12, rnd(4, 7), rnd(4, 7), [0xffd23f, 0xe0802e, 0xd94040][i % 3]).setDepth(32);
    scene.tweens.add({ targets: f, y: y - rnd(8, 26), alpha: 0, scale: 0.3, delay: i * 30, duration: 400, onComplete: () => f.destroy() });
  }
}

function doors(scene: Scene, closed: boolean) {
  return [-1, 1].map((side) => {
    const x = closed ? W / 2 + (side * W) / 4 : W / 2 + side * (W * 0.75 + 2);
    const d = scene.add.container(x, H / 2).setDepth(60);
    d.add([
      scene.add.rectangle(0, 0, W / 2 + 2, H, 0x8a5a32).setStrokeStyle(4, 0x5a3a22),
      scene.add.rectangle(-side * (W / 4 - 16), 0, 8, 28, 0xffd23f),
    ]);
    return d;
  });
}

export function doorsOpen(scene: Scene) {
  doors(scene, true).forEach((d, i) =>
    scene.tweens.add({ targets: d, x: W / 2 + (i ? 1 : -1) * (W * 0.75 + 2), duration: 220, ease: 'Cubic.in', onComplete: () => d.destroy() }),
  );
}

export function doorsClose(scene: Scene, done: () => void) {
  doors(scene, false).forEach((d, i) =>
    scene.tweens.add({ targets: d, x: W / 2 + ((i ? 1 : -1) * W) / 4, duration: 160, ease: 'Cubic.out', onComplete: () => i && done() }),
  );
}

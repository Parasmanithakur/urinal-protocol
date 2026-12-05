import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { SelectScene } from './scenes/SelectScene';
import { LevelScene } from './scenes/LevelScene';
import { W, H } from './ui';

async function start() {
  // Wait for the pixel font (max 2s) so text never renders in the fallback font.
  try {
    await Promise.race([document.fonts.load('16px "Press Start 2P"'), new Promise((r) => setTimeout(r, 2000))]);
  } catch {
    /* font API unavailable */
  }
  document.getElementById('loading')?.remove();

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    pixelArt: true,
    backgroundColor: '#1d2b35',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, TitleScene, SelectScene, LevelScene],
  });
}

start();

// Offline support + "Add to Home Screen". Skipped where service workers aren't allowed (e.g. embedded previews).
if ('serviceWorker' in navigator && window.self === window.top && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

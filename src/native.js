// Only in the Android app (Capacitor, see docs/play-store.md); in a browser it does nothing.
//   - The status bar is hidden, so the game uses the whole screen.
//   - The phone's "back" button works like Esc (pause, go back); on the main menu it
//     closes the app.
//   - Leaving the app (home button, a call...) pauses a match in progress and the music;
//     coming back resumes the music (a paused match waits on its pause menu).
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar } from '@capacitor/status-bar';
import { pauseLoops, resumeLoops, pauseChant, resumeChant } from './music.js';

function pressEscape() {
  for (const type of ['keydown', 'keyup']) {
    const event = new KeyboardEvent(type, { key: 'Escape', code: 'Escape', bubbles: true });
    // Phaser's keys go by keyCode, which a synthetic event doesn't carry.
    Object.defineProperty(event, 'keyCode', { get: () => 27 });
    Object.defineProperty(event, 'which', { get: () => 27 });
    window.dispatchEvent(event);
  }
}

export function setupNativeApp(game) {
  if (!Capacitor.isNativePlatform()) return;
  StatusBar.hide().catch(() => {});

  App.addListener('backButton', () => {
    const active = game.scene.getScenes(true).map((s) => s.scene.key);
    const menu = game.scene.getScene('Menu');
    if (active.length === 1 && active[0] === 'Menu' && menu.page === 'main') {
      App.exitApp();
      return;
    }
    pressEscape();
  });

  App.addListener('pause', () => {
    const match = game.scene.getScene('Game');
    if (match?.sys.isActive() && match.state === 'playing' && !match.paused) match.togglePause();
    pauseChant();
    pauseLoops();
  });

  App.addListener('resume', () => {
    const match = game.scene.getScene('Game');
    if (match?.sys.isActive() && match.paused) return;
    resumeLoops();
    resumeChant();
  });
}

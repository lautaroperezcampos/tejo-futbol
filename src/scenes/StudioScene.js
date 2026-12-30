import * as Phaser from 'phaser';
import { GAME_W, GAME_H, STUDIO_LOGO, STUDIO_INTRO, LOGO } from '../config.js';
import { goTo, centerOnTallScreen } from '../ui.js';

// The first thing on screen: the studio's logo over black, and then the game's cover. Any
// key or tap skips it. No sound: browsers and phones don't allow it before the first tap.
export default class StudioScene extends Phaser.Scene {
  constructor() {
    super('Studio');
  }

  preload() {
    this.load.image(STUDIO_LOGO.key, `${import.meta.env.BASE_URL}${STUDIO_LOGO.file}`);
    // The cover's logo too, so it's ready when this one goes.
    this.load.image(LOGO.key, `${import.meta.env.BASE_URL}${LOGO.file}`);
  }

  create() {
    const { w, inMs, holdMs, outMs, background } = STUDIO_INTRO;
    this.leaving = false;
    centerOnTallScreen(this);
    this.cameras.main.setBackgroundColor(background);
    const logo = this.add.image(GAME_W / 2, GAME_H / 2, STUDIO_LOGO.key).setAlpha(0);
    const scale = w / logo.width;
    logo.setScale(scale * 0.86);
    this.tweens.add({ targets: logo, alpha: 1, duration: inMs * 0.6 });
    this.tweens.add({ targets: logo, scale, duration: inMs, ease: 'Back.Out' });
    // It keeps coming closer, very slowly, and goes dark.
    this.tweens.add({ targets: logo, scale: scale * 1.04, delay: inMs, duration: holdMs + outMs });
    this.tweens.add({ targets: logo, alpha: 0, delay: inMs + holdMs, duration: outMs, onComplete: () => this.next() });
    this.input.on('pointerdown', () => this.next());
    this.input.keyboard.on('keydown', () => this.next());
  }

  next() {
    goTo(this, 'Menu', {}, { silent: true });
  }
}

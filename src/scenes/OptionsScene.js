import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, STUDIO_LOGO, MOBILE_LAYOUT } from '../config.js';
import {
  titleText, uiText, button, iconButton, controlsPanel, creditsPanel, openSoundPanel, drawGamepadIcon,
  drawSpeakerIcon, drawGlobeIcon, drawStarIcon, centerOnTallScreen, backButton, SHOW_KEY_HINTS,
} from '../ui.js';
import { MOBILE, touchInverted, setTouchInverted, SCREEN_H } from '../mobile.js';
import {
  sfx, unlockAudio, getChannel, isMuted, iconLevel, toggleMute, onVolumeChange,
} from '../sound.js';
import { padMenu } from '../gamepads.js';
import {
  t, getLang, setLang, LANGUAGES,
} from '../i18n.js';

const CX = GAME_W / 2;
// On a phone the card takes the screen's width and is up to 1.6 times taller, centred.
const G = MOBILE ? Math.min(1.6, (SCREEN_H - MOBILE_LAYOUT.panelPad * 2) / 700) : 1;
const CARD = MOBILE
  ? { x: (GAME_W - MOBILE_LAYOUT.panelW) / 2, y: (GAME_H - 700 * G) / 2, w: MOBILE_LAYOUT.panelW, h: 700 * G }
  : { x: 110, y: 210, w: GAME_W - 220, h: 700 };
const LANGUAGE = 2; // index of the language row
const CREDITS = 3;
const DONE = 4;

// "OPCIONES", opened over any screen with openOptions() (ui.js, the gear button or O):
// CONTROLES opens the controls panel on top of this one, SONIDO opens the sound panel
// (SoundScene), IDIOMA cycles through the languages and CRÉDITOS shows who made the game
// (creditsPanel, same as the controls panel). The screen below stays paused
// until this closes.
export default class OptionsScene extends Phaser.Scene {
  constructor() {
    super('Options');
  }

  init(data) {
    this.from = data.from;
    this.focus = data.focus ?? 0;
    this.controls = null;
    this.closing = false;
  }

  preload() {
    if (!this.textures.exists(STUDIO_LOGO.key)) {
      this.load.image(STUDIO_LOGO.key, `${import.meta.env.BASE_URL}${STUDIO_LOGO.file}`);
    }
  }

  create() {
    centerOnTallScreen(this);
    const dim = this.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.75).setOrigin(0).setInteractive();
    dim.on('pointerdown', () => this.close());

    const g = this.add.graphics();
    const { x, y, w, h } = CARD;
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(x - 6, y + 8, w + 12, h, 30);
    g.fillStyle(COLORS.purpleDark, 1);
    g.fillRoundedRect(x, y, w, h, 28);
    g.fillStyle(0xffffff, 0.12);
    g.fillRoundedRect(x + 14, y + 12, w - 28, 50 * G, 20);
    g.lineStyle(6, COLORS.ink, 1);
    g.strokeRoundedRect(x, y, w, h, 28);
    // Clicks on the card land here instead of on the dim layer, which closes it.
    this.add.zone(CX, y + h / 2, w, h).setInteractive();
    titleText(this, CX, y + 66 * G, t('options.title'), Math.round(58 * G));
    // Back (top left): closes the controls or credits panel if one is open, or the options.
    backButton(this, () => (this.controls ? this.controls.close() : this.close())).setDepth(950);

    const controls = iconButton(this, CX, y + 175 * G, w - 90, 92 * G, {
      title: t('options.controls'), sub: this.controlsSummary(), drawIcon: drawGamepadIcon,
    }, () => this.press(0));
    this.controlsRow = controls;
    const sound = iconButton(this, CX, y + 285 * G, w - 90, 92 * G, {
      title: t('options.sound'), sub: this.soundSummary(), drawIcon: (icon) => drawSpeakerIcon(icon, iconLevel()),
    }, () => this.press(1));
    const language = iconButton(this, CX, y + 395 * G, w - 90, 92 * G, {
      title: t('options.language'), sub: this.languageSummary(), drawIcon: drawGlobeIcon,
    }, () => this.press(LANGUAGE));
    const credits = iconButton(this, CX, y + 505 * G, w - 90, 92 * G, {
      title: t('options.credits'), sub: t('options.credits.sub'), drawIcon: drawStarIcon,
    }, () => this.press(CREDITS));
    const done = button(this, CX, y + 608 * G, 240 * G, 62 * G, t('common.ready'), () => this.press(DONE), Math.round(26 * G));
    this.items = [controls, sound, language, credits, done];
    this.items.forEach((item, i) => item.zone.on('pointerover', () => this.setFocus(i)));
    uiText(this, CX, y + h - 26, t('options.hint'), 14, '#bfb3ff').setVisible(SHOW_KEY_HINTS);

    // The sound row shows the current levels, also after changing them in the sound panel.
    const stop = onVolumeChange(() => {
      sound.icon.clear();
      drawSpeakerIcon(sound.icon, iconLevel());
      sound.setLabel(t('options.sound'), this.soundSummary());
    });
    this.events.once('shutdown', stop);

    const onKey = (event) => {
      unlockAudio();
      const c = event.code;
      if (this.controls) {
        this.controls.key(c);
        return;
      }
      const n = this.items.length;
      if (c === 'ArrowUp' || c === 'KeyW') this.setFocus((this.focus + n - 1) % n);
      else if (c === 'ArrowDown' || c === 'KeyS') this.setFocus((this.focus + 1) % n);
      else if ((c === 'ArrowLeft' || c === 'ArrowRight') && MOBILE && this.focus === 0) this.switchTouchSide();
      else if (c === 'ArrowLeft' || c === 'KeyA') this.changeLanguage(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') this.changeLanguage(1);
      else if (c === 'Enter' || c === 'Space') this.press(this.focus);
      else if (c === 'KeyM') {
        toggleMute();
        sfx.select();
      } else if (c === 'Escape' || c === 'KeyO') this.close();
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);

    this.setFocus(this.focus, true);
  }

  soundSummary() {
    if (isMuted()) return t('options.sound.muted');
    const pct = (ch) => `${Math.round(getChannel(ch) * 100)} %`;
    return t('options.sound.summary', { music: pct('music'), crowd: pct('crowd'), sfx: pct('sfx') });
  }

  // On a phone the controls row says which side the joystick is on, and switches it.
  controlsSummary() {
    if (!MOBILE) return t('options.controls.sub');
    return t(touchInverted() ? 'options.touch.right' : 'options.touch.left');
  }

  switchTouchSide() {
    setTouchInverted(!touchInverted());
    sfx.select();
    this.controlsRow.setLabel(t('options.controls'), this.controlsSummary());
  }

  languageSummary() {
    return `◀  ${LANGUAGES.find((l) => l.id === getLang()).label}  ▶`;
  }

  setFocus(index, silent = false) {
    if (index !== this.focus && !silent) sfx.select();
    this.focus = index;
    this.items.forEach((item, i) => item.setActive(i === index));
  }

  press(index) {
    if (this.controls || this.closing) return;
    this.setFocus(index, true);
    if (index === 0 && MOBILE) this.switchTouchSide();
    else if (index === 0) this.controls = controlsPanel(this, () => { this.controls = null; });
    else if (index === 1) openSoundPanel(this);
    else if (index === LANGUAGE) this.changeLanguage(1);
    else if (index === CREDITS) this.controls = creditsPanel(this, () => { this.controls = null; });
    else this.close();
  }

  // Left/right (or a click) on the language row: switch and redraw this panel and the
  // screen under it in the new language. A match is left as it is (restarting it would
  // lose the score); its texts change from the next screen on.
  changeLanguage(dir) {
    if (this.focus !== LANGUAGE || this.controls || this.closing) return;
    const i = LANGUAGES.findIndex((l) => l.id === getLang());
    setLang(LANGUAGES[(i + dir + LANGUAGES.length) % LANGUAGES.length].id);
    sfx.select();
    this.redraw();
  }

  redraw() {
    if (this.from !== 'Game') {
      const below = this.scene.get(this.from);
      // It comes back running; pause it again as soon as it's built.
      below.events.once('create', () => below.scene.pause());
      below.scene.restart();
    }
    this.scene.restart({ from: this.from, focus: LANGUAGE });
  }

  close() {
    if (this.closing || this.controls) return;
    this.closing = true;
    sfx.back();
    this.scene.resume(this.from);
    this.scene.stop();
  }
}

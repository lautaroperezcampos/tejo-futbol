import * as Phaser from 'phaser';
import {
  GAME_W, GAME_H, COLORS, PALETTE, FONTS, MOBILE_LAYOUT,
} from '../config.js';
import {
  titleText, uiText, button, centerOnTallScreen, backButton, SHOW_KEY_HINTS, markMain,
} from '../ui.js';
import {
  sfx, unlockAudio, getChannel, setChannel, isMuted, toggleMute, onVolumeChange,
} from '../sound.js';
import { playSound } from '../music.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { MOBILE, SCREEN_H } from '../mobile.js';

const CX = GAME_W / 2;
// On a phone it's bigger: the bar goes under its label and takes the whole width. S squeezes
// it a bit on a short screen.
const S = MOBILE ? Math.min(1, (SCREEN_H - MOBILE_LAYOUT.panelPad * 2) / 1090) : 1;
const L = MOBILE
  ? {
    card: { x: (GAME_W - MOBILE_LAYOUT.panelW) / 2, y: (GAME_H - 1090 * S) / 2, w: MOBILE_LAYOUT.panelW, h: 1090 * S },
    row: { first: 262 * S, gap: 214 * S, h: 200 * S },
    // y, ramp...: from the middle of the row; segH: the first segment's height and what each adds.
    bar: { left: 122, seg: 52, gap: 6, y: 78 * S, segH: 50 * S, ramp: 4.5 * S, zoneY: 46 * S, zoneH: 104 * S, arrow: 48, arrowGap: 42, arrowW: 72 },
    title: { y: 82 * S, size: 80 }, label: { y: -66 * S, size: 34 }, sub: { y: -30 * S, size: 20 }, percent: { y: -52 * S, size: 40 },
    mute: { y: 872 * S, h: 100 * S, size: 30 }, done: { y: 1000 * S, w: 420, h: 104 * S, size: 38 },
  }
  : {
    card: { x: 50, y: 220, w: GAME_W - 100, h: 690 },
    row: { first: 180, gap: 96, h: 80 },
    bar: { left: 345, seg: 22, gap: 3, y: 20, segH: 18, ramp: 2.4, zoneY: 0, zoneH: 80, arrow: 22, arrowGap: 26, arrowW: 40 },
    title: { y: 70, size: 60 }, label: { y: -11, size: 22 }, sub: { y: 17, size: 13 }, percent: { y: 0, size: 20 },
    mute: { y: 472, h: 66, size: 22 }, done: { y: 568, w: 240, h: 64, size: 26 },
  };
const CARD = L.card;
const ROW = { ...L.row, first: CARD.y + L.row.first };
const BAR = L.bar; // ten segments, one per 10 %
// Each label and the line under it come from src/lang/ (sound.<ch> and sound.<ch>.sub).
const SLIDERS = ['music', 'crowd', 'sfx'];
const MUTE_ROW = SLIDERS.length;
const DONE_ROW = SLIDERS.length + 1;
const CROWD_PREVIEW_MS = 900; // the "uuuh" plays at most this often while adjusting

// Sound settings, opened over any screen with openSoundPanel() (ui.js): one slider per
// volume channel (music, crowd, effects), a "mute everything" switch and "¡LISTO!".
// The screen below stays paused until it closes.
export default class SoundScene extends Phaser.Scene {
  constructor() {
    super('Sound');
  }

  init(data) {
    this.from = data.from;
    this.focus = 0;
    this.lastCrowdPreview = 0;
    this.closing = false;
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
    g.fillRoundedRect(x + 14, y + 12, w - 28, 50, 20);
    g.lineStyle(6, COLORS.ink, 1);
    g.strokeRoundedRect(x, y, w, h, 28);
    // Clicks on the card land here instead of on the dim layer, which closes it.
    this.add.zone(CX, y + h / 2, w, h).setInteractive();
    titleText(this, CX, y + L.title.y, t('options.sound'), L.title.size);
    backButton(this, () => this.close());

    this.rows = SLIDERS.map((ch, i) => this.makeSlider(ch, ROW.first + i * ROW.gap, i));
    this.muteBtn = button(this, CX, y + L.mute.y, w - 100, L.mute.h, '', () => this.pressMute(), L.mute.size);
    this.muteBtn.zone.on('pointerover', () => this.setFocus(MUTE_ROW));
    this.doneBtn = button(this, CX, y + L.done.y, L.done.w, L.done.h, t('common.ready'), () => this.close(), L.done.size);
    markMain(this.doneBtn);
    this.doneBtn.zone.on('pointerover', () => this.setFocus(DONE_ROW));
    uiText(this, CX, y + h - 28, t('sound.hint'), 14, '#aeb6c6').setVisible(SHOW_KEY_HINTS);

    const stop = onVolumeChange(() => this.refresh());
    this.events.once('shutdown', stop);

    const onKey = (event) => {
      unlockAudio();
      const c = event.code;
      if (c === 'ArrowUp' || c === 'KeyW') this.setFocus((this.focus + DONE_ROW) % (DONE_ROW + 1));
      else if (c === 'ArrowDown' || c === 'KeyS') this.setFocus((this.focus + 1) % (DONE_ROW + 1));
      else if (c === 'ArrowLeft' || c === 'KeyA') this.nudge(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') this.nudge(1);
      else if (c === 'Enter' || c === 'Space') {
        if (this.focus === MUTE_ROW) this.pressMute();
        else if (this.focus === DONE_ROW) this.close();
        else this.setFocus(this.focus + 1);
      } else if (c === 'KeyM') this.pressMute();
      else if (c === 'Escape') this.close();
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);

    this.refresh();
    this.setFocus(0, true);
  }

  // Label + ◀ [ten segments] ▶ + percentage. Every part is clickable.
  makeSlider(ch, y, index) {
    const bg = this.add.graphics();
    uiText(this, CARD.x + 40, y + L.label.y, t(`sound.${ch}`), L.label.size).setOrigin(0, 0.5);
    uiText(this, CARD.x + 40, y + L.sub.y, t(`sound.${ch}.sub`), L.sub.size, '#aeb6c6').setOrigin(0, 0.5);
    const bar = this.add.graphics();
    const percent = this.add.text(CARD.x + CARD.w - 40, y + L.percent.y, '', {
      fontFamily: FONTS.title, fontSize: `${L.percent.size}px`, color: PALETTE.white, stroke: PALETTE.ink, strokeThickness: 5,
    }).setOrigin(1, 0.5);

    const rowZone = this.add.zone(CX, y, CARD.w - 40, ROW.h).setInteractive();
    rowZone.on('pointerover', () => this.setFocus(index));
    const barW = 10 * BAR.seg + 9 * BAR.gap;
    for (const [dir, ax] of [[-1, BAR.left - BAR.arrowGap], [1, BAR.left + barW + BAR.arrowGap]]) {
      const arrow = titleText(this, ax, y + BAR.zoneY, dir < 0 ? '◀' : '▶', BAR.arrow, PALETTE.yellow);
      const zone = this.add.zone(ax, y + BAR.zoneY, BAR.arrowW, BAR.zoneH).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => this.setFocus(index));
      zone.on('pointerdown', () => {
        this.setFocus(index, true);
        this.nudge(dir);
      });
      arrow.setDepth(1);
    }
    // Clicking a segment sets that level (the first one again turns it off).
    for (let i = 0; i < 10; i++) {
      const sx = BAR.left + i * (BAR.seg + BAR.gap) + BAR.seg / 2;
      const zone = this.add.zone(sx, y + BAR.zoneY, BAR.seg + BAR.gap, BAR.zoneH).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => this.setFocus(index));
      zone.on('pointerdown', () => {
        const level = (i + 1) / 10;
        this.setLevel(ch, getChannel(ch) === level && i === 0 ? 0 : level);
      });
    }
    return { ch, y, bg, bar, percent };
  }

  // ---------- changes ----------

  nudge(dir) {
    if (this.focus >= SLIDERS.length) {
      if (this.focus === MUTE_ROW) this.pressMute();
      return;
    }
    const { ch } = this.rows[this.focus];
    this.setLevel(ch, getChannel(ch) + dir * 0.1);
  }

  setLevel(ch, level) {
    unlockAudio();
    // Moving a slider while muted brings the sound back.
    if (isMuted()) toggleMute();
    setChannel(ch, level);
    // A little preview at the new level.
    if (ch === 'sfx') sfx.select();
    else if (ch === 'crowd' && this.time.now - this.lastCrowdPreview > CROWD_PREVIEW_MS) {
      this.lastCrowdPreview = this.time.now;
      playSound('ooh');
    }
  }

  pressMute() {
    unlockAudio();
    toggleMute();
    sfx.select();
  }

  refresh() {
    const muted = isMuted();
    for (const row of this.rows) {
      const level = getChannel(row.ch);
      const on = Math.round(level * 10);
      row.bar.clear();
      for (let i = 0; i < 10; i++) {
        const sx = BAR.left + i * (BAR.seg + BAR.gap);
        const segH = BAR.segH + i * BAR.ramp; // a little ramp, like a volume meter
        row.bar.fillStyle(COLORS.ink, 1);
        row.bar.fillRoundedRect(sx, row.y + BAR.y - segH + 3, BAR.seg, segH, 5);
        row.bar.fillStyle(i < on ? (muted ? 0x7c8494 : COLORS.yellow) : 0x434b5c, 1);
        row.bar.fillRoundedRect(sx, row.y + BAR.y - segH, BAR.seg, segH, 5);
      }
      row.percent.setText(muted ? t('sound.muted') : `${on * 10}%`).setColor(muted ? '#ff9aa3' : PALETTE.white);
    }
    this.muteBtn.container.list[1].setText(t('sound.muteAll', { state: t(muted ? 'common.yes' : 'common.no') }));
  }

  setFocus(index, silent = false) {
    if (index !== this.focus && !silent) sfx.select();
    this.focus = index;
    this.rows.forEach((row, i) => {
      const on = i === index;
      row.bg.clear();
      if (!on || MOBILE) return; // no focus to show on a phone
      row.bg.fillStyle(COLORS.purple, 1);
      row.bg.fillRoundedRect(CARD.x + 20, row.y - ROW.h / 2, CARD.w - 40, ROW.h, 18);
      row.bg.lineStyle(4, COLORS.yellow, 1);
      row.bg.strokeRoundedRect(CARD.x + 20, row.y - ROW.h / 2, CARD.w - 40, ROW.h, 18);
    });
    this.muteBtn.setActive(index === MUTE_ROW);
    this.doneBtn.setActive(index === DONE_ROW);
  }

  close() {
    if (this.closing) return;
    this.closing = true;
    sfx.back();
    this.scene.resume(this.from);
    this.scene.stop();
  }
}

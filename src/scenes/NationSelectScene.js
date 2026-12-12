import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, PALETTE, FONTS } from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import {
  titleText, uiText, button, goTo, wipeIn, playMenuMusic, optionsButton, sportsCard, levelBadge, levelOf, starsOf,
  keycap, padButton, menuBackground, backButton,
} from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { NATION_BY_ID, CONFEDERATIONS } from '../cup/nations.js';
import { flagTexture } from '../cup/flags.js';
import { newCup, saveCup, CUP_SIZES } from '../cup/cup.js';
import SetupPanel from '../setupPanel.js';
import { startWorldCup, loadCareer, WORLD_CUP } from '../career/career.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { MOBILE, tallY, STRETCH, GROW } from '../mobile.js';

const CX = GAME_W / 2;
// Every y goes through tallY: on a phone the screen fills from top to bottom (src/mobile.js).
const CARD = { x: 50, y: tallY(200), w: GAME_W - 100, h: 500 * STRETCH };
// On a phone there are no Q / E keys or shoulder buttons to draw beside the tabs, so the
// tabs take that room and get bigger.
const TAB = MOBILE
  ? { y: tallY(150), w: 124, h: 56 * GROW, gap: 8, font: 16 }
  : { y: 150, w: 108, h: 44, gap: 6, font: 13 };
const STRIP = { top: tallY(790), thumbScale: 0.3, gap: 10, rowGap: 82 * STRETCH };
const CHOOSE_Y = tallY(1000);
const CUP_FORMATS = ['groups', 'knockout']; // labels: cup.format.<id> in src/lang/

// FIFA-style nation picker for the cup: confederation tabs on top, a big card with the
// selected nation (flag, kit, level, stars, World Cups) and a strip with the flags of
// that confederation. Left/right browse all 48 nations, up/down move between the two rows
// of flags, and Q / E (L1 / R1 on the joystick, drawn beside the tabs on a PC) change
// confederation. On a phone the tabs are tapped; the keys and the keyboard hint aren't shown.
export default class NationSelectScene extends Phaser.Scene {
  constructor() {
    super('NationSelect');
  }

  // data.purpose 'career': the career's World Cup, with data.nations the ones the coach
  // can pick (the confederations without any are left out).
  init(data = {}) {
    this.conf = 0;
    this.index = 0;
    this.setup = null;
    this.career = data.purpose === 'career';
    const allowed = this.career ? new Set(data.nations ?? []) : null;
    this.confs = CONFEDERATIONS
      .map((conf) => ({ label: conf.label, ids: allowed ? conf.ids.filter((id) => allowed.has(id)) : conf.ids }))
      .filter((conf) => conf.ids.length);
  }

  home() {
    return this.career ? 'Career' : 'Menu';
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    playMenuMusic(this);
    menuBackground(this, 0.6);
    titleText(this, CX, tallY(72), t(this.career ? 'career.wc.title' : 'nation.title'), 50);
    optionsButton(this, GAME_W - 48, tallY(48));
    backButton(this, () => { if (!this.setup) goTo(this, this.home()); });

    this.makeTabs();
    this.makeCard();
    this.stripLayer = this.add.container(0, 0);
    this.chooseBtn = button(this, CX, CHOOSE_Y, 460 * GROW, 70 * GROW, '', () => this.confirm(), Math.round(26 * GROW));
    this.chooseBtn.setPrimary(true);
    // Breathes a little so it's easy to spot.
    this.tweens.add({ targets: this.chooseBtn.container, scale: 1.04, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    if (!MOBILE) uiText(this, CX, GAME_H - 44, t('nation.hint'), 16);

    this.show(true);

    const onKey = (event) => {
      unlockAudio();
      if (this.setup) {
        this.setup.key(event.code);
        return;
      }
      const c = event.code;
      if (c === 'ArrowRight' || c === 'KeyD') this.step(1);
      else if (c === 'ArrowLeft' || c === 'KeyA') this.step(-1);
      else if (c === 'ArrowDown' || c === 'KeyS') this.changeRow(1);
      else if (c === 'ArrowUp' || c === 'KeyW') this.changeRow(-1);
      else if (c === 'KeyE') this.jumpConf(1);
      else if (c === 'KeyQ') this.jumpConf(-1);
      else if (c === 'Enter' || c === 'Space') this.confirm();
      else if (c === 'Escape') goTo(this, this.home());
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
  }

  get nation() {
    return NATION_BY_ID[this.confs[this.conf].ids[this.index]];
  }

  // ---------- building ----------

  makeTabs() {
    const total = this.confs.length * TAB.w + (this.confs.length - 1) * TAB.gap;
    this.tabs = this.confs.map((conf, i) => {
      const x = CX - total / 2 + TAB.w / 2 + i * (TAB.w + TAB.gap);
      const bg = this.add.graphics();
      const label = this.add.text(0, 0, conf.label, {
        fontFamily: FONTS.title, fontSize: `${TAB.font}px`, color: PALETTE.white, align: 'center',
      }).setOrigin(0.5);
      if (label.width > TAB.w - 12) label.setScale((TAB.w - 12) / label.width);
      const container = this.add.container(x, TAB.y, [bg, label]);
      const zone = this.add.zone(x, TAB.y, TAB.w, TAB.h).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.setConf(i, 0));
      return { container, bg, label };
    });

    // The keys that change confederation, on both sides of the tabs: Q and L1 on the
    // left (previous), E and R1 on the right (next). They can be clicked too. PC only.
    if (MOBILE) return;
    const side = (CX - total / 2) / 2;
    for (const [dir, key, shoulder] of [[-1, 'Q', 'L1'], [1, 'E', 'R1']]) {
      const x = dir < 0 ? side : GAME_W - side;
      const keyIcon = this.add.container(x, TAB.y - 14, keycap(this, 0, 0, key)).setScale(0.95);
      const padIcon = this.add.container(x, TAB.y + 30, padButton(this, 0, 0, shoulder, COLORS.p1, 60)).setScale(0.75);
      const zone = this.add.zone(x, TAB.y + 8, side * 2 - 6, 90).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.jumpConf(dir));
      this.tweens.add({ targets: [keyIcon, padIcon], x: x + dir * 3, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
  }

  makeCard() {
    sportsCard(this, CARD);

    // Pieces that change with the selection.
    this.flag = this.add.image(CX - 70, tallY(340), flagTexture(this, 'argentina')).setAngle(-4).setScale(GROW);
    this.kit = this.add.image(CX + 225, tallY(360), kitTexture(this, NATION_BY_ID.argentina.home, '10')).setScale(1.15 * GROW);
    this.tweens.add({ targets: this.kit, y: tallY(360) - 12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.badge = levelBadge(this, CARD.x + 78, CARD.y + 84);

    this.nameText = titleText(this, CX, tallY(520), '', Math.round(54 * GROW));
    this.starsText = uiText(this, CX, tallY(580), '', Math.round(30 * GROW), PALETTE.yellow);
    this.cupsLayer = this.add.container(0, 0);

    // Big arrows on the sides of the card.
    for (const dir of [-1, 1]) {
      const ax = dir < 0 ? CARD.x - 4 : CARD.x + CARD.w + 4;
      const arrow = titleText(this, ax, CARD.y + CARD.h / 2, dir < 0 ? '◀' : '▶', 44, PALETTE.yellow);
      this.tweens.add({ targets: arrow, x: ax + dir * 6, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      const zone = this.add.zone(ax, CARD.y + CARD.h / 2, 70, 120).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.step(dir));
    }
    const cardZone = this.add.zone(CX, CARD.y + CARD.h / 2, CARD.w - 140, CARD.h).setInteractive({ useHandCursor: true });
    cardZone.on('pointerdown', () => this.confirm());
  }

  // Flags of the current confederation, one or two rows.
  buildStrip() {
    this.stripLayer.removeAll(true);
    const ids = this.confs[this.conf].ids;
    const perRow = ids.length > 8 ? Math.ceil(ids.length / 2) : ids.length;
    this.perRow = perRow;
    const thumbW = 150 * STRIP.thumbScale;
    this.thumbs = ids.map((id, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, ids.length - row * perRow);
      const rowW = inRow * thumbW * 2 + (inRow - 1) * STRIP.gap;
      const x = CX - rowW / 2 + thumbW + (i % perRow) * (thumbW * 2 + STRIP.gap);
      const y = STRIP.top + row * STRIP.rowGap;
      const frame = this.add.graphics();
      const img = this.add.image(0, 0, flagTexture(this, id)).setScale(STRIP.thumbScale);
      const thumb = this.add.container(x, y, [frame, img]);
      const zone = this.add.zone(x, y, thumbW * 2, 64).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => (i === this.index ? this.confirm() : this.setConf(this.conf, i)));
      this.stripLayer.add([thumb, zone]);
      return { thumb, frame };
    });
    const counterY = STRIP.top + (ids.length > 8 ? STRIP.rowGap : 0) + 58 * GROW;
    this.counter = uiText(this, CX, counterY, '', 16, '#bfb3ff');
    this.stripLayer.add(this.counter);
  }

  // ---------- selection ----------

  step(dir) {
    const ids = this.confs[this.conf].ids;
    let conf = this.conf;
    let index = this.index + dir;
    if (index >= ids.length) {
      conf = (conf + 1) % this.confs.length;
      index = 0;
    } else if (index < 0) {
      conf = (conf - 1 + this.confs.length) % this.confs.length;
      index = this.confs[conf].ids.length - 1;
    }
    this.setConf(conf, index);
  }

  // Up/down: to the same spot in the other row of flags (or the last one of a shorter
  // row); nothing with a single row.
  changeRow(dir) {
    const n = this.confs[this.conf].ids.length;
    const row = Math.floor(this.index / this.perRow);
    const rows = Math.ceil(n / this.perRow);
    const target = row + dir;
    if (target < 0 || target >= rows) return;
    this.setConf(this.conf, Math.min(n - 1, target * this.perRow + (this.index % this.perRow)));
  }

  jumpConf(dir) {
    const conf = (this.conf + dir + this.confs.length) % this.confs.length;
    this.setConf(conf, Math.min(this.index, this.confs[conf].ids.length - 1));
  }

  setConf(conf, index) {
    if (conf === this.conf && index === this.index) return;
    const confChanged = conf !== this.conf;
    this.conf = conf;
    this.index = index;
    sfx.select();
    this.show(confChanged);
  }

  show(rebuildStrip) {
    const n = this.nation;
    if (rebuildStrip) this.buildStrip();

    this.tabs.forEach((tab, i) => {
      const on = i === this.conf;
      tab.bg.clear();
      tab.bg.fillStyle(COLORS.ink, 1);
      tab.bg.fillRoundedRect(-TAB.w / 2, -TAB.h / 2 + 4, TAB.w, TAB.h, 14);
      tab.bg.fillStyle(on ? COLORS.yellow : COLORS.purple, 1);
      tab.bg.fillRoundedRect(-TAB.w / 2, -TAB.h / 2, TAB.w, TAB.h, 14);
      tab.bg.lineStyle(4, COLORS.ink, 1);
      tab.bg.strokeRoundedRect(-TAB.w / 2, -TAB.h / 2, TAB.w, TAB.h, 14);
      tab.label.setColor(on ? PALETTE.ink : PALETTE.white);
      tab.container.setScale(on ? 1.06 : 1);
    });

    this.thumbs.forEach(({ thumb, frame }, i) => {
      const on = i === this.index;
      frame.clear();
      if (on) {
        frame.fillStyle(COLORS.yellow, 1);
        frame.fillRoundedRect(-52, -37, 104, 74, 14);
        frame.lineStyle(4, COLORS.ink, 1);
        frame.strokeRoundedRect(-52, -37, 104, 74, 14);
      }
      this.tweens.killTweensOf(thumb);
      this.tweens.add({ targets: thumb, scale: on ? 1.15 : 0.92, duration: 150, ease: 'Back.Out' });
      thumb.setDepth(on ? 2 : 1).setAlpha(on ? 1 : 0.8);
    });
    this.counter.setText(`${this.confs[this.conf].label}  ·  ${this.index + 1} / ${this.confs[this.conf].ids.length}`);

    // Card.
    this.flag.setTexture(flagTexture(this, n.id));
    this.kit.setTexture(kitTexture(this, n.home, '10'));
    const name = n.name.toUpperCase();
    this.nameText.setText(name).setFontSize(name.length > 12 ? 44 : 54);
    this.chooseBtn.container.list[1].setText(t('common.choose', { team: n.short }));
    this.starsText.setText(starsOf(n.strength));
    this.badge.setLevel(levelOf(n.strength));

    this.cupsLayer.removeAll(true);
    if (n.titles) {
      const label = uiText(this, CX - 30 * n.titles, tallY(640), t('nation.worldCups'), 18);
      this.cupsLayer.add(label);
      for (let i = 0; i < n.titles; i++) {
        this.cupsLayer.add(this.add.image(label.x + label.width / 2 + 34 + i * 40, tallY(640) - 2, 'trophy').setScale(0.14));
      }
    } else {
      this.cupsLayer.add(uiText(this, CX, tallY(640), t('nation.noCups'), 18, '#bfb3ff'));
    }

    // Little pop when the nation changes.
    this.tweens.killTweensOf(this.flag);
    this.flag.setScale(0.85 * GROW);
    this.tweens.add({ targets: this.flag, scale: GROW, duration: 260, ease: 'Back.Out' });
  }

  // ---------- cup options ----------

  confirm() {
    if (this.leaving || this.setup) return;
    unlockAudio();
    sfx.confirm();
    const nation = this.nation;
    // The career's World Cup: 48 nations with groups, the career's difficulty.
    if (this.career) {
      const career = loadCareer();
      if (career) startWorldCup(career, nation.id);
      goTo(this, 'Cup', { storage: WORLD_CUP });
      return;
    }
    const sizeValues = (format) => CUP_SIZES[format].map((n) => ({
      id: n,
      label: format === 'groups' ? t('cup.size.groups', { n, groups: n / 4 }) : t('cup.size.knockout', { n }),
    }));
    const formats = CUP_FORMATS.map((id) => ({ id, label: t(`cup.format.${id}`) }));
    const formatRow = { key: 'format', label: t('cup.format'), values: formats, index: 0 };
    const sizeRow = { key: 'size', label: t('cup.teams'), values: sizeValues('groups'), index: 0 };
    // Random draw, or the player arranges the groups (or the first knockout round).
    const drawRow = {
      key: 'draw', label: t('cup.draw'), index: 0,
      values: [{ id: 'random', label: t('cup.draw.random') }, { id: 'manual', label: t('cup.draw.manual') }],
    };
    this.setup = new SetupPanel(this, {
      icons: [
        { texture: flagTexture(this, nation.id), scale: 0.42 },
        { texture: kitTexture(this, nation.home, '10'), scale: 0.55 },
      ],
      vs: false,
      subtitle: t('cup.setupSub', { team: nation.short }),
      extraRows: [formatRow, sizeRow, drawRow],
      difficulty: 'medium',
      // Changing the format swaps the size options, keeping the closest size.
      onChange: (row) => {
        if (row !== formatRow) return;
        const current = sizeRow.values[sizeRow.index].id;
        sizeRow.values = sizeValues(CUP_FORMATS[formatRow.index]);
        const sizes = sizeRow.values.map((v) => v.id);
        const closest = sizes.reduce((best, s) => (Math.abs(s - current) < Math.abs(best - current) ? s : best), sizes[0]);
        sizeRow.index = sizes.indexOf(closest);
      },
      onStart: ({ format, size, difficulty, hazards, draw }) => {
        const cup = newCup(nation.id, { format, size, difficulty, hazards });
        if (draw === 'manual') {
          goTo(this, 'CupDraw', { cup });
          return;
        }
        saveCup(cup);
        goTo(this, 'Cup', {});
      },
      onClosed: () => { this.setup = null; },
    });
  }
}

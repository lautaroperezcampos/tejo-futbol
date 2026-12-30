import * as Phaser from 'phaser';
import {
  GAME_W, GAME_H, COLORS, PALETTE, FONTS, EDITOR,
} from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import {
  titleText, uiText, button, goTo, wipeIn, playMenuMusic, optionsButton, menuBackground, backButton,
  tabBar, groupStepper, pressFeedback, SHOW_FOCUS, growWindow,
} from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { TEAMS, CUSTOM_CLUBS } from '../league/teams.js';
import { B_TEAMS } from '../league/teamsB.js';
import { allClubGroups, groupLabel } from '../league/clubGroups.js';
import { flagTexture } from '../cup/flags.js';
import {
  saveClub, resetClub, isEdited, createCustomClub, deleteCustomClub, rememberOriginal,
} from '../league/clubEdits.js';
import { floatText } from '../game/juice.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { MOBILE, tallY, STRETCH, GROW } from '../mobile.js';

const CX = GAME_W / 2;
// Every y goes through tallY: on a phone the screen fills from top to bottom (src/mobile.js).
const TABS_Y = tallY(150);
const STRIP = { top: tallY(228), rowGap: 54 * STRETCH, step: 58, perRow: 12, thumbScale: 0.28 * Math.min(GROW, 1.1) };
const PREVIEW_Y = tallY(448);
const FS = (size) => Math.round(size * GROW); // text sizes, a bit bigger on a phone
// Four rows, well apart: the code and the name (they open the keyboard), then one row per
// kit with its design (◀ ▶) and its two colours (a square each: tap it to pick a colour).
const ROWS = {
  code: tallY(664), name: tallY(746), home: tallY(850), away: tallY(950), w: 600, h: 66 * GROW,
};
const KIT_ROW = {
  labelX: CX - 300, patternX: CX - 30, patternW: 270, colorX: [CX + 170, CX + 262], chip: Math.round(76 * Math.min(GROW, 1.15)),
};
const BUTTONS_Y = tallY(1052);
// The palette that opens over the screen: every colour in a square.
const PALETTE_GRID = { cols: 4, cell: 110, gap: 22 };

// The controls, in keyboard order: code, name, then each kit's design and two colours.
const FIELDS = [
  { key: 'short', label: 'editor.code', text: true },
  { key: 'city', label: 'editor.name', text: true },
  { kit: 'home', part: 'pattern', label: 'editor.homePattern' },
  { kit: 'home', part: 0, label: 'editor.homeColor1' },
  { kit: 'home', part: 1, label: 'editor.homeColor2' },
  { kit: 'away', part: 'pattern', label: 'editor.awayPattern' },
  { kit: 'away', part: 0, label: 'editor.awayColor1' },
  { kit: 'away', part: 1, label: 'editor.awayColor2' },
];

// Club editor: pick a club (Primera, B Nacional or one of your own) in the tabs and the
// strip, and change its code, name and the design and colours of both kits; or create a
// club of your own. Every change is saved at once (src/league/clubEdits.js) and shows
// everywhere in the game. Back (top left, or Esc) returns to the menu.
export default class EditorScene extends Phaser.Scene {
  constructor() {
    super('Editor');
  }

  init() {
    this.groupIndex = 0;
    this.index = 0;
    this.focus = 0;
    this.typing = false;
    this.palette = null; // the colour picker, while it's open
    this.armed = null; // a button waiting for its second press ("¿seguro?")
  }

  // Every club: Primera, B, each other country's league and the user's own (last).
  get groups() {
    return allClubGroups();
  }

  get teams() {
    return this.groups[this.groupIndex].teams;
  }

  get club() {
    return this.teams[this.index];
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    playMenuMusic(this);
    menuBackground(this, 0.65);
    titleText(this, CX, tallY(70), t('editor.title'), FS(50));
    backButton(this, () => this.leave());
    optionsButton(this, GAME_W - 48, tallY(48));

    const S = STRETCH;
    this.homeKit = this.add.image(CX - 120, PREVIEW_Y, '__DEFAULT').setScale(1.25 * GROW);
    this.awayKit = this.add.image(CX + 130, PREVIEW_Y + 10 * S, '__DEFAULT').setScale(0.9 * GROW);
    uiText(this, CX - 120, PREVIEW_Y + 62 * S, t('editor.home'), FS(15), '#aeb6c6');
    uiText(this, CX + 130, PREVIEW_Y + 62 * S, t('team.away'), FS(15), '#aeb6c6');
    this.codeText = titleText(this, CX, PREVIEW_Y + 108 * S, '', FS(42));
    this.nameText = uiText(this, CX, PREVIEW_Y + 148 * S, '', FS(19), PALETTE.yellow);

    this.controls = FIELDS.map((field, i) => this.makeControl(field, i));
    this.newBtn = button(this, CX - 160, BUTTONS_Y, 290, 62 * GROW, t('editor.new'), () => this.newClub(), FS(20));
    this.resetBtn = button(this, CX + 160, BUTTONS_Y, 290, 62 * GROW, '', () => this.resetOrDelete(), FS(20));
    this.buttons = [this.newBtn, this.resetBtn];
    if (SHOW_FOCUS) this.buttons.forEach((b, i) => b.zone.on('pointerover', () => this.setFocus(FIELDS.length + i, true)));

    this.makeStrip();
    this.show();
    this.setFocus(0, true);

    const onKey = (event) => {
      unlockAudio();
      if (this.typing) return;
      if (this.palette) {
        this.paletteKey(event.code);
        return;
      }
      const c = event.code;
      const n = FIELDS.length + this.buttons.length;
      if (c === 'ArrowUp' || c === 'KeyW') this.setFocus((this.focus + n - 1) % n);
      else if (c === 'ArrowDown' || c === 'KeyS') this.setFocus((this.focus + 1) % n);
      else if (c === 'ArrowLeft' || c === 'KeyA') this.horizontal(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') this.horizontal(1);
      else if (c === 'KeyQ') this.switchGroup(this.groupIndex - 1);
      else if (c === 'KeyE') this.switchGroup(this.groupIndex + 1);
      else if (c === 'Enter' || c === 'Space') this.press();
      else if (c === 'Escape') this.leave();
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
    this.events.once('shutdown', () => this.closeInput?.());
  }

  // ---------- controls ----------

  // A text row (code, name), a kit's design button, or one of a kit's colour squares.
  makeControl(field, i) {
    if (field.text) {
      const y = field.key === 'short' ? ROWS.code : ROWS.name;
      const btn = button(this, CX, y, ROWS.w, ROWS.h, '', () => {
        this.setFocus(i, true);
        this.editText(field);
      }, 22);
      if (SHOW_FOCUS) btn.zone.on('pointerover', () => this.setFocus(i, true));
      return { field, btn };
    }
    const y = ROWS[field.kit];
    if (field.part === 'pattern') {
      uiText(this, KIT_ROW.labelX, y, t(field.kit === 'home' ? 'editor.home' : 'team.away'), 20, PALETTE.yellow).setOrigin(0, 0.5);
      // The left half of the button goes back, the right half forward.
      const btn = button(this, KIT_ROW.patternX, y, KIT_ROW.patternW, ROWS.h, '', (pointer, localX) => {
        this.setFocus(i, true);
        this.change(field, localX < KIT_ROW.patternW / 2 ? -1 : 1);
      }, 19);
      if (SHOW_FOCUS) btn.zone.on('pointerover', () => this.setFocus(i, true));
      return { field, btn };
    }
    // Colour square.
    const x = KIT_ROW.colorX[field.part];
    const g = this.add.graphics();
    const chip = this.add.container(x, y, [g]);
    const zone = this.add.zone(x, y, KIT_ROW.chip + 12, KIT_ROW.chip + 12).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      pressFeedback(chip);
      this.setFocus(i, true);
      this.openPalette(field);
    });
    if (SHOW_FOCUS) zone.on('pointerover', () => this.setFocus(i, true));
    return { field, chip, g };
  }

  drawChip(control, focused) {
    const { g, field } = control;
    const s = KIT_ROW.chip;
    const color = parseInt(this.club[field.kit].colors[field.part].slice(1), 16);
    g.clear();
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(-s / 2, -s / 2 + 5, s, s, 14);
    if (focused) {
      g.fillStyle(COLORS.yellow, 1);
      g.fillRoundedRect(-s / 2 - 6, -s / 2 - 6, s + 12, s + 12, 18);
    }
    g.fillStyle(color, 1);
    g.fillRoundedRect(-s / 2, -s / 2, s, s, 14);
    g.lineStyle(5, COLORS.ink, 1);
    g.strokeRoundedRect(-s / 2, -s / 2, s, s, 14);
    // A little number: which of the kit's two colours it is.
    g.fillStyle(COLORS.ink, 0.85);
    g.fillCircle(s / 2 - 12, s / 2 - 12, 12);
    control.num ??= this.add.text(0, 0, '', { fontFamily: FONTS.title, fontSize: '14px', color: PALETTE.white }).setOrigin(0.5);
    control.num.setText(String(field.part + 1)).setPosition(s / 2 - 12, s / 2 - 12);
    if (!control.chip.exists(control.num)) control.chip.add(control.num);
  }

  // ---------- strip and tabs ----------

  makeStrip() {
    this.stripParts?.forEach((part) => part.destroy());
    this.stripParts = [];
    const perRow = Math.min(STRIP.perRow, Math.max(10, Math.ceil(this.teams.length / 3)));
    const left = CX - ((perRow - 1) * STRIP.step) / 2;
    this.thumbs = this.teams.map((team, i) => {
      const x = left + (i % perRow) * STRIP.step;
      const y = STRIP.top + Math.floor(i / perRow) * STRIP.rowGap;
      const frame = this.add.graphics();
      const img = this.add.image(0, 0, kitTexture(this, team.home, '')).setScale(STRIP.thumbScale);
      const thumb = this.add.container(x, y, [frame, img]);
      const zone = this.add.zone(x, y, STRIP.step, STRIP.rowGap - 4).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.selectClub(i));
      this.stripParts.push(thumb, zone);
      return { thumb, frame, img };
    });
    // Too many groups for tabs: the group's flag and name between two arrows.
    const group = this.groups[this.groupIndex];
    const flag = group.flag ? flagTexture(this, group.flag) : null;
    const tabs = groupStepper(this, CX, TABS_Y, groupLabel(group), flag, this.groupIndex, this.groups.length, (i) => this.switchGroup(i));
    this.stripParts.push(...tabs.parts);
  }

  switchGroup(index) {
    const n = this.groups.length;
    sfx.select();
    this.groupIndex = (index + n) % n;
    this.index = 0;
    this.armed = null;
    this.makeStrip();
    this.show();
  }

  selectClub(index) {
    if (index === this.index) return;
    sfx.select();
    this.index = index;
    this.armed = null;
    this.show();
  }

  // ---------- showing ----------

  show() {
    const club = this.club;
    rememberOriginal(club);
    this.thumbs.forEach(({ thumb, frame, img }, i) => {
      const on = i === this.index;
      frame.clear();
      if (on) {
        frame.fillStyle(COLORS.yellow, 1);
        frame.fillCircle(0, 0, STRIP.step / 2 - 3);
      }
      img.setTexture(kitTexture(this, this.teams[i].home, ''));
      thumb.setScale(on ? 1.15 : 0.95).setAlpha(on ? 1 : 0.8).setDepth(on ? 2 : 1);
    });
    this.homeKit.setTexture(kitTexture(this, club.home, '10'));
    this.awayKit.setTexture(kitTexture(this, club.away, '10'));
    this.codeText.setText(club.short).setFontSize(club.short.length > 9 ? 34 : 42);
    this.nameText.setText((club.city ?? '').toUpperCase());

    this.controls.forEach((control, i) => {
      const { field, btn } = control;
      if (field.text) btn.container.list[1].setText(`${t(field.label)}:   ${(club[field.key] || '—').toUpperCase()}   ✎`);
      else if (field.part === 'pattern') btn.container.list[1].setText(`◀  ${t(`editor.pattern.${club[field.kit].pattern}`)}  ▶`);
      else this.drawChip(control, SHOW_FOCUS && i === this.focus);
    });
    this.resetBtn.container.list[1].setText(t(club.custom ? 'editor.delete' : 'editor.reset'));
    this.resetBtn.container.setAlpha(club.custom || isEdited(club) ? 1 : 0.45);
  }

  setFocus(index, silent = false) {
    if (index !== this.focus && !silent) sfx.select();
    this.focus = index;
    this.controls.forEach((control, i) => {
      if (control.btn) control.btn.setActive(i === index);
      else this.drawChip(control, SHOW_FOCUS && i === index);
    });
    this.buttons.forEach((b, i) => b.setActive(FIELDS.length + i === index));
  }

  // ---------- editing ----------

  horizontal(dir) {
    const control = this.controls[this.focus];
    if (!control) {
      this.setFocus(FIELDS.length + ((this.focus - FIELDS.length + dir + 2) % 2));
      return;
    }
    if (!control.field.text) this.change(control.field, dir);
  }

  press() {
    const control = this.controls[this.focus];
    if (!control) {
      [() => this.newClub(), () => this.resetOrDelete()][this.focus - FIELDS.length]();
      return;
    }
    const { field } = control;
    if (field.text) this.editText(field);
    else if (field.part === 'pattern') this.change(field, 1);
    else this.openPalette(field);
  }

  change(field, dir) {
    const kit = this.club[field.kit];
    delete kit.image; // a hand-drawn kit becomes a pattern one once it's changed
    if (field.part === 'pattern') {
      const list = EDITOR.patterns;
      delete kit.vertical;
      delete kit.line;
      kit.pattern = list[(Math.max(0, list.indexOf(kit.pattern)) + dir + list.length) % list.length];
    } else {
      const list = EDITOR.colors;
      const i = list.indexOf(kit.colors[field.part].toLowerCase());
      kit.colors[field.part] = list[((i < 0 ? 0 : i + dir) + list.length) % list.length];
    }
    sfx.select();
    this.commit();
  }

  commit() {
    saveClub(this.club);
    this.armed = null;
    this.show();
  }

  // ---------- colour palette ----------

  // Every colour in a square over the screen; tap one to use it, tap outside to close.
  openPalette(field) {
    if (this.palette) return;
    sfx.confirm();
    const { cols, cell, gap } = PALETTE_GRID;
    const colors = EDITOR.colors;
    const rows = Math.ceil(colors.length / cols);
    const gridW = cols * cell + (cols - 1) * gap;
    const gridH = rows * cell + (rows - 1) * gap;
    const w = gridW + 80;
    const h = gridH + 170;
    const top = GAME_H / 2 - h / 2;
    const parts = [];
    const dim = this.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.78).setOrigin(0).setInteractive();
    dim.on('pointerdown', () => this.closePalette());
    const card = this.add.graphics();
    card.fillStyle(COLORS.ink, 1);
    card.fillRoundedRect(CX - w / 2 - 6, top + 8, w + 12, h, 28);
    card.fillStyle(COLORS.purpleDark, 1);
    card.fillRoundedRect(CX - w / 2, top, w, h, 26);
    card.lineStyle(5, COLORS.ink, 1);
    card.strokeRoundedRect(CX - w / 2, top, w, h, 26);
    const body = this.add.zone(CX, top + h / 2, w, h).setInteractive();
    parts.push(dim, card, body, titleText(this, CX, top + 60, t(field.label), 30));

    const current = this.club[field.kit].colors[field.part].toLowerCase();
    const cells = colors.map((hex, i) => {
      const x = CX - gridW / 2 + cell / 2 + (i % cols) * (cell + gap);
      const y = top + 120 + cell / 2 + Math.floor(i / cols) * (cell + gap);
      const g = this.add.graphics();
      const square = this.add.container(x, y, [g]);
      const zone = this.add.zone(x, y, cell + gap, cell + gap).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        pressFeedback(square);
        this.pickColor(i);
      });
      if (SHOW_FOCUS) zone.on('pointerover', () => this.paletteFocus(i));
      parts.push(square, zone);
      return { g, hex };
    });
    growWindow(parts.slice(1), { w, top, h });
    parts.push(backButton(this, () => this.closePalette()));
    parts.forEach((part) => part.setDepth(200));
    const index = Math.max(0, colors.indexOf(current));
    this.palette = { field, parts, cells, index, current: index };
    this.paletteFocus(index);
  }

  paletteFocus(index) {
    const p = this.palette;
    p.index = index;
    const s = PALETTE_GRID.cell;
    p.cells.forEach(({ g, hex }, i) => {
      g.clear();
      g.fillStyle(COLORS.ink, 1);
      g.fillRoundedRect(-s / 2, -s / 2 + 6, s, s, 18);
      // The colour the kit has now gets a yellow frame; the keyboard focus a white one.
      if (i === p.current || (SHOW_FOCUS && i === index)) {
        g.fillStyle(i === p.current ? COLORS.yellow : 0xffffff, 1);
        g.fillRoundedRect(-s / 2 - 8, -s / 2 - 8, s + 16, s + 16, 22);
      }
      g.fillStyle(parseInt(hex.slice(1), 16), 1);
      g.fillRoundedRect(-s / 2, -s / 2, s, s, 18);
      g.lineStyle(5, COLORS.ink, 1);
      g.strokeRoundedRect(-s / 2, -s / 2, s, s, 18);
    });
  }

  paletteKey(code) {
    const p = this.palette;
    const n = p.cells.length;
    const { cols } = PALETTE_GRID;
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols, KeyA: -1, KeyD: 1, KeyW: -cols, KeyS: cols };
    if (moves[code]) {
      sfx.select();
      this.paletteFocus((p.index + moves[code] + n) % n);
    } else if (code === 'Enter' || code === 'Space') this.pickColor(p.index);
    else if (code === 'Escape') this.closePalette();
  }

  pickColor(index) {
    const { field } = this.palette;
    delete this.club[field.kit].image;
    this.club[field.kit].colors[field.part] = EDITOR.colors[index];
    this.closePalette(true);
    sfx.confirm();
    this.commit();
  }

  closePalette(picked = false) {
    if (!this.palette) return;
    const { parts } = this.palette;
    this.palette = null;
    // Destroyed on the next frame: the tap that closed it mustn't land on what's behind.
    this.time.delayedCall(0, () => parts.forEach((part) => part.destroy()));
    if (!picked) sfx.back();
  }

  // ---------- text ----------

  // An HTML text box over the game: on a phone it brings up the keyboard.
  editText(field) {
    if (this.typing) return;
    this.typing = true;
    sfx.select();
    const code = field.key === 'short';
    const [minLen, maxLen] = code ? EDITOR.codeLength : [1, EDITOR.nameLength];
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;background:rgba(29,18,64,0.85);font-family:"Lilita One",sans-serif;color:#fff;';
    const label = document.createElement('div');
    label.textContent = t(field.label);
    label.style.cssText = `font-size:${MOBILE ? 30 : 22}px;color:#c6f135;`;
    const input = document.createElement('input');
    input.value = this.club[field.key] ?? '';
    input.maxLength = maxLen;
    input.style.cssText = `font:${MOBILE ? 28 : 22}px 'Lilita One',sans-serif;text-align:center;box-sizing:border-box;width:min(${MOBILE ? '90vw,460px' : '80vw,360px'});padding:${MOBILE ? 16 : 10}px;border-radius:12px;border:4px solid #16181d;${code ? 'text-transform:uppercase;' : ''}`;
    const ok = document.createElement('button');
    ok.textContent = t('common.ready');
    ok.style.cssText = `font:${MOBILE ? 28 : 20}px 'Lilita One',sans-serif;padding:${MOBILE ? '16px 48px' : '10px 28px'};border-radius:14px;border:4px solid #16181d;background:#c6f135;color:#16181d;`;
    box.append(label, input, ok);
    document.body.appendChild(box);
    input.focus();
    const close = (accept) => {
      if (!this.typing) return;
      this.typing = false;
      this.closeInput = null;
      box.remove();
      if (!accept) return;
      let value = input.value.trim().replace(/\s+/g, ' ');
      if (code) value = value.toUpperCase().replace(/[^A-Z0-9ÁÉÍÓÚÑÜ. ]/g, '').trim();
      if (value.length < minLen) return;
      this.club[field.key] = value.slice(0, maxLen);
      sfx.confirm();
      this.commit();
    };
    this.closeInput = () => close(false);
    ok.addEventListener('click', () => close(true));
    input.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Enter') close(true);
      else if (event.key === 'Escape') close(false);
    });
    box.addEventListener('pointerdown', (event) => { if (event.target === box) close(false); });
  }

  // ---------- clubs ----------

  newClub() {
    const club = createCustomClub({
      short: t('editor.newCode'), city: t('editor.newName'),
      home: { pattern: 'trim', colors: ['#f7c600', '#0b2a63'] },
      away: { pattern: 'trim', colors: ['#0b2a63', '#f7c600'] },
    });
    if (!club) {
      sfx.back();
      floatText(this, CX, BUTTONS_Y - 60, t('editor.full', { n: EDITOR.maxCustom }), PALETTE.yellow, 22);
      return;
    }
    sfx.confirm();
    this.groupIndex = this.groups.length - 1;
    this.index = CUSTOM_CLUBS.indexOf(club);
    this.makeStrip();
    this.show();
    this.setFocus(0, true);
    this.editText(FIELDS[0]);
  }

  // Undoing the changes or deleting a club asks for a second press.
  resetOrDelete() {
    const club = this.club;
    if (!club.custom && !isEdited(club)) return;
    if (this.armed !== club.id) {
      this.armed = club.id;
      sfx.select();
      this.resetBtn.container.list[1].setText(t('editor.sure'));
      return;
    }
    this.armed = null;
    sfx.confirm();
    if (club.custom) {
      deleteCustomClub(club);
      if (!CUSTOM_CLUBS.length) this.groupIndex = 0;
      this.index = 0;
      this.makeStrip();
    } else {
      resetClub(club);
    }
    this.show();
  }

  leave() {
    if (this.typing) return;
    if (this.palette) {
      this.closePalette();
      return;
    }
    goTo(this, 'Menu');
  }
}

import * as Phaser from 'phaser';
import { GAME_W, COLORS, PALETTE, EDITOR } from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import {
  titleText, uiText, button, goTo, wipeIn, playMenuMusic, optionsButton, menuBackground,
} from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { TEAMS, CUSTOM_CLUBS } from '../league/teams.js';
import { B_TEAMS } from '../league/teamsB.js';
import {
  saveClub, resetClub, isEdited, createCustomClub, deleteCustomClub, rememberOriginal,
} from '../league/clubEdits.js';
import { floatText } from '../game/juice.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';

const CX = GAME_W / 2;
const STRIP = { top: 196, rowGap: 54, step: 58, perRow: 12, thumbScale: 0.28, tabsY: 140 };
const PREVIEW_Y = 410;
const ROWS = { top: 598, h: 50, w: 600 };
const BUTTONS_Y = 1072;
// The rows, top to bottom: which club, its code and name, then each kit's design and two
// colours. 'text' rows open the keyboard; the others change with ◀ ▶.
const FIELDS = [
  { key: 'club', label: 'editor.club' },
  { key: 'short', label: 'editor.code', text: true },
  { key: 'city', label: 'editor.name', text: true },
  { kit: 'home', part: 'pattern', label: 'editor.homePattern' },
  { kit: 'home', part: 0, label: 'editor.homeColor1' },
  { kit: 'home', part: 1, label: 'editor.homeColor2' },
  { kit: 'away', part: 'pattern', label: 'editor.awayPattern' },
  { kit: 'away', part: 0, label: 'editor.awayColor1' },
  { kit: 'away', part: 1, label: 'editor.awayColor2' },
];

// Club editor: pick a club (Primera, B Nacional or one of your own) and change its code,
// name and the design and colours of both kits; or create a club of your own. Every change
// is saved at once (src/league/clubEdits.js) and shows everywhere in the game.
export default class EditorScene extends Phaser.Scene {
  constructor() {
    super('Editor');
  }

  init() {
    this.groupIndex = 0;
    this.index = 0;
    this.focus = 0;
    this.typing = false;
    this.armed = null; // a button waiting for its second press ("¿seguro?")
  }

  get groups() {
    const groups = [
      { label: 'team.group.primera', teams: TEAMS },
      { label: 'team.group.b', teams: B_TEAMS },
    ];
    if (CUSTOM_CLUBS.length) groups.push({ label: 'team.group.custom', teams: CUSTOM_CLUBS });
    return groups;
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
    titleText(this, CX, 64, t('editor.title'), 50).setAngle(-3);
    optionsButton(this, GAME_W - 48, 48);

    this.homeKit = this.add.image(CX - 120, PREVIEW_Y, '__DEFAULT').setScale(1.25);
    this.awayKit = this.add.image(CX + 130, PREVIEW_Y + 10, '__DEFAULT').setScale(0.9);
    uiText(this, CX - 120, PREVIEW_Y + 62, t('editor.home'), 15, '#bfb3ff');
    uiText(this, CX + 130, PREVIEW_Y + 62, t('team.away'), 15, '#bfb3ff');
    this.codeText = titleText(this, CX, PREVIEW_Y + 112, '', 42);
    this.nameText = uiText(this, CX, PREVIEW_Y + 152, '', 19, PALETTE.yellow);

    this.rows = FIELDS.map((field, i) => {
      const btn = button(this, CX, ROWS.top + i * ROWS.h, ROWS.w, ROWS.h - 8, '', () => {
        this.setFocus(i);
        if (field.text) this.editText(field);
        else this.change(field, 1);
      }, 17);
      btn.zone.on('pointerover', () => this.setFocus(i, true));
      const swatch = this.add.graphics().setDepth(2);
      return { field, btn, swatch };
    });
    this.newBtn = button(this, CX - 255, BUTTONS_Y, 250, 58, t('editor.new'), () => this.newClub(), 18);
    this.resetBtn = button(this, CX, BUTTONS_Y, 240, 58, '', () => this.resetOrDelete(), 18);
    this.backBtn = button(this, CX + 255, BUTTONS_Y, 250, 58, t('common.back'), () => this.leave(), 18);
    this.buttons = [this.newBtn, this.resetBtn, this.backBtn];
    this.buttons.forEach((b, i) => b.zone.on('pointerover', () => this.setFocus(FIELDS.length + i, true)));

    this.makeStrip();
    this.show();
    this.setFocus(0, true);

    const onKey = (event) => {
      unlockAudio();
      if (this.typing) return;
      const c = event.code;
      const n = FIELDS.length + this.buttons.length;
      if (c === 'ArrowUp' || c === 'KeyW') this.setFocus((this.focus + n - 1) % n);
      else if (c === 'ArrowDown' || c === 'KeyS') this.setFocus((this.focus + 1) % n);
      else if (c === 'ArrowLeft' || c === 'KeyA') this.horizontal(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') this.horizontal(1);
      else if (c === 'KeyQ') this.switchGroup(-1);
      else if (c === 'KeyE') this.switchGroup(1);
      else if (c === 'Enter' || c === 'Space') this.press();
      else if (c === 'Escape') this.leave();
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
    this.events.once('shutdown', () => this.closeInput?.());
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
    const tabs = titleText(this, CX, STRIP.tabsY, `◀  ${t(this.groups[this.groupIndex].label)}  ▶`, 26, PALETTE.yellow);
    this.stripParts.push(tabs);
    for (const dir of [-1, 1]) {
      const zone = this.add.zone(CX + dir * 150, STRIP.tabsY, 300, 50).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.switchGroup(dir));
      this.stripParts.push(zone);
    }
  }

  switchGroup(dir) {
    sfx.select();
    this.groupIndex = (this.groupIndex + dir + this.groups.length) % this.groups.length;
    this.index = 0;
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
    this.codeText.setText(club.short);
    this.nameText.setText((club.city ?? '').toUpperCase());

    this.rows.forEach(({ field, btn, swatch }, i) => {
      const y = ROWS.top + i * ROWS.h;
      swatch.clear();
      let value;
      if (field.key === 'club') value = `◀  ${club.short}  ▶`;
      else if (field.text) value = club[field.key] || '—';
      else if (field.part === 'pattern') value = `◀  ${t(`editor.pattern.${club[field.kit].pattern}`)}  ▶`;
      else value = '◀                         ▶';
      const label = btn.container.list[1].setText(`${t(field.label)}:   ${value}`);
      if (!field.text && typeof field.part === 'number') {
        // The colour, between the arrows at the end of the text.
        const right = CX + label.width / 2 - 24;
        swatch.fillStyle(COLORS.ink, 1);
        swatch.fillRoundedRect(right - 64, y - 14, 64, 28, 8);
        swatch.fillStyle(parseInt(club[field.kit].colors[field.part].slice(1), 16), 1);
        swatch.fillRoundedRect(right - 61, y - 11, 58, 22, 6);
      }
    });
    this.resetBtn.container.list[1].setText(t(club.custom ? 'editor.delete' : 'editor.reset'));
    this.resetBtn.container.setAlpha(club.custom || isEdited(club) ? 1 : 0.45);
  }

  setFocus(index, silent = false) {
    if (index !== this.focus && !silent) sfx.select();
    this.focus = index;
    [...this.rows.map((r) => r.btn), ...this.buttons].forEach((b, i) => {
      b.setActive(i === index);
      b.container.setScale(i === index ? 1.03 : 1);
    });
  }

  // ---------- editing ----------

  horizontal(dir) {
    const row = this.rows[this.focus];
    if (!row) {
      this.setFocus(FIELDS.length + ((this.focus - FIELDS.length + dir + 3) % 3));
      return;
    }
    if (!row.field.text) this.change(row.field, dir);
  }

  press() {
    const row = this.rows[this.focus];
    if (row) {
      if (row.field.text) this.editText(row.field);
      else this.change(row.field, 1);
      return;
    }
    [() => this.newClub(), () => this.resetOrDelete(), () => this.leave()][this.focus - FIELDS.length]();
  }

  change(field, dir) {
    const club = this.club;
    if (field.key === 'club') {
      this.selectClub((this.index + dir + this.teams.length) % this.teams.length);
      return;
    }
    const kit = club[field.kit];
    if (field.part === 'pattern') {
      const list = EDITOR.patterns;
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

  // An HTML text box over the game: on a phone it brings up the keyboard.
  editText(field) {
    if (this.typing) return;
    this.typing = true;
    sfx.select();
    const code = field.key === 'short';
    const [minLen, maxLen] = code ? EDITOR.codeLength : [1, EDITOR.nameLength];
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(29,18,64,0.85);font-family:Bungee,sans-serif;color:#fff;';
    const label = document.createElement('div');
    label.textContent = t(field.label);
    label.style.cssText = 'font-size:22px;color:#ffd23f;';
    const input = document.createElement('input');
    input.value = this.club[field.key] ?? '';
    input.maxLength = maxLen;
    input.style.cssText = `font:22px Bungee,sans-serif;text-align:center;width:min(80vw,360px);padding:10px;border-radius:12px;border:4px solid #1d1240;${code ? 'text-transform:uppercase;' : ''}`;
    const ok = document.createElement('button');
    ok.textContent = t('common.ready');
    ok.style.cssText = 'font:20px Bungee,sans-serif;padding:10px 28px;border-radius:14px;border:4px solid #1d1240;background:#ffd23f;color:#1d1240;';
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
      if (code) value = value.toUpperCase().replace(/[^A-Z0-9ÁÉÍÓÚÑÜ]/g, '');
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
    this.setFocus(1, true);
    this.editText(FIELDS[1]);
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
    goTo(this, 'Menu');
  }
}


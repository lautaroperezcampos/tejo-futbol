import * as Phaser from 'phaser';
import { GAME_W, COLORS, PALETTE, FONTS, CUSTOM_CUP, KIT_MENU_R } from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import { flagTexture } from '../cup/flags.js';
import {
  titleText, uiText, button, goTo, wipeIn, playMenuMusic, optionsButton, menuBackground, backButton,
  groupStepper, SHOW_FOCUS, SHOW_KEY_HINTS,
} from '../ui.js';
import SetupPanel from '../setupPanel.js';
import { sfx, unlockAudio } from '../sound.js';
import { allClubGroups, groupLabel } from '../league/clubGroups.js';
import { TEAM_BY_ID } from '../league/teams.js';
import { CONFEDERATIONS, NATIONS, NATION_BY_ID } from '../cup/nations.js';
import { newTournament, saveTournament } from '../cup/tournament.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { tallY, STRETCH, GROW } from '../mobile.js';

const CX = GAME_W / 2;
// The grid of teams: up to 30 in 5 columns, more in 6.
const GRID = { top: 262, bottom: 880, gap: 10, x0: 30 };
const FOOT_Y = 1010;

// "COPA PERSONALIZADA": first the panel with the cup's settings (clubs or nations, format,
// how many teams, one or two legs, difficulty and power-ups), then a grid to pick the
// teams, group by group (each league, or each confederation). The first one picked is the
// user's; AL AZAR fills the rest. The cup is played in TournamentScene (kind 'custom').
export default class CustomCupScene extends Phaser.Scene {
  constructor() {
    super('CustomCup');
  }

  init() {
    this.settings = null;
    this.selected = [];
    this.groupIndex = 0;
    this.focus = 0;
    this.panel = null;
    this.parts = [];
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    playMenuMusic(this);
    menuBackground(this, 0.6);
    optionsButton(this, GAME_W - 48, tallY(48));
    backButton(this, () => this.back());
    this.openSettings();

    const onKey = (event) => {
      unlockAudio();
      if (this.panel) {
        this.panel.key(event.code);
        return;
      }
      if (!this.settings) return;
      this.gridKey(event);
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
  }

  back() {
    if (this.panel || this.leaving) return;
    sfx.back();
    // From the grid back to the settings (the picks are kept if the settings allow them).
    this.clearGrid();
    this.openSettings();
  }

  // ---------- settings ----------

  openSettings() {
    const prev = this.settings ?? this.registry.get('customCup') ?? {};
    const opt = (id, key) => ({ id, label: t(key) });
    const types = [opt('clubs', 'custom.type.clubs'), opt('nations', 'custom.type.nations')];
    const formats = CUSTOM_CUP.formats.map((id) => opt(id, `custom.format.${id}`));
    const rows = [
      { key: 'teamType', label: t('custom.type'), values: types, index: Math.max(0, types.findIndex((v) => v.id === prev.teamType)) },
      { key: 'format', label: t('custom.format'), values: formats, index: Math.max(0, formats.findIndex((v) => v.id === prev.format)) },
      { key: 'size', label: t('custom.size'), values: [], index: 0 },
      { key: 'legs', label: t('custom.legs'), values: [], index: 0 },
    ];
    // The sizes and the legs depend on the format.
    const fit = (wanted) => {
      const format = rows[1].values[rows[1].index].id;
      const sizes = CUSTOM_CUP.sizes[format];
      rows[2].values = sizes.map((n) => ({ id: n, label: t('custom.sizeN', { n }) }));
      rows[2].index = Math.max(0, sizes.indexOf(wanted.size ?? 16));
      if (sizes.indexOf(wanted.size ?? 16) < 0) rows[2].index = Math.min(1, sizes.length - 1);
      rows[3].values = format === 'knockout'
        ? [{ id: 1, label: t('custom.legs.single') }]
        : [{ id: 1, label: t('custom.legs.1') }, { id: 2, label: t('custom.legs.2') }];
      rows[3].index = Math.min(rows[3].values.length - 1, (wanted.legs ?? 1) - 1);
    };
    fit(prev);
    this.panel = new SetupPanel(this, {
      title: t('custom.title'),
      subtitle: t('custom.subtitle'),
      playLabel: t('custom.pickTeams'),
      extraRows: rows,
      difficulty: prev.difficulty ?? 'medium',
      onChange: (row) => {
        if (row.key === 'format') fit({ size: rows[2].values[rows[2].index]?.id, legs: rows[3].values[rows[3].index]?.id });
      },
      onStart: (settings) => {
        if (settings.teamType !== this.settings?.teamType) this.selected = [];
        this.settings = settings;
        this.registry.set('customCup', settings);
        this.selected = this.selected.slice(0, settings.size);
        this.panel.close(false);
        this.groupIndex = 0;
        this.focus = 0;
        this.drawGrid();
      },
      onCancel: () => goTo(this, 'Menu'),
      onClosed: () => { this.panel = null; },
    });
  }

  // ---------- picking the teams ----------

  get groups() {
    if (this.settings.teamType === 'nations') {
      return CONFEDERATIONS.map((conf) => ({ text: conf.label, teams: conf.ids.map((id) => NATION_BY_ID[id]) }));
    }
    return allClubGroups();
  }

  team(id) {
    return this.settings.teamType === 'nations' ? NATION_BY_ID[id] : TEAM_BY_ID[id];
  }

  icon(x, y, team, h) {
    const img = this.settings.teamType === 'nations'
      ? this.add.image(x, y, flagTexture(this, team.id))
      : this.add.image(x, y, kitTexture(this, team.home, '', KIT_MENU_R));
    return img.setScale(h / img.height);
  }

  clearGrid() {
    for (const part of this.parts) part.destroy();
    this.parts = [];
    this.tiles = [];
    this.footer = [];
  }

  drawGrid() {
    this.clearGrid();
    const add = (obj) => {
      this.parts.push(obj);
      return obj;
    };
    const { size } = this.settings;
    const n = this.selected.length;
    add(titleText(this, CX, 72, t(n ? 'custom.pickRivals' : 'custom.pickYours'), 44));
    add(uiText(this, CX, 128, t('custom.count', { n, total: size }), 20, n === size ? '#3dd68c' : PALETTE.yellow));

    const groups = this.groups;
    const group = groups[this.groupIndex];
    const flag = group.flag ? flagTexture(this, group.flag) : null;
    const step = groupStepper(this, CX, 196, groupLabel(group), flag, this.groupIndex, groups.length, (i) => this.changeGroup(i - this.groupIndex));
    step.parts.forEach(add);

    const teams = group.teams;
    const cols = teams.length > 30 ? 6 : 5;
    const rowsN = Math.ceil(teams.length / cols);
    const w = (GAME_W - GRID.x0 * 2 - GRID.gap * (cols - 1)) / cols;
    const h = Math.min(104, (GRID.bottom - GRID.top - GRID.gap * (rowsN - 1)) / rowsN);
    this.cols = cols;
    this.tiles = teams.map((team, i) => {
      const x = GRID.x0 + (i % cols) * (w + GRID.gap) + w / 2;
      const y = GRID.top + Math.floor(i / cols) * (h + GRID.gap) + h / 2;
      const bg = add(this.add.graphics());
      const img = add(this.icon(x, y - h * 0.14, team, h * 0.5));
      const label = add(this.add.text(x, y + h * 0.3, team.short, {
        fontFamily: FONTS.ui, fontStyle: '900', fontSize: '17px', color: PALETTE.white,
      }).setOrigin(0.5));
      const tag = add(uiText(this, x + w / 2 - 6, y - h / 2 + 12, '', 13).setOrigin(1, 0.5));
      const zone = add(this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }));
      zone.on('pointerdown', () => {
        this.setFocus(i, true);
        this.toggle(team.id);
      });
      zone.on('pointerover', () => this.setFocus(i, true));
      return { team, bg, img, label, tag, x, y, w, h };
    });

    const random = button(this, 200, FOOT_Y, 300, 70, t('custom.random'), () => this.fillRandom(), 24);
    const start = button(this, 600, FOOT_Y, 340, 70, t('custom.start'), () => this.start(), 26);
    add(random.container); add(random.zone); add(start.container); add(start.zone);
    this.footer = [{ btn: random, action: () => this.fillRandom() }, { btn: start, action: () => this.start() }];
    this.footer.forEach((item, i) => item.btn.zone.on('pointerover', () => this.setFocus(this.tiles.length + i, true)));
    if (!SHOW_FOCUS) start.setPrimary(n === size);
    add(uiText(this, CX, 920, n === size ? t('custom.ready') : t('custom.tip'), 16, '#bfb3ff'));
    add(uiText(this, CX, 1080, t('custom.hint'), 15).setVisible(SHOW_KEY_HINTS));
    this.focus = Math.min(this.focus, this.tiles.length + 1);
    this.paintTiles();
  }

  paintTiles() {
    this.tiles.forEach((tile, i) => {
      const pick = this.selected.indexOf(tile.team.id);
      const mine = pick === 0;
      const on = pick >= 0;
      const focused = SHOW_FOCUS && i === this.focus;
      const { bg, x, y, w, h } = tile;
      bg.clear();
      bg.fillStyle(COLORS.ink, 1);
      bg.fillRoundedRect(x - w / 2, y - h / 2 + 4, w, h, 14);
      bg.fillStyle(mine ? COLORS.yellow : on ? COLORS.cyan : COLORS.purpleDark, on ? 1 : 0.92);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 14);
      bg.lineStyle(focused ? 5 : 3, focused ? COLORS.yellow : COLORS.ink, 1);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 14);
      tile.label.setColor(on ? PALETTE.ink : PALETTE.white);
      tile.tag.setText(mine ? t('custom.you') : on ? '✔' : '');
      tile.tag.setColor(mine ? PALETTE.pink : PALETTE.white);
    });
    this.footer.forEach((item, i) => item.btn.setActive(this.focus === this.tiles.length + i));
  }

  setFocus(index, silent = false) {
    if (index === this.focus) return;
    if (!silent) sfx.select();
    this.focus = index;
    this.paintTiles();
  }

  changeGroup(dir) {
    const n = this.groups.length;
    this.groupIndex = (this.groupIndex + dir + n) % n;
    sfx.select();
    this.focus = 0;
    this.drawGrid();
  }

  toggle(id) {
    const at = this.selected.indexOf(id);
    if (at >= 0) {
      this.selected.splice(at, 1);
      sfx.back();
    } else if (this.selected.length < this.settings.size) {
      this.selected.push(id);
      sfx.confirm();
    } else {
      sfx.back();
      return;
    }
    this.drawGrid();
  }

  // Fills the free places with random teams of the same kind (clubs or nations).
  fillRandom() {
    const pool = (this.settings.teamType === 'nations' ? NATIONS : this.groups.flatMap((g) => g.teams))
      .map((team) => team.id).filter((id) => !this.selected.includes(id));
    Phaser.Utils.Array.Shuffle(pool);
    this.selected.push(...pool.slice(0, this.settings.size - this.selected.length));
    sfx.confirm();
    this.drawGrid();
  }

  start() {
    if (this.leaving) return;
    const { size, teamType, format, legs, difficulty, hazards } = this.settings;
    if (this.selected.length < size) {
      sfx.back();
      return;
    }
    sfx.confirm();
    saveTournament(newTournament({
      kind: 'custom', teamType, format, legs, difficulty, hazards, teams: [...this.selected], userId: this.selected[0],
    }));
    goTo(this, 'Tournament', { kind: 'custom' });
  }

  gridKey(event) {
    const code = event.code;
    const n = this.tiles.length;
    const f = this.focus;
    const cols = this.cols;
    if (code === 'KeyQ' || code === 'PageUp') this.changeGroup(-1);
    else if (code === 'KeyE' || code === 'PageDown') this.changeGroup(1);
    else if (code === 'Tab') {
      event.preventDefault();
      this.fillRandom();
    } else if (code === 'Escape') this.back();
    else if (code === 'Enter' || code === 'Space') {
      if (f < n) this.toggle(this.tiles[f].team.id);
      else this.footer[f - n].action();
    } else if (code === 'ArrowRight' || code === 'KeyD') this.setFocus(f < n ? Math.min(f + 1, n - 1) : n + 1);
    else if (code === 'ArrowLeft' || code === 'KeyA') this.setFocus(f < n ? Math.max(f - 1, 0) : n);
    else if (code === 'ArrowDown' || code === 'KeyS') this.setFocus(f < n ? (f + cols < n ? f + cols : n + 1) : f);
    else if (code === 'ArrowUp' || code === 'KeyW') this.setFocus(f < n ? Math.max(f - cols, f % cols) : Math.max(0, n - cols));
  }
}


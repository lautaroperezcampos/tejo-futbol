import * as Phaser from 'phaser';
import { GAME_W, COLORS, PALETTE } from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import {
  titleText, uiText, button, goTo, wipeIn, playMenuMusic, optionsButton, menuBackground, backButton,
  groupStepper, drawPlayIcon, SHOW_KEY_HINTS,
} from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { TEAM_BY_ID, matchKits } from '../league/teams.js';
import { loadCareer, careerCalendar, careerNext, syncCareer } from '../career/career.js';
import { OUTCOME, fit, tile, tileIcon, matchTile } from '../career/tiles.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { tallY, STRETCH, GROW } from '../mobile.js';

const CX = GAME_W / 2;
const DAY = 24 * 60 * 60 * 1000;
const F = (size) => Math.round(size * GROW); // text sizes, a bit bigger on a phone
// Every y goes through tallY: on a phone the screen fills from top to bottom (src/mobile.js).
const GRID = { x: 40, y: tallY(232), w: GAME_W - 80, rowH: 90 * STRETCH, gap: 6 };
const CELL_W = GRID.w / 7;
const DETAIL = { x: 40, y: tallY(822), w: GAME_W - 80, h: 142 * STRETCH };
const BUTTON_Y = tallY(1040);
const COMP_COLOR = { league: COLORS.league, cup: COLORS.cup };

const monthOf = (date) => {
  const d = new Date(date);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};

// The career's calendar: a month at a time, each match on its day with the rival's kit
// (league and cup in different colours, the next one in yellow) and, under it, the match
// picked. The main button goes on with the season.
export default class CalendarScene extends Phaser.Scene {
  constructor() {
    super('Calendar');
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    const career = loadCareer();
    if (career) syncCareer(career);
    this.matches = career ? careerCalendar(career) : [];
    if (!this.matches.length) {
      this.scene.start(career ? 'Career' : 'Menu');
      return;
    }
    this.career = career;
    playMenuMusic(this);
    menuBackground(this, 0.62);
    titleText(this, CX, tallY(64), t('cal.title'), F(46));
    backButton(this, () => goTo(this, 'Career'));
    optionsButton(this, GAME_W - 48, tallY(48));

    const months = this.matches.map((e) => monthOf(e.date));
    this.firstMonth = months[0];
    this.monthCount = months[months.length - 1] - months[0] + 1;
    const next = this.matches.findIndex((e) => e.next);
    this.sel = next >= 0 ? next : this.matches.length - 1;
    this.month = months[this.sel];
    this.monthParts = [];
    this.detailParts = [];
    this.drawMonth();
    this.drawDetail();

    const playing = career.phase !== 'summary';
    const label = !playing ? t('career.continue') : t(career.phase === 'cup' || this.matches[next]?.comp === 'cup' ? 'career.play.cup' : 'career.play.league');
    const main = button(this, CX, BUTTON_Y, 440 * GROW, 82 * GROW, label, () => this.play(), F(28));
    main.setPrimary(true);
    const text = main.container.list[1].setX(24);
    fit(text, 340 * GROW);
    const icon = this.add.graphics({ x: 24 - (text.width * text.scaleX) / 2 - 32, y: 0 }).setScale(1.2);
    drawPlayIcon(icon);
    main.container.add(icon);
    uiText(this, CX, 1098, t('cal.hint'), 15).setVisible(SHOW_KEY_HINTS);

    const onKey = ({ code }) => {
      unlockAudio();
      if (code === 'ArrowLeft' || code === 'KeyA') this.select(this.sel - 1);
      else if (code === 'ArrowRight' || code === 'KeyD') this.select(this.sel + 1);
      else if (code === 'ArrowUp' || code === 'KeyW' || code === 'KeyQ') this.showMonth(this.month - 1);
      else if (code === 'ArrowDown' || code === 'KeyS' || code === 'KeyE') this.showMonth(this.month + 1);
      else if (code === 'Enter' || code === 'Space') this.play();
      else if (code === 'Escape') goTo(this, 'Career');
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
  }

  play() {
    if (this.leaving) return;
    sfx.confirm();
    goTo(this, ...(this.career.phase === 'league' ? careerNext() : ['Career', {}]));
  }

  // Picks a match (and shows its month).
  select(index) {
    if (index < 0 || index >= this.matches.length || index === this.sel) return;
    sfx.select();
    this.sel = index;
    this.month = monthOf(this.matches[index].date);
    this.drawMonth();
    this.drawDetail();
  }

  // Shows another month and picks its next match (or its first one).
  showMonth(month) {
    if (month < this.firstMonth || month >= this.firstMonth + this.monthCount) return;
    this.month = month;
    const list = this.matches.filter((e) => monthOf(e.date) === month);
    const pick = list.find((e) => e.next) ?? list[0];
    if (pick) this.sel = this.matches.indexOf(pick);
    sfx.select();
    this.drawMonth();
    this.drawDetail();
  }

  drawMonth() {
    for (const part of this.monthParts) part.destroy();
    const parts = [];
    this.monthParts = parts;
    const add = (obj) => {
      parts.push(obj);
      return obj;
    };
    const year = Math.floor(this.month / 12);
    const month = this.month % 12;
    const name = `${t('cal.months').split(',')[month]} ${year}`;
    parts.push(...groupStepper(this, CX, tallY(142), name, null, this.month - this.firstMonth, this.monthCount, (i) => this.showMonth(this.firstMonth + i)).parts);

    const g = add(this.add.graphics());
    // A dark panel behind, so the days read well over the stands.
    g.fillStyle(COLORS.ink, 0.6);
    g.fillRoundedRect(GRID.x - 14, GRID.y - 42 * STRETCH, GRID.w + 28, GRID.rowH * 6 + 78 * STRETCH, 22);
    // Weeks start on Monday.
    t('cal.heads').split(',').forEach((d, i) => add(uiText(this, GRID.x + CELL_W * (i + 0.5), GRID.y - 22 * STRETCH, d, F(17), '#aeb6c6')));
    const first = Date.UTC(year, month, 1);
    const offset = (new Date(first).getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const w = CELL_W - GRID.gap;
    const h = GRID.rowH - GRID.gap;
    for (let day = 1; day <= days; day++) {
      const cell = offset + day - 1;
      const x = GRID.x + (cell % 7) * CELL_W + GRID.gap / 2;
      const y = GRID.y + Math.floor(cell / 7) * GRID.rowH;
      const index = this.matches.findIndex((e) => e.date === first + (day - 1) * DAY);
      this.drawDay(g, add, { x, y, w, h, day, index });
    }
    this.drawLegend(g, add);
  }

  drawDay(g, add, { x, y, w, h, day, index }) {
    const e = this.matches[index];
    const selected = !!e && index === this.sel;
    g.fillStyle(e ? COLORS.ink : 0xffffff, e ? 1 : 0.07);
    g.fillRoundedRect(x, y, w, h, 12);
    if (e) {
      // The next match has a lime frame around its competition's colour.
      if (e.next) {
        g.fillStyle(COLORS.yellow, 1);
        g.fillRoundedRect(x + 3, y + 3, w - 6, h - 6, 10);
      }
      const inset = e.next ? 9 : 3;
      g.fillStyle(COMP_COLOR[e.comp], e.tbd ? 0.4 : 1);
      g.fillRoundedRect(x + inset, y + inset, w - inset * 2, h - inset * 2, e.next ? 6 : 10);
      if (selected) {
        g.lineStyle(5, 0xffffff, 1);
        g.strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, 12);
      }
    }
    const dayColor = e ? PALETTE.white : '#8a92a3';
    add(uiText(this, x + (e?.next ? 13 : 9), y + (e?.next ? 19 : 15) * GROW, String(day), F(14), dayColor).setOrigin(0, 0.5).setStroke(PALETTE.ink, 3));
    if (!e) return;

    const cx = x + w / 2;
    if (e.tbd) add(titleText(this, cx, y + h * 0.55, '?', F(30), '#aeb6c6'));
    else {
      const kits = matchKits(TEAM_BY_ID[e.home], TEAM_BY_ID[e.away]);
      const size = Math.min(w, h) * 0.5;
      add(tileIcon(this, cx + 8, y + h * 0.42, size, kitTexture(this, e.userIsHome ? kits.away : kits.home, '')));
      // The score in the result's colour, or the rival's name.
      const barH = h * 0.27;
      const top = y + h - barH - 5;
      g.fillStyle(e.played ? OUTCOME[e.outcome].color : COLORS.ink, e.played ? 1 : 0.75);
      g.fillRoundedRect(x + (e.next ? 12 : 6), top - (e.next ? 6 : 0), w - (e.next ? 24 : 12), barH, 7);
      const label = e.played ? `${e.userIsHome ? e.hg : e.ag} - ${e.userIsHome ? e.ag : e.hg}` : TEAM_BY_ID[e.rival].short;
      const text = uiText(this, cx, top - (e.next ? 6 : 0) + barH / 2, label, F(e.played ? 17 : 13), e.played ? PALETTE.ink : PALETTE.white);
      if (e.played) text.setStroke(PALETTE.ink, 0);
      add(fit(text, w - 18));
    }
    const zone = this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.select(index));
    add(zone);
  }

  // Which colour is each competition.
  drawLegend(g, add) {
    const y = GRID.y + GRID.rowH * 6 + 16 * STRETCH;
    const items = [[COMP_COLOR.league, t('cal.league')]];
    if (this.matches.some((e) => e.comp === 'cup')) items.push([COMP_COLOR.cup, t(`clubCup.${this.career.cupKind}`)]);
    if (this.matches.some((e) => e.next)) items.push([COLORS.yellow, t('cal.next')]);
    const r = 10 * GROW;
    const texts = items.map(([, label]) => add(uiText(this, 0, y, label, F(15)).setOrigin(0, 0.5)));
    const gap = 26;
    let x = CX - (texts.reduce((sum, text) => sum + text.width + r * 2 + 8, 0) + gap * (items.length - 1)) / 2;
    items.forEach(([color], i) => {
      g.fillStyle(COLORS.ink, 1);
      g.fillRoundedRect(x - 3, y - r - 3, r * 2 + 6, r * 2 + 6, 7);
      g.fillStyle(color, 1);
      g.fillRoundedRect(x, y - r, r * 2, r * 2, 5);
      texts[i].setX(x + r * 2 + 8);
      x += r * 2 + 8 + texts[i].width + gap;
    });
  }

  drawDetail() {
    for (const part of this.detailParts) part.destroy();
    const e = this.matches[this.sel];
    if (monthOf(e.date) === this.month) {
      this.detailParts = matchTile(this, DETAIL, e, this.career.cupKind, { active: !!e.next });
      return;
    }
    const { x, y, w, h } = DETAIL;
    this.detailParts = [tile(this, x, y, w, h), titleText(this, CX, y + h / 2, t('cal.none'), F(26))];
  }
}

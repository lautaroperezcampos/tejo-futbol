import * as Phaser from 'phaser';
import {
  GAME_W, GAME_H, COLORS, PALETTE, CAREER,
} from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import {
  titleText, uiText, ribbon, button, goTo, wipeIn, playMenuMusic, optionsButton, menuBackground, backButton,
  sportsCard, starsOf, SHOW_FOCUS, drawStarIcon, drawExitIcon, drawPlayIcon,
} from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { TEAM_BY_ID } from '../league/teams.js';
import { NATION_BY_ID } from '../cup/nations.js';
import { totalRounds, isFinished as leagueOver } from '../league/league.js';
import {
  loadCareer, syncCareer, nextSeason, clearCareer, careerLeague, currentEntry,
  worldCupTier, worldCupName, WORLD_CUP, clubLeague, nextCupKind,
  careerCalendar, careerCup, careerNext, cupScreen, cupResult,
} from '../career/career.js';
import { isFinished as cupOver } from '../cup/clubCup.js';
import { tile, tileIcon, fit, matchTile, drawCalendarIcon } from '../career/tiles.js';
import { WORLD_LEAGUE_BY_ID } from '../league/worldTeams.js';

// The name of another country's league ("BRASIL"), by its id.
const countryName = (country) => NATION_BY_ID[WORLD_LEAGUE_BY_ID[country].nation].short;
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { tallY, STRETCH, GROW } from '../mobile.js';

const CX = GAME_W / 2;
// Every y goes through tallY: on a phone the screen fills from top to bottom (src/mobile.js).
const CARD = { x: 50, y: tallY(168), w: GAME_W - 100, h: 250 * STRETCH };
// The tiles under the club card: the objective, the next match with the season's league and
// cup under it (or how the season went) and the trophies with the last seasons.
const TILE_X = CARD.x;
const TILE_W = CARD.w;
const TILE_GAP = 16;
const OBJECTIVE = { y: tallY(436), h: 80 * STRETCH };
const BODY = { y: tallY(534), h: 264 * STRETCH };
const NEXT = { x: TILE_X, y: BODY.y, w: TILE_W, h: 144 * STRETCH };
const COMPS = { y: tallY(694), h: 104 * STRETCH };
const HISTORY = { y: tallY(814), h: 160 * STRETCH };
const BUTTONS_Y = tallY(1040);
const S = STRETCH;
const F = (size) => Math.round(size * GROW); // text sizes, a bit bigger on a phone
const HISTORY_ROWS = 3;

// A green tick and a red cross, around the Graphics' 0,0 (about 34 px wide).
function drawMark(g, color, lines) {
  for (const [width, c] of [[15, COLORS.ink], [8, color]]) {
    g.lineStyle(width, c, 1);
    g.fillStyle(c, 1);
    for (const points of lines) {
      g.strokePoints(points.map(([x, y]) => ({ x, y })));
      for (const [x, y] of points) g.fillCircle(x, y, width / 2);
    }
  }
}
const drawCheckIcon = (g) => drawMark(g, 0x7dff6b, [[[-13, 1], [-4, 10], [13, -10]]]);
const drawCrossIcon = (g) => drawMark(g, 0xff6b6b, [[[-10, -10], [10, 10]], [[10, -10], [-10, 10]]]);

// Career hub: the club, the season, the board's objective and the prestige; what comes
// next (the next match, of the league or the cup, played at the same time) or how the season went; the trophies and the last seasons.
// At the end of a season the main button opens the offers from other clubs (a sacked coach
// must take one), CALENDARIO opens every match of the season (CalendarScene) and VITRINA
// shows the titles and the career's records.
// The league and the cup are played on their usual screens (with data.storage set to the
// career's); coming back here moves the career on (syncCareer).
export default class CareerScene extends Phaser.Scene {
  constructor() {
    super('Career');
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    this.career = loadCareer();
    if (!this.career) {
      this.scene.start('TeamSelect', { purpose: 'career' });
      return;
    }
    syncCareer(this.career);
    const c = this.career;
    const entry = currentEntry(c);
    const wonThisSeason = c.phase === 'summary' && c.trophies.some((tr) => tr.season === c.season);
    playMenuMusic(this, { champion: wonThisSeason });
    this.club = TEAM_BY_ID[c.userId];
    this.modal = null;

    menuBackground(this, 0.62);
    titleText(this, CX, tallY(64), t('career.title'), F(50));
    backButton(this, () => (this.modal ? this.closeModal() : goTo(this, 'Menu')));
    optionsButton(this, GAME_W - 48, tallY(48));
    ribbon(this, CX, tallY(132), t('career.season', { n: c.season }), 300 * GROW, 46 * GROW);

    this.drawClub();
    this.drawObjective();
    if (c.phase === 'summary') this.drawSummary(entry);
    else this.drawNow();
    this.drawHistory();
    this.drawButtons();

    const onKey = (event) => {
      unlockAudio();
      if (this.modal) {
        this.modalKey(event.code);
        return;
      }
      const n = this.buttons.length;
      const c2 = event.code;
      if (c2 === 'KeyC') this.openCalendar();
      else if (c2 === 'ArrowLeft' || c2 === 'KeyA') this.focusButton((this.focus + n - 1) % n);
      else if (c2 === 'ArrowRight' || c2 === 'KeyD') this.focusButton((this.focus + 1) % n);
      else if (c2 === 'Enter' || c2 === 'Space') this.buttons[this.focus].action();
      else if (c2 === 'Escape') goTo(this, 'Menu');
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
  }

  // ---------- drawing ----------

  // The club: its kit, code, name, division and prestige.
  drawClub() {
    const c = this.career;
    sportsCard(this, CARD);
    const kit = this.add.image(CX - 190, CARD.y + CARD.h / 2 + 6, kitTexture(this, this.club.home, '10')).setScale(1.1 * GROW);
    this.tweens.add({ targets: kit, y: kit.y - 10, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const x = CX + 90;
    titleText(this, x, CARD.y + 74 * S, this.club.short, F(this.club.short.length > 8 ? 44 : 54));
    if (this.club.city) uiText(this, x, CARD.y + 118 * S, this.club.city.toUpperCase(), F(18), '#bfb3ff');
    uiText(this, x, CARD.y + 156 * S, this.divisionOf(c.userId), F(24), PALETTE.yellow);
    // Prestige, in a pill with a star.
    const g = this.add.graphics();
    const pw = 260 * GROW;
    const ph = 44 * GROW;
    const py = CARD.y + 206 * S;
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(x - pw / 2, py - ph / 2 + 4, pw, ph, ph / 2);
    g.fillStyle(COLORS.yellow, 1);
    g.fillRoundedRect(x - pw / 2, py - ph / 2, pw, ph, ph / 2);
    g.lineStyle(4, COLORS.ink, 1);
    g.strokeRoundedRect(x - pw / 2, py - ph / 2, pw, ph, ph / 2);
    this.badge(x - pw / 2 + 8, py, ph * 0.62, drawStarIcon, GROW * 1.1);
    const pill = uiText(this, x + 18, py, `${t('career.prestige')}  ${c.prestige}`, F(20), PALETTE.ink).setStroke(PALETTE.ink, 0);
    this.fit(pill, pw - 70 * GROW);
  }

  // "PRIMERA", "B NACIONAL" or "LIGA DE BRASIL" for a club.
  divisionOf(id) {
    const country = clubLeague(id);
    if (country) return t('league.worldTitle', { country: countryName(country) });
    return t(`career.division.${this.career.divisions.A.includes(id) ? 'A' : 'B'}`);
  }

  // A season's division, from its history entry.
  entryDivision(e) {
    return e.division === 'W' ? t('league.worldTitle', { country: countryName(e.country) }) : t(`career.division.${e.division}`);
  }

  // Position and title of a season: "3º en la tabla", "¡Campeón de Primera!"...
  entryPos(e) {
    if (e.division === 'W') return t('career.pos.W', { pos: e.position });
    return e.division === 'A' ? t('career.pos.A', { pos: e.position }) : t('career.pos.B', { pos: e.position, zone: e.zone });
  }

  entryChampion(e) {
    if (e.division === 'W') return t('career.res.championW', { country: countryName(e.country) });
    return t(e.division === 'A' ? 'career.res.champion' : 'career.res.championB');
  }

  // ---------- tiles ----------

  fit(obj, max) {
    return fit(obj, max);
  }

  tile(x, y, w, h, options) {
    return tile(this, x, y, w, h, options);
  }

  // Dark circle with an icon: a texture's key, or a function that draws it on a Graphics.
  badge(x, y, r, icon, iconScale = 1) {
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1);
    g.fillCircle(x, y + 4, r + 2);
    g.fillStyle(COLORS.purple, 1);
    g.fillCircle(x, y, r);
    g.lineStyle(4, COLORS.ink, 1);
    g.strokeCircle(x, y, r);
    this.icon(x, y, r * 1.45, icon, iconScale);
  }

  icon(x, y, size, icon, iconScale = 1) {
    return tileIcon(this, x, y, size, icon, iconScale);
  }

  drawObjective() {
    const { y, h } = OBJECTIVE;
    this.tile(TILE_X, y, TILE_W, h);
    const r = 32 * GROW;
    const iconX = TILE_X + 24 + r;
    this.badge(iconX, y + h / 2, r, 'target');
    const x = iconX + r + 22;
    uiText(this, x, y + h * 0.28, t('career.objective'), F(16), '#bfb3ff').setOrigin(0, 0.5);
    const goal = titleText(this, x, y + h * 0.64, t(`career.obj.${this.career.objective}`), F(32), PALETTE.yellow).setOrigin(0, 0.5);
    this.fit(goal, TILE_X + TILE_W - 24 - x);
  }

  // The next match (tapping it opens the calendar) and, under it, how the season's league
  // and cup are going.
  drawNow() {
    const c = this.career;
    const league = careerLeague();
    const cup = careerCup(c);
    this.next = careerCalendar(c).find((e) => e.next);
    if (this.next) {
      matchTile(this, NEXT, this.next, c.cupKind, { active: true });
      this.nowTag(NEXT.x, NEXT.y, t('cal.next'));
      const zone = this.add.zone(CX, NEXT.y + NEXT.h / 2, NEXT.w, NEXT.h).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.openCalendar());
    }

    const total = league ? totalRounds(league) : 0;
    const zones = league?.stage === 'zones';
    let leagueSub = t('career.tile.playoffs');
    if (!league || leagueOver(league)) leagueSub = t('career.tile.done');
    else if (zones) leagueSub = t('career.tile.round', { n: league.round + 1, total });
    const w = (TILE_W - TILE_GAP) / 2;
    this.competitionTile(TILE_X, w, {
      icon: 'standings', title: t('career.tile.league'), sub: leagueSub, progress: zones ? league.round / total : 1,
    });
    const x = TILE_X + w + TILE_GAP;
    if (!cup) {
      this.competitionTile(x, w, { icon: 'trophy', title: t('career.tile.noCup'), sub: t('career.tile.noCupSub'), dim: true });
      return;
    }
    const out = cupOver(cup) || cup.eliminated;
    const sub = out ? t(`career.cupRes.${cupResult(cup)}`) : t('career.tile.playing');
    this.competitionTile(x, w, { icon: `${c.cupKind}Cup`, title: t(`clubCup.${c.cupKind}`), sub });
  }

  // A competition: its icon on the left, its name and how it's going.
  competitionTile(x, w, { icon, title, sub, dim = false, progress = null }) {
    const { y, h } = COMPS;
    this.tile(x, y, w, h, { dim });
    const size = h * 0.62;
    const art = this.icon(x + 18 + size / 2, y + h / 2, size, icon);
    if (dim) art.setTint(0x3a2a78).setAlpha(0.7);
    const left = x + size + 30;
    const max = x + w - 18 - left;
    this.fit(titleText(this, left, y + h * 0.34, title, F(23), dim ? '#bfb3ff' : PALETTE.titleFill).setOrigin(0, 0.5), max);
    this.fit(uiText(this, left, y + h * 0.63, sub, F(16), '#bfb3ff').setOrigin(0, 0.5), max);
    if (progress === null) return;
    const g = this.add.graphics();
    const bh = 9 * GROW;
    const by = y + h * 0.84 - bh / 2;
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(left - 3, by - 3, max + 6, bh + 6, bh / 2 + 3);
    const done = max * Math.min(1, progress);
    if (done >= bh) {
      g.fillStyle(COLORS.yellow, 1);
      g.fillRoundedRect(left, by, done, bh, bh / 2);
    }
  }

  // Yellow tag over a tile's corner.
  nowTag(x, y, label) {
    const tag = uiText(this, 0, 0, label, F(15), PALETTE.ink).setStroke(PALETTE.ink, 0);
    const tw = tag.width + 28;
    const th = 28 * GROW;
    const g = this.add.graphics();
    g.fillStyle(COLORS.yellow, 1);
    g.fillRoundedRect(-tw / 2, -th / 2, tw, th, 10);
    g.lineStyle(4, COLORS.ink, 1);
    g.strokeRoundedRect(-tw / 2, -th / 2, tw, th, 10);
    const pop = this.add.container(x + tw / 2 + 14, y - 2, [g, tag]).setAngle(-2);
    this.tweens.add({ targets: pop, scale: 1.06, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  // How the season went: the league, the board's verdict, the cup and what's next.
  drawSummary(entry) {
    const c = this.career;
    if (!entry) return;
    const lines = []; // [icon, text, color]
    const pos = this.entryPos(entry);
    let result = pos;
    if (entry.champion) result = `${this.entryChampion(entry)}  ·  ${pos}`;
    else if (entry.promoted) result = `${t('career.res.promoted')}  ·  ${pos}`;
    else if (entry.relegated) result = `${t('career.res.relegated')}  ·  ${pos}`;
    lines.push([entry.champion ? 'trophy' : 'standings', result, PALETTE.white]);
    lines.push([
      entry.objectiveMet ? drawCheckIcon : drawCrossIcon,
      t(entry.objectiveMet ? 'career.objMet' : 'career.objFailed', {
        n: Math.abs(entry.objectiveMet ? CAREER.prestige.objectiveMet : CAREER.prestige.objectiveFailed),
      }),
      entry.objectiveMet ? '#7dff6b' : '#ff8a8a',
    ]);
    if (entry.cup) {
      lines.push([`${entry.cup}Cup`, t('career.cupResult', { cup: t(`clubCup.${entry.cup}`), result: t(`career.cupRes.${entry.cupResult}`) }), PALETTE.cyan]);
    }
    if (entry.fired) lines.push([drawCrossIcon, t('career.fired'), '#ff8a8a']);
    const wc = c.worldCup;
    if (wc?.status === 'offered') lines.push(['worldCup', t(`career.wc.offered.${worldCupTier(c.prestige)}`), PALETTE.yellow]);
    else if (wc?.status === 'playing') lines.push(['worldCup', t('career.wc.playing', { team: NATION_BY_ID[wc.nation].short }), PALETTE.yellow]);
    else if (wc?.status === 'done') {
      const wcResult = wc.result === 'champion' ? t('career.cupRes.champion') : worldCupName(wc.result) ?? t('career.cupRes.groups');
      lines.push(['worldCup', t('career.wc.done', { team: NATION_BY_ID[wc.nation].short, result: wcResult }), PALETTE.yellow]);
    }
    if (c.status === 'over') lines.push([drawCrossIcon, t('career.over'), '#ff8a8a']);
    else if ((c.nextCups || c.nextAbroad) && !entry.fired) {
      const kind = nextCupKind(c);
      lines.push([kind ? `${kind}Cup` : drawCrossIcon, kind ? t('career.nextCup', { cup: t(`clubCup.${kind}`) }) : t('career.noCup'), PALETTE.yellow]);
    }
    const { y, h } = BODY;
    this.tile(TILE_X, y, TILE_W, h);
    this.fit(titleText(this, CX, y + 25 * S, t('career.summary', { n: entry.season }), F(22)), TILE_W - 40);
    const area = { top: y + 44 * S, h: h - 52 * S };
    const gap = Math.min(38 * S, area.h / lines.length);
    const first = area.top + (area.h - gap * lines.length) / 2 + gap / 2;
    lines.forEach(([icon, text, color], i) => {
      const lineY = first + i * gap;
      this.icon(TILE_X + 42, lineY, gap * 0.86, icon, GROW * 0.7);
      const line = uiText(this, TILE_X + 76, lineY, text, F(19), color).setOrigin(0, 0.5);
      this.fit(line, TILE_W - 96);
    });
  }

  // Trophies on the left; on the right the last seasons, each with its club's kit.
  drawHistory() {
    const c = this.career;
    const { y, h } = HISTORY;
    this.tile(TILE_X, y, TILE_W, h);
    const cupX = TILE_X + 90;
    const cup = this.icon(cupX, y + h * 0.42, h * 0.62, 'trophy');
    if (!c.trophies.length) cup.setTint(0x3a2a78).setAlpha(0.8);
    this.fit(uiText(this, cupX, y + h * 0.86, t('career.trophies', { n: c.trophies.length }), F(17), PALETTE.yellow), 150);
    const lineX = TILE_X + 180;
    const g = this.add.graphics();
    g.lineStyle(3, 0xffffff, 0.15);
    g.lineBetween(lineX, y + 20, lineX, y + h - 20);

    const x = lineX + 22;
    const right = TILE_X + TILE_W - 20;
    uiText(this, x, y + 23 * S, t('career.history'), F(16), '#bfb3ff').setOrigin(0, 0.5);
    const done = c.history.filter((e) => c.phase === 'summary' || e.season < c.season);
    const rows = done.slice(-HISTORY_ROWS).reverse();
    if (!rows.length) {
      this.fit(uiText(this, x, y + h * 0.58, t('career.noHistory'), F(18)).setOrigin(0, 0.5), right - x);
      return;
    }
    const gap = (h - 46 * S) / HISTORY_ROWS;
    rows.forEach((e, i) => {
      const rowY = y + 40 * S + (i + 0.5) * gap;
      const season = titleText(this, x, rowY, t('career.tile.season', { n: e.season }), F(18), PALETTE.yellow).setOrigin(0, 0.5);
      const kitR = gap * 0.42;
      const kitX = x + Math.max(season.width, 44 * GROW) + 8 + kitR;
      const club = TEAM_BY_ID[e.club ?? c.userId];
      if (club) this.icon(kitX, rowY, kitR * 2, kitTexture(this, club.home, ''));
      const textX = kitX + kitR + 12;
      // The league and, under it, the cup.
      const [league, cupText] = this.resultParts(e);
      const main = uiText(this, textX, rowY - (cupText ? gap * 0.2 : 0), league, F(cupText ? 14 : 16)).setOrigin(0, 0.5);
      this.fit(main, right - textX);
      if (cupText) this.fit(uiText(this, textX, rowY + gap * 0.23, cupText, F(13), PALETTE.cyan).setOrigin(0, 0.5), right - textX);
    });
  }

  // A season in short: [how the league went, how the cup went (if there was one)].
  resultParts(e) {
    let league = this.entryPos(e);
    if (e.champion) league = this.entryChampion(e);
    else if (e.promoted) league = t('career.res.promoted');
    else if (e.relegated) league = t('career.res.relegated');
    // The champion's text already says which league it was.
    const parts = [e.champion ? league : `${this.entryDivision(e)}  ·  ${league}`];
    if (e.cupResult) parts.push(`${t(`clubCup.${e.cup}`)}: ${t(`career.cupRes.${e.cupResult}`)}`);
    return parts;
  }

  drawButtons() {
    const c = this.career;
    let label;
    if (c.status === 'over') label = t('career.new');
    else if (c.phase === 'summary' && c.worldCup?.status === 'offered') label = t('career.wc.go');
    else if (c.phase === 'summary' && c.worldCup?.status === 'playing') label = t('career.wc.play');
    else if (c.phase === 'summary') label = t(c.fired ? 'career.pickClub' : 'career.next');
    else if (c.phase === 'cup' || this.next?.comp === 'cup') label = t('career.play.cup');
    else label = t('career.play.league');
    const h = 82 * GROW;
    const quit = this.smallButton(112, 124, h, t('common.quit'), drawExitIcon, () => this.openQuit());
    const cabinet = this.smallButton(246, 124, h, t('career.cabinet'), 'trophy', () => this.openCabinet());
    const calendar = this.smallButton(380, 124, h, t('cal.title'), drawCalendarIcon, () => this.openCalendar());
    const main = button(this, 613, BUTTONS_Y, 314, h, label, () => this.mainAction(), F(26));
    main.setPrimary(true);
    const mainText = main.container.list[1].setX(26);
    this.fit(mainText, 226);
    const play = this.add.graphics({ x: 26 - (mainText.width * mainText.scaleX) / 2 - 30, y: 0 }).setScale(1.2);
    drawPlayIcon(play);
    main.container.add(play);
    this.tweens.add({ targets: main.container, scale: 1.04, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.buttons = [
      { btn: quit, action: () => this.openQuit() },
      { btn: cabinet, action: () => this.openCabinet() },
      { btn: calendar, action: () => this.openCalendar() },
      { btn: main, action: () => this.mainAction() },
    ];
    if (SHOW_FOCUS) this.buttons.forEach((b, i) => b.btn.zone.on('pointerover', () => this.focusButton(i)));
    this.focusButton(3, true);
  }

  // A secondary button: its icon over a small label.
  smallButton(x, w, h, label, icon, onClick) {
    const btn = button(this, x, BUTTONS_Y, w, h, label, onClick, F(16));
    this.fit(btn.container.list[1].setY(h * 0.24), w - 20);
    btn.container.add(this.icon(0, -h * 0.16, h * 0.5, icon, GROW * 0.85));
    return btn;
  }

  focusButton(index, silent = false) {
    if (index !== this.focus && !silent) sfx.select();
    this.focus = index;
    this.buttons.forEach((b, i) => b.btn.setActive(i === index));
  }

  // ---------- actions ----------

  mainAction() {
    if (this.leaving || this.modal) return;
    const c = this.career;
    sfx.confirm();
    if (c.status === 'over') {
      clearCareer();
      goTo(this, 'TeamSelect', { purpose: 'career' });
    } else if (c.phase === 'summary' && c.worldCup?.status === 'offered') {
      goTo(this, 'NationSelect', { purpose: 'career', nations: c.worldCup.nations });
    } else if (c.phase === 'summary' && c.worldCup?.status === 'playing') {
      goTo(this, 'Cup', { storage: WORLD_CUP });
    } else if (c.phase === 'summary') {
      if (c.offers?.length) this.openOffers();
      else {
        nextSeason(c);
        goTo(this, 'Career');
      }
    } else if (c.phase === 'cup') {
      goTo(this, ...cupScreen(c));
    } else {
      goTo(this, ...careerNext());
    }
  }

  openCalendar() {
    if (this.leaving || this.modal) return;
    sfx.confirm();
    goTo(this, 'Calendar');
  }

  // ---------- panels ----------

  // A dark layer and a card over the screen; the back button (and Esc) closes it.
  openPanel(height, title, sub = '') {
    const top = GAME_H / 2 - height / 2;
    const w = 660;
    const dim = this.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.8).setOrigin(0).setInteractive();
    const card = this.add.graphics();
    card.fillStyle(COLORS.ink, 1);
    card.fillRoundedRect(CX - w / 2 - 6, top + 8, w + 12, height, 28);
    card.fillStyle(COLORS.purpleDark, 1);
    card.fillRoundedRect(CX - w / 2, top, w, height, 26);
    card.lineStyle(5, COLORS.ink, 1);
    card.strokeRoundedRect(CX - w / 2, top, w, height, 26);
    const parts = [dim, card, titleText(this, CX, top + 56, title, 40)];
    if (sub) parts.push(uiText(this, CX, top + 104, sub, 18, PALETTE.yellow));
    parts.push(backButton(this, () => this.closeModal()));
    this.modal = { sel: 0, buttons: [], parts, top };
    return this.modal;
  }

  addToModal(...parts) {
    this.modal.parts.push(...parts);
    for (const part of parts) part.setDepth(100);
  }

  // The clubs that want the coach, and (unless sacked) staying where they are.
  openOffers() {
    if (this.modal) return;
    sfx.select();
    const c = this.career;
    const offers = c.offers ?? [];
    const rows = offers.length + (c.fired ? 0 : 1);
    const modal = this.openPanel(170 + rows * 112, t(c.fired ? 'career.offers.firedTitle' : 'career.offers.title'), t(c.fired ? 'career.offers.firedSub' : 'career.offers.sub'));
    modal.parts.forEach((p) => p.setDepth(100));
    offers.forEach((id, i) => {
      const club = TEAM_BY_ID[id];
      const y = modal.top + 180 + i * 112;
      const btn = button(this, CX + 40, y, 480, 92, '', () => this.takeOffer(id), 24);
      btn.container.list[1].setText(`${club.short}   ${starsOf(club.strength)}`).setX(-30);
      const sub = uiText(this, -30, 30, this.divisionOf(id), 15, PALETTE.yellow);
      btn.container.add(sub);
      const kit = this.add.image(CX - 250, y, kitTexture(this, club.home, '')).setScale(0.5);
      this.addToModal(btn.container, btn.zone, kit);
      modal.buttons.push(btn);
    });
    if (!c.fired) {
      const y = modal.top + 180 + offers.length * 112;
      const stay = button(this, CX, y, 520, 80, t('career.offers.stay', { team: this.club.short }), () => this.takeOffer(null), 24);
      stay.setPrimary(true);
      this.addToModal(stay.container, stay.zone);
      modal.buttons.push(stay);
    }
    modal.actions = [...offers.map((id) => () => this.takeOffer(id)), ...(c.fired ? [] : [() => this.takeOffer(null)])];
    modal.sel = modal.buttons.length - 1;
    this.selectModal(modal.sel);
  }

  takeOffer(id) {
    if (this.leaving) return;
    sfx.confirm();
    nextSeason(this.career, id);
    goTo(this, 'Career');
  }

  // Titles (season, club, which one) and the career's records.
  openCabinet() {
    if (this.modal) return;
    sfx.select();
    const c = this.career;
    const r = c.records;
    const trophies = [...c.trophies].reverse();
    const shown = trophies.slice(0, 6);
    const lines = shown.length
      ? shown.map((tr) => t('career.cabinet.trophy', {
        season: tr.season,
        club: tr.nation ? NATION_BY_ID[tr.nation]?.short ?? '' : TEAM_BY_ID[tr.club ?? c.userId]?.short ?? '',
        title: t(`career.trophy.${tr.kind}`, { country: tr.country ? countryName(tr.country) : '' }),
      }))
      : [t('career.cabinet.none')];
    if (trophies.length > shown.length) lines.push(t('career.cabinet.more', { n: trophies.length - shown.length }));
    const records = [
      t('career.rec.matches', { n: r.played, w: r.won, d: r.drawn, l: r.lost }),
      t('career.rec.goals', { gf: r.gf, ga: r.ga }),
      t('career.rec.streaks', { w: r.bestWinStreak, u: r.bestUnbeaten }),
      r.bestWin
        ? t('career.rec.bestWin', { gf: r.bestWin.gf, ga: r.bestWin.ga, team: TEAM_BY_ID[r.bestWin.rival]?.short ?? '', season: r.bestWin.season })
        : t('career.rec.noWin'),
    ];
    const height = 250 + lines.length * 36 + records.length * 36;
    const modal = this.openPanel(height, t('career.cabinet.title'), t('career.trophies', { n: c.trophies.length }));
    modal.parts.forEach((p) => p.setDepth(100));
    let y = modal.top + 150;
    lines.forEach((line) => {
      const txt = uiText(this, CX, y, line, 19);
      if (txt.width > 600) txt.setScale(600 / txt.width);
      this.addToModal(txt);
      y += 36;
    });
    y += 20;
    this.addToModal(uiText(this, CX, y, t('career.cabinet.records'), 17, '#bfb3ff'));
    y += 40;
    records.forEach((line) => {
      const txt = uiText(this, CX, y, line, 18, PALETTE.cyan);
      if (txt.width > 600) txt.setScale(600 / txt.width);
      this.addToModal(txt);
      y += 36;
    });
  }

  // Abandoning throws the career away, so it asks first ("NO" selected by default).
  openQuit() {
    if (this.modal || this.leaving) return;
    sfx.select();
    const dim = this.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.75).setOrigin(0).setInteractive();
    const panel = this.add.graphics();
    panel.fillStyle(COLORS.ink, 1);
    panel.fillRoundedRect(CX - 316, 400, 632, 330, 26);
    panel.fillStyle(COLORS.purpleDark, 1);
    panel.fillRoundedRect(CX - 310, 394, 620, 330, 24);
    panel.lineStyle(5, COLORS.ink, 1);
    panel.strokeRoundedRect(CX - 310, 394, 620, 330, 24);
    const heading = titleText(this, CX, 470, t('career.quitTitle'), 36);
    const text = uiText(this, CX, 555, t('career.quitDetail', { team: this.club.short, season: this.career.season }), 19).setLineSpacing(6);
    const no = button(this, CX - 150, 655, 260, 64, t('common.noKeep'), () => this.closeModal(), 22);
    const yes = button(this, CX + 150, 655, 260, 64, t('common.yesQuit'), () => this.confirmQuit(), 22);
    this.modal = { sel: 0, quit: true, buttons: [no, yes], parts: [dim, panel, heading, text, no.container, no.zone, yes.container, yes.zone] };
    for (const part of this.modal.parts) part.setDepth(100);
    this.selectModal(0);
  }

  selectModal(sel) {
    this.modal.sel = sel;
    this.modal.buttons.forEach((b, i) => b.setActive(i === sel));
  }

  modalKey(code) {
    const m = this.modal;
    const n = m.buttons.length;
    const prev = ['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(code);
    const next = ['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(code);
    if ((prev || next) && n > 1) {
      sfx.select();
      this.selectModal((m.sel + (next ? 1 : n - 1)) % n);
    } else if (code === 'Enter' || code === 'Space') {
      if (m.actions) m.actions[m.sel]?.();
      else if (m.quit && m.sel === 1) this.confirmQuit();
      else this.closeModal();
    } else if (code === 'Escape') this.closeModal();
  }

  closeModal() {
    if (!this.modal) return;
    sfx.back();
    for (const part of this.modal.parts) part.destroy();
    this.modal = null;
  }

  confirmQuit() {
    clearCareer();
    sfx.confirm();
    goTo(this, 'Menu');
  }
}

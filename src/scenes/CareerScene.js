import * as Phaser from 'phaser';
import {
  GAME_W, GAME_H, COLORS, PALETTE, CAREER,
} from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import {
  titleText, uiText, ribbon, button, goTo, wipeIn, playMenuMusic, optionsButton, menuBackground, backButton,
  sportsCard, starsOf, SHOW_FOCUS,
} from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { TEAM_BY_ID } from '../league/teams.js';
import { NATION_BY_ID } from '../cup/nations.js';
import { totalRounds } from '../league/league.js';
import {
  loadCareer, syncCareer, nextSeason, clearCareer, careerLeague, currentEntry,
  worldCupTier, worldCupName, CAREER_LEAGUE, CAREER_CUP, WORLD_CUP, clubLeague, seasonCupKind, nextCupKind,
} from '../career/career.js';
import { WORLD_LEAGUE_BY_ID } from '../league/worldTeams.js';
import { EURO_KINDS } from '../cup/tournament.js';

// The name of another country's league ("BRASIL"), by its id.
const countryName = (country) => NATION_BY_ID[WORLD_LEAGUE_BY_ID[country].nation].short;
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { tallY, STRETCH, GROW } from '../mobile.js';

const CX = GAME_W / 2;
// Every y goes through tallY: on a phone the screen fills from top to bottom (src/mobile.js).
const CARD = { x: 50, y: tallY(168), w: GAME_W - 100, h: 300 * STRETCH };
const OBJECTIVE_Y = tallY(512);
const BODY_Y = tallY(612); // the "now" line, or the season summary
const SUMMARY_GAP = 34 * STRETCH; // between the summary lines
const HISTORY_Y = tallY(856);
const BUTTONS_Y = tallY(1040);
const S = STRETCH;
const F = (size) => Math.round(size * GROW); // text sizes, a bit bigger on a phone
const HISTORY_ROWS = 3;

// Career hub: the club, the season, the board's objective and the prestige; what comes
// next (the league, the cup) or how the season went; the trophies and the last seasons.
// At the end of a season the main button opens the offers from other clubs (a sacked coach
// must take one), and VITRINA shows the titles and the career's records.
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
      if (c2 === 'ArrowLeft' || c2 === 'KeyA') this.focusButton((this.focus + n - 1) % n);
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
    const kit = this.add.image(CX - 190, CARD.y + CARD.h / 2 + 6, kitTexture(this, this.club.home, '10')).setScale(1.25 * GROW);
    this.tweens.add({ targets: kit, y: kit.y - 10, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const x = CX + 90;
    titleText(this, x, CARD.y + 96 * S, this.club.short, F(this.club.short.length > 8 ? 44 : 54));
    if (this.club.city) uiText(this, x, CARD.y + 146 * S, this.club.city.toUpperCase(), F(18), '#bfb3ff');
    uiText(this, x, CARD.y + 190 * S, this.divisionOf(c.userId), F(24), PALETTE.yellow);
    // Prestige, in a pill.
    const g = this.add.graphics();
    const pw = 260;
    const py = CARD.y + 246 * S;
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(x - pw / 2, py - 22 + 4, pw, 44, 22);
    g.fillStyle(COLORS.yellow, 1);
    g.fillRoundedRect(x - pw / 2, py - 22, pw, 44, 22);
    g.lineStyle(4, COLORS.ink, 1);
    g.strokeRoundedRect(x - pw / 2, py - 22, pw, 44, 22);
    uiText(this, x, py, `${t('career.prestige')}  ${c.prestige}`, 20, PALETTE.ink).setStroke(PALETTE.ink, 0);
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

  drawObjective() {
    const c = this.career;
    uiText(this, CX, OBJECTIVE_Y - 20 * S, t('career.objective'), F(17), '#bfb3ff');
    titleText(this, CX, OBJECTIVE_Y + 22 * S, t(`career.obj.${c.objective}`), F(34), PALETTE.yellow);
  }

  // What comes next this season.
  drawNow() {
    const c = this.career;
    let text;
    if (c.phase === 'cup') text = t('career.now.cup', { cup: t(`clubCup.${c.cupKind}`) });
    else {
      const league = careerLeague();
      text = league && league.stage === 'zones'
        ? t('career.now.league', { n: league.round + 1, total: totalRounds(league) })
        : t('career.now.playoffs');
    }
    titleText(this, CX, BODY_Y + 30 * S, text, F(28));
    const kind = c.phase === 'league' ? seasonCupKind(c) : null;
    if (kind) uiText(this, CX, BODY_Y + 84 * S, t('career.cupAfter', { cup: t(`clubCup.${kind}`) }), F(18), PALETTE.cyan);
  }

  // How the season went: the league, the board's verdict, the cup and what's next.
  drawSummary(entry) {
    const c = this.career;
    if (!entry) return;
    const lines = [];
    const pos = this.entryPos(entry);
    let result = pos;
    if (entry.champion) result = `${this.entryChampion(entry)}  ·  ${pos}`;
    else if (entry.promoted) result = `${t('career.res.promoted')}  ·  ${pos}`;
    else if (entry.relegated) result = `${t('career.res.relegated')}  ·  ${pos}`;
    lines.push([result, PALETTE.white, 22]);
    lines.push([
      t(entry.objectiveMet ? 'career.objMet' : 'career.objFailed', {
        n: Math.abs(entry.objectiveMet ? CAREER.prestige.objectiveMet : CAREER.prestige.objectiveFailed),
      }),
      entry.objectiveMet ? '#7dff6b' : '#ff8a8a', 20,
    ]);
    if (entry.cup) {
      lines.push([t('career.cupResult', { cup: t(`clubCup.${entry.cup}`), result: t(`career.cupRes.${entry.cupResult}`) }), PALETTE.cyan, 20]);
    }
    if (entry.fired) lines.push([t('career.fired'), '#ff8a8a', 20]);
    const wc = c.worldCup;
    if (wc?.status === 'offered') lines.push([t(`career.wc.offered.${worldCupTier(c.prestige)}`), PALETTE.yellow, 20]);
    else if (wc?.status === 'playing') lines.push([t('career.wc.playing', { team: NATION_BY_ID[wc.nation].short }), PALETTE.yellow, 20]);
    else if (wc?.status === 'done') {
      const result = wc.result === 'champion' ? t('career.cupRes.champion') : worldCupName(wc.result) ?? t('career.cupRes.groups');
      lines.push([t('career.wc.done', { team: NATION_BY_ID[wc.nation].short, result }), PALETTE.yellow, 20]);
    }
    if (c.status === 'over') lines.push([t('career.over'), '#ff8a8a', 20]);
    else if ((c.nextCups || c.nextAbroad) && !entry.fired) {
      const kind = nextCupKind(c);
      lines.push([kind ? t('career.nextCup', { cup: t(`clubCup.${kind}`) }) : t('career.noCup'), PALETTE.yellow, 19]);
    }
    titleText(this, CX, BODY_Y - 14 * S, t('career.summary', { n: entry.season }), F(24));
    lines.forEach(([text, color, size], i) => {
      const line = uiText(this, CX, BODY_Y + 34 * S + i * SUMMARY_GAP, text, F(size), color);
      if (line.width > GAME_W - 80) line.setScale((GAME_W - 80) / line.width);
    });
  }

  // Trophies and the last seasons.
  drawHistory() {
    const c = this.career;
    const done = c.history.filter((e) => c.phase === 'summary' || e.season < c.season);
    uiText(this, CX, HISTORY_Y - 26 * S, `${t('career.trophies', { n: c.trophies.length })}  ·  ${t('career.history')}`, F(17), '#bfb3ff');
    const rows = done.slice(-HISTORY_ROWS).reverse();
    if (!rows.length) {
      uiText(this, CX, HISTORY_Y + 12 * S, t('career.noHistory'), F(17));
      return;
    }
    rows.forEach((e, i) => {
      const row = uiText(this, CX, HISTORY_Y + (12 + i * 32) * S, t('career.histRow', {
        season: e.season, club: TEAM_BY_ID[e.club ?? c.userId]?.short ?? '', division: this.entryDivision(e), result: this.shortResult(e),
      }), 17);
      if (row.width > GAME_W - 60) row.setScale((GAME_W - 60) / row.width);
    });
  }

  shortResult(e) {
    const parts = [];
    if (e.champion) parts.push(this.entryChampion(e));
    else if (e.promoted) parts.push(t('career.res.promoted'));
    else if (e.relegated) parts.push(t('career.res.relegated'));
    else parts.push(this.entryPos(e));
    if (e.cupResult) parts.push(`${t(`clubCup.${e.cup}`)}: ${t(`career.cupRes.${e.cupResult}`)}`);
    return parts.join('  ·  ');
  }

  drawButtons() {
    const c = this.career;
    let label;
    if (c.status === 'over') label = t('career.new');
    else if (c.phase === 'summary' && c.worldCup?.status === 'offered') label = t('career.wc.go');
    else if (c.phase === 'summary' && c.worldCup?.status === 'playing') label = t('career.wc.play');
    else if (c.phase === 'summary') label = t(c.fired ? 'career.pickClub' : 'career.next');
    else if (c.phase === 'cup') label = t('career.play.cup');
    else label = t('career.play.league');
    const quit = button(this, 125, BUTTONS_Y, 190, 70 * GROW, t('common.quit'), () => this.openQuit(), F(20));
    const cabinet = button(this, 330, BUTTONS_Y, 200, 70 * GROW, t('career.cabinet'), () => this.openCabinet(), F(20));
    const main = button(this, 600, BUTTONS_Y, 350, 82 * GROW, label, () => this.mainAction(), F(label.length > 16 ? 22 : 26));
    main.setPrimary(true);
    this.tweens.add({ targets: main.container, scale: 1.04, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.buttons = [
      { btn: quit, action: () => this.openQuit() },
      { btn: cabinet, action: () => this.openCabinet() },
      { btn: main, action: () => this.mainAction() },
    ];
    if (SHOW_FOCUS) this.buttons.forEach((b, i) => b.btn.zone.on('pointerover', () => this.focusButton(i)));
    this.focusButton(2, true);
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
      goTo(this, EURO_KINDS.includes(c.cupKind) ? 'Tournament' : 'ClubCup', { kind: c.cupKind, storage: CAREER_CUP });
    } else {
      goTo(this, 'League', { storage: CAREER_LEAGUE });
    }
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

import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, PALETTE, FONTS } from '../config.js';
import { makeTextures } from '../art.js';
import { flagTexture } from '../cup/flags.js';
import { titleText, uiText, ribbon, button, goTo, wipeIn, playMenuMusic, optionsButton, levelLabel, menuBackground, backButton, SHOW_KEY_HINTS } from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { matchKits } from '../league/teams.js';
import { NATION_BY_ID } from '../cup/nations.js';
import {
  loadCup, clearCup, nextUserMatch, recordUserMatch, simulateToEnd, groupStandings,
  currentRound, roundName, stageLabel, isFinished,
} from '../cup/cup.js';
import { careerTurn, careerNext, CAREER_CUP } from '../career/career.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { tallY, STRETCH, GROW } from '../mobile.js';

const CX = GAME_W / 2;
// Every y goes through tallY: on a phone the screen fills from top to bottom (src/mobile.js).
export const BODY_TOP = tallY(158);
export const BODY_BOTTOM = tallY(858);
const FS = (size) => Math.round(size * GROW); // text sizes, a bit bigger on a phone
const BTN_H = 66 * GROW;
// Text of the button that switches to each view.
const VIEW_LABEL = { prelim: 'clubCup.prelim', groups: 'cup.view.groups', bracket: 'cup.view.bracket', results: 'common.results', final: 'common.championBtn' };

// The cup logic this screen uses (ClubCupScene swaps it for the club cups').
const NATIONS_CUP = { nextUserMatch, recordUserMatch, simulateToEnd, groupStandings, currentRound, stageLabel, isFinished };

// Cup hub: group tables, the knockout bracket, last results, next match and the final.
// The club cups (ClubCupScene) use it too, overriding the methods under "what changes".
export default class CupScene extends Phaser.Scene {
  constructor(key = 'Cup') {
    super(key);
  }

  // ---------- what changes between the nations cup and the club cups ----------

  get logic() {
    return NATIONS_CUP;
  }

  loadData() {
    return loadCup(this.storage);
  }

  clearData() {
    clearCup(this.storage);
  }

  // Where a new cup starts: [scene, data].
  picker() {
    return ['NationSelect', {}];
  }

  // Whether this cup belongs to the career mode: the career keeps its cups in their own
  // save slot (data.storage).
  get inCareer() {
    return !!this.storage;
  }

  // Where the back button goes.
  home() {
    return this.inCareer ? 'Career' : 'Menu';
  }

  // Data to come back to this screen (the club cups add which cup).
  sceneData(data) {
    return { ...data, storage: this.storage };
  }

  title() {
    return t('cup.title');
  }

  wonText() {
    return t('cup.won');
  }

  team(id) {
    return NATION_BY_ID[id];
  }

  // The trophy of the champion screen.
  trophyKey() {
    return 'worldCup';
  }

  // The name of a knockout round, by its index in cup.rounds.
  roundTitle(index) {
    return roundName(this.cup.rounds[index].length * 2);
  }

  // The text of the button that switches to a view.
  viewLabel(view) {
    return t(VIEW_LABEL[view]);
  }

  // Title of the results of group matchday n.
  resultsTitle(n) {
    return t('cup.resultsGroups', { n });
  }

  // A team's flag (or kit, for clubs), `scale` relative to the flag texture.
  icon(x, y, id, scale) {
    return this.add.image(x, y, flagTexture(this, id)).setScale(scale);
  }

  // ---------- screen ----------

  init(data) {
    this.view = data.view ?? null;
    this.storage = data.storage ?? null;
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    this.cup = this.loadData();
    // The champion song plays while the cup you won is on screen.
    playMenuMusic(this, { champion: !!this.cup && this.logic.isFinished(this.cup) && this.cup.champion === this.cup.userId });
    if (!this.cup) {
      if (this.inCareer) this.scene.start('Career');
      else this.scene.start(...this.picker());
      return;
    }
    this.user = this.team(this.cup.userId);
    this.modal = null;
    // In a career the league may play first (the World Cup is played on its own).
    this.waiting = this.storage === CAREER_CUP && !this.logic.isFinished(this.cup) && careerTurn() === 'league';

    menuBackground(this, 0.62);
    this.content = this.add.container(0, 0);
    this.views = this.availableViews();
    if (this.view === 'standings') this.view = this.standingsView();
    if (!this.views.includes(this.view)) this.view = this.views[0];

    this.drawHeader();
    optionsButton(this, GAME_W - 48, tallY(48));
    // Back: closes the "new tournament?" question if it's open, otherwise goes to the menu.
    backButton(this, () => (this.modal ? this.closeModal() : goTo(this, this.home())));
    this.drawFooter();
    this.render();

    const onKey = (event) => {
      unlockAudio();
      if (this.modal) {
        this.modalKey(event.code);
        return;
      }
      const n = this.footer.length;
      if (event.code === 'ArrowLeft' || event.code === 'KeyA' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        this.focusFooter((this.focus + n - 1) % n);
      } else if (event.code === 'ArrowRight' || event.code === 'KeyD' || event.code === 'ArrowDown' || event.code === 'KeyS') {
        this.focusFooter((this.focus + 1) % n);
      } else if (event.code === 'Enter' || event.code === 'Space') {
        this.footer[this.focus].action();
      } else if (event.code === 'Tab') {
        event.preventDefault();
        this.cycleView();
      } else if (event.code === 'Escape') goTo(this, this.home());
      else if (event.code === 'KeyN' && !this.inCareer) this.openResetModal();
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
  }

  // The screen after a match that counts for a table (data.view 'standings').
  standingsView() {
    return 'groups';
  }

  // Which screens make sense right now, the most useful first.
  availableViews() {
    const c = this.cup;
    const views = [];
    if (c.stage === 'prelim') views.push('prelim');
    if (this.logic.isFinished(c)) views.push('final');
    if (c.stage === 'groups') views.push('groups');
    if (c.rounds.length) views.push('bracket');
    if (c.groupResults.length || c.rounds.some((r) => r.some((m) => m.winner)) || this.firstLegs()) views.push('results');
    if (c.groups.length && c.stage !== 'groups') views.push('groups');
    if (c.prelim?.length && c.stage !== 'prelim') views.push('prelim');
    return views;
  }

  // ---------- layout ----------

  drawHeader() {
    const c = this.cup;
    ribbon(this, CX, tallY(56), this.title(), 400, 52);
    const extras = `${levelLabel(c.difficulty)}${c.hazards ? `  ·  ${t('common.powerups')}` : ''}`;
    const status = c.eliminated && !this.logic.isFinished(c) ? t('cup.out') : this.logic.stageLabel(c);
    uiText(this, CX, tallY(116), `${status}  ·  ${this.user.short}  ·  ${extras}`, FS(19), PALETTE.yellow);
  }

  drawFooter() {
    const c = this.cup;
    const btnY = tallY(1018);
    const m = this.logic.nextUserMatch(c);
    this.resting = !m && !c.eliminated && !this.logic.isFinished(c) && !!this.logic.simulateRound;

    if (m) {
      const home = this.team(m.home);
      const away = this.team(m.away);
      const rowY = tallY(940);
      const round = c.stage === 'prelim' ? t('clubCup.prelim') : c.stage === 'knockout' && this.roundTitle(c.rounds.length - 1);
      let label = m.knockout ? t('cup.nextKnockout', { round }) : t('common.nextMatch');
      // Home-and-away ties (club cups): which leg, and the first leg's score in the second.
      if (m.leg === 1) label = t('clubCup.nextLeg1', { round });
      else if (m.leg === 2) label = t('clubCup.nextLeg2', { round, a: m.agg.home, b: m.agg.away });
      uiText(this, CX, rowY - 42 * STRETCH, label, FS(17), PALETTE.yellow);
      this.icon(CX - 268, rowY, home.id, 0.24 * GROW);
      uiText(this, CX - 218, rowY, home.short, FS(22)).setOrigin(0, 0.5);
      uiText(this, CX, rowY, t('common.vs'), FS(22), PALETTE.yellow);
      uiText(this, CX + 218, rowY, away.short, FS(22)).setOrigin(1, 0.5);
      this.icon(CX + 268, rowY, away.id, 0.24 * GROW);
    } else if (c.eliminated && !this.logic.isFinished(c)) {
      uiText(this, CX, tallY(920), t('cup.goesOn'), FS(17), PALETTE.yellow);
    } else if (this.resting) {
      uiText(this, CX, tallY(920), t('tour.resting'), FS(17), PALETTE.yellow);
    }

    // Footer buttons, left to right; arrows / joystick move the highlight.
    const items = [];
    this.viewBtn = button(this, 130, btnY, 200, BTN_H, '', () => this.cycleView(), 19);
    items.push([this.viewBtn, () => this.cycleView()]);
    if (this.waiting || (this.logic.isFinished(c) && this.inCareer)) {
      const next = button(this, 500, btnY, 420, BTN_H, t(this.waiting ? 'career.goLeague' : 'career.continue'), () => this.continueCareer(), 24);
      items.push([next, () => this.continueCareer()]);
    } else if (this.logic.isFinished(c)) {
      const again = button(this, 500, btnY, 420, BTN_H, t('cup.new'), () => this.openResetModal(), 24);
      items.push([again, () => this.openResetModal()]);
    } else {
      if (!this.inCareer) {
        const quit = button(this, 342, btnY, 200, BTN_H, t('common.quit'), () => this.openResetModal(), 19);
        items.push([quit, () => this.openResetModal()]);
      }
      const label = t(m ? 'cup.play' : this.resting ? 'tour.simRound' : 'cup.simulate');
      const main = button(this, 610, btnY, 320, BTN_H, label, () => this.mainAction(), 26);
      items.push([main, () => this.mainAction()]);
    }
    this.footer = items.map(([btn, action]) => ({ btn, action }));
    this.footer.forEach((item, i) => item.btn.zone.on('pointerover', () => this.focusFooter(i)));
    this.focusFooter(this.footer.length - 1, true);
    this.updateViewButton();
    this.hint = uiText(this, CX, GAME_H - 28, t('cup.hint'), 15).setVisible(SHOW_KEY_HINTS);
  }

  continueCareer() {
    if (this.leaving) return;
    sfx.confirm();
    goTo(this, ...(this.storage === CAREER_CUP ? careerNext() : ['Career', {}]));
  }

  focusFooter(index, silent = false) {
    if (index !== this.focus && !silent) sfx.select();
    this.focus = index;
    this.footer.forEach((item, i) => {
      item.btn.setActive(i === index);
      item.btn.container.setScale(i === index ? 1.05 : 1);
    });
  }

  // The view button shows where it takes you next.
  updateViewButton() {
    const next = this.views[(this.views.indexOf(this.view) + 1) % this.views.length];
    this.viewBtn.container.list[1].setText(this.viewLabel(this.views.length > 1 ? next : this.view));
  }

  cycleView() {
    if (this.views.length < 2) return;
    sfx.select();
    this.view = this.views[(this.views.indexOf(this.view) + 1) % this.views.length];
    this.updateViewButton();
    this.render();
  }

  render() {
    this.content.removeAll(true);
    if (this.view === 'prelim') this.renderPrelim();
    else if (this.view === 'groups') this.renderGroups();
    else if (this.view === 'bracket') this.renderBracket();
    else if (this.view === 'results') this.renderResults();
    else this.renderFinal();
  }

  mainAction() {
    if (this.leaving) return;
    const c = this.cup;
    const m = this.logic.nextUserMatch(c);
    if (!m && this.resting) {
      // The user rests this round: it's played without them.
      this.logic.simulateRound(c);
      sfx.confirm();
      goTo(this, this.scene.key, this.sceneData({ view: 'results' }));
      return;
    }
    if (!m) {
      // Knocked out: play out the rest of the cup.
      this.logic.simulateToEnd(c);
      sfx.confirm();
      goTo(this, this.scene.key, this.sceneData({ view: 'final' }));
      return;
    }
    const home = this.team(m.home);
    const away = this.team(m.away);
    const kits = matchKits(home, away);
    sfx.confirm();
    goTo(this, 'Game', {
      mode: 'league',
      match: {
        user: this.user,
        rival: m.userIsHome ? away : home,
        userKit: m.userIsHome ? kits.home : kits.away,
        rivalKit: m.userIsHome ? kits.away : kits.home,
        difficulty: c.difficulty,
        hazards: c.hazards,
        knockout: m.knockout,
        // Second leg: the first leg's goals, so a draw on aggregate goes to golden goal.
        aggregate: m.agg ? { user: m.userIsHome ? m.agg.home : m.agg.away, rival: m.userIsHome ? m.agg.away : m.agg.home } : null,
        leg: m.leg ?? 0,
        record: (userGoals, rivalGoals) => this.logic.recordUserMatch(c, userGoals, rivalGoals),
        // After a group match, the table; after a knockout one, how the round went.
        back: { scene: this.scene.key, data: this.sceneData({ view: ['groups', 'league'].includes(c.stage) ? 'standings' : 'results' }) },
      },
    });
  }

  // ---------- views ----------

  add2(obj) {
    this.content.add(obj);
    return obj;
  }

  // All groups as mini tables. Green: through; yellow: third place that may still go
  // through as one of the best thirds (with 12 groups).
  renderGroups() {
    const c = this.cup;
    const groups = c.groups;
    const cols = groups.length === 12 ? 3 : 2;
    const rows = Math.ceil(groups.length / cols);
    const gap = 12;
    const w = (GAME_W - 60 - gap * (cols - 1)) / cols;
    const h = Math.min(190 * STRETCH, (BODY_BOTTOM - BODY_TOP - gap * (rows - 1)) / rows);
    const thirdsGo = groups.length === 12;
    const big = cols === 2 && rows <= 2;
    const fontSize = big ? 20 : cols === 3 ? 13 : 16;

    groups.forEach((g, i) => {
      const x = 30 + (i % cols) * (w + gap);
      const y = BODY_TOP + Math.floor(i / cols) * (h + gap);
      const mine = g.teams.includes(c.userId);
      const bg = this.add2(this.add.graphics());
      bg.fillStyle(COLORS.ink, 0.92);
      bg.fillRoundedRect(x, y, w, h, 14);
      bg.lineStyle(mine ? 4 : 2, mine ? COLORS.yellow : COLORS.purple, 1);
      bg.strokeRoundedRect(x, y, w, h, 14);
      const headH = Math.min(30, h * 0.2);
      this.add2(this.add.text(x + 12, y + headH / 2 + 2, t('cup.group', { name: g.name }), {
        fontFamily: FONTS.title, fontSize: `${Math.round(fontSize * 0.95)}px`, color: mine ? PALETTE.yellow : PALETTE.white,
      }).setOrigin(0, 0.5));
      this.add2(this.add.text(x + w - 12, y + headH / 2 + 2, t('cup.pts'), {
        fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${Math.round(fontSize * 0.8)}px`, color: PALETTE.white,
      }).setOrigin(1, 0.5));

      const rowH = (h - headH - 6) / 4;
      this.logic.groupStandings(c, g).forEach((r, k) => {
        const ry = y + headH + 2 + rowH * k + rowH / 2;
        const nation = this.team(r.id);
        const through = k < 2 || (k === 2 && thirdsGo);
        if (through) {
          bg.fillStyle(k < 2 ? 0x3dd68c : COLORS.yellow, 0.9);
          bg.fillRect(x + 4, ry - rowH / 2 + 3, 5, rowH - 6);
        }
        const isUser = r.id === c.userId;
        const color = isUser ? PALETTE.yellow : PALETTE.white;
        this.add2(this.icon(x + (big ? 36 : 30), ry, nation.id, big ? 0.16 : 0.12));
        this.add2(this.add.text(x + (big ? 64 : 54), ry, nation.short, {
          fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${fontSize}px`, color,
        }).setOrigin(0, 0.5));
        const dg = r.dg > 0 ? `+${r.dg}` : `${r.dg}`;
        this.add2(this.add.text(x + w - 52, ry, dg, {
          fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${Math.round(fontSize * 0.8)}px`, color: '#bfb3ff',
        }).setOrigin(1, 0.5));
        this.add2(this.add.text(x + w - 12, ry, String(r.pts), {
          fontFamily: FONTS.title, fontSize: `${fontSize}px`, color,
        }).setOrigin(1, 0.5));
      });
    });
    const note = t(thirdsGo ? 'cup.noteThirds' : 'cup.note');
    this.add2(uiText(this, CX, BODY_BOTTOM + 8, note, 15, '#bfb3ff'));
  }

  // The current knockout round (or the final, once the cup is over).
  renderBracket() {
    const c = this.cup;
    const round = this.logic.currentRound(c);
    this.add2(uiText(this, CX, BODY_TOP + 8, this.roundTitle(c.rounds.length - 1), 24));
    this.matchList(round.map((m) => ({ a: m.a, b: m.b, ag: m.ag, bg: m.bg, pens: m.pens, winner: m.winner })), BODY_TOP + 44);
  }

  // The club cups' preliminary round (single ties; the winners go to the groups).
  renderPrelim() {
    const c = this.cup;
    this.add2(uiText(this, CX, BODY_TOP + 8, t('clubCup.prelim'), 24));
    this.matchList(c.prelim.map((m) => ({ a: m.a, b: m.b, ag: m.ag, bg: m.bg, pens: m.pens, winner: m.winner })), BODY_TOP + 44);
    if (!c.prelim.some((m) => m.pens)) this.add2(uiText(this, CX, BODY_BOTTOM + 8, t('clubCup.prelimNote'), 15, '#bfb3ff'));
  }

  // Home-and-away round (club cups) whose first leg is played and second isn't: its ties,
  // or null.
  firstLegs() {
    const c = this.cup;
    let ties = null;
    if (c.stage === 'prelim') ties = c.prelim;
    else if (c.stage === 'knockout') ties = c.rounds[c.rounds.length - 1];
    return ties?.length && ties[0].l1 && !ties[0].winner ? ties : null;
  }

  // Results of the last matchday (groups), the last round played (knockout) or the first
  // leg just played (home-and-away ties, shown at the ground they were played).
  renderResults() {
    const c = this.cup;
    const played = c.rounds.filter((r) => r.every((m) => m.winner));
    const legs = this.firstLegs();
    let title;
    let list;
    if (legs) {
      const round = c.stage === 'prelim' ? t('clubCup.prelim') : this.roundTitle(c.rounds.length - 1);
      title = t('clubCup.resultsLeg1', { round });
      list = legs.map((m) => ({ a: m.b, b: m.a, ag: m.l1.bg, bg: m.l1.ag }));
    } else if (played.length && c.stage !== 'groups') {
      const r = played[played.length - 1];
      const round = this.roundTitle(c.rounds.indexOf(r));
      title = r[0].legs === 2 ? t('clubCup.resultsAgg', { round }) : t('cup.resultsRound', { round });
      list = r.map((m) => ({ a: m.a, b: m.b, ag: m.ag, bg: m.bg, pens: m.pens, winner: m.winner }));
    } else {
      const md = c.groupResults[c.groupResults.length - 1];
      title = this.resultsTitle(c.groupResults.length);
      list = md.map((r) => ({ a: r.home, b: r.away, ag: r.hg, bg: r.ag, group: r.group }));
    }
    this.add2(uiText(this, CX, BODY_TOP + 8, title, 22));
    this.matchList(list, BODY_TOP + 44);
  }

  // One row per match: kits, names and score; two columns when there are many.
  matchList(list, top) {
    const c = this.cup;
    const cols = list.length > 10 ? 2 : 1;
    const perCol = Math.ceil(list.length / cols);
    const rowH = Math.min(58 * STRETCH, (BODY_BOTTOM - top) / perCol);
    const colW = (GAME_W - 60 - (cols - 1) * 12) / cols;
    const fontSize = cols === 2 ? 13 : 19;
    const g = this.add2(this.add.graphics());

    list.forEach((m, i) => {
      const col = Math.floor(i / perCol);
      const x = 30 + col * (colW + 12);
      const y = top + (i % perCol) * rowH;
      const isUser = m.a === c.userId || m.b === c.userId;
      g.fillStyle(isUser ? COLORS.yellow : COLORS.ink, isUser ? 1 : 0.88);
      g.fillRoundedRect(x, y + 2, colW, rowH - 4, 10);
      const color = isUser ? PALETTE.ink : PALETTE.white;
      const cy = y + rowH / 2;
      const mid = x + colW / 2;
      const style = (won) => ({
        fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${fontSize}px`,
        color: m.winner && !won ? (isUser ? '#6b5a00' : '#8f86b8') : color,
      });
      const na = this.team(m.a);
      const nb = this.team(m.b);
      const flagScale = cols === 2 ? 0.11 : 0.16;
      const flagX = cols === 2 ? 24 : 34;
      this.add2(this.icon(x + flagX, cy, na.id, flagScale));
      this.add2(this.add.text(mid - (cols === 2 ? 34 : 56), cy, na.short, style(m.winner === m.a)).setOrigin(1, 0.5));
      const score = m.ag === null || m.ag === undefined ? t('cup.vs') : `${m.ag} - ${m.bg}${m.pens ? '*' : ''}`;
      this.add2(this.add.text(mid, cy, score, {
        fontFamily: FONTS.title, fontSize: `${fontSize + 2}px`, color,
      }).setOrigin(0.5));
      this.add2(this.add.text(mid + (cols === 2 ? 34 : 56), cy, nb.short, style(m.winner === m.b)).setOrigin(0, 0.5));
      this.add2(this.icon(x + colW - flagX, cy, nb.id, flagScale));
    });
    if (list.some((m) => m.pens)) this.add2(uiText(this, CX, BODY_BOTTOM + 8, t('cup.pens'), 15, '#bfb3ff'));
  }

  renderFinal() {
    const c = this.cup;
    const champion = this.team(c.champion);
    const won = c.champion === c.userId;
    const burst = this.add2(this.add.image(CX, tallY(390), 'burst').setScale(3.2).setAlpha(won ? 1 : 0.35));
    this.tweens.add({ targets: burst, angle: 360, duration: 16000, repeat: -1 });
    const trophy = this.add2(this.add.image(CX, tallY(390), this.trophyKey()));
    trophy.setScale(285 / trophy.height);
    this.add2(this.icon(CX + 120, 455, champion.id, 0.42).setAngle(8));

    if (won) {
      this.add2(titleText(this, CX, tallY(630), t('common.champion'), 100));
      this.add2(ribbon(this, CX, tallY(725), this.user.short, 380, 56));
      this.add2(uiText(this, CX, tallY(805), this.wonText(), 26, PALETTE.yellow));
      sfx.win();
      this.time.addEvent({ delay: 700, repeat: 4, callback: () => this.confetti() });
    } else {
      this.add2(titleText(this, CX, tallY(630), t('common.championOf', { team: champion.short }), champion.short.length > 9 ? 52 : 64));
      this.add2(ribbon(this, CX, tallY(725), `${this.user.short}: ${this.userFinish()}`, 520, 56));
      this.add2(uiText(this, CX, tallY(805), t('common.nextTime'), 24, PALETTE.yellow));
    }
  }

  // How far the user got: "SUBCAMPEÓN", "SEMIFINAL", "FASE DE GRUPOS"...
  userFinish() {
    const c = this.cup;
    let last = null;
    for (const r of c.rounds) if (r.some((m) => m.a === c.userId || m.b === c.userId)) last = r;
    if (!last) return t(c.prelimLosers?.includes(c.userId) ? 'clubCup.prelim' : 'cup.groupStage');
    if (last.length === 1) return t('cup.runnerUp');
    return this.roundTitle(c.rounds.indexOf(last));
  }

  confetti() {
    const colors = [COLORS.pink, COLORS.yellow, COLORS.cyan, COLORS.purple, 0xffffff];
    for (let i = 0; i < 40; i++) {
      const piece = this.add.rectangle(Phaser.Math.Between(0, GAME_W), -20, 9, 15, Phaser.Utils.Array.GetRandom(colors))
        .setStrokeStyle(2, COLORS.ink);
      this.tweens.add({
        targets: piece, y: GAME_H + 20, x: piece.x + Phaser.Math.Between(-120, 120),
        angle: Phaser.Math.Between(-720, 720), duration: Phaser.Math.Between(1800, 3000),
        onComplete: () => piece.destroy(),
      });
    }
  }

  // ---------- abandon / new cup ----------

  // Same confirmation as the league: "NO" preselected so a stray Enter can't wipe it.
  openResetModal() {
    if (this.modal || this.leaving) return;
    sfx.select();
    const finished = this.logic.isFinished(this.cup);
    const title = t(finished ? 'cup.newTitle' : 'cup.quitTitle');
    const detail = finished ? t('cup.newDetail') : t('cup.quitDetail', { team: this.user.short });
    const dim = this.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.75).setOrigin(0).setInteractive();
    const panel = this.add.graphics();
    panel.fillStyle(COLORS.ink, 1);
    panel.fillRoundedRect(CX - 316, 400, 632, 330, 26);
    panel.fillStyle(COLORS.purpleDark, 1);
    panel.fillRoundedRect(CX - 310, 394, 620, 330, 24);
    panel.lineStyle(5, COLORS.ink, 1);
    panel.strokeRoundedRect(CX - 310, 394, 620, 330, 24);
    const heading = titleText(this, CX, 470, title, 40);
    const text = uiText(this, CX, 555, detail, 19).setLineSpacing(6);
    const no = button(this, CX - 150, 655, 260, 64, t('common.no'), () => this.closeModal(), 22);
    const yes = button(this, CX + 150, 655, 260, 64, t(finished ? 'common.yesNew' : 'common.yesQuit'), () => this.confirmReset(), 22);
    this.modal = { sel: 0, buttons: [no, yes], parts: [dim, panel, heading, text, no.container, no.zone, yes.container, yes.zone] };
    for (const part of this.modal.parts) part.setDepth(100);
    this.selectModal(0);
  }

  selectModal(sel) {
    this.modal.sel = sel;
    this.modal.buttons.forEach((b, i) => b.setActive(i === sel));
  }

  modalKey(code) {
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code)) {
      sfx.select();
      this.selectModal(1 - this.modal.sel);
    } else if (code === 'Enter' || code === 'Space') {
      if (this.modal.sel === 1) this.confirmReset();
      else this.closeModal();
    } else if (code === 'Escape' || code === 'KeyN') {
      this.closeModal();
    }
  }

  closeModal() {
    if (!this.modal) return;
    sfx.back();
    for (const part of this.modal.parts) part.destroy();
    this.modal = null;
  }

  confirmReset() {
    this.clearData();
    sfx.confirm();
    goTo(this, ...this.picker());
  }
}

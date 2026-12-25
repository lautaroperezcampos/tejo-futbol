import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, PALETTE, FONTS, LEAGUE, LEAGUE_B } from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import { titleText, uiText, ribbon, button, goTo, wipeIn, playMenuMusic, optionsButton, levelLabel, menuBackground, backButton, SHOW_KEY_HINTS } from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { TEAM_BY_ID, matchKits } from '../league/teams.js';
import {
  loadLeague, saveLeague, clearLeague, standings, nextUserMatch, isFinished, totalRounds, recordUserMatch, simulateToEnd,
  currentPlayoffRound, isClassicRound, userZone, isB, LEAGUE_KEYS, simulateUserMatch, playoffRoundKey, isClassicMatch,
  isWorld, purposeFor, worldPhases, currentPhase, worldSystem, worldRules, phaseStandings, annualStandings, mainStandings,
} from '../league/league.js';
import { NATION_BY_ID } from '../cup/nations.js';
import { WORLD_LEAGUE_BY_ID } from '../league/worldTeams.js';
import { flagTexture } from '../cup/flags.js';
import { roundName } from '../cup/cup.js';
import { drawBracket, drawTie, drawMatchList } from '../bracketView.js';
import { loadCareer, saveCareer, careerNews, careerTurn, careerNext } from '../career/career.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { tallY, STRETCH, GROW } from '../mobile.js';

const CX = GAME_W / 2;
// Every y goes through tallY: on a phone the screen fills from top to bottom (src/mobile.js).
const ROW_MAX = 40 * STRETCH; // table row height (less for the B's 18 teams)
const TABLE_TOP = tallY(190);
const BODY_BOTTOM = tallY(880);
const FS = (size) => Math.round(size * GROW); // text sizes, a bit bigger on a phone
const BTN_H = 66 * GROW;
// Column centres for the numeric stats (played, won, drawn, lost, goals for, against,
// difference, points); their headers are league.cols in src/lang/.
const COLS = [420, 465, 510, 555, 605, 655, 705, 765];
const VIEW_LABEL = {
  zoneA: 'league.zoneA', zoneB: 'league.zoneB', bracket: 'league.bracket', results: 'common.results', final: 'common.championBtn',
};

// League hub: the two zone tables, last round's results, the playoffs, next match and
// the final screen. The same screen runs the Primera, the B Nacional and the other
// countries' leagues, a single table (league.format; data.storage says which saved league
// it is).
export default class LeagueScene extends Phaser.Scene {
  constructor() {
    super('League');
  }

  init(data) {
    this.storage = data.storage ?? LEAGUE_KEYS.primera;
    // The career mode's league (src/career/career.js) is played here too.
    this.career = this.storage === LEAGUE_KEYS.career;
    this.view = data.view ?? null; // null: the most useful one right now
    this.revealBracket = !!data.reveal; // the ties pop in one by one
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    this.league = loadLeague(this.storage);
    playMenuMusic(this, { champion: !!this.league && userWonLeague(this.league) });
    if (!this.league) {
      if (this.career) this.scene.start('Career');
      else this.scene.start('TeamSelect', purposeFor(this.storage));
      return;
    }
    this.b = isB(this.league);
    this.world = isWorld(this.league);
    this.user = TEAM_BY_ID[this.league.userId];
    this.modal = null;
    // In a career the cup may play first (or the season may be over).
    this.waiting = this.career && !isFinished(this.league) && careerTurn() !== 'league';

    menuBackground(this, 0.62);
    this.content = this.add.container(0, 0);

    this.views = this.availableViews();
    if (this.view === 'standings') this.view = this.standingsView();
    if (isFinished(this.league) && this.view === 'results') this.view = 'final';
    // Coming back from a playoff match, the bracket shows how it went.
    if (this.league.stage === 'playoffs' && this.view === 'results') this.view = 'bracket';
    if (!this.views.includes(this.view)) this.view = this.views[0];

    this.drawHeader();
    optionsButton(this, GAME_W - 48, tallY(48));
    // Back: closes the "new tournament?" question if it's open, otherwise goes to the menu
    // (or to the career hub).
    backButton(this, () => (this.modal ? this.closeModal() : goTo(this, this.home())));
    this.drawFooter();
    this.render();
    if (this.career && !this.waiting) this.maybeShowNews();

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
        this.toggleView();
      } else if (event.code === 'Escape') goTo(this, this.home());
      else if (event.code === 'KeyN' && !this.career) this.openResetModal();
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
  }

  home() {
    return this.career ? 'Career' : 'Menu';
  }

  // ---------- the club's newspaper (career mode) ----------

  // Between matchdays the club's newspaper has a headline: shown once per matchday.
  maybeShowNews() {
    const career = loadCareer();
    const l = this.league;
    if (!career || isFinished(l)) return;
    const key = `${career.season}-${l.round}-${l.rounds.length}`;
    if (career.newsSeen === key) return;
    career.newsSeen = key;
    saveCareer(career);
    const news = careerNews(career, l);
    const text = (pair) => {
      const [k, params] = pair;
      // The objective comes as a key of its own.
      const p = { ...params };
      if (p.objective) p.objective = t(p.objective).toLowerCase();
      return t(k, p);
    };

    const top = 330;
    const h = news.sub ? 380 : 330;
    const dim = this.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.7).setOrigin(0).setInteractive();
    dim.on('pointerdown', () => this.closeModal());
    // A newspaper page: off-white paper, a masthead and the headline.
    const paper = this.add.graphics();
    paper.fillStyle(COLORS.ink, 1);
    paper.fillRoundedRect(CX - 306, top + 8, 612, h, 18);
    paper.fillStyle(0xf3ead4, 1);
    paper.fillRoundedRect(CX - 300, top, 600, h, 16);
    paper.lineStyle(5, COLORS.ink, 1);
    paper.strokeRoundedRect(CX - 300, top, 600, h, 16);
    paper.lineStyle(3, COLORS.ink, 1);
    paper.lineBetween(CX - 260, top + 82, CX + 260, top + 82);
    paper.lineBetween(CX - 260, top + 88, CX + 260, top + 88);
    const masthead = uiText(this, CX, top + 50, t('news.masthead', { club: this.user.short }), 22, PALETTE.ink).setStroke(PALETTE.ink, 0);
    const title = titleText(this, CX, top + 140, text(news.title), 40, PALETTE.yellow);
    if (title.width > 540) title.setScale(540 / title.width);
    const body = uiText(this, CX, top + 205, text(news.text), 20, PALETTE.ink).setStroke(PALETTE.ink, 0).setWordWrapWidth(520).setAlign('center');
    const parts = [dim, paper, masthead, title, body];
    if (news.sub) {
      parts.push(uiText(this, CX, top + 262, text(news.sub), 18, '#6a2c91').setStroke(PALETTE.ink, 0).setWordWrapWidth(520).setAlign('center'));
    }
    const ok = button(this, CX, top + h - 50, 240, 62, t('news.ok'), () => this.closeModal(), 24);
    ok.setPrimary(true);
    parts.push(ok.container, ok.zone);
    for (const part of parts) part.setDepth(100);
    this.modal = { news: true, sel: 0, buttons: [ok], parts };
  }

  // Where the match about to be played comes back to: the table, or the ties in a knockout.
  viewAfterMatch() {
    return this.league.stage === 'zones' ? 'standings' : 'results';
  }

  // The table the last match counted for: the user's zone or, in another country's league,
  // the tournament (or group) just played, even if it was its last matchday.
  standingsView() {
    const l = this.league;
    if (isFinished(l)) return 'final';
    if (!this.world) return `zone${userZone(l)}`;
    const phases = worldPhases(l);
    const index = Math.max(0, phases.findLastIndex((p) => p.from < l.round));
    const { groups } = phases[index];
    if (!groups) return `wt${index}`;
    return `wg${Object.keys(groups).find((g) => groups[g].includes(l.userId)) ?? 'A'}`;
  }

  // Which screens make sense right now, the most useful first.
  availableViews() {
    const l = this.league;
    if (this.world) {
      // The tournament being played first, then the earlier ones; the year's table in
      // Uruguay; the final ties and the results.
      const phases = worldPhases(l);
      const current = phases.indexOf(currentPhase(l));
      const order = [current, ...phases.map((p, i) => i).filter((i) => i !== current && phases[i].from <= l.round).reverse()];
      const views = [];
      if (l.rounds.length) views.push('bracket');
      for (const i of order) views.push(...(phases[i].groups ? ['wgA', 'wgB'] : [`wt${i}`]));
      if (['uruguay', 'ac'].includes(worldSystem(l)) && phases[1].from < l.round) views.push('annual');
      if (l.results.length) views.push('results');
      return l.stage === 'done' ? ['final', ...views] : views;
    }
    const mine = `zone${userZone(l)}`;
    const other = mine === 'zoneA' ? 'zoneB' : 'zoneA';
    if (this.awaitingBracket()) return [mine, other, 'results'];
    if (l.stage === 'zones') return l.results.length ? [mine, other, 'results'] : [mine, other];
    const views = ['bracket', 'results', mine, other];
    return l.stage === 'done' ? ['final', ...views] : views;
  }

  // The zones just ended: the user sees where they finished, and the main button reveals
  // the bracket.
  awaitingBracket() {
    return this.league.stage === 'playoffs' && !this.league.bracketSeen;
  }

  // ---------- layout ----------

  drawHeader() {
    const round = Math.min(this.league.round + 1, totalRounds(this.league));
    if (this.world) {
      // Another country's league: its name with the flag.
      const nation = NATION_BY_ID[WORLD_LEAGUE_BY_ID[this.league.country].nation];
      const title = t('league.worldTitle', { country: nation.short });
      const w = Math.max(380, title.length * 22 + 110);
      ribbon(this, CX + 26, tallY(58), title, w, 54);
      this.add.image(CX + 26 - w / 2 - 30, tallY(58), flagTexture(this, nation.id)).setScale(0.36).setDepth(1);
    } else ribbon(this, CX, tallY(58), t(this.b ? 'leagueB.title' : 'league.title'), 380, 54);
    const level = levelLabel(this.league.difficulty ?? 'medium')
      + (this.league.hazards ? `  ·  ${t('common.powerups')}` : '');
    let subtitle;
    if (isFinished(this.league)) subtitle = t('league.over', { level });
    else if (this.awaitingBracket()) subtitle = t('league.zonesOver', { team: this.user.short, level });
    else if (this.league.stage === 'playoffs') {
      subtitle = t('league.stage', { stage: this.playoffName(this.league.rounds.length - 1), team: this.user.short, level });
    } else if (this.world) {
      const phase = currentPhase(this.league);
      const n = Math.min(this.league.round - phase.from + 1, phase.to - phase.from);
      subtitle = t('league.round', { round: n, total: phase.to - phase.from, team: this.user.short, level });
      if (phase.key !== 'regular') subtitle = `${t(`world.phase.${phase.key}`)}  ·  ${subtitle}`;
    } else subtitle = t('league.round', { round, total: totalRounds(this.league), team: this.user.short, level });
    uiText(this, CX, tallY(120), subtitle, FS(20), PALETTE.yellow);
  }

  // Name of a playoff round: the bracket rounds in Primera, the B's own ones.
  playoffName(index) {
    const key = playoffRoundKey(this.league, index);
    return key ? t(key) : roundName(this.league.rounds[index].length * 2);
  }

  // Where the user ended the zones: Primera playoffs, or the B's final or reducido.
  awaitingText(pos) {
    const l = this.league;
    if (l.eliminated) return t('league.notQualified', { pos });
    if (!this.b) return t('league.qualified', { pos });
    const final = l.rounds[0][0];
    return t(final.a === l.userId || final.b === l.userId ? 'leagueB.toFinal' : 'leagueB.toReducido', { pos });
  }

  drawFooter() {
    const l = this.league;
    const btnY = tallY(1018);
    const awaiting = !this.waiting && this.awaitingBracket();
    const m = awaiting ? null : nextUserMatch(l);

    if (awaiting) {
      const { pos } = standings(l, userZone(l)).find((r) => r.id === l.userId);
      const text = titleText(this, CX, tallY(925), this.awaitingText(pos), FS(26), PALETTE.yellow);
      if (text.width > GAME_W - 40) text.setScale((GAME_W - 40) / text.width);
    } else if (m) {
      const home = TEAM_BY_ID[m.home];
      const away = TEAM_BY_ID[m.away];
      const kits = matchKits(home, away);
      const rowY = tallY(940);
      let label = t('common.nextMatch');
      if (m.knockout) {
        // In the B the user may be playing the final for the first promotion.
        const final = this.b && currentPlayoffRound(l).some((x) => x.kind === 'final' && (x.a === l.userId || x.b === l.userId));
        label = t('league.nextKnockout', { round: final ? t('leagueB.finalTitle') : this.playoffName(l.rounds.length - 1) });
      }
      else if (isClassicRound(l)) label = t('league.nextClassic');
      uiText(this, CX, rowY - 42 * STRETCH, label, FS(18), PALETTE.yellow);
      this.add.image(CX - 250, rowY, kitTexture(this, kits.home, '10')).setScale(0.38 * GROW);
      uiText(this, CX - 215, rowY, home.short, FS(22)).setOrigin(0, 0.5);
      uiText(this, CX, rowY, t('common.vs'), FS(22), PALETTE.yellow);
      uiText(this, CX + 215, rowY, away.short, FS(22)).setOrigin(1, 0.5);
      this.add.image(CX + 250, rowY, kitTexture(this, kits.away, '9')).setScale(0.38 * GROW);
    } else if (!isFinished(l)) {
      uiText(this, CX, tallY(920), t(l.userDone ? 'leagueB.promotedGoesOn' : 'league.goesOn'), FS(17), PALETTE.yellow);
    }

    // Footer buttons, left to right. Arrows / joystick move the yellow highlight and
    // Enter / A presses it; the main button starts highlighted.
    const footer = [];
    if (isFinished(l) || this.waiting) {
      const label = this.waiting ? 'career.goCup' : this.career ? 'career.continue' : 'league.new';
      this.viewBtn = button(this, CX - 220, btnY, 230, BTN_H, '', () => this.toggleView(), 20);
      footer.push([this.viewBtn, () => this.toggleView()]);
      this.mainBtn = button(this, CX + 110, btnY, 360, BTN_H, t(label), () => this.mainAction(), 26);
      footer.push([this.mainBtn, () => this.mainAction()]);
    } else if (this.b || this.world) {
      // Long seasons: the user can also let the computer play their match. A career's
      // league isn't abandoned from here (that's the career hub's button).
      this.viewBtn = button(this, this.career ? 200 : 105, btnY, 175, BTN_H, '', () => this.toggleView(), 17);
      footer.push([this.viewBtn, () => this.toggleView()]);
      if (!this.career) {
        const quit = button(this, 290, btnY, 175, BTN_H, t('common.quit'), () => this.openResetModal(), 17);
        footer.push([quit, () => this.openResetModal()]);
      }
      if (m) {
        const sim = button(this, 470, btnY, 165, BTN_H, t('league.simMatch'), () => this.simulateMine(), 17);
        footer.push([sim, () => this.simulateMine()]);
      }
      let label = t('cup.simulate');
      if (awaiting) label = t('league.seeBracket');
      else if (m) {
        // The other countries' leagues count the matchdays of each tournament.
        const n = this.world ? l.round - currentPhase(l).from + 1 : l.round + 1;
        label = m.knockout ? t('cup.play') : t('league.play', { n });
      }
      this.mainBtn = button(this, m ? 680 : 600, btnY, m ? 230 : 330, BTN_H, label, () => this.mainAction(), m ? 20 : 24);
      footer.push([this.mainBtn, () => this.mainAction()]);
    } else {
      this.viewBtn = button(this, this.career ? 240 : 130, btnY, 200, BTN_H, '', () => this.toggleView(), 19);
      footer.push([this.viewBtn, () => this.toggleView()]);
      if (!this.career) {
        const quit = button(this, 342, btnY, 200, BTN_H, t('common.quit'), () => this.openResetModal(), 19);
        footer.push([quit, () => this.openResetModal()]);
      }
      let label = t('cup.simulate');
      if (awaiting) label = t('league.seeBracket');
      else if (m) label = m.knockout ? t('cup.play') : t('league.play', { n: l.round + 1 });
      this.mainBtn = button(this, 610, btnY, 320, BTN_H, label, () => this.mainAction(), 24);
      footer.push([this.mainBtn, () => this.mainAction()]);
    }
    this.footer = footer.map(([btn, action]) => ({ btn, action }));
    this.footer.forEach((item, i) => item.btn.zone.on('pointerover', () => this.focusFooter(i)));
    this.focusFooter(this.footer.length - 1, true);
    this.updateViewButton();

    this.hint = uiText(this, CX, GAME_H - 28, t('league.hint'), 15).setVisible(SHOW_KEY_HINTS);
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
    // A single-table league has no zones: its table is just "the table".
    this.viewBtn.container.list[1].setText(this.viewLabel(next));
  }

  viewLabel(view) {
    if (view.startsWith('wt')) {
      const { key } = worldPhases(this.league)[Number(view.slice(2))];
      return t(key === 'regular' ? 'league.tableBtn' : `world.phase.${key}`);
    }
    if (view.startsWith('wg')) return t('world.groupBtn', { g: view.slice(2) });
    if (view === 'annual') return t('world.annualBtn');
    if (view === 'bracket' && this.world) return t('world.playoffsBtn');
    return t(VIEW_LABEL[view]);
  }

  render() {
    this.content.removeAll(true);
    if (this.view === 'zoneA') this.renderTable('A');
    else if (this.view === 'zoneB') this.renderTable('B');
    else if (this.view.startsWith('wt') || this.view.startsWith('wg') || this.view === 'annual') this.renderWorldTable(this.view);
    else if (this.view === 'bracket') this.renderBracket();
    else if (this.view === 'results') this.renderResults();
    else this.renderFinal();
  }

  toggleView() {
    sfx.select();
    this.view = this.views[(this.views.indexOf(this.view) + 1) % this.views.length];
    this.updateViewButton();
    this.render();
  }

  simulateMine() {
    if (this.leaving) return;
    const view = this.viewAfterMatch();
    simulateUserMatch(this.league);
    sfx.confirm();
    goTo(this, 'League', { view, storage: this.storage });
  }

  mainAction() {
    // In a career the season goes on with whatever plays next.
    if (this.career && (this.waiting || isFinished(this.league))) {
      if (this.leaving) return;
      sfx.confirm();
      goTo(this, ...careerNext());
      return;
    }
    if (isFinished(this.league)) {
      this.openResetModal();
      return;
    }
    if (this.leaving) return;
    if (this.awaitingBracket()) {
      this.league.bracketSeen = true;
      saveLeague(this.league);
      sfx.confirm();
      goTo(this, 'League', { view: 'bracket', reveal: true, storage: this.storage });
      return;
    }
    const m = nextUserMatch(this.league);
    if (!m) {
      // Out of the tournament (or promoted already): play out the rest of it.
      simulateToEnd(this.league);
      sfx.confirm();
      goTo(this, 'League', { view: 'final', storage: this.storage });
      return;
    }
    const home = TEAM_BY_ID[m.home];
    const away = TEAM_BY_ID[m.away];
    const kits = matchKits(home, away);
    const rival = m.userIsHome ? away : home;
    sfx.confirm();
    goTo(this, 'Game', {
      mode: 'league',
      match: {
        user: this.user,
        rival,
        userKit: m.userIsHome ? kits.home : kits.away,
        rivalKit: m.userIsHome ? kits.away : kits.home,
        difficulty: this.league.difficulty,
        hazards: this.league.hazards,
        knockout: m.knockout,
        classic: isClassicMatch(m.home, m.away),
        record: (userGoals, rivalGoals) => recordUserMatch(this.league, userGoals, rivalGoals),
        back: { scene: 'League', data: { view: this.viewAfterMatch(), storage: this.storage } },
      },
    });
  }

  // ---------- abandon / new league ----------

  // Starting over throws the current league away, so it asks first. "NO" is selected by
  // default so a stray Enter can't wipe the league.
  openResetModal() {
    if (this.modal || this.leaving) return;
    sfx.select();
    const finished = isFinished(this.league);
    const title = t(finished ? 'league.newTitle' : 'league.quitTitle');
    const detail = finished
      ? t('league.newDetail')
      : t('league.quitDetail', { team: this.user.short, round: Math.min(this.league.round + 1, totalRounds(this.league)), total: totalRounds(this.league) });

    // The dim layer swallows clicks so nothing behind the dialog reacts.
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
    const no = button(this, CX - 150, 655, 260, 64, t(finished ? 'common.no' : 'common.noKeep'), () => this.closeModal(), 22);
    const yes = button(this, CX + 150, 655, 260, 64, t(finished ? 'common.yesNew' : 'common.yesQuit'), () => this.confirmReset(), 22);

    this.modal = {
      sel: 0,
      buttons: [no, yes],
      parts: [dim, panel, heading, text, no.container, no.zone, yes.container, yes.zone],
    };
    for (const part of this.modal.parts) part.setDepth(100);
    this.selectModal(0);
  }

  selectModal(sel) {
    this.modal.sel = sel;
    this.modal.buttons.forEach((b, i) => b.setActive(i === sel));
  }

  modalKey(code) {
    if (this.modal.news) {
      if (code === 'Enter' || code === 'Space' || code === 'Escape') this.closeModal();
      return;
    }
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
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
    clearLeague(this.storage);
    sfx.confirm();
    goTo(this, 'TeamSelect', purposeFor(this.storage));
  }

  // ---------- views ----------

  // One zone's table. Marks on the left: in Primera green for the playoffs; in the B gold
  // for the final, green for the reducido and red for the relegation places.
  // opts (the other countries' leagues): title, rows, legend, mark(i, count), cut (where the
  // white line goes, or null) and prev (whether to show the ▲ ▼).
  renderTable(zone, opts = {}) {
    const add = (obj) => this.content.add(obj);
    add(uiText(this, CX, TABLE_TOP - 34 * STRETCH, opts.title ?? t(`league.zone${zone}`), FS(24)));
    const g = this.add.graphics();
    add(g);
    const x0 = 30;
    const w = GAME_W - 60;
    const rows = opts.rows ?? standings(this.league, zone);
    const prev = opts.prev === false ? null : this.league.prevPositions;
    const cut = 'cut' in opts ? opts.cut : this.b ? LEAGUE_B.reducidoTo : LEAGUE.qualifiers;
    // A second line under the table (the continental cups' places) takes a bit of room.
    const ROW_H = Math.min(ROW_MAX, Math.floor((BODY_BOTTOM - (opts.legend2 ? 62 : 40) * GROW - TABLE_TOP) / (rows.length + 1)));

    g.fillStyle(COLORS.ink, 0.92);
    g.fillRoundedRect(x0 - 6, TABLE_TOP - 6, w + 12, ROW_H * (rows.length + 1) + 16, 18);
    g.fillStyle(COLORS.purple, 1);
    g.fillRoundedRect(x0, TABLE_TOP, w, ROW_H, { tl: 12, tr: 12, bl: 0, br: 0 });

    const head = { fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${FS(15)}px`, color: PALETTE.white };
    add(this.add.text(x0 + 24, TABLE_TOP + ROW_H / 2, '#', head).setOrigin(0.5));
    add(this.add.text(x0 + 95, TABLE_TOP + ROW_H / 2, t('league.team'), head).setOrigin(0, 0.5));
    t('league.cols').split(',').forEach((label, k) => add(this.add.text(COLS[k], TABLE_TOP + ROW_H / 2, label, head).setOrigin(0.5)));

    rows.forEach((r, i) => {
      const y = TABLE_TOP + ROW_H * (i + 1);
      const cy = y + ROW_H / 2;
      const isUser = r.id === this.league.userId;
      const team = TEAM_BY_ID[r.id];

      if (isUser) g.fillStyle(COLORS.yellow, 1);
      else g.fillStyle(i % 2 ? 0x2a1a5c : 0x24164f, 1);
      g.fillRect(x0, y, w, ROW_H);
      const mark = opts.mark ? opts.mark(i, rows.length) : this.rowMark(i, rows.length);
      if (mark) {
        g.fillStyle(mark, 1);
        g.fillRect(x0, y, 6, ROW_H);
      }
      // The continental cups, on the right edge.
      const cupMark = opts.cupMark?.(i);
      if (cupMark) {
        g.fillStyle(cupMark, 1);
        g.fillRect(x0 + w - 6, y, 6, ROW_H);
      }
      if (i === cut) {
        g.fillStyle(0xffffff, 0.6);
        g.fillRect(x0, y - 1, w, 2);
      }

      const color = isUser ? PALETTE.ink : PALETTE.white;
      const cell = { fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${FS(17)}px`, color };
      add(this.add.text(x0 + 24, cy, String(r.pos), cell).setOrigin(0.5));

      if (prev && prev[r.id] && prev[r.id] !== r.pos) {
        const up = r.pos < prev[r.id];
        add(this.add.text(x0 + 50, cy, up ? '▲' : '▼', { ...cell, fontSize: '12px', color: up ? '#3dd68c' : '#ff4757' }).setOrigin(0.5));
      }
      add(this.add.image(x0 + 78, cy, kitTexture(this, team.home, '')).setScale(0.24));
      add(this.add.text(x0 + 95, cy, team.short, cell).setOrigin(0, 0.5));
      const stats = [r.pj, r.pg, r.pe, r.pp, r.gf, r.gc, r.dg > 0 ? `+${r.dg}` : r.dg, r.pts];
      COLS.forEach((cx, k) => {
        const style = k === COLS.length - 1 ? { ...cell, fontFamily: FONTS.title, fontSize: '18px' } : cell;
        add(this.add.text(cx, cy, String(stats[k]), style).setOrigin(0.5));
      });
    });
    add(uiText(this, CX, TABLE_TOP + ROW_H * (rows.length + 1) + 26 * GROW, opts.legend ?? t(this.b ? 'leagueB.legend' : 'league.legend'), FS(15), '#bfb3ff'));
    if (opts.legend2) add(uiText(this, CX, TABLE_TOP + ROW_H * (rows.length + 1) + 50 * GROW, opts.legend2, FS(15), PALETTE.cyan));
  }

  // The places for the continental cups (WORLD_RULES spots): cyan for the big one, pink for
  // the other, shown on the table that decides them (the year's).
  cupSpots() {
    const spots = Object.entries(worldRules(this.league).spots ?? {});
    if (spots.length < 2) return {};
    const [[a, n], [b, m]] = spots;
    return {
      cupMark: (i) => (i < n ? COLORS.cyan : i < n + m ? COLORS.pink : null),
      legend2: t('world.legend.cups', { a: t(`clubCup.${a}`), n, b: t(`clubCup.${b}`), from: n + 1, to: n + m }),
    };
  }

  // A table of another country's league: a tournament (wt + its index), one of Colombia's
  // groups (wgA / wgB) or Uruguay's year table (annual), with that system's marks.
  renderWorldTable(view) {
    const l = this.league;
    const phases = worldPhases(l);
    const system = worldSystem(l);
    const gold = (i) => (i === 0 ? COLORS.yellow : null);
    if (view === 'annual') {
      const uru = system === 'uruguay';
      this.renderTable('A', {
        title: t('world.annual'), rows: annualStandings(l), legend: t(uru ? 'world.legend.annual' : 'world.legend.annualCups'),
        cut: uru ? 1 : null, prev: false, mark: (i) => (uru && i === 0 ? 0x3dd68c : null), ...this.cupSpots(),
      });
      return;
    }
    if (view.startsWith('wg')) {
      const index = phases.findIndex((p) => p.groups);
      const g = view.slice(2);
      this.renderTable('A', {
        title: t('world.group', { g }), rows: phaseStandings(l, index, phases[index].groups[g]),
        legend: t('world.legend.colGroups'), cut: 1, mark: gold, prev: currentPhase(l) === phases[index],
      });
      return;
    }
    const index = Number(view.slice(2));
    const phase = phases[index];
    const opts = {
      title: t(phase.key === 'regular' ? 'league.table' : `world.phase.${phase.key}`),
      rows: phaseStandings(l, index), cut: null, mark: gold, prev: currentPhase(l) === phase,
      legend: t('league.worldLegend'),
    };
    const rules = worldRules(l);
    if (system === 'double') {
      const n = rules.relegated;
      opts.mark = (i, count) => {
        if (i === 0) return COLORS.yellow;
        if (i >= count - n) return 0xff4757;
        if (rules.playoff && i === count - n - 1) return 0xff9f1a;
        return null;
      };
      opts.legend = rules.playoff
        ? t('world.legend.doublePlayoff', { n, pos: opts.rows.length - n })
        : t('world.legend.double', { n });
    } else if (system === 'ac') opts.legend = t('world.legend.ac');
    else if (system === 'uruguay') opts.legend = t('world.legend.uru');
    else if (system === 'colombia') {
      opts.cut = rules.qualifiers;
      opts.mark = (i) => (i < rules.qualifiers ? 0x3dd68c : null);
      opts.legend = t('world.legend.colRegular');
    }
    // The table that decides the continental cups (Uruguay and Paraguay: the year's one).
    if (system === 'double' || (system === 'colombia' && index === 0)) Object.assign(opts, this.cupSpots());
    this.renderTable('A', opts);
  }

  // The final ties of another country's league, one under the other.
  renderWorldPlayoffs() {
    const l = this.league;
    const add = (obj) => this.content.add(obj);
    l.rounds.forEach((round, i) => {
      const y = TABLE_TOP + i * 170;
      add(uiText(this, CX, y - 22, this.playoffName(i), 24, PALETTE.yellow));
      this.drawTie(CX - 180, y + 62, 360, round[0], false, i);
    });
    if (l.annualLeader && l.rounds.length === 1 && l.stage === 'playoffs') {
      add(uiText(this, CX, TABLE_TOP + 200, t('world.annualLeader', { team: TEAM_BY_ID[l.annualLeader].short }), 19, '#bfb3ff'));
    }
  }

  rowMark(i, count) {
    if (this.world) return i === 0 ? COLORS.yellow : null;
    if (!this.b) return i < LEAGUE.qualifiers ? 0x3dd68c : null;
    if (i === 0) return COLORS.yellow;
    if (i < LEAGUE_B.reducidoTo) return 0x3dd68c;
    if (i >= count - LEAGUE_B.relegated) return 0xff4757;
    return null;
  }

  // B Nacional: the final for the first promotion on top, the reducido's current (or last)
  // round below.
  renderPlayoffsB() {
    const l = this.league;
    const add = (obj) => this.content.add(obj);
    add(uiText(this, CX, TABLE_TOP - 22, t('leagueB.finalTitle'), 22, PALETTE.yellow));
    const finalW = 360;
    this.drawTie(CX - finalW / 2, TABLE_TOP + 62, finalW, l.rounds[0][0], false, 0);
    const index = l.rounds.length - 1;
    const reducido = l.rounds[index].filter((m) => m.kind === 'reducido');
    add(uiText(this, CX, TABLE_TOP + 150, `${t('leagueB.reducidoTitle')}  ·  ${this.playoffName(index)}`, 22, PALETTE.yellow));
    this.matchList(reducido, TABLE_TOP + 180);
  }

  // The whole bracket: four ties on each side, closing in on the final in the middle.
  renderBracket() {
    if (this.world) {
      this.renderWorldPlayoffs();
      return;
    }
    if (this.b) {
      this.renderPlayoffsB();
      return;
    }
    drawBracket(this, (obj) => this.content.add(obj), this.league.rounds, this.league.userId, this.revealBracket);
    this.revealBracket = false;
  }

  drawTie(x, y, w, m, compact, delay) {
    drawTie(this, (obj) => this.content.add(obj), x, y, w, m, this.league.userId, { compact, delay: this.revealBracket ? delay : null });
  }

  renderResults() {
    const l = this.league;
    const played = l.rounds.filter((r) => r.every((m) => m.winner));
    let title;
    let list;
    if (played.length) {
      list = played[played.length - 1];
      title = t('cup.resultsRound', { round: this.playoffName(played.length - 1) });
    } else {
      list = l.results[l.results.length - 1].map((r) => ({ a: r.home, b: r.away, ag: r.hg, bg: r.ag }));
      title = t('league.roundResults', { n: l.results.length });
    }
    this.content.add(uiText(this, CX, TABLE_TOP - 15, title, 24));
    this.matchList(list, TABLE_TOP + 30);
  }

  matchList(list, top) {
    drawMatchList(this, (obj) => this.content.add(obj), list, this.league.userId, top, BODY_BOTTOM);
  }

  renderFinal() {
    const add = (obj) => this.content.add(obj);
    const l = this.league;
    const champion = TEAM_BY_ID[l.champion];
    // In the B, both promotions count as winning.
    const won = userWonLeague(l);

    const burst = this.add.image(CX, 400, 'burst').setScale(3.2).setAlpha(won ? 1 : 0.35);
    add(burst);
    this.tweens.add({ targets: burst, angle: 360, duration: 16000, repeat: -1 });
    add(this.add.image(CX, 400, 'trophy').setScale(0.95));
    add(this.add.image(CX + 105, 450, kitTexture(this, champion.home, '10')).setScale(0.75));

    if (won) {
      const mine = (this.world ? mainStandings(l) : standings(l, userZone(l))).find((r) => r.id === l.userId);
      const title = !this.b ? t('common.champion') : t(l.champion === l.userId ? 'leagueB.champion' : 'leagueB.promoted');
      const heading = titleText(this, CX, tallY(640), title, this.b ? 72 : 100);
      if (heading.width > GAME_W - 60) heading.setScale((GAME_W - 60) / heading.width);
      add(heading);
      add(ribbon(this, CX, tallY(735), this.user.short, 380, 56));
      add(uiText(this, CX, tallY(820), t('league.wonStats', { pts: mine.pts, wins: mine.pg, gd: `${mine.dg > 0 ? '+' : ''}${mine.dg}` }), 24, PALETTE.yellow));
      sfx.win();
      this.time.addEvent({ delay: 700, repeat: 4, callback: () => this.confetti() });
    } else {
      // Paraguay crowns two champions: the Apertura's and the Clausura's.
      const two = l.champion2 && l.champion2 !== l.champion;
      const heading = two
        ? t('world.championsAC', { a: champion.short, c: TEAM_BY_ID[l.champion2].short })
        : t('common.championOf', { team: champion.short });
      const text = titleText(this, CX, tallY(640), heading, two ? 44 : champion.short.length > 9 ? 52 : 64);
      if (text.width > GAME_W - 40) text.setScale((GAME_W - 40) / text.width);
      add(text);
      add(ribbon(this, CX, tallY(735), this.userFinish(), 560, 56));
      add(uiText(this, CX, tallY(820), t('common.nextTime'), 24, PALETTE.yellow));
    }
  }

  // How far the user got: "SUBCAMPEÓN", "CAÍSTE EN OCTAVOS", "NO CLASIFICASTE"...
  userFinish() {
    const l = this.league;
    if (this.b && l.relegated.includes(l.userId)) return t('leagueB.relegated');
    if (this.world) {
      if (l.relegated.includes(l.userId)) return t('leagueB.relegated');
      const lost = l.rounds.findIndex((r) => (r[0].a === l.userId || r[0].b === l.userId) && r[0].winner !== l.userId);
      if (lost >= 0 && !l.rounds.slice(lost + 1).some((r) => r[0].a === l.userId || r[0].b === l.userId)) {
        return t('league.outIn', { round: this.playoffName(lost) });
      }
      const groups = worldPhases(l).find((p) => p.groups);
      if (groups && [...groups.groups.A, ...groups.groups.B].includes(l.userId)) return t('world.outGroups');
      return t('league.finishedPos', { pos: mainStandings(l).find((r) => r.id === l.userId).pos });
    }
    let last = null;
    for (const r of l.rounds) if (r.some((m) => m.a === l.userId || m.b === l.userId)) last = r;
    if (!last) {
      const pos = standings(l, userZone(l)).find((r) => r.id === l.userId).pos;
      return t('league.notQualified', { pos });
    }
    if (last.length === 1 && !this.b) return t('league.runnerUp');
    return t('league.outIn', { round: this.playoffName(l.rounds.indexOf(last)) });
  }

  confetti() {
    const colors = [COLORS.pink, COLORS.yellow, COLORS.cyan, COLORS.purple, 0xffffff];
    for (let i = 0; i < 40; i++) {
      const piece = this.add.rectangle(Phaser.Math.Between(0, GAME_W), -20, 9, 15, Phaser.Utils.Array.GetRandom(colors))
        .setStrokeStyle(2, COLORS.ink);
      this.tweens.add({
        targets: piece,
        y: GAME_H + 20,
        x: piece.x + Phaser.Math.Between(-120, 120),
        angle: Phaser.Math.Between(-720, 720),
        duration: Phaser.Math.Between(1800, 3000),
        onComplete: () => piece.destroy(),
      });
    }
  }
}

// The tournament is over and the user's team won it (in the B, got promoted).
function userWonLeague(league) {
  if (isWorld(league)) return league.champion === league.userId || league.champion2 === league.userId;
  return isB(league) ? league.promoted.includes(league.userId) : league.champion === league.userId;
}

import CupScene, { BODY_TOP, BODY_BOTTOM } from './CupScene.js';
import { STRETCH, GROW } from '../mobile.js';
import { GAME_W, COLORS, PALETTE, FONTS, EURO_CUP } from '../config.js';
import { kitTexture } from '../art.js';
import { flagTexture, FLAG_H } from '../cup/flags.js';
import { uiText } from '../ui.js';
import {
  loadTournament, clearTournament, nextUserMatch, recordUserMatch, simulateToEnd, simulateRound, groupStandings,
  currentRound, stageLabel, isFinished, teamOf, tableStandings, hasTable, roundLabel,
} from '../cup/tournament.js';
import { t } from '../i18n.js';

const LOGIC = {
  nextUserMatch, recordUserMatch, simulateToEnd, simulateRound, groupStandings, currentRound, stageLabel, isFinished,
};
const CX = GAME_W / 2;
const TOP = BODY_TOP; // the body of CupScene (stretched on a phone)
const BOTTOM = BODY_BOTTOM;
// Rows of the table per page (the European cups have 36 clubs: two pages).
const PER_PAGE = 18;
const COLS = [470, 530, 590, 650, 712, 770]; // PJ G E P DG PTS
const FLAG_TEXTURE_H = FLAG_H * 2;
const KIT_GROW = 1.25;

// The European cups (Copa de Campeones, Copa Europa) and the custom cup
// (src/cup/tournament.js): the nations cup's screen plus the table of the league formats.
// data.kind: 'ucl' | 'uel' | 'custom'.
export default class TournamentScene extends CupScene {
  constructor() {
    super('Tournament');
  }

  init(data) {
    super.init(data);
    this.kind = data.kind ?? this.kind ?? 'ucl';
    // The career mode keeps its own cup (src/career/career.js).
    this.storage = data.storage ?? null;
  }

  get logic() {
    return LOGIC;
  }

  loadData() {
    return loadTournament(this.kind, this.storage);
  }

  clearData() {
    clearTournament(this.kind, this.storage);
  }

  picker() {
    return this.kind === 'custom' ? ['CustomCup', {}] : ['TeamSelect', { purpose: this.kind }];
  }

  sceneData(data) {
    return { ...data, kind: this.kind, storage: this.storage };
  }

  trophyKey() {
    return this.kind === 'custom' ? 'trophy' : `${this.kind}Cup`;
  }

  title() {
    return t(`clubCup.${this.kind}`);
  }

  wonText() {
    return t('clubCup.won', { cup: this.title() });
  }

  team(id) {
    return teamOf(this.cup, id);
  }

  icon(x, y, id, scale) {
    if (this.cup.teamType === 'nations') return this.add.image(x, y, flagTexture(this, id)).setScale(scale);
    const img = this.add.image(x, y, kitTexture(this, teamOf(this.cup, id).home, ''));
    return img.setScale((scale * FLAG_TEXTURE_H * KIT_GROW) / img.height);
  }

  roundTitle(index) {
    return roundLabel(this.cup, index);
  }

  resultsTitle(n) {
    return hasTable(this.cup) ? t('tour.resultsDay', { n }) : super.resultsTitle(n);
  }

  // The page of the table with the user (availableViews puts it first), or the groups.
  standingsView() {
    if (isFinished(this.cup)) return 'final';
    return this.views.find((v) => v.startsWith('table')) ?? 'groups';
  }

  // The table's pages: "table0" (and "table1" for the second half).
  tableViews() {
    if (!hasTable(this.cup)) return [];
    const pages = Math.ceil(this.cup.teams.length / PER_PAGE);
    return Array.from({ length: pages }, (_, i) => `table${i}`);
  }

  availableViews() {
    const c = this.cup;
    const done = isFinished(c);
    const views = [];
    if (done) views.push('final');
    if (c.stage === 'knockout') views.push('bracket');
    // The page of the table where the user is goes first.
    const tables = this.tableViews();
    if (tables.length > 1) {
      const mine = Math.floor((tableStandings(c).findIndex((r) => r.id === c.userId)) / PER_PAGE);
      tables.unshift(...tables.splice(mine, 1));
    }
    views.push(...tables);
    if (c.groups.length) views.push('groups');
    if (c.rounds.length && c.stage !== 'knockout') views.push('bracket');
    if (c.groupResults.length || c.rounds.some((r) => r.some((m) => m.winner))) views.push('results');
    return views;
  }

  viewLabel(view) {
    if (view.startsWith('table')) {
      if (this.tableViews().length === 1) return t('tour.tableBtn');
      const from = Number(view.slice(5)) * PER_PAGE + 1;
      return t('tour.tableRange', { a: from, b: Math.min(from + PER_PAGE - 1, this.cup.teams.length) });
    }
    return super.viewLabel(view);
  }

  render() {
    if (this.view.startsWith('table')) {
      this.content.removeAll(true);
      this.renderTable(Number(this.view.slice(5)));
      return;
    }
    super.render();
  }

  // The European cups: green, straight to the round of 16; yellow, the playoff round.
  // The custom league: the leader is champion.
  rowMark(pos) {
    if (this.cup.format === 'league') return pos === 1 ? COLORS.yellow : null;
    if (pos <= EURO_CUP.direct) return 0x3dd68c;
    if (pos <= EURO_CUP.playoff) return COLORS.yellow;
    return null;
  }

  renderTable(page) {
    const c = this.cup;
    const all = tableStandings(c);
    const rows = all.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    const add = (obj) => this.add2(obj);
    const title = c.format === 'swiss' ? t('tour.leaguePhase') : t('league.table');
    add(uiText(this, CX, TOP + 4, title, 24));
    const top = TOP + 30;
    const rowH = Math.min(40 * STRETCH, Math.floor((BOTTOM - top - 30) / (PER_PAGE + 1)));
    const x0 = 30;
    const w = GAME_W - 60;
    const g = add(this.add.graphics());
    g.fillStyle(COLORS.ink, 0.92);
    g.fillRoundedRect(x0 - 6, top - 6, w + 12, rowH * (rows.length + 1) + 12, 16);
    g.fillStyle(COLORS.purple, 1);
    g.fillRoundedRect(x0, top, w, rowH, { tl: 12, tr: 12, bl: 0, br: 0 });
    const head = { fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${Math.round(15 * GROW)}px`, color: PALETTE.white };
    add(this.add.text(x0 + 24, top + rowH / 2, '#', head).setOrigin(0.5));
    add(this.add.text(x0 + 95, top + rowH / 2, t('league.team'), head).setOrigin(0, 0.5));
    t('tour.cols').split(',').forEach((label, k) => add(this.add.text(COLS[k], top + rowH / 2, label, head).setOrigin(0.5)));

    rows.forEach((r, i) => {
      const y = top + rowH * (i + 1);
      const cy = y + rowH / 2;
      const isUser = r.id === c.userId;
      g.fillStyle(isUser ? COLORS.yellow : i % 2 ? 0x2a1a5c : 0x24164f, 1);
      g.fillRect(x0, y, w, rowH);
      const mark = this.rowMark(r.pos);
      if (mark) {
        g.fillStyle(mark, 1);
        g.fillRect(x0, y, 6, rowH);
      }
      if (c.format === 'swiss' && (r.pos === EURO_CUP.direct + 1 || r.pos === EURO_CUP.playoff + 1)) {
        g.fillStyle(0xffffff, 0.6);
        g.fillRect(x0, y - 1, w, 2);
      }
      const color = isUser ? PALETTE.ink : PALETTE.white;
      const cell = { fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${Math.round(17 * GROW)}px`, color };
      add(this.add.text(x0 + 24, cy, String(r.pos), cell).setOrigin(0.5));
      add(this.icon(x0 + 62, cy, r.id, 0.13));
      const team = teamOf(c, r.id);
      add(this.add.text(x0 + 95, cy, team.short, cell).setOrigin(0, 0.5));
      const stats = [r.pj, r.pg, r.pe, r.pp, r.dg > 0 ? `+${r.dg}` : r.dg, r.pts];
      COLS.forEach((x, k) => {
        const style = k === COLS.length - 1 ? { ...cell, fontFamily: FONTS.title, fontSize: `${Math.round(18 * GROW)}px` } : cell;
        add(this.add.text(x, cy, String(stats[k]), style).setOrigin(0.5));
      });
    });
    const legend = c.format === 'swiss' ? t('tour.legendSwiss') : t('tour.legendLeague');
    add(uiText(this, CX, top + rowH * (rows.length + 1) + 22, legend, 15, '#bfb3ff'));
  }

  // How far the user got: the league formats say the position.
  userFinish() {
    const c = this.cup;
    const played = c.rounds.some((r) => r.some((m) => m.a === c.userId || m.b === c.userId));
    if (c.format === 'league') {
      return t('league.finishedPos', { pos: tableStandings(c).find((r) => r.id === c.userId).pos });
    }
    if (c.format === 'swiss' && !played) return t('tour.leaguePhase');
    if (c.format === 'knockout' && !played) return roundLabel(c, 0);
    return super.userFinish();
  }
}

import * as Phaser from 'phaser';
import { GAME_W, COLORS, PALETTE, FONTS } from '../config.js';
import { makeTextures, SPRITE_SCALE } from '../art.js';
import {
  titleText, uiText, ribbon, goTo, wipeIn, playMenuMusic, optionsButton, openOptions, menuBackground,
  backButton, pressFeedback, SHOW_FOCUS, SHOW_KEY_HINTS,
} from '../ui.js';
import { unlockAudio, sfx } from '../sound.js';
import {
  loadLeague, totalRounds, isFinished as isLeagueFinished, currentPlayoffRound, LEAGUE_KEYS, playoffRoundKey,
} from '../league/league.js';
import { loadCup, stageLabel, roundName, isFinished as isCupFinished } from '../cup/cup.js';
import { loadClubCup, stageLabel as clubStageLabel, isFinished as isClubCupFinished } from '../cup/clubCup.js';
import { TEAM_BY_ID } from '../league/teams.js';
import { loadCareer } from '../career/career.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';
import { MOBILE } from '../mobile.js';

// The cover: the big logo and JUGAR, which opens the four modes, one under the other
// filling the screen:
//   PARTIDO NORMAL -> vs the AI, vs a friend (difficulty and power-ups are chosen after
//                     picking the teams, on the "antes de jugar" screen)
//   CAMPEONATO     -> LIGA (its own page: Primera or B Nacional) and COPAS (its own page:
//                     nations, Copa Gloria Eterna and Copa Gran Conquista, the club cups)
//   MODO CARRERA   -> the career hub (CareerScene), or picking the club for a new one
//   EDITOR         -> rename clubs, change their colours, create your own (EditorScene)
// Each page has a back button in the top-left corner that goes to its parent page.
const CX = GAME_W / 2;
// The four modes: as wide as this, sharing the height of the screen (see layoutModes).
const MODES = { w: 720, gap: 24, top: 118, bottom: 36 };
const PLAY = { w: 520, h: 150 };
const SUB = { y: 690, w: 288, h: 250 };
const PAGES = {
  home: { keys: ['play'] },
  main: { keys: ['normal', 'tournament', 'career', 'editor'], parent: 'home' },
  normal: { title: 'menu.normal', keys: ['bot', 'pvp'], parent: 'main' },
  tournament: { title: 'menu.tournament', keys: ['leagues', 'cups'], parent: 'main' },
  leagues: { title: 'menu.league', keys: ['league', 'leagueB'], parent: 'tournament' },
  cups: { title: 'menu.cups', keys: ['cup', 'lib', 'sud'], parent: 'tournament' },
};
const left = { x: CX - 152, y: SUB.y, w: SUB.w, h: SUB.h };
const right = { x: CX + 152, y: SUB.y, w: SUB.w, h: SUB.h };
// Three cards in a row (the COPAS page).
const third = (i) => ({ x: CX + (i - 1) * 258, y: SUB.y, w: 242, h: SUB.h });
// The cover's button and the modes get their place when the screen is built (it depends
// on how tall the screen is).
const CARDS = {
  play: { page: 'home', x: CX, y: 0, ...PLAY, color: COLORS.pink },
  normal: { page: 'main', x: CX, y: 0, w: MODES.w, h: 0, color: COLORS.p1 },
  tournament: { page: 'main', x: CX, y: 0, w: MODES.w, h: 0, color: COLORS.purple },
  career: { page: 'main', x: CX, y: 0, w: MODES.w, h: 0, color: COLORS.cyan },
  editor: { page: 'main', x: CX, y: 0, w: MODES.w, h: 0, color: COLORS.pink },
  bot: { page: 'normal', ...left, color: COLORS.p1 },
  pvp: { page: 'normal', ...right, color: COLORS.pink },
  leagues: { page: 'tournament', ...left, color: COLORS.purple },
  cups: { page: 'tournament', ...right, color: COLORS.cyan },
  cup: { page: 'cups', ...third(0), color: COLORS.cyan },
  lib: { page: 'cups', ...third(1), color: COLORS.p1 },
  sud: { page: 'cups', ...third(2), color: COLORS.pink },
  league: { page: 'leagues', ...left, color: COLORS.purple },
  leagueB: { page: 'leagues', ...right, color: COLORS.p1 },
};
// On a phone two people can't play on the same screen: no "vs a friend" there.
if (MOBILE) {
  PAGES.normal.keys = ['bot'];
  CARDS.bot.x = CX;
  delete CARDS.pvp;
}

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    playMenuMusic(this);
    this.page = null;
    this.focus = null;

    menuBackground(this);
    this.layoutModes();

    // The cover: the big logo (burst + ball beside the title, ribbon underneath).
    const view = this.visibleArea();
    const logoY = view.top + view.h * 0.3;
    const burst = this.add.image(262, -55, 'burst').setScale(1.2);
    this.tweens.add({ targets: burst, angle: 360, duration: 12000, repeat: -1 });
    const ball = this.add.image(262, -55, 'ball').setScale(SPRITE_SCALE * 3);
    this.tweens.add({ targets: ball, angle: -360, duration: 4000, repeat: -1 });
    this.logo = this.add.container(CX, logoY, [
      burst, ball,
      titleText(this, 0, -60, 'TEJO', 104),
      titleText(this, 0, 50, 'FÚTBOL', 104),
      ribbon(this, 0, 146, t('menu.subtitle'), 360, 48),
    ]).setScale(1.3);
    this.tweens.add({ targets: this.logo, scale: 1.34, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    this.cards = {
      play: this.makePlayCard(),
      normal: this.makeNormalCard(),
      tournament: this.makeTournamentCard(),
      career: this.makeCareerCard(),
      editor: this.makeEditorCard(),
      bot: this.makeBotCard(),
      ...(MOBILE ? {} : { pvp: this.makePvpCard() }),
      leagues: this.makeLeaguesCard(),
      league: this.makeLeagueCard('league'),
      leagueB: this.makeLeagueCard('leagueB'),
      cups: this.makeCupsCard(),
      cup: this.makeCupCard(),
      lib: this.makeClubCupCard('lib'),
      sud: this.makeClubCupCard('sud'),
    };
    // Sub-page title and the back button (top left, only on sub-pages).
    this.pageRibbon = this.add.container(CX, 500);
    // Both at the top of the screen (on a phone, above the 820 x 1120 layout).
    this.backBtn = backButton(this, () => this.goBack(), 52, view.top + 52);

    optionsButton(this, GAME_W - 52, view.top + 52);

    // Key hints, on the cover only (the modes fill the screen).
    this.hints = [
      uiText(this, CX, 1050, t('menu.hint1'), 17),
      uiText(this, CX, 1080, t('menu.hint2'), 17, PALETTE.yellow),
    ];

    const onKey = (event) => {
      unlockAudio();
      // Y on the joystick (sent as Tab) also opens the options; O does it from the button.
      if (event.code === 'Tab') {
        event.preventDefault();
        openOptions(this);
        return;
      }
      const dir = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[event.code];
      if (dir) this.move(dir);
      else if (event.code === 'Enter' || event.code === 'Space') this.start(this.focus);
      else if (event.code === 'Escape') this.goBack();
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);

    // Coming back from a match or a picker: open the page you were on.
    const remembered = this.registry.get('menuFocus');
    const page = CARDS[remembered]?.page ?? 'home';
    this.showPage(page, true, remembered);
  }

  // The part of the layout that's on screen: on a phone the screen is taller than
  // 820 x 1120 and the camera is centred on it (centerOnTallScreen).
  visibleArea() {
    const top = this.cameras.main.scrollY;
    const h = this.scale.height;
    return { top, h, bottom: top + h };
  }

  // The cover's button goes under the logo; the four modes share the whole height, from
  // under the back and options buttons to the bottom.
  layoutModes() {
    const view = this.visibleArea();
    CARDS.play.y = view.top + view.h * 0.72;
    const keys = PAGES.main.keys;
    const top = view.top + MODES.top;
    const h = (view.bottom - MODES.bottom - top - MODES.gap * (keys.length - 1)) / keys.length;
    keys.forEach((key, i) => {
      CARDS[key].h = h;
      CARDS[key].y = top + h / 2 + i * (h + MODES.gap);
    });
  }

  // ---------- cards ----------

  // Card body + a zone that focuses it on hover and opens it on click.
  makeCard(key, children, title) {
    const { x, y, w, h } = CARDS[key];
    const bg = this.add.graphics();
    const container = this.add.container(x, y, [bg, ...children]);
    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    if (SHOW_FOCUS) zone.on('pointerover', () => this.setFocus(key));
    zone.on('pointerdown', () => this.press(key));
    return { key, container, bg, title, zone };
  }

  // A tapped card lights up and squishes for a moment, then opens.
  press(key) {
    if (this.leaving || this.pressing) return;
    const card = this.cards[key];
    this.pressing = true;
    this.drawCard(card, true, true);
    pressFeedback(card.container, 1, () => {
      this.pressing = false;
      this.start(key);
    });
  }

  cardTitle(x, y, text, size, originX = 0.5) {
    return this.add.text(x, y, text, { fontFamily: FONTS.title, fontSize: `${size}px`, color: PALETTE.white }).setOrigin(originX, 0.5);
  }

  // Left-aligned lines of description under a main card's title.
  cardLines(x, y, lines) {
    return lines.map((line, i) => uiText(this, x, y + i * 30, line, 17).setOrigin(0, 0.5));
  }

  // The cover's JUGAR: opens the modes.
  makePlayCard() {
    const title = this.cardTitle(0, 0, t('menu.play'), 64);
    // The word breathes (the card itself is tweened when it lights up).
    this.tweens.add({ targets: title, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    return this.makeCard('play', [title], title);
  }

  // A mode: its icon big on the left (fitting the card's height), the title and two lines.
  modeCard(key, icon, title, lines) {
    const left = -MODES.w / 2;
    const h = CARDS[key].h;
    const size = Math.min(h - 40, 170);
    icon.setPosition(left + 30 + size / 2, 0);
    icon.setScale(size / Math.max(icon.width, icon.height));
    const textX = left + 70 + size;
    const titleTxt = this.cardTitle(textX, -h * 0.17, title, 40, 0);
    const lineTxts = lines.map((line, i) => uiText(this, textX + 2, h * 0.08 + i * 30, line, 19).setOrigin(0, 0.5));
    [titleTxt, ...lineTxts].forEach((txt) => {
      const room = MODES.w / 2 - textX - 20;
      if (txt.width > room) txt.setScale(room / txt.width);
    });
    return this.makeCard(key, [icon, titleTxt, ...lineTxts], titleTxt);
  }

  makeNormalCard() {
    const ball = this.add.image(0, 0, 'ball');
    this.tweens.add({ targets: ball, angle: 360, duration: 3000, repeat: -1 });
    return this.modeCard('normal', ball, t('menu.normal'), [t('menu.normal.line1'), ...(MOBILE ? [] : [t('menu.normal.line2')])]);
  }

  makeTournamentCard() {
    const trophy = this.add.image(0, 0, 'trophy');
    this.tweens.add({ targets: trophy, angle: { from: -6, to: 6 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    return this.modeCard('tournament', trophy, t('menu.tournament'), [t('menu.tournament.line1'), t('menu.tournament.line2')]);
  }

  // Career: the coach in his suit; the lines say where the saved career is, if there's one.
  makeCareerCard() {
    const career = loadCareer();
    const coach = this.add.image(0, 0, 'coach');
    this.tweens.add({ targets: coach, angle: { from: -4, to: 4 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const lines = career
      ? [t('menu.career.continue', { season: career.season, team: TEAM_BY_ID[career.userId].short }), t('menu.career.line2')]
      : [t('menu.career.line1'), t('menu.career.line2')];
    return this.modeCard('career', coach, t('menu.career'), lines);
  }

  makeEditorCard() {
    const pencil = this.add.image(0, 0, 'pencil');
    this.tweens.add({ targets: pencil, angle: { from: -8, to: 8 }, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    return this.modeCard('editor', pencil, t('menu.editor'), [t('menu.editor.line1'), t('menu.editor.line2')]);
  }

  makeBotCard() {
    const robot = this.add.image(0, -50, 'robot').setScale(0.56);
    this.tweens.add({ targets: robot, angle: { from: -5, to: 5 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const title = this.cardTitle(0, 40, t('menu.bot'), 36);
    const sub = uiText(this, 0, 84, t('menu.bot.sub'), 16);
    return this.makeCard('bot', [robot, title, sub], title);
  }

  makePvpCard() {
    const p1 = this.add.image(-46, -52, 'p1').setScale(0.76);
    const p2 = this.add.image(46, -52, 'p2').setScale(0.76);
    const vs = titleText(this, 0, -52, t('common.vs'), 24, PALETTE.yellow);
    // The two players bob out of step, like they're facing off.
    this.tweens.add({ targets: p1, y: -60, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.tweens.add({ targets: p2, y: -60, duration: 500, delay: 250, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const title = this.cardTitle(0, 40, t('menu.pvp'), 36);
    const sub = uiText(this, 0, 84, t('menu.pvp.sub'), 16);
    return this.makeCard('pvp', [p1, p2, vs, title, sub], title);
  }

  // Torneo's LIGA card: opens the page where you pick Primera or B Nacional.
  makeLeaguesCard() {
    const trophy = this.add.image(0, -46, 'trophy').setScale(0.3);
    this.tweens.add({ targets: trophy, angle: { from: -6, to: 6 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const title = this.cardTitle(0, 40, t('menu.league'), 38);
    const sub = uiText(this, 0, 84, t('menu.leagues.sub'), 15);
    if (sub.width > CARDS.leagues.w - 20) sub.setScale((CARDS.leagues.w - 20) / sub.width);
    return this.makeCard('leagues', [trophy, title, sub], title);
  }

  // key: 'league' (Primera) or 'leagueB'; each shows where its saved league is.
  makeLeagueCard(key) {
    const b = key === 'leagueB';
    const trophy = this.add.image(0, -46, 'trophy').setScale(0.3);
    this.tweens.add({ targets: trophy, angle: { from: -6, to: 6 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const parts = [trophy];
    if (b) parts.push(titleText(this, 34, -20, 'B', 34, PALETTE.yellow));
    const title = this.cardTitle(0, 40, t(b ? 'menu.leagueB' : 'team.group.primera'), b ? 30 : 36);
    const saved = loadLeague(b ? LEAGUE_KEYS.b : LEAGUE_KEYS.primera);
    let subText = t(b ? 'menu.leagueB.sub' : 'menu.league.sub');
    if (saved?.stage === 'zones') subText = t('menu.league.continue', { round: saved.round + 1, total: totalRounds(saved) });
    else if (saved && !isLeagueFinished(saved)) {
      const roundKey = playoffRoundKey(saved, saved.rounds.length - 1);
      subText = roundKey ? t(roundKey) : roundName(currentPlayoffRound(saved).length * 2);
    }
    const sub = uiText(this, 0, 84, subText, 15);
    if (sub.width > CARDS[key].w - 20) sub.setScale((CARDS[key].w - 20) / sub.width);
    return this.makeCard(key, [...parts, title, sub], title);
  }

  // Torneo's COPAS card: opens the page with the nations cup and the two club cups.
  makeCupsCard() {
    const trophy = this.add.image(0, -46, 'trophy').setScale(0.3);
    this.tweens.add({ targets: trophy, angle: { from: -6, to: 6 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const title = this.cardTitle(0, 40, t('menu.cups'), 38);
    const sub = uiText(this, 0, 84, t('menu.cups.sub'), 15);
    if (sub.width > CARDS.cups.w - 20) sub.setScale((CARDS.cups.w - 20) / sub.width);
    return this.makeCard('cups', [trophy, title, sub], title);
  }

  // kind: 'lib' (Copa Gloria Eterna) or 'sud' (Copa Gran Conquista); shows where its saved cup is.
  makeClubCupCard(kind) {
    const trophy = this.add.image(0, -58, 'trophy').setScale(kind === 'lib' ? 0.3 : 0.25);
    this.tweens.add({ targets: trophy, angle: { from: -6, to: 6 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const small = uiText(this, 0, 14, t('menu.clubCup.copa'), 16, PALETTE.yellow);
    const title = this.cardTitle(0, 44, t(`menu.${kind}`), 30);
    if (title.width > CARDS[kind].w - 24) title.setScale((CARDS[kind].w - 24) / title.width);
    const saved = loadClubCup(kind);
    const subText = saved && !isClubCupFinished(saved)
      ? t('menu.cup.continue', { stage: clubStageLabel(saved).split(' · ')[0] })
      : t(`menu.${kind}.sub`);
    const sub = uiText(this, 0, 88, subText, 15);
    if (sub.width > CARDS[kind].w - 20) sub.setScale((CARDS[kind].w - 20) / sub.width);
    return this.makeCard(kind, [trophy, small, title, sub], title);
  }

  makeCupCard() {
    const ball = this.add.image(0, -48, 'ball').setScale(SPRITE_SCALE * 2.8);
    this.tweens.add({ targets: ball, angle: 360, duration: 3000, repeat: -1 });
    const title = this.cardTitle(0, 40, t('menu.cup'), 38);
    const saved = loadCup();
    const subText = saved && !isCupFinished(saved)
      ? t('menu.cup.continue', { stage: stageLabel(saved).split(' · ')[0] })
      : t('menu.cup.sub');
    const sub = uiText(this, 0, 84, subText, 15);
    if (sub.width > CARDS.cup.w - 20) sub.setScale((CARDS.cup.w - 20) / sub.width);
    return this.makeCard('cup', [ball, title, sub], title);
  }

  // active: focused (keyboard / joystick on a PC) or pressed (pressed is shown on phones too).
  drawCard(card, active, pressed = false) {
    active = pressed || (active && SHOW_FOCUS);
    const { w, h, color } = CARDS[card.key];
    const { bg, title, container } = card;
    const r = 24;
    bg.clear();
    bg.fillStyle(COLORS.ink, 1);
    bg.fillRoundedRect(-w / 2, -h / 2 + 8, w, h, r); // drop shadow
    bg.fillStyle(active ? COLORS.yellow : color, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    bg.fillStyle(0xffffff, 0.22);
    bg.fillRoundedRect(-w / 2 + 10, -h / 2 + 8, w - 20, Math.min(40, h * 0.22), 14);
    bg.lineStyle(6, COLORS.ink, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, r);

    title.setColor(active ? PALETTE.ink : PALETTE.white);
    title.setStroke(PALETTE.ink, active ? 0 : 7);
    this.tweens.killTweensOf(container);
    this.tweens.add({
      targets: container, scale: active ? 1.05 : 1, angle: active ? -1.5 : 0, alpha: 1,
      duration: 160, ease: 'Back.Out',
    });
  }

  // ---------- pages ----------

  // Shows one page's cards (and, on a sub-page, its title and the "back" button).
  showPage(page, silent = false, focus = null) {
    if (page === this.page) return;
    const from = this.page;
    this.page = page;
    if (!silent) (PAGES[from]?.parent === page ? sfx.back : sfx.confirm)();

    for (const card of Object.values(this.cards)) {
      const on = CARDS[card.key].page === page;
      card.container.setVisible(on);
      card.zone.input.enabled = on;
      // Cards pop in (drawCard's tween brings them back to full size and alpha).
      if (on && !silent) card.container.setScale(0.8).setAlpha(0);
    }
    const home = page === 'home';
    this.logo.setVisible(home);
    this.hints.forEach((hint) => hint.setVisible(home && SHOW_KEY_HINTS));
    this.pageRibbon.removeAll(true);
    if (PAGES[page].title) {
      const title = t(PAGES[page].title);
      this.pageRibbon.add(ribbon(this, 0, 0, title, title.length * 24 + 80, 50));
    }
    this.backBtn.setVisible(!home);

    this.focus = null;
    // Going back focuses the card you came from.
    const start = focus && CARDS[focus]?.page === page ? focus : PAGES[page].keys[0];
    this.setFocus(start, true);
  }

  // ---------- focus ----------

  setFocus(key, silent = false) {
    if (key === this.focus) return;
    if (CARDS[key]?.page !== this.page) return;
    if (!silent) sfx.select();
    this.focus = key;
    this.registry.set('menuFocus', key);
    for (const card of Object.values(this.cards)) {
      if (CARDS[card.key].page === this.page) this.drawCard(card, card.key === key);
    }
  }

  // Back button or Esc: up one page (nothing on the main page).
  goBack() {
    const parent = PAGES[this.page]?.parent;
    if (!parent || this.leaving) return;
    unlockAudio();
    this.showPage(parent, false, this.pageCard(this.page));
  }

  // The card that opens a page (to focus it when coming back).
  pageCard(page) {
    return {
      main: 'play', normal: 'normal', tournament: 'tournament', leagues: 'leagues', cups: 'cups',
    }[page];
  }

  // Up/down (or left/right) between the cards of the page.
  move(dir) {
    const keys = PAGES[this.page].keys;
    const i = keys.indexOf(this.focus);
    const step = dir === 'up' || dir === 'left' ? -1 : 1;
    this.setFocus(keys[Math.max(0, Math.min(keys.length - 1, i + step))]);
  }

  start(key) {
    if (this.leaving || !key) return;
    unlockAudio();
    if (key === 'play') return this.showPage('main');
    if (key === 'normal' || key === 'tournament' || key === 'leagues' || key === 'cups') return this.showPage(key);
    sfx.confirm();
    // The leagues and the cup pick up where you left off, or start by choosing a team.
    // Friendlies start by choosing both teams; difficulty and power-ups come right after.
    if (key === 'editor') goTo(this, 'Editor', {});
    else if (key === 'career') goTo(this, loadCareer() ? 'Career' : 'TeamSelect', loadCareer() ? {} : { purpose: 'career' });
    else if (key === 'league') goTo(this, loadLeague() ? 'League' : 'TeamSelect', {});
    else if (key === 'leagueB') {
      const storage = LEAGUE_KEYS.b;
      goTo(this, loadLeague(storage) ? 'League' : 'TeamSelect', loadLeague(storage) ? { storage } : { purpose: 'leagueB' });
    }
    else if (key === 'cup') goTo(this, loadCup() ? 'Cup' : 'NationSelect', {});
    else if (key === 'lib' || key === 'sud') goTo(this, ...(loadClubCup(key) ? ['ClubCup', { kind: key }] : ['TeamSelect', { purpose: key }]));
    else if (key === 'pvp') goTo(this, 'TeamSelect', { purpose: 'friendly', mode: 'pvp' });
    else goTo(this, 'TeamSelect', { purpose: 'friendly', mode: 'bot', level: this.registry.get('botLevel') ?? 'medium' });
  }
}

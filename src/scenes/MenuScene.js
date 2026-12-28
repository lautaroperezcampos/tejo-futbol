import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, PALETTE, FONTS, LOGO, WORLD_RULES } from '../config.js';
import { makeTextures } from '../art.js';
import {
  titleText, uiText, ribbon, goTo, wipeIn, playMenuMusic, optionsButton, openOptions, menuBackground,
  backButton, pressFeedback, SHOW_FOCUS, SHOW_KEY_HINTS,
} from '../ui.js';
import { unlockAudio, sfx } from '../sound.js';
import {
  loadLeague, totalRounds, isFinished as isLeagueFinished, currentPlayoffRound, LEAGUE_KEYS, playoffRoundKey, worldLeagueKey,
  isWorld, currentPhase,
} from '../league/league.js';
import { WORLD_LEAGUES, WORLD_LEAGUE_BY_ID } from '../league/worldTeams.js';
import { NATION_BY_ID } from '../cup/nations.js';
import { flagTexture } from '../cup/flags.js';
import { loadCup, stageLabel, roundName, isFinished as isCupFinished } from '../cup/cup.js';
import { loadClubCup, stageLabel as clubStageLabel, isFinished as isClubCupFinished } from '../cup/clubCup.js';
import { loadTournament, stageLabel as tourStageLabel, isFinished as isTourFinished } from '../cup/tournament.js';
import { TEAM_BY_ID } from '../league/teams.js';
import { loadCareer } from '../career/career.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';

// The cover: the big logo and JUGAR, which opens the four modes. Every page shows its
// cards one under the other, as wide as the screen, with its title on top:
//   PARTIDO NORMAL -> straight to picking the teams (vs the AI; difficulty and power-ups
//                     are chosen after, on the "antes de jugar" screen)
//   CAMPEONATO     -> LIGA (its own page, a list of leagues with their flags: Primera, B
//                     Nacional and the other countries' ones) and COPAS (its own page:
//                     COPAS DE AMÉRICA and COPAS DE EUROPA, each a page with its two
//                     cups, the Copa del Mundo and the custom cup)
//   MODO CARRERA   -> the career hub (CareerScene), or picking the club for a new one
//   EDITOR         -> rename clubs, change their colours, create your own (EditorScene)
// Each page has a back button in the top-left corner that goes to its parent page.
const CX = GAME_W / 2;
// The cards of a page: this wide, a bit shorter than what fits (fill) and at most maxH,
// centred in the space under the page's title (see layoutPages).
const CARD = { w: 700, maxH: 300, fill: 0.85, gap: 24, top: 112, bottom: 36 };
// A page with many rows (the leagues): tall rows one under the other, more than fit, so
// the page slides with a finger (or the mouse wheel). drag: how far a finger moves
// before it's a slide and not a tap.
const LIST = { h: 150, gap: 16, top: 20, bottom: 30, drag: 12 };
// The other countries' leagues: a row each on the LIGA page.
const WORLD_KEYS = WORLD_LEAGUES.map((league) => `lg-${league.id}`);
const countryOf = (key) => key.slice(3);
const PLAY = { w: 520, h: 150 };
const PAGES = {
  home: { keys: ['play'] },
  main: { title: 'menu.pickMode', keys: ['normal', 'tournament', 'career', 'editor'], parent: 'home' },
  tournament: { title: 'menu.tournament', keys: ['leagues', 'cups'], parent: 'main' },
  leagues: { title: 'menu.league', keys: ['league', 'leagueB', ...WORLD_KEYS], parent: 'tournament', list: true },
  cups: { title: 'menu.cups', keys: ['americas', 'europe', 'cup', 'custom'], parent: 'tournament' },
  americas: { title: 'menu.americas', keys: ['lib', 'sud'], parent: 'cups' },
  europe: { title: 'menu.europe', keys: ['ucl', 'uel'], parent: 'cups' },
};
// Each card's page and colour; the place comes from layoutPages (it depends on how tall
// the screen is).
const CARDS = {
  play: { page: 'home', color: COLORS.yellow },
  normal: { page: 'main', color: SHOW_FOCUS ? COLORS.green : COLORS.yellow },
  tournament: { page: 'main', color: COLORS.purple },
  career: { page: 'main', color: COLORS.p1 },
  editor: { page: 'main', color: COLORS.pink },
  leagues: { page: 'tournament', color: COLORS.purple },
  cups: { page: 'tournament', color: COLORS.cyan },
  league: { page: 'leagues', color: COLORS.purple },
  leagueB: { page: 'leagues', color: COLORS.purple },
  ...Object.fromEntries(WORLD_KEYS.map((key, i) => [key, { page: 'leagues', color: i < 5 ? COLORS.p1 : COLORS.cyan }])),
  americas: { page: 'cups', color: COLORS.p1 },
  europe: { page: 'cups', color: COLORS.purple },
  cup: { page: 'cups', color: COLORS.cyan },
  custom: { page: 'cups', color: COLORS.pink },
  lib: { page: 'americas', color: COLORS.p1 },
  sud: { page: 'americas', color: COLORS.cyan },
  ucl: { page: 'europe', color: COLORS.purple },
  uel: { page: 'europe', color: COLORS.pink },
};
// The cards that open another page of the menu.
const PAGE_CARDS = ['tournament', 'leagues', 'cups', 'americas', 'europe'];

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  preload() {
    if (!this.textures.exists(LOGO.key)) this.load.image(LOGO.key, `${import.meta.env.BASE_URL}${LOGO.file}`);
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    playMenuMusic(this);
    this.page = null;
    this.focus = null;

    menuBackground(this);
    this.layoutPages();

    // The cover: the game's logo, breathing.
    const view = this.visibleArea();
    const logoY = view.top + view.h * 0.3;
    const mark = this.add.image(0, 0, LOGO.key);
    mark.setScale(LOGO.w / mark.width);
    this.logo = this.add.container(CX, logoY, [mark]);
    this.tweens.add({ targets: this.logo, scale: 1.03, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    this.cards = {
      play: this.makePlayCard(),
      normal: this.makeNormalCard(),
      tournament: this.makeTournamentCard(),
      career: this.makeCareerCard(),
      editor: this.makeEditorCard(),
      leagues: this.makeLeaguesCard(),
      league: this.makeLeagueCard('league'),
      leagueB: this.makeLeagueCard('leagueB'),
      ...Object.fromEntries(WORLD_KEYS.map((key) => [key, this.makeWorldLeagueCard(key)])),
      cups: this.makeCupsCard(),
      cup: this.makeCupCard(),
      lib: this.makeClubCupCard('lib'),
      sud: this.makeClubCupCard('sud'),
      ucl: this.makeTourCard('ucl', 'uclCup'),
      uel: this.makeTourCard('uel', 'uelCup'),
      custom: this.makeTourCard('custom', 'pencil'),
      americas: this.makeRegionCard('americas', ['libCup', 'sudCup']),
      europe: this.makeRegionCard('europe', ['uclCup', 'uelCup']),
    };
    // The page's title, the back button and the options, all at the top of the screen
    // (on a phone, above the 820 x 1120 layout).
    this.makeListScroll(view);
    this.pageRibbon = this.add.container(CX, view.top + 54).setDepth(10);
    this.backBtn = backButton(this, () => this.goBack(), 52, view.top + 52).setDepth(10);
    optionsButton(this, GAME_W - 52, view.top + 52).setDepth(10);

    // Key hints, on the cover only (the other pages are full of cards).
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

  // The cover's button goes under the logo; every other page stacks its cards, almost as
  // tall as they fit (up to CARD.maxH), centred under the title.
  layoutPages() {
    const view = this.visibleArea();
    Object.assign(CARDS.play, { x: CX, y: view.top + view.h * 0.72, ...PLAY });
    const top = view.top + CARD.top;
    const room = view.bottom - CARD.bottom - top;
    for (const page of Object.keys(PAGES)) {
      if (page === 'home') continue;
      const keys = PAGES[page].keys;
      if (PAGES[page].list) {
        const first = top + LIST.top;
        keys.forEach((key, i) => Object.assign(CARDS[key], { x: CX, y: first + LIST.h / 2 + i * (LIST.h + LIST.gap), w: CARD.w, h: LIST.h }));
        const end = first + keys.length * (LIST.h + LIST.gap) - LIST.gap + LIST.bottom;
        Object.assign(PAGES[page], { listTop: first, maxScroll: Math.max(0, end - view.bottom) });
        continue;
      }
      const { maxH, fill, gap, top: extra = 0 } = CARD;
      const space = room - extra;
      const h = Math.min(maxH, fill * (space - gap * (keys.length - 1)) / keys.length);
      const used = h * keys.length + gap * (keys.length - 1);
      const first = top + extra + (space - used) / 2;
      keys.forEach((key, i) => Object.assign(CARDS[key], { x: CX, y: first + h / 2 + i * (h + gap), w: CARD.w, h }));
    }
  }

  // ---------- sliding lists ----------

  // The pages with many rows slide: a copy of the background covers the top so the rows
  // go under the title, a thin bar on the right shows where you are, and a finger (or the
  // mouse wheel) moves them.
  makeListScroll(view) {
    const listTop = Math.min(...Object.values(PAGES).filter((p) => p.list).map((p) => p.listTop));
    const bg = this.add.image(CX, view.top, 'menuBg').setOrigin(0.5, 0).setScale(view.h / GAME_H).setDepth(5);
    bg.setCrop(0, 0, bg.frame.width, (listTop - 8 - view.top) / bg.scaleY);
    this.listCover = bg.setVisible(false);
    this.scrollBar = this.add.graphics().setDepth(6);
    this.listScroll = 0;
    this.drag = null;
    this.input.on('pointerdown', (pointer) => {
      if (!PAGES[this.page]?.list) return;
      this.drag = { y: pointer.y, scroll: this.listScroll, moved: false };
    });
    this.input.on('pointermove', (pointer) => {
      if (!this.drag || !pointer.isDown) return;
      const dy = pointer.y - this.drag.y;
      if (Math.abs(dy) > LIST.drag) this.drag.moved = true;
      if (this.drag.moved) this.scrollList(this.drag.scroll - dy);
    });
    this.input.on('wheel', (pointer, objects, dx, dy) => {
      if (PAGES[this.page]?.list) this.scrollList(this.listScroll + dy * 0.6);
    });
  }

  // Slides the current list page to `value` (clamped).
  scrollList(value) {
    const page = PAGES[this.page];
    if (!page?.list) return;
    this.listScroll = Math.max(0, Math.min(page.maxScroll, value));
    for (const key of page.keys) {
      const { container, zone } = this.cards[key];
      container.y = CARDS[key].y - this.listScroll;
      zone.y = container.y;
    }
    this.drawScrollBar();
  }

  drawScrollBar() {
    const page = PAGES[this.page];
    this.scrollBar.clear();
    if (!page?.list || !page.maxScroll) return;
    const view = this.visibleArea();
    const top = page.listTop;
    const room = view.bottom - 20 - top;
    const content = room + page.maxScroll;
    const barH = Math.max(60, room * (room / content));
    const y = top + (room - barH) * (this.listScroll / page.maxScroll);
    this.scrollBar.fillStyle(COLORS.ink, 0.5);
    this.scrollBar.fillRoundedRect(GAME_W - 18, top, 8, room, 4);
    this.scrollBar.fillStyle(COLORS.yellow, 1);
    this.scrollBar.fillRoundedRect(GAME_W - 18, y, 8, barH, 4);
  }

  // Keyboard / joystick: slides so the focused row is whole on screen.
  showFocused(key) {
    const page = PAGES[this.page];
    if (!page?.list) return;
    const { y, h } = CARDS[key];
    const view = this.visibleArea();
    const top = y - h / 2 - page.listTop;
    const bottom = y + h / 2 + 20 - view.bottom;
    if (top < this.listScroll) this.scrollList(top);
    else if (bottom > this.listScroll) this.scrollList(bottom);
  }

  // ---------- cards ----------

  // Card body + a zone that focuses it on hover and opens it on click.
  makeCard(key, children, title) {
    const { x, y, w, h } = CARDS[key];
    const bg = this.add.graphics();
    const container = this.add.container(x, y, [bg, ...children]);
    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    if (SHOW_FOCUS) zone.on('pointerover', () => this.setFocus(key));
    if (PAGES[CARDS[key].page]?.list) {
      zone.on('pointerup', (pointer) => {
        if (this.drag?.moved || pointer.worldY < PAGES[this.page].listTop - 6) return;
        this.press(key);
      });
    } else zone.on('pointerdown', () => this.press(key));
    const lines = children.filter((c) => c.type === 'Text' && c !== title);
    lines.forEach((line) => line.setData('look', { color: line.style.color, stroke: line.style.strokeThickness }));
    return { key, container, bg, title, lines, zone };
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

  // The cover's JUGAR: opens the modes.
  makePlayCard() {
    const title = this.cardTitle(0, 0, t('menu.play'), 64);
    // The word breathes (the card itself is tweened when it lights up).
    this.tweens.add({ targets: title, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    return this.makeCard('play', [title], title);
  }

  // A wide card: its icon on the left (fitting the card's height), the title and the lines
  // of description, all straight and left-aligned.
  wideCard(key, icon, title, lines, extra = []) {
    const { w, h } = CARDS[key];
    const left = -w / 2;
    const size = Math.min(h - 44, 150);
    icon.setPosition(left + 36 + size / 2, 0);
    icon.setScale(size / Math.max(icon.width, icon.height));
    const textX = left + 76 + size;
    const titleY = -(lines.length * 30) / 2 - 4;
    const titleTxt = this.cardTitle(textX, titleY, title, 38, 0);
    const lineTxts = lines.map((line, i) => uiText(this, textX + 2, titleY + 44 + i * 30, line, 19).setOrigin(0, 0.5));
    const room = w / 2 - textX - 22;
    for (const txt of [titleTxt, ...lineTxts]) {
      if (txt.width > room) txt.setScale(room / txt.width);
    }
    return this.makeCard(key, [icon, ...extra, titleTxt, ...lineTxts], titleTxt);
  }

  // A gentle sway for a card's icon.
  sway(target, degrees, duration) {
    this.tweens.add({ targets: target, angle: { from: -degrees, to: degrees }, duration, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  makeNormalCard() {
    const ball = this.add.image(0, 0, 'ball');
    this.tweens.add({ targets: ball, angle: 360, duration: 3000, repeat: -1 });
    return this.wideCard('normal', ball, t('menu.normal'), [t('menu.normal.line1'), t('menu.normal.line2')]);
  }

  makeTournamentCard() {
    const trophy = this.add.image(0, 0, 'trophy');
    this.sway(trophy, 6, 1100);
    return this.wideCard('tournament', trophy, t('menu.tournament'), [t('menu.tournament.line1'), t('menu.tournament.line2')]);
  }

  // Career: the coach in his suit; the lines say where the saved career is, if there's one.
  makeCareerCard() {
    const career = loadCareer();
    const coach = this.add.image(0, 0, 'coach');
    this.sway(coach, 4, 900);
    const lines = career
      ? [t('menu.career.continue', { season: career.season, team: TEAM_BY_ID[career.userId].short }), t('menu.career.line2')]
      : [t('menu.career.line1'), t('menu.career.line2')];
    return this.wideCard('career', coach, t('menu.career'), lines);
  }

  makeEditorCard() {
    const pencil = this.add.image(0, 0, 'pencil');
    this.sway(pencil, 8, 800);
    return this.wideCard('editor', pencil, t('menu.editor'), [t('menu.editor.line1'), t('menu.editor.line2')]);
  }

  // Campeonato's LIGA card: opens the page where you pick Primera or B Nacional.
  makeLeaguesCard() {
    const table = this.add.image(0, 0, 'standings');
    this.sway(table, 3, 1200);
    return this.wideCard('leagues', table, t('menu.league'), [t('menu.leagues.sub')]);
  }

  // key: 'league' (Primera) or 'leagueB': a row of the leagues list with the Argentine flag.
  makeLeagueCard(key) {
    const b = key === 'leagueB';
    const saved = loadLeague(b ? LEAGUE_KEYS.b : LEAGUE_KEYS.primera);
    const name = `${NATION_BY_ID.argentina.short} · ${t(b ? 'menu.leagueB' : 'team.group.primera')}`;
    const about = t(b ? 'menu.leagueB.sub' : 'menu.league.sub');
    return this.leagueRow(key, 'argentina', name, about, this.leagueProgress(saved) ?? t(b ? 'menu.leagueB.more' : 'menu.league.more'), !!this.leagueProgress(saved));
  }

  // Another country's league: its flag and name, and where the saved one is.
  makeWorldLeagueCard(key) {
    const league = WORLD_LEAGUE_BY_ID[countryOf(key)];
    const saved = loadLeague(worldLeagueKey(league.id));
    const rules = WORLD_RULES[league.id];
    const about = t(`world.short.${rules.system}`, { n: league.teams.length });
    // The places for the continental cups, if there's no league going on.
    const [[a, n], [b, m]] = Object.entries(rules.spots);
    const cups = t('menu.world.cups', { n, a: t(`clubCup.${a}`), m, b: t(`clubCup.${b}`) });
    const progress = this.leagueProgress(saved);
    return this.leagueRow(key, league.nation, NATION_BY_ID[league.nation].short, about, progress ?? cups, !!progress);
  }

  // What a league row says under its name: the matchday or playoff round of the saved
  // league, or what the league is like.
  leagueStatus(saved, idle) {
    return this.leagueProgress(saved) ?? idle;
  }

  // Where a saved league is ("Seguir: fecha 3 de 38", a playoff round), or null.
  leagueProgress(saved) {
    if (!saved || isLeagueFinished(saved)) return null;
    if (saved.stage === 'zones' && isWorld(saved)) {
      // Each tournament of another country's league counts its own matchdays.
      const phase = currentPhase(saved);
      const line = t('menu.league.continue', { round: saved.round - phase.from + 1, total: phase.to - phase.from });
      return phase.key === 'regular' ? line : `${t(`world.phase.${phase.key}`)} · ${line}`;
    }
    if (saved.stage === 'zones') return t('menu.league.continue', { round: saved.round + 1, total: totalRounds(saved) });
    const roundKey = playoffRoundKey(saved, saved.rounds.length - 1);
    return roundKey ? t(roundKey) : roundName(currentPlayoffRound(saved).length * 2);
  }

  // A row of the leagues list: the big flag on the left, the name and two lines: what the
  // league is like and either where the saved one is (yellow) or something more about it.
  leagueRow(key, nationId, name, about, more, going = false) {
    const { w, h } = CARDS[key];
    const left = -w / 2;
    const flag = this.add.image(0, 0, flagTexture(this, nationId));
    flag.setScale((h * 0.5) / flag.height);
    flag.setPosition(left + 30 + flag.displayWidth / 2, 0);
    const textX = left + 58 + flag.displayWidth;
    const title = this.cardTitle(textX, -h * 0.22, name, 36, 0);
    const line1 = uiText(this, textX + 2, h * 0.1, about, 20).setOrigin(0, 0.5);
    const line2 = uiText(this, textX + 2, h * 0.3, more, 19, going ? PALETTE.yellow : '#e8ebf1').setOrigin(0, 0.5);
    const room = w / 2 - textX - 22;
    for (const txt of [title, line1, line2]) {
      if (txt.width > room) txt.setScale(room / txt.width);
    }
    return this.makeCard(key, [flag, title, line1, line2], title);
  }

  // Campeonato's COPAS card: opens the page with the nations cup and the two club cups.
  makeCupsCard() {
    const cup = this.add.image(0, 0, 'worldCup');
    this.sway(cup, 6, 1100);
    return this.wideCard('cups', cup, t('menu.cups'), [t('menu.cups.sub')]);
  }

  // A cup's card: its trophy, its name and a line under it.
  cupRow(key, texture, name, status) {
    const pic = this.add.image(0, 0, texture);
    this.sway(pic, 5, 1200);
    return this.wideCard(key, pic, name, [status]);
  }

  // COPAS DE AMÉRICA / COPAS DE EUROPA: the two trophies side by side.
  makeRegionCard(key, textures) {
    const pics = textures.map((tex, i) => this.add.image((i - 0.5) * 96, i ? 10 : 0, tex).setScale(i ? 0.9 : 1));
    const pair = this.add.container(0, 0, pics).setSize(200, 190);
    this.sway(pair, 4, 1300);
    return this.wideCard(key, pair, t(`menu.${key}`), [t(`menu.${key}.sub`)]);
  }

  // kind: 'lib' (Copa Libertad) or 'sud' (Copa Sudamérica); shows where its saved cup is.
  makeClubCupCard(kind) {
    const saved = loadClubCup(kind);
    const subText = saved && !isClubCupFinished(saved)
      ? t('menu.cup.continue', { stage: clubStageLabel(saved).split(' · ')[0] })
      : t(`menu.${kind}.sub`);
    return this.cupRow(kind, `${kind}Cup`, t(`clubCup.${kind}`), subText);
  }

  // The European cups and the custom one (src/cup/tournament.js).
  makeTourCard(kind, texture) {
    const saved = loadTournament(kind);
    const subText = saved && !isTourFinished(saved)
      ? t('menu.cup.continue', { stage: tourStageLabel(saved) })
      : t(`menu.${kind}.sub`);
    return this.cupRow(kind, texture, t(`clubCup.${kind}`), subText);
  }

  // The nations cup: the world cup trophy.
  makeCupCard() {
    const saved = loadCup();
    const subText = saved && !isCupFinished(saved)
      ? t('menu.cup.continue', { stage: stageLabel(saved).split(' · ')[0] })
      : t('menu.cup.sub');
    return this.cupRow('cup', 'worldCup', t('menu.cup'), subText);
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

    // White texts can't be read on the lime: there they go dark and without outline.
    const lit = active || color === COLORS.yellow;
    if (lit !== card.lit) {
      card.lit = lit; // every change draws the texts again: only when it's needed
      title.setColor(lit ? PALETTE.ink : PALETTE.white).setStroke(PALETTE.ink, lit ? 0 : 7);
      for (const line of card.lines) {
        const look = line.getData('look');
        line.setColor(lit ? PALETTE.ink : look.color).setStroke(PALETTE.ink, lit ? 0 : look.stroke);
      }
    }
    // A lit card grows a little; it never tilts.
    this.tweens.killTweensOf(container);
    this.tweens.add({
      targets: container, scale: active ? 1.03 : 1, alpha: 1,
      duration: 160, ease: 'Back.Out',
    });
  }

  // ---------- pages ----------

  // Shows one page's cards, its title and (except on the cover) the back button.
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
      if (on && !silent) card.container.setScale(0.9).setAlpha(0);
    }
    const home = page === 'home';
    this.logo.setVisible(home);
    this.hints.forEach((hint) => hint.setVisible(home && SHOW_KEY_HINTS));
    this.pageRibbon.removeAll(true);
    if (PAGES[page].title) {
      const title = t(PAGES[page].title);
      this.pageRibbon.add(ribbon(this, 0, 0, title, Math.min(540, title.length * 24 + 80), 52));
    }
    this.backBtn.setVisible(!home);
    this.listCover.setVisible(!!PAGES[page].list);
    this.listScroll = 0;
    this.drag = null;
    this.scrollList(0);
    if (!PAGES[page].list) this.scrollBar.clear();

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
    this.showFocused(key);
    for (const card of Object.values(this.cards)) {
      if (CARDS[card.key].page === this.page) this.drawCard(card, card.key === key);
    }
  }

  // Back button or Esc: up one page (nothing on the cover).
  goBack() {
    const parent = PAGES[this.page]?.parent;
    if (!parent || this.leaving) return;
    unlockAudio();
    this.showPage(parent, false, this.pageCard(this.page));
  }

  // The card that opens a page (to focus it when coming back).
  pageCard(page) {
    return page === 'main' ? 'play' : page;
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
    if (PAGE_CARDS.includes(key)) return this.showPage(key);
    sfx.confirm();
    // The leagues and the cups pick up where you left off, or start by choosing a team.
    // A normal match starts by choosing both teams; difficulty and power-ups come right after.
    if (key === 'editor') goTo(this, 'Editor', {});
    else if (key === 'career') goTo(this, loadCareer() ? 'Career' : 'TeamSelect', loadCareer() ? {} : { purpose: 'career' });
    else if (key === 'league') goTo(this, loadLeague() ? 'League' : 'TeamSelect', {});
    else if (key === 'leagueB') {
      const storage = LEAGUE_KEYS.b;
      goTo(this, loadLeague(storage) ? 'League' : 'TeamSelect', loadLeague(storage) ? { storage } : { purpose: 'leagueB' });
    }
    else if (key === 'cup') goTo(this, loadCup() ? 'Cup' : 'NationSelect', {});
    else if (WORLD_KEYS.includes(key)) {
      const country = countryOf(key);
      const storage = worldLeagueKey(country);
      goTo(this, ...(loadLeague(storage) ? ['League', { storage }] : ['TeamSelect', { purpose: 'leagueWorld', country }]));
    }
    else if (key === 'lib' || key === 'sud') goTo(this, ...(loadClubCup(key) ? ['ClubCup', { kind: key }] : ['TeamSelect', { purpose: key }]));
    else if (key === 'ucl' || key === 'uel') goTo(this, ...(loadTournament(key) ? ['Tournament', { kind: key }] : ['TeamSelect', { purpose: key }]));
    else if (key === 'custom') goTo(this, ...(loadTournament(key) ? ['Tournament', { kind: key }] : ['CustomCup', {}]));
    else if (key === 'normal') goTo(this, 'TeamSelect', { purpose: 'friendly', mode: 'bot', level: this.registry.get('botLevel') ?? 'medium' });
  }
}

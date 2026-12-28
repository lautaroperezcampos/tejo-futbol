import * as Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, PALETTE, WIN_GOALS, FRIENDLY_LENGTHS, PITCHES, WORLD_RULES } from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import {
  titleText, uiText, button, goTo, wipeIn, playMenuMusic, optionsButton, sportsCard, levelBadge, levelOf, starsOf, menuBackground,
  backButton, tabBar, groupStepper, SHOW_KEY_HINTS, BACK_POS,
} from '../ui.js';
import { tallY, STRETCH, GROW } from '../mobile.js';
import { sfx, unlockAudio } from '../sound.js';
import { TEAMS, CUSTOM_CLUBS, TEAM_BY_ID, pickKits, kitChoice, setKitChoice } from '../league/teams.js';
import { B_TEAMS } from '../league/teamsB.js';
import { newLeague, saveLeague, LEAGUE_KEYS, worldLeagueKey } from '../league/league.js';
import { WORLD_LEAGUE_BY_ID } from '../league/worldTeams.js';
import { NATION_BY_ID, CONFEDERATIONS } from '../cup/nations.js';
import { flagTexture } from '../cup/flags.js';
import { allClubGroups, groupLabel } from '../league/clubGroups.js';
import { newClubCup, saveClubCup } from '../cup/clubCup.js';
import { cupClubs, COUNTRIES, COUNTRY_FLAG } from '../cup/clubs.js';
import { newTournament, saveTournament, euroCupClubs, EURO_KINDS } from '../cup/tournament.js';
import { EURO_NATION } from '../league/worldTeams.js';
import SetupPanel from '../setupPanel.js';
import { newCareer } from '../career/career.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';

const CX = GAME_W / 2;
// Every y goes through tallY, so on a phone the screen fills from top to bottom (src/mobile.js).
const CARD = { x: 50, y: tallY(170), w: GAME_W - 100, h: 520 * STRETCH };
// The strip of kits: rows of perRow (12 for the B's 36 clubs), and the tabs above it.
const STRIP = {
  top: tallY(794), perRow: 10, step: Math.round(68 * Math.min(GROW, 1.1)), rowGap: 64 * STRETCH, thumbScale: 0.36 * GROW, tabsY: tallY(724),
};
// The button that picks the club: big, and it breathes a little so it's easy to spot.
const CHOOSE = { y: tallY(1030), w: 540 * GROW, h: 86 * GROW, font: Math.round(32 * GROW), pulse: 1.04 };

// Friendlies: the CLUBS / NATIONS switch, on top of the card, and the nation's flag.
const TYPES = ['clubs', 'nations'];
const TYPE_TABS = { x: CX + (GROW > 1 ? 48 : 0), y: CARD.y + 38 * GROW, w: Math.round(190 * GROW), h: Math.round(44 * GROW), gap: 10, fontSize: Math.round(20 * GROW) };
const FLAG = { x: CX - (GROW > 1 ? 264 : 232), y: tallY(372) + 6 * GROW, scale: 0.46 * Math.min(GROW, 1.1), thumb: 0.26, perRow: 8, step: 90 };

// One line under the stars, by how strong the club is (the giants abroad aren't Argentine).
function tagline(strength, country = 'ARG') {
  if (strength >= 0.9) return t(country === 'ARG' ? 'team.tag1' : 'team.tag1Abroad');
  if (strength >= 0.75) return t('team.tag2');
  if (strength >= 0.55) return t('team.tag3');
  return t('team.tag4');
}

// FIFA-style club picker (same look as the cup's NationSelectScene): a big card with the
// selected club (home and away kits, level, stars) and a strip with the kits below.
// Left/right browse the clubs, up/down jump between the rows of the strip. When there's
// more than one group of clubs (Primera, B Nacional, the user's own), tabs above the strip
// switch between them (Q / E, L1 / R1, or a click).
// For a league you pick one club. For a friendly (1 vs 1 or vs bot) you pick
// two: first player 1's, then player 2's (or the bot's); each can be a club or a national
// team (this.type, switched on top of the card or with Tab / Y).
export default class TeamSelectScene extends Phaser.Scene {
  constructor() {
    super('TeamSelect');
  }

  // data.purpose: 'league' (Primera, the default) | 'leagueB' | 'leagueWorld' (another
  // country's league, data.country) | 'lib' | 'sud' (the club cups, src/cup/clubCup.js) |
  // 'friendly';
  // friendlies also get data.mode ('pvp' | 'bot') and data.level (bot difficulty).
  init(data) {
    this.purpose = data.purpose ?? 'league';
    this.country = data.country ?? null;
    this.friendly = { mode: data.mode, level: data.level };
    this.picks = [];
    this.rivalSide = null; // the kit picked for the rival (null: the one that clashes less)
    this.euroGroups = null;
    this.setup = null;
    this.index = 0;
    this.groupIndex = 0;
    this.type = 'clubs';
  }

  // The groups of clubs this picker offers. The club cups: only their clubs, one tab per
  // country (labelled with its code, `text`).
  get groups() {
    if (this.purpose === 'lib' || this.purpose === 'sud') {
      const clubs = cupClubs(this.purpose).map((id) => TEAM_BY_ID[id]);
      return COUNTRIES
        .map((code) => ({ nation: COUNTRY_FLAG[code], flag: COUNTRY_FLAG[code], teams: clubs.filter((club) => (club.country ?? 'ARG') === code) }))
        .filter((group) => group.teams.length);
    }
    if (EURO_KINDS.includes(this.purpose)) {
      // Who qualifies reads the saved leagues: worked out once.
      if (this.euroGroups) return this.euroGroups;
      const clubs = euroCupClubs(this.purpose).map((id) => TEAM_BY_ID[id]);
      this.euroGroups = Object.entries(EURO_NATION)
        .map(([code, nation]) => ({ nation, flag: nation, teams: clubs.filter((club) => club.country === code) }))
        .filter((group) => group.teams.length);
      return this.euroGroups;
    }
    if (this.purpose === 'leagueWorld') {
      const league = WORLD_LEAGUE_BY_ID[this.country];
      return [{ text: NATION_BY_ID[league.nation].short, teams: league.teams.map((id) => TEAM_BY_ID[id]) }];
    }
    const primera = { label: 'team.group.primera', teams: TEAMS };
    const b = { label: 'team.group.b', teams: B_TEAMS };
    const mine = CUSTOM_CLUBS.length ? [{ label: 'team.group.custom', teams: CUSTOM_CLUBS }] : [];
    if (this.purpose === 'league') return [primera];
    // The career: every club of every league (and the user's own).
    if (this.purpose === 'career') return allClubGroups();
    if (this.purpose === 'leagueB') return [b];
    // A normal match: every club of the game, or the national teams by continent.
    if (this.type === 'nations') {
      return CONFEDERATIONS.map((conf) => ({ text: conf.label, teams: conf.ids.map((id) => NATION_BY_ID[id]) }));
    }
    return allClubGroups();
  }

  get teams() {
    return this.groups[this.groupIndex].teams;
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    playMenuMusic(this);
    menuBackground(this, 0.6);

    this.titleTxt = titleText(this, CX, tallY(72), '', Math.round(50 * GROW));
    this.subTxt = uiText(this, CX, tallY(132), '', Math.round(19 * GROW), PALETTE.yellow);
    optionsButton(this, GAME_W - 48, tallY(48));
    backButton(this, () => { if (!this.setup) this.back(); });

    this.makeCard();
    this.makeStrip();
    this.makeTypeTabs();
    this.chooseBtn = button(this, CX, CHOOSE.y, CHOOSE.w, CHOOSE.h, '', () => this.confirm(), CHOOSE.font);
    this.chooseBtn.setPrimary(true);
    this.tweens.add({
      targets: this.chooseBtn.container, scale: CHOOSE.pulse, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut',
    });
    uiText(this, CX, tallY(GAME_H - 20), t('team.hint'), 16).setVisible(SHOW_KEY_HINTS);

    this.updateTitles();
    this.show();

    const onKey = (event) => {
      unlockAudio();
      if (this.setup) {
        this.setup.key(event.code);
        return;
      }
      const n = this.teams.length;
      const row = this.perRow;
      const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row, ArrowDown: row, KeyA: -1, KeyD: 1, KeyW: -row, KeyS: row };
      if (moves[event.code]) this.select((this.index + moves[event.code] + n) % n);
      else if (event.code === 'KeyC') this.swapKit();
      else if (event.code === 'Tab') {
        event.preventDefault?.();
        this.setType(this.type === 'clubs' ? 'nations' : 'clubs');
      } else if (event.code === 'KeyQ') this.switchGroup(-1);
      else if (event.code === 'KeyE') this.switchGroup(1);
      else if (event.code === 'Enter' || event.code === 'Space') this.confirm();
      else if (event.code === 'Escape') this.back();
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
  }

  get team() {
    return this.teams[this.index];
  }

  // The B's 36 clubs go in rows of 12, smaller.
  get perRow() {
    if (this.type === 'nations') return FLAG.perRow;
    return this.teams.length > 30 ? 12 : STRIP.perRow;
  }

  // ---------- building ----------

  makeCard() {
    sportsCard(this, CARD);

    this.homeKit = this.add.image(CX - 60, tallY(345), kitTexture(this, this.team.home, '10')).setScale(1.7 * GROW);
    this.tweens.add({ targets: this.homeKit, y: tallY(345) - 12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    // The small kit is the other one: tapping it (or C) swaps them in a friendly.
    this.awayKit = this.add.image(CX + 215, tallY(372), kitTexture(this, this.team.away, '10')).setScale(0.95 * GROW);
    this.otherKitText = uiText(this, CX + 215, tallY(372) + 74 * GROW, t('team.away'), Math.round(15 * GROW), '#aeb6c6');
    this.badge = levelBadge(this, CARD.x + 78, CARD.y + 84);
    this.flag = this.add.image(FLAG.x, FLAG.y, flagTexture(this, 'argentina')).setAngle(-4).setScale(FLAG.scale).setVisible(false);

    this.nameText = titleText(this, CX, tallY(530), '', Math.round(50 * GROW));
    this.starsText = uiText(this, CX, tallY(592), '', Math.round(30 * GROW), PALETTE.yellow);
    this.tagText = uiText(this, CX, tallY(645), '', Math.round(18 * GROW), '#aeb6c6');

    // Big arrows on the sides of the card.
    for (const dir of [-1, 1]) {
      const ax = dir < 0 ? CARD.x - 4 : CARD.x + CARD.w + 4;
      const arrow = titleText(this, ax, CARD.y + CARD.h / 2, dir < 0 ? '◀' : '▶', 44, PALETTE.yellow);
      this.tweens.add({ targets: arrow, x: ax + dir * 6, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      const zone = this.add.zone(ax, CARD.y + CARD.h / 2, 70, 120).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.select((this.index + dir + this.teams.length) % this.teams.length));
    }
    // The card itself doesn't pick the team (the button does): a tap that missed the small
    // kit used to pick it by accident.
    if (this.purpose !== 'friendly') return;
    const swapZone = this.add.zone(this.awayKit.x, this.awayKit.y + 25 * GROW, 160 * GROW, 200 * GROW)
      .setInteractive({ useHandCursor: true });
    swapZone.on('pointerdown', () => this.swapKit());
  }

  // CLUBS / NATIONS, only for a friendly.
  makeTypeTabs() {
    if (this.purpose !== 'friendly') return;
    const labels = TYPES.map((type) => t(`custom.type.${type}`));
    this.typeTabs = tabBar(this, TYPE_TABS.x, TYPE_TABS.y, labels, TYPES.indexOf(this.type), (i) => this.setType(TYPES[i]), TYPE_TABS);
  }

  setType(type) {
    if (this.purpose !== 'friendly' || type === this.type) return;
    this.type = type;
    this.typeTabs.set(TYPES.indexOf(type));
    this.groupIndex = 0;
    this.setGroup(0);
  }

  // The home kits (the flags, for national teams) of the current group in rows; click one to see it, click it again to
  // pick it. Rebuilt when the group changes.
  makeStrip() {
    this.stripParts?.forEach((part) => part.destroy());
    this.stripParts = [];
    const perRow = this.perRow;
    const nations = this.type === 'nations';
    const step = nations ? FLAG.step : perRow > 10 ? 58 : STRIP.step;
    const scale = perRow > 10 ? 0.31 : STRIP.thumbScale;
    const left = CX - ((perRow - 1) * step) / 2;
    this.thumbs = this.teams.map((team, i) => {
      const x = left + (i % perRow) * step;
      const y = STRIP.top + Math.floor(i / perRow) * STRIP.rowGap;
      const frame = this.add.graphics();
      const img = this.add.image(0, 0, nations ? flagTexture(this, team.id) : kitTexture(this, team.home, '')).setScale(nations ? FLAG.thumb : scale);
      const thumb = this.add.container(x, y, [frame, img]);
      const zone = this.add.zone(x, y, step, STRIP.rowGap - 6).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => (i === this.index ? this.confirm() : this.select(i)));
      this.stripParts.push(thumb, zone);
      return { thumb, frame, radius: step / 2 - 3, flag: nations ? img : null };
    });
    const rows = Math.ceil(this.teams.length / perRow);
    this.counter = uiText(this, CX, STRIP.top + (rows - 1) * STRIP.rowGap + 44 * GROW, '', Math.round(16 * GROW), '#aeb6c6');
    this.stripParts.push(this.counter);
    this.makeTabs();
  }

  // Tabs over the strip when there's more than one group (Primera · B Nacional · Mis
  // clubes): tap one, or Q / E (L1 / R1).
  makeTabs() {
    this.tabParts?.forEach((part) => part.destroy());
    this.tabParts = [];
    if (this.groups.length < 2) return;
    // Every league of the game: too many for tabs, an arrow on each side instead.
    if (this.type === 'nations' || this.groups.length > 10 || this.groups.every((group) => group.flag)) {
      const group = this.groups[this.groupIndex];
      const flag = group.flag ? flagTexture(this, group.flag) : null;
      this.tabParts = groupStepper(this, CX, STRIP.tabsY, groupLabel(group), flag, this.groupIndex, this.groups.length, (i) => this.setGroup(i)).parts;
      return;
    }
    // Many tabs (the club cups' countries) get small ones, so they fit in a row.
    const small = this.groups.length > 4 ? { w: 72, h: 52, gap: 6, fontSize: 20 } : {};
    const labels = this.groups.map((g) => groupLabel(g));
    const tabs = tabBar(this, CX, STRIP.tabsY, labels, this.groupIndex, (i) => this.setGroup(i), small);
    this.tabParts = tabs.parts;
  }

  switchGroup(dir) {
    this.setGroup(this.groupIndex + dir);
  }

  setGroup(index) {
    if (this.groups.length < 2) return;
    sfx.select();
    this.groupIndex = (index + this.groups.length) % this.groups.length;
    this.index = 0;
    this.rivalSide = null;
    this.tag?.destroy();
    this.tag = null;
    this.makeStrip();
    this.show();
  }

  updateTitles() {
    this.rivalSide = null;
    this.showKits(); // after player 1 picks, the kits shown are the rival's
    if (this.purpose !== 'friendly') {
      this.titleTxt.setText(t('team.title.league'));
      const sub = {
        leagueB: 'team.sub.leagueB', lib: 'team.sub.clubCup', sud: 'team.sub.clubCup', ucl: 'team.sub.clubCup', uel: 'team.sub.clubCup', career: 'team.sub.career',
      }[this.purpose] ?? 'team.sub.league';
      const n = this.purpose === 'leagueWorld' ? this.teams.length : 0;
      this.subTxt.setText(this.purpose === 'leagueWorld'
        ? t(`world.short.${WORLD_RULES[this.country].system}`, { n })
        : t(sub, { cup: t(`clubCup.${this.purpose}`) }));
      return;
    }
    const vsBot = this.friendly.mode === 'bot';
    if (this.picks.length === 0) {
      this.titleTxt.setText(t('team.title.p1'));
      this.subTxt.setText(t(vsBot ? 'team.sub.p1.bot' : 'team.sub.p1.pvp'));
    } else {
      this.titleTxt.setText(t(vsBot ? 'team.title.rival' : 'team.title.p2'));
      // On a phone the back button (not Esc) changes player 1's club.
      this.subTxt.setText(t(SHOW_KEY_HINTS ? 'team.sub.p2' : 'team.sub.p2.touch', { team: this.picks[0].short }));
    }
  }

  // ---------- selection ----------

  select(index) {
    if (index === this.index) return;
    this.index = index;
    this.rivalSide = null;
    sfx.select();
    this.show();
  }

  show() {
    const team = this.team;
    this.thumbs.forEach(({ thumb, frame, radius, flag }, i) => {
      const on = i === this.index;
      frame.clear();
      if (on && flag) {
        const w = flag.displayWidth + 8;
        const h = flag.displayHeight + 8;
        frame.fillStyle(COLORS.ink, 1);
        frame.fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 8);
        frame.fillStyle(COLORS.yellow, 1);
        frame.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
      } else if (on) {
        frame.fillStyle(COLORS.ink, 1);
        frame.fillCircle(2, 4, radius);
        frame.fillStyle(COLORS.yellow, 1);
        frame.fillCircle(0, 0, radius);
      }
      this.tweens.killTweensOf(thumb);
      this.tweens.add({ targets: thumb, scale: on ? 1.2 : 0.95, duration: 150, ease: 'Back.Out' });
      thumb.setDepth(on ? 2 : 1).setAlpha(on ? 1 : 0.8);
    });
    this.counter.setText(`${this.index + 1} / ${this.teams.length}`);

    this.showKits();
    // Clubs go by their code (no real names); the city goes with the tagline.
    const name = team.short.toUpperCase();
    this.nameText.setText(name).setFontSize(name.length > 12 ? 42 : 50);
    this.starsText.setText(starsOf(team.strength));
    const nation = this.type === 'nations';
    this.flag.setVisible(nation);
    if (nation) this.flag.setTexture(flagTexture(this, team.id));
    const cups = team.titles ? `${t('nation.worldCups')}: ${team.titles}` : t('nation.noCups');
    const line = nation ? cups : tagline(team.strength, team.country);
    this.tagText.setText(team.city ? `${team.city.toUpperCase()}  ·  ${line}` : line);
    this.tagText.setScale(Math.min(1, (CARD.w - 40) / this.tagText.width));
    this.badge.setLevel(levelOf(team.strength));
    this.chooseBtn.container.list[1].setText(t('common.choose', { team: team.short }));

    // Little pop when the club changes.
    // (Only the pop tween is stopped: the home kit keeps its bobbing one.)
    this.homePop?.stop();
    this.tweens.killTweensOf(this.awayKit);
    this.homeKit.setScale(1.45 * GROW);
    this.homePop = this.tweens.add({ targets: this.homeKit, scale: 1.7 * GROW, duration: 260, ease: 'Back.Out' });
    this.awayKit.setScale(0.75 * GROW);
    this.tweens.add({ targets: this.awayKit, scale: 0.95 * GROW, duration: 260, ease: 'Back.Out' });
  }

  // The kit the team on the card will wear. In a friendly you can swap it, for your club and
  // for the rival (which starts with the one that looks less like yours). In leagues, cups
  // and the career it depends on where you play (matchKits), so both kits are just shown.
  kitSide() {
    const team = this.team;
    if (this.purpose !== 'friendly') return 'home';
    if (!this.picks.length) return kitChoice(team.id);
    return pickKits(this.picks[0], team, 'home', this.rivalSide).away === team.away ? 'away' : 'home';
  }

  // Big kit: the one it'll wear; small one: the other, "USAR ..." when you can swap.
  showKits() {
    const team = this.team;
    const side = this.kitSide();
    const other = side === 'home' ? 'away' : 'home';
    this.homeKit.setTexture(kitTexture(this, team[side], '10'));
    this.awayKit.setTexture(kitTexture(this, team[other], '10'));
    const label = t(other === 'away' ? 'team.away' : 'editor.home');
    this.otherKitText.setText(this.purpose === 'friendly' ? t('team.useKit', { kit: label }) : label);
  }

  swapKit() {
    if (this.setup || this.purpose !== 'friendly') return;
    const team = this.team;
    const own = this.picks[0] ?? team;
    // Your own club (also against itself: then the rival gets the kit you leave).
    if (own.id === team.id) setKitChoice(team.id, kitChoice(team.id) === 'home' ? 'away' : 'home');
    else this.rivalSide = this.kitSide() === 'home' ? 'away' : 'home';
    sfx.select();
    this.showKits();
    this.homePop?.stop();
    this.homeKit.setScale(1.45 * GROW);
    this.homePop = this.tweens.add({ targets: this.homeKit, scale: 1.7 * GROW, duration: 260, ease: 'Back.Out' });
  }

  // Esc: undo player 1's pick, or leave.
  back() {
    if (this.purpose === 'friendly' && this.picks.length) {
      this.picks.pop();
      this.tag?.destroy();
      this.tag = null;
      sfx.back();
      this.updateTitles();
      return;
    }
    goTo(this, 'Menu');
  }

  openSetup(opts) {
    this.setup = new SetupPanel(this, { ...opts, onClosed: () => { this.setup = null; } });
  }

  // Small "J1" tag on the strip kit player 1 picked.
  addTag(index) {
    const { thumb } = this.thumbs[index];
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(-22, -12, 44, 24, 8);
    g.fillStyle(COLORS.p1, 1);
    g.fillRoundedRect(-19, -9, 38, 18, 6);
    const label = uiText(this, 0, 0, t('team.p1Tag'), 14);
    this.tag = this.add.container(thumb.x + 20, thumb.y - 26, [g, label]).setDepth(5).setAngle(8);
  }

  confirm() {
    if (this.leaving || this.setup) return;
    unlockAudio();
    sfx.confirm();
    const index = this.index;

    if (this.purpose === 'career') {
      const team = this.teams[index];
      this.openSetup({
        icons: [{ texture: kitTexture(this, team.home, '10'), scale: 0.55 }],
        subtitle: t('team.careerSetup', { team: team.short }),
        difficulty: 'medium',
        onStart: ({ difficulty, hazards }) => {
          newCareer(team.id, difficulty, hazards);
          goTo(this, 'Career');
        },
      });
      return;
    }

    if (this.purpose === 'lib' || this.purpose === 'sud') {
      const team = this.teams[index];
      const kind = this.purpose;
      this.openSetup({
        icons: [{ texture: kitTexture(this, team.home, '10'), scale: 0.55 }],
        subtitle: t('team.clubCupSetup', { team: team.short, cup: t(`clubCup.${kind}`) }),
        difficulty: 'medium',
        onStart: ({ difficulty, hazards }) => {
          saveClubCup(newClubCup(kind, team.id, { difficulty, hazards }));
          goTo(this, 'ClubCup', { kind });
        },
      });
      return;
    }

    if (EURO_KINDS.includes(this.purpose)) {
      const team = this.teams[index];
      const kind = this.purpose;
      this.openSetup({
        icons: [{ texture: kitTexture(this, team.home, '10'), scale: 0.55 }],
        subtitle: t('team.euroCupSetup', { team: team.short, cup: t(`clubCup.${kind}`) }),
        difficulty: 'medium',
        onStart: ({ difficulty, hazards }) => {
          saveTournament(newTournament({ kind, userId: team.id, difficulty, hazards }));
          goTo(this, 'Tournament', { kind });
        },
      });
      return;
    }

    if (this.purpose !== 'friendly') {
      const team = this.teams[index];
      this.openSetup({
        icons: [{ texture: kitTexture(this, team.home, '10'), scale: 0.55 }],
        subtitle: t('team.leagueSetup', { team: team.short }),
        difficulty: 'medium',
        onStart: ({ difficulty, hazards }) => {
          if (this.purpose === 'leagueWorld') {
            saveLeague(newLeague(team.id, difficulty, hazards, { format: 'world', country: this.country }));
            goTo(this, 'League', { view: 'table', storage: worldLeagueKey(this.country) });
            return;
          }
          const format = this.purpose === 'leagueB' ? 'b' : 'primera';
          saveLeague(newLeague(team.id, difficulty, hazards, { format }));
          goTo(this, 'League', { view: 'table', storage: format === 'b' ? LEAGUE_KEYS.b : LEAGUE_KEYS.primera });
        },
      });
      return;
    }

    this.picks.push(this.teams[index]);
    if (this.picks.length === 1) {
      this.addTag(index);
      this.updateTitles();
      return;
    }
    // Both may pick the same team: the second one then wears the alternative kit.
    const [t1, t2] = this.picks;
    const p2Kit = this.rivalSide;
    const kits = pickKits(t1, t2, 'home', p2Kit);
    const vsBot = this.friendly.mode === 'bot';
    // 1 vs 1: they pick which end player 1 defends (player 2 gets the other); it stays
    // the same for the whole match and is remembered for the next one.
    const sides = [{ id: 'bottom', label: t('setup.bottom') }, { id: 'top', label: t('setup.top') }];
    const sideRow = vsBot ? [] : [{
      key: 'p1Side', label: t('setup.side'), values: sides, index: this.registry.get('p1Side') === 'top' ? 1 : 0,
    }];
    // How long the match is: one row picks goals or time, the next one how many (both
    // remembered). Each mode keeps its own amount while switching back and forth.
    const lengthsOf = (mode) => FRIENDLY_LENGTHS.filter((l) => (mode === 'goals' ? l.goals : l.minutes)).map((l) => ({
      id: l, label: l.goals ? t('setup.goals', { n: l.goals }) : t(l.minutes === 1 ? 'setup.minute' : 'setup.minutes', { n: l.minutes }),
    }));
    // Pitch: normal, rain (players slip) or in bad shape (holes and puddles), or random.
    const pitchRow = {
      key: 'pitch', label: t('setup.pitch'), values: PITCHES.map((p) => ({ id: p.id, label: t(`pitch.${p.id}`) })),
      index: Math.max(0, PITCHES.findIndex((p) => p.id === this.registry.get('pitch'))),
    };
    const savedLength = this.registry.get('friendlyLength') ?? FRIENDLY_LENGTHS.find((l) => l.goals === WIN_GOALS);
    const modes = ['goals', 'minutes'];
    const startMode = savedLength.minutes ? 'minutes' : 'goals';
    const amountIndex = {}; // per mode
    for (const mode of modes) {
      const i = lengthsOf(mode).findIndex((v) => v.id === savedLength);
      amountIndex[mode] = i >= 0 ? i : 1;
    }
    const modeRow = {
      key: 'lengthMode', label: t('setup.mode'), index: modes.indexOf(startMode),
      values: [{ id: 'goals', label: t('setup.byGoals') }, { id: 'minutes', label: t('setup.byTime') }],
    };
    const lengthRow = { key: 'length', label: t('setup.length'), values: lengthsOf(startMode), index: amountIndex[startMode] };
    this.openSetup({
      extraRows: [modeRow, lengthRow, ...sideRow, pitchRow],
      onChange: (row) => {
        const mode = modes[modeRow.index];
        if (row === lengthRow) amountIndex[mode] = lengthRow.index;
        if (row !== modeRow) return;
        lengthRow.values = lengthsOf(mode);
        lengthRow.index = amountIndex[mode];
      },
      icons: [
        { texture: kitTexture(this, kits.home, '10'), scale: 0.55 },
        { texture: kitTexture(this, kits.away, '9'), scale: 0.55 },
      ],
      subtitle: `${t1.short} vs ${t2.short}${vsBot ? ' (bot)' : ''}`,
      difficulty: vsBot ? this.friendly.level : null,
      rememberBotLevel: true,
      onStart: ({ difficulty, hazards, p1Side, length, pitch }) => {
        this.registry.set('pitch', pitch);
        if (p1Side) this.registry.set('p1Side', p1Side);
        this.registry.set('friendlyLength', length);
        goTo(this, 'Game', {
          mode: this.friendly.mode,
          level: difficulty ?? this.friendly.level,
          teams: { p1: t1.id, p2: t2.id, p2Kit },
          hazards,
          p1Side,
          goals: length.goals,
          minutes: length.minutes,
          pitch,
        });
      },
      // Back to choosing player 2's team.
      onCancel: () => this.picks.pop(),
    });
  }
}

import * as Phaser from 'phaser';
import {
  GAME_W, GAME_H, FIELD, CORNER_R, MID_Y, CENTER_X, MOUTH_L, MOUTH_R, POST_R, GOAL_DEPTH,
  PLAYER_R, PLAYER_SPEED, KICKOFF_OFFSET, BALL_R, BALL, KICK, WIN_GOALS, GOAL_PAUSE,
  KICKOFF_DELAY, COLORS, STADIUM, PALETTE, FONTS, DASH, HAZARDS, SCORE_BOX, STALL, PITCH, MOBILE_LAYOUT, CROWD_HEAT,
  CLASSIC_CROWD, REWARDS,
} from '../config.js';
import { t, botLevelName } from '../i18n.js';
import { makeTextures, kitTexture, matchCrowd, SPRITE_SCALE } from '../art.js';
import {
  titleText, uiText, titlePlate, goTo, wipeIn, optionsButton, openOptions, iconButton, button, bake,
  drawPlayIcon, drawGearIcon, drawExitIcon, drawPauseIcon, SHOW_KEY_HINTS, fitWidth, MAIN_COLOR,
} from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import {
  playChant, stopChant, pauseChant, resumeChant, stopLoop, pauseLoops, resumeLoops, playSound,
  startMatchMusic, setMatchTeams, changeMatchTrack, stopMatchMusic,
} from '../music.js';
import Bot from '../game/Bot.js';
import { pollPads, pad, padToast, BTN } from '../gamepads.js';
import Particles from '../game/Particles.js';
import Brush from '../game/Brush.js';
import Hazards from '../game/Hazards.js';
import Replay from '../game/Replay.js';
import {
  floatText, drawEyes, drawNetRipple, makeFans, drawCrowd, headingIntoGoal,
} from '../game/juice.js';
import { MATCH_SECONDS, botConfigFor } from '../league/league.js';
import { MOBILE, SCREEN_H, vibrate } from '../mobile.js';
import { countUp, confettiRain } from '../rewards.js';
import TouchControls from '../game/TouchControls.js';
import FirstMatch, { needsFirstMatch } from '../game/FirstMatch.js';
import { mainColor, pickKits, kitsClash, TEAM_BY_ID } from '../league/teams.js';
import { NATION_BY_ID } from '../cup/nations.js';

const TRAIL_LEN = 12;
const CONFETTI = [COLORS.pink, COLORS.yellow, COLORS.cyan, COLORS.p1, 0xffffff];
const FIRE_ON = 0.72; // speed ratio where the ball catches fire...
const FIRE_OFF = 0.55; // ...and where it goes out
const FIRE_COLORS = [0xfff3a0, 0xffd23f, 0xff8a3d, 0xff4757];
const SLOWMO = 0.3;
const REPLAY_CLIP = 1600; // ms of play shown in the replay
const REPLAY_SPEED = 0.6;
const COUNTDOWN_STEP = 550;
// The leg banner of a home-and-away tie shows this long after "¡YA!" (which lasts 560 ms).
const LEG_BANNER_GAP = 750;

// The opening chant is only for this team's matches.
const CHANT_TEAM = 'argentina';
// Whether the next match is played at night.
let nextAtNight = Math.random() < 0.5;

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  // data.mode: 'pvp' | 'bot' | 'league'. Tournament matches (league and cup, mode
  // 'league') also get data.match = {
  //   user, rival, userKit, rivalKit,   teams (clubs or nations) and their kits
  //   difficulty, hazards,              tournament settings
  //   knockout,                         true: a draw at full time goes to golden goal
  //   aggregate: { user, rival },       second leg of a home-and-away tie: the first leg's
  //                                     goals (the tie is level when the totals are)
  //   leg,                              1 / 2 in a home-and-away tie (0 otherwise)
  //   record(userGoals, rivalGoals),    saves the result
  //   back: { scene, data },            where "continuar" goes afterwards
  // }. Friendlies get data.teams = { p1, p2 } (club ids) to wear those teams' kits.
  init(data) {
    this.mode = data.mode ?? 'pvp';
    this.level = data.level ?? 'medium';
    this.match = data.match ?? null;
    // A classic waits for its banner before the first kickoff's countdown.
    this.classicWait = this.match?.classic ? CLASSIC_CROWD.bannerMs : 0;
    this.teams = data.teams ?? null;
    // Ice & soap hazards: a tournament setting, or chosen before each friendly.
    this.hazardsOn = this.match ? !!this.match.hazards : !!data.hazards;
    // Which end player 1 defends (1 vs 1 lets them pick it before the match); player 2 gets
    // the other one. Against the AI and in tournaments the player is always at the bottom.
    this.p1Side = this.mode === 'pvp' && data.p1Side === 'top' ? 'top' : 'bottom';
    // Friendlies: first to `goals`, or `minutes` on the clock. Tournaments always use the
    // league clock (MATCH_SECONDS).
    this.winGoals = data.goals ?? WIN_GOALS;
    this.minutes = !this.match && data.minutes ? data.minutes : null;
    // Pitch (friendlies only): normal, rain or rough; "random" picks one of them now.
    this.pitchChoice = this.match ? 'normal' : data.pitch ?? 'normal';
    this.pitch = this.pitchChoice === 'random'
      ? Phaser.Utils.Array.GetRandom(['normal', 'rain', 'rough'])
      : this.pitchChoice;
    // Day and night take turns; the first match of the session is a coin toss.
    this.night = data.night ?? nextAtNight;
    nextAtNight = !this.night;
    this.endButtons = null;
    this.stallText = null;
    this.rainGfx = null;
    this.goldenGoal = false;
  }

  // Kits and names for both sides: league teams, the teams picked for a friendly, or
  // plain blue/red.
  sides() {
    const m = this.match;
    if (m) return { p1Kit: m.userKit, p2Kit: m.rivalKit, p1Name: m.user.short, p2Name: m.rival.short };
    if (this.teams) {
      // A club or a national team (their ids never repeat).
      const [t1, t2] = [this.teams.p1, this.teams.p2].map((id) => TEAM_BY_ID[id] ?? NATION_BY_ID[id]);
      const kits = pickKits(t1, t2, 'home', this.teams.p2Kit); // player 1 picked first: their kit choice counts
      const botTag = this.mode === 'bot' ? ` (${botLevelName(this.level)})` : '';
      return { p1Kit: kits.home, p2Kit: kits.away, p1Name: t1.short, p2Name: `${t2.short}${botTag}` };
    }
    return {
      p1Kit: { pattern: 'solid', colors: [PALETTE.p1] },
      p2Kit: { pattern: 'solid', colors: [PALETTE.p2] },
      p1Name: t('game.player1'),
      p2Name: this.mode === 'bot' ? t('game.bot', { level: botLevelName(this.level) }) : t('game.player2'),
    };
  }

  // Who fills the stands (matchCrowd in art.js). In leagues, cups and the career, the home
  // side's fans; on neutral ground (the finals and the World Cup) both, each behind its own
  // goal, in its club's usual colours (unless both clubs' look alike: then, in the kits they
  // play in). Friendlies: a bit of everything.
  crowdSections() {
    const m = this.match;
    if (!m?.ground) return null;
    const user = { side: 'bottom', kit: m.userKit };
    const rival = { side: 'top', kit: m.rivalKit };
    if (m.ground === 'neutral') {
      if (kitsClash(m.user.home, m.rival.home)) return [rival, user];
      return [{ ...rival, kit: m.rival.home }, { ...user, kit: m.user.home }];
    }
    return [m.ground === 'user' ? user : rival];
  }

  create() {
    makeTextures(this);
    const m = this.match;
    this.setupCameras();
    wipeIn(this);

    const stands = matchCrowd(this, this.crowdSections(), this.night);
    this.add.image(0, 0, stands.field).setOrigin(0);
    const look = this.night ? STADIUM.night : STADIUM.day;
    this.apronColor = parseInt(look.apron.slice(1), 16);
    this.floorColor = parseInt(look.floor.slice(1), 16);

    this.keys = this.input.keyboard.addKeys({
      w: 'W', a: 'A', s: 'S', d: 'D', space: 'SPACE',
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', enter: 'ENTER',
      esc: 'ESC', r: 'R', q: 'Q', c: 'C',
    });

    // World layers, bottom to top.
    this.netGfx = this.add.graphics().setDepth(0.5);
    this.bigGoalGfx = this.add.graphics().setDepth(0.6);
    this.crowdGfx = this.add.graphics().setDepth(0.5);
    this.shadows = new Brush(this, 1);
    this.dust = new Particles(this, 1.5);
    this.trailGfx = new Brush(this, 2);
    // Normal blending: additive fire washes out to white over the bright grass.
    this.fire = new Particles(this, 2.5);
    this.rings = new Brush(this, 3);

    // p1 defends this.p1Side (the bottom goal unless they picked the top one), p2 the
    // other. Kits have no number: the eyes go there.
    const { p1Kit, p2Kit, p1Name, p2Name } = this.sides();
    this.p1Kit = p1Kit;
    this.p2Kit = p2Kit;
    this.p1Name = p1Name.toUpperCase();
    this.p2Name = p2Name.toUpperCase();
    this.p1 = this.makePlayer(kitTexture(this, p1Kit, '', PLAYER_R), this.p1Side, p1Kit);
    this.p2 = this.makePlayer(kitTexture(this, p2Kit, '', PLAYER_R), this.p1Side === 'top' ? 'bottom' : 'top', p2Kit);
    this.eyesGfx = new Brush(this, 4.5);

    // The ball image sits in a container: the container stretches along the velocity,
    // the image inside spins.
    this.ball = { x: CENTER_X, y: MID_Y, vx: 0, vy: 0 };
    this.ballBody = this.add.image(0, 0, 'ball').setScale(SPRITE_SCALE);
    this.ball.sprite = this.add.container(CENTER_X, MID_Y, [this.ballBody]).setDepth(5);
    this.ballSpin = 0;
    this.ballSquash = 0;
    this.grass = new Particles(this, 5.5);
    this.trail = [];

    if (m) this.bot = new Bot(this.p2, this.ball, this.p1, botConfigFor(m.rival.strength, m.difficulty));
    else this.bot = this.mode === 'bot' ? new Bot(this.p2, this.ball, this.p1, this.level) : null;

    this.score = { p1: 0, p2: 0 };
    // Match stats for the end-of-match card. attack: ms the ball spent in the rival's half.
    const blank = () => ({ shots: 0, saves: 0, kicks: 0, dashes: 0, powerups: 0, attack: 0 });
    this.stats = { p1: blank(), p2: blank(), topSpeed: 1, longestRally: 0 };
    if (m) this.timeLeft = MATCH_SECONDS * 1000;
    else this.timeLeft = this.minutes ? this.minutes * 60000 : null;
    this.paused = false;
    if (this.mobile) {
      this.asUI(() => this.makeMobileHud());
      this.touchPad = this.asUI(() => new TouchControls(this, this.mobile.band, this.uiCam.scrollY));
    } else {
      this.asUI(() => this.makeHud());
      // Pause button in the bottom corner, above the pause screen: a click opens only the
      // pause menu (the options are a button inside it) and another click resumes. The O
      // key still opens the options straight away.
      this.asUI(() => optionsButton(
        this, GAME_W - 40, GAME_H - 38, 0.85, () => this.pauseFromButton(), drawPauseIcon, () => this.openOptionsFromMatch(),
      ).setDepth(25));
    }

    // Juice state.
    this.crowd = makeFans(this, stands, look.fans);
    this.net = null;
    this.celebration = null;
    this.replay = new Replay(3000);
    this.hitstop = 0;
    this.slowmoUntil = 0;
    this.cooldowns = {};
    this.rally = 0;
    this.onFire = false;
    this.camPunch = null;
    this.cam = { zoom: 1, ...this.cameraHome() };
    this.playTime = 0; // ms of actual play (stops for goals, replays and pauses)
    this.hazards = this.hazardsOn ? new Hazards(this) : null;
    this.statusGfx = this.add.graphics().setDepth(4.4); // ice cubes over frozen players

    // Dash keys: left Shift for player 1, right Shift for player 2 (either one for
    // player 1 against the bot). Joysticks use R1, read in update().
    this.dashQueued = new Set();
    this.input.keyboard.on('keydown', (event) => {
      if (event.code === 'ShiftLeft') this.dashQueued.add(this.p1);
      else if (event.code === 'ShiftRight') this.dashQueued.add(this.bot ? this.p1 : this.p2);
    });

    this.input.on('pointerdown', unlockAudio);
    this.setupPitch();
    // The first match on a phone: the hand that shows the controls, and then the kickoff.
    this.tutorial = null;
    if (this.touchPad && this.bot && needsFirstMatch()) this.startFirstMatch();
    else this.openMatch();

    // The menu music stops and the background music rotation starts (it changes track on
    // every goal). When Argentina plays, the opening chant goes first. More chants when someone
    // falls 2 or 4+ goals behind.
    stopLoop('menu');
    stopLoop('champion');
    this.heat = { p1: 0, p2: 0 };
    this.chant = { side: null, playing: false, nextAt: 0 };
    // A classic (data.match.classic): the losing chant comes sooner and more often.
    this.crowdHeat = this.match?.classic ? { ...CROWD_HEAT, ...CLASSIC_CROWD } : CROWD_HEAT;
    this.musicOver = false;
    const { p1: team1, p2: team2 } = this.teamIds();
    setMatchTeams(this.bot ? [team1] : [team1, team2]);
    if ([team1, team2].includes(CHANT_TEAM)) {
      playChant('start', () => {
        if (!this.musicOver && this.state !== 'over' && this.sys.isActive()) startMatchMusic();
      });
    } else startMatchMusic();
    this.events.once('shutdown', () => {
      stopChant();
      stopMatchMusic();
    });
  }

  startFirstMatch() {
    this.placePlayers();
    this.state = 'tutorial';
    this.tutorial = new FirstMatch(this, () => {
      this.tutorial = null;
      // Nothing done while learning counts.
      const blank = () => ({ shots: 0, saves: 0, kicks: 0, dashes: 0, powerups: 0, attack: 0 });
      this.stats = { p1: blank(), p2: blank(), topSpeed: 1, longestRally: 0 };
      this.heat = { p1: 0, p2: 0 };
      this.hitstop = 0;
      this.openMatch();
    });
  }

  // The first kickoff, with its countdown and banners.
  openMatch() {
    this.kickoff(Math.random() < 0.5 ? this.p1 : this.p2, true);
    if (this.match?.classic) this.classicIntro();
    // Home-and-away tie: which leg, and in the second one how the tie stands (right after
    // the kickoff countdown, which shows in the same place).
    const agg = this.match?.aggregate;
    const legText = this.match?.leg === 1 ? t('game.leg1Banner')
      : agg ? t('game.leg2Banner', { a: agg.user, b: agg.rival }) : null;
    if (legText) {
      const after = (this.match.classic ? CLASSIC_CROWD.bannerMs : 0) + 3 * COUNTDOWN_STEP + LEG_BANNER_GAP;
      this.time.delayedCall(after, () => this.shoutUI(legText, PALETTE.yellow));
    }
  }

  // Ids of the two clubs or national teams (undefined in a match without teams).
  teamIds() {
    if (this.match) return { p1: this.match.user.id, p2: this.match.rival.id };
    return { p1: this.teams?.p1, p2: this.teams?.p2 };
  }

  // ---------- setup ----------

  // Two cameras: the main one zooms and follows the play; the UI camera keeps the
  // scoreboard and banners still. Every new object goes to the world unless it's
  // created inside asUI().
  setupCameras() {
    const main = this.cameras.main;
    main.setBounds(0, 0, GAME_W, GAME_H);
    this.uiCam = this.cameras.add(0, 0, GAME_W, GAME_H);
    this.mobile = null;
    this.touchPad = null;
    if (MOBILE) this.layoutMobile();
    this.creatingUI = false;
    const route = (obj) => (this.creatingUI ? main : this.uiCam).ignore(obj);
    this.events.on('addedtoscene', route);
    this.events.once('shutdown', () => this.events.off('addedtoscene', route));
  }

  // Phone: the canvas takes the shape of the screen, with the scoreboard bar on top, just
  // the pitch (no stands) under it and the touch controls in the space left at the bottom.
  // The UI camera is shifted so the usual 820 x 1120 layout (banners, pause) sits over the
  // pitch; screen y = UI y - uiCam.scrollY.
  layoutMobile() {
    const { crop, barH, minBand, viewW } = MOBILE_LAYOUT;
    const h = SCREEN_H;
    this.scale.setGameSize(GAME_W, h);
    this.events.once('shutdown', () => this.scale.setGameSize(GAME_W, h));
    const zoom = GAME_W / viewW;
    const fieldH = Math.min(crop.h * zoom, h - barH - minBand);
    this.cameras.main.setViewport(0, barH, GAME_W, fieldH);
    this.uiCam.setSize(GAME_W, h);
    this.uiCam.setScroll(0, GAME_H / 2 - (barH + fieldH / 2));
    this.mobile = {
      zoom, barH, crop, center: { x: crop.x + crop.w / 2, y: crop.y + crop.h / 2 }, band: { top: barH + fieldH, bottom: h },
    };
  }

  // Where the camera looks when nothing's going on.
  cameraHome() {
    return this.mobile ? { ...this.mobile.center } : { x: CENTER_X, y: GAME_H / 2 };
  }

  // A dark layer over the whole screen (on a phone it's taller than the usual layout).
  screenShade(alpha) {
    return this.add.rectangle(0, this.uiCam.scrollY, GAME_W, this.scale.height, COLORS.ink, alpha).setOrigin(0);
  }

  // Phone: a window built around the usual layout (w wide, height tall from top, with its
  // title sticking out 50 above) grows to the screen's width, in the middle of the screen.
  growPanel(panel, w, top, height) {
    if (!this.mobile) return;
    const { panelW, panelPad } = MOBILE_LAYOUT;
    const screenH = this.scale.height;
    const scale = Math.min(panelW / w, (screenH - panelPad * 2) / (height + 50));
    const middle = this.uiCam.scrollY + screenH / 2;
    panel.setScale(scale).setPosition(CENTER_X * (1 - scale), middle - (top + height / 2 - 25) * scale);
    const sharpen = (part) => {
      part.list?.forEach(sharpen);
      if (part.type === 'Text') part.setResolution(Math.max(1, scale));
    };
    sharpen(panel);
  }

  asUI(fn) {
    const prev = this.creatingUI;
    this.creatingUI = true;
    try {
      return fn();
    } finally {
      this.creatingUI = prev;
    }
  }

  makePlayer(texture, side, kit) {
    const p = {
      side,
      color: parseInt(mainColor(kit).slice(1), 16),
      x: CENTER_X,
      y: this.startY(side),
      vx: 0, vy: 0,
      armedUntil: 0,
      lastKick: -Infinity,
      kickHeld: false,
      squash: 0,
      dustTimer: 0,
      mood: 'normal',
      moodUntil: 0,
      dash: 0, // 0..1 charge
      dashLeft: 0, // ms of dash still running
      dashDir: { x: 0, y: 0 },
      frozenUntil: 0, // play time until which the player is frozen (ice)
      slipUntil: 0, // play time until which the player is slippery (soap)
      mvx: 0, mvy: 0, // actual velocity while slipping
      size: 1, // current size (1 normal; grows / shrinks smoothly with the size power-ups)
      r: PLAYER_R, // current radius, PLAYER_R * size: used for every collision
      sizeTarget: 1,
      sizeUntil: 0, // play time until which sizeTarget lasts
    };
    // The kit turns with the eyes (renderFrame): its top faces wherever the player looks.
    p.sprite = this.add.image(p.x, p.y, texture).setScale(SPRITE_SCALE).setDepth(4);
    return p;
  }

  startY(side) {
    return side === 'bottom' ? FIELD.bottom - KICKOFF_OFFSET : FIELD.top + KICKOFF_OFFSET;
  }

  // Score box in the top-left corner (clear of the top goal, which is in the middle): one
  // row per player in the same order as the pitch (whoever plays at the top goes first),
  // each with their round kit, a ring around it that fills up with the dash, and their
  // goals. In tournaments the clock sits on the right of the box. The speed tag is in the
  // top-right corner.
  makeHud() {
    const { x, y, w, rowH, clockW, kitScale } = SCORE_BOX;
    const timed = this.timeLeft !== null;
    const boxW = w + (timed ? clockW : 0);
    const boxH = rowH * 2 + 12;
    const g = this.add.graphics().setDepth(8);
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(x - 5, y - 5, boxW + 10, boxH + 10, 20);
    g.fillStyle(COLORS.purpleDark, 1);
    g.fillRoundedRect(x, y, boxW, boxH, 16);
    g.fillStyle(0xffffff, 0.12);
    g.fillRoundedRect(x + 6, y + 5, boxW - 12, 14, 7);
    g.lineStyle(2, 0xffffff, 0.15);
    g.lineBetween(x + 10, y + boxH / 2, x + w - 10, y + boxH / 2);

    // Rows by side: top first. Each player keeps their row for the whole match.
    const kitX = x + 38;
    this.hudRows = {};
    for (const [i, side] of ['top', 'bottom'].entries()) {
      const p = this.playerOn(side);
      const rowY = y + 6 + rowH * i + rowH / 2;
      const kit = p === this.p1 ? this.p1Kit : this.p2Kit;
      this.add.image(kitX, rowY, kitTexture(this, kit, '')).setScale(kitScale).setDepth(9);
      const score = titleText(this, x + w - 34, rowY, '0', 38).setDepth(9);
      this.hudRows[p === this.p1 ? 'p1' : 'p2'] = { x: kitX, y: rowY, score };
    }
    // The dash rings, redrawn every frame.
    this.dashBars = new Brush(this, 9.5);

    if (timed) {
      g.lineStyle(2, 0xffffff, 0.15);
      g.lineBetween(x + w, y + 10, x + w, y + boxH - 10);
      this.clockText = this.add.text(x + w + clockW / 2, y + boxH / 2, '', { fontFamily: FONTS.title, fontSize: '24px', color: PALETTE.white })
        .setOrigin(0.5).setDepth(9);
      this.updateClock();
    }

    const cy = 50;
    const tagX = GAME_W - 74;
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(tagX - 58, cy - 26, 116, 52, 16);
    g.fillStyle(COLORS.yellow, 1);
    g.fillRoundedRect(tagX - 53, cy - 21, 106, 42, 12);
    this.add.text(tagX, cy - 9, t('game.speed'), { fontFamily: FONTS.ui, fontStyle: '900', fontSize: '11px', color: PALETTE.ink })
      .setOrigin(0.5).setDepth(9);
    this.speedText = this.add.text(tagX, cy + 8, 'x1.0', { fontFamily: FONTS.title, fontSize: '20px', color: PALETTE.ink })
      .setOrigin(0.5).setDepth(9);

    this.updateHud();
  }

  // Phone: the scoreboard is a bar over the pitch. Each team's kit (with its dash ring) and
  // name on its side, the score in the middle with the clock under it, and the gear.
  makeMobileHud() {
    const top = this.uiCam.scrollY; // the top of the screen, in UI coordinates
    const { barH } = this.mobile;
    const cy = top + 50;
    const g = this.add.graphics().setDepth(8);
    g.fillStyle(COLORS.purpleDark, 1);
    g.fillRect(0, top - 400, GAME_W, barH + 400);
    g.fillStyle(COLORS.ink, 1);
    g.fillRect(0, top + barH - 8, GAME_W, 8);
    const box = this.add.graphics({ x: CENTER_X, y: cy }).setDepth(8);
    box.fillStyle(COLORS.ink, 1);
    box.fillRoundedRect(-84, -36, 168, 72, 18);
    box.lineStyle(5, COLORS.yellow, 1);
    box.strokeRoundedRect(-84, -36, 168, 72, 18);
    bake(this, box, 'hud-score-box', 88, 40);

    this.hudRows = {};
    for (const [key, dir] of [['p1', -1], ['p2', 1]]) {
      const kitX = CENTER_X + dir * 300;
      this.add.image(kitX, cy, kitTexture(this, key === 'p1' ? this.p1Kit : this.p2Kit, '')).setScale(SCORE_BOX.kitScale).setDepth(9);
      const name = titleText(this, kitX - dir * 40, cy, key === 'p1' ? this.p1Name : this.p2Name, 26)
        .setOrigin(dir < 0 ? 0 : 1, 0.5).setDepth(9);
      if (name.width > 170) name.setScale(170 / name.width);
      const score = titleText(this, CENTER_X + dir * 44, cy, '0', 40, PALETTE.titleFill).setDepth(9);
      this.hudRows[key] = { x: kitX, y: cy, score };
    }
    titleText(this, CENTER_X, cy, '-', 34).setDepth(9);
    this.dashBars = new Brush(this, 9.5);
    if (this.timeLeft !== null) {
      const { x, y, h, font, pad } = MOBILE_LAYOUT.clock;
      const bg = this.add.graphics();
      this.clockText = this.add.text(0, h / 2, '0:00', { fontFamily: FONTS.title, fontSize: `${font}px`, color: PALETTE.white }).setOrigin(0.5);
      const icon = this.add.graphics({ x: pad + 16, y: h / 2 });
      icon.fillStyle(0xffffff, 1);
      icon.fillCircle(0, 0, 16);
      icon.lineStyle(4, COLORS.ink, 1);
      icon.lineBetween(0, 0, 0, -10);
      icon.lineBetween(0, 0, 7, 4);
      const textW = Math.max(this.clockText.width, 118);
      const w = pad * 2 + 32 + 12 + textW;
      this.clockText.x = pad + 32 + 12 + textW / 2;
      bg.fillStyle(COLORS.ink, 0.88);
      bg.fillRoundedRect(0, 0, w, h, 20);
      bg.lineStyle(4, COLORS.yellow, 1);
      bg.strokeRoundedRect(0, 0, w, h, 20);
      const tag = [bake(this, bg, `hud-clock-${Math.round(w)}`, w + 4, h + 4), bake(this, icon, 'hud-clock-icon', 20, 20), this.clockText];
      this.clockTag = this.add.container(x, top + barH + y, tag).setDepth(9);
      this.clockTag.box = { right: x + w, bottom: y + h };
      this.updateClock();
    }
    // The ball speed tag isn't shown on phones.
    this.speedText = this.add.text(0, 0, '', {}).setVisible(false);
    // On a phone this corner button is the pause: it opens only the pause menu (the options
    // are a button inside it), and tapping it again resumes.
    optionsButton(this, GAME_W - 44, cy, 0.7, () => this.pauseFromButton(), drawPauseIcon).setDepth(25);
    this.updateHud();
  }

  playerOn(side) {
    return this.p1.side === side ? this.p1 : this.p2;
  }

  // ---------- pitch: rain or in bad shape ----------

  setupPitch() {
    this.terrain = { holes: [], puddles: [] };
    this.ball.hole = null;
    if (this.pitch === 'rough') this.makeTerrain();
    if (this.pitch === 'rain') {
      // Darker sky over everything, and drops falling over the screen (fixed camera).
      this.asUI(() => this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.ink, PITCH.rainTint).setOrigin(0).setDepth(1.9));
      this.rainGfx = this.asUI(() => new Brush(this, 7));
      this.drops = Array.from({ length: PITCH.rainDrops }, () => ({
        x: Math.random() * (GAME_W + 200), y: Math.random() * GAME_H,
        len: 14 + Math.random() * 14, speed: 900 + Math.random() * 500,
      }));
    }
    const notice = { rain: t('game.rain'), rough: t('game.rough') }[this.pitch];
    if (notice) this.time.delayedCall(300, () => this.shoutUI(notice, PALETTE.cyan));
  }

  // Holes and puddles in the bottom half, mirrored through the centre spot into the top
  // half so both players get the same pitch. They keep away from the goals, the centre
  // circle, the kickoff spots and each other.
  makeTerrain() {
    const placed = [];
    const kickoffSpot = { x: CENTER_X, y: this.startY('bottom') };
    const spot = (r) => {
      for (let tries = 0; tries < 60; tries++) {
        const x = Phaser.Math.Between(FIELD.left + 70, FIELD.right - 70);
        const y = Phaser.Math.Between(MID_Y + 110, FIELD.bottom - 120);
        const tooClose = [...placed, kickoffSpot, { x: CENTER_X, y: MID_Y }]
          .some((o) => Math.hypot(o.x - x, o.y - y) < r + 90);
        const nearGoal = y > FIELD.bottom - 170 && x > MOUTH_L - 70 && x < MOUTH_R + 70;
        if (!tooClose && !nearGoal) return { x, y };
      }
      return null;
    };
    const mirror = (o) => ({ ...o, x: FIELD.left + FIELD.right - o.x, y: 2 * MID_Y - o.y });
    for (const [kind, count, r] of [['holes', PITCH.holes, PITCH.holeR], ['puddles', PITCH.puddles, PITCH.puddleR]]) {
      for (let i = 0; i < count; i++) {
        const p = spot(r);
        if (!p) continue;
        const item = { ...p, r };
        placed.push(item);
        this.terrain[kind].push(item, mirror(item));
      }
    }

    // Drawn once, on the grass (under players and the ball). First the whole pitch goes
    // dry and brownish, then worn patches (the goalmouths and the centre are the most
    // trodden), then the puddles and the holes on top.
    const w = FIELD.right - FIELD.left;
    const h = FIELD.bottom - FIELD.top;
    const wash = this.add.graphics().setDepth(0.52);
    wash.fillStyle(PITCH.dryTint, PITCH.dryAlpha);
    wash.fillRoundedRect(FIELD.left, FIELD.top, w, h, CORNER_R);
    const patch = (x, y, sx, sy) => this.add.image(x, y, 'dirt').setDepth(0.53)
      .setScale(sx, sy).setAngle(Phaser.Math.Between(0, 359));
    patch(CENTER_X, FIELD.top + 70, 1.6, 0.9);
    patch(CENTER_X, FIELD.bottom - 70, 1.6, 0.9);
    patch(CENTER_X, MID_Y, 1.2, 1.2);
    for (let i = 0; i < PITCH.dirtPatches; i++) {
      const x = Phaser.Math.Between(FIELD.left + 60, FIELD.right - 60);
      const y = Phaser.Math.Between(MID_Y + 40, FIELD.bottom - 60);
      const s = 0.6 + Math.random() * 0.7;
      patch(x, y, s, s * 0.85);
      patch(FIELD.left + FIELD.right - x, 2 * MID_Y - y, s, s * 0.85);
    }

    const g = this.add.graphics().setDepth(0.55);
    for (const p of this.terrain.puddles) {
      // Muddy edge, brown-grey water, a reflection of the sky and a ripple.
      g.fillStyle(0x5b3a22, 0.7);
      g.fillEllipse(p.x, p.y + 4, p.r * 2.6, p.r * 1.85);
      g.fillStyle(0x6b5a3e, 1);
      g.fillEllipse(p.x, p.y + 1, p.r * 2.35, p.r * 1.6);
      g.fillStyle(0x7d98a6, 0.9);
      g.fillEllipse(p.x, p.y, p.r * 2.1, p.r * 1.4);
      g.fillStyle(0xffffff, 0.4);
      g.fillEllipse(p.x - p.r * 0.35, p.y - p.r * 0.25, p.r * 0.9, p.r * 0.26);
      g.lineStyle(2, 0xffffff, 0.3);
      g.strokeEllipse(p.x + p.r * 0.3, p.y + p.r * 0.15, p.r * 0.7, p.r * 0.38);
    }
    // Holes: the art is drawn so its dark inside matches the hole's radius.
    for (const o of this.terrain.holes) {
      this.add.image(o.x, o.y, 'hole').setDepth(0.56).setScale(o.r / 44);
    }
  }

  inPuddle(x, y) {
    return this.terrain.puddles.some((p) => ((x - p.x) / (p.r * 1.15)) ** 2 + ((y - p.y) / (p.r * 0.78)) ** 2 < 1);
  }

  // Called on every ball sub-step: a hole knocks the ball off its line (once per hole it
  // rolls into) and slows it a bit; a puddle drags it down while it's in it.
  terrainBall(h) {
    if (this.pitch !== 'rough') return;
    const b = this.ball;
    const hole = this.terrain.holes.find((o) => Math.hypot(b.x - o.x, b.y - o.y) < o.r);
    if (hole && b.hole !== hole) {
      const turn = (Math.random() < 0.5 ? -1 : 1) * PITCH.holeTurn * (0.6 + Math.random() * 0.4);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const vx = (b.vx * cos - b.vy * sin) * PITCH.holeSlow;
      const vy = (b.vx * sin + b.vy * cos) * PITCH.holeSlow;
      b.vx = vx;
      b.vy = vy;
      this.ballSquash = 1;
      sfx.body();
      this.dust.emit(b.x, b.y, {
        count: 10, speed: [60, 180], life: [300, 600], size: [3, 6], colors: [0x7a4a2c, 0xa8794e, 0x5b3a22], drag: 3,
      });
    }
    b.hole = hole ?? null;
    if (this.inPuddle(b.x, b.y)) {
      const speed = this.ballSpeed();
      if (speed > PITCH.puddleMin) {
        const k = Math.max(PITCH.puddleMin / speed, Math.exp(-PITCH.puddleDrag * h));
        b.vx *= k;
        b.vy *= k;
      }
      if (Math.random() < 0.3) {
        this.dust.emit(b.x, b.y, { count: 1, speed: [40, 120], life: [250, 450], size: [3, 5], colors: [0xd8f4ff, 0x4fa3d9], alpha: 0.8 });
      }
    }
  }

  // Rain drops falling slantwise over the screen.
  drawRain(realDt) {
    if (!this.rainGfx) return;
    const g = this.rainGfx;
    g.clear();
    g.lineStyle(2.5, 0xe2f2ff, 0.55);
    for (const d of this.drops) {
      d.y += d.speed * realDt;
      d.x -= d.speed * 0.25 * realDt;
      if (d.y > GAME_H) {
        d.y = -d.len;
        d.x = Math.random() * (GAME_W + 200);
      }
      g.lineBetween(d.x, d.y, d.x + d.len * 0.25, d.y - d.len);
    }
  }

  // ---------- goals (each one can be big for a while: "arco gigante") ----------

  // The goal's posts on that side: { l, r } x positions.
  mouth(side) {
    const extra = this.bigGoal[side].extra;
    return { l: MOUTH_L - extra, r: MOUTH_R + extra };
  }

  posts() {
    const out = [];
    for (const [side, y] of [['top', FIELD.top], ['bottom', FIELD.bottom]]) {
      const { l, r } = this.mouth(side);
      out.push({ x: l, y }, { x: r, y });
    }
    return out;
  }

  // headingIntoGoal() with that goal's current width.
  heading(b, vx, vy, side, horizon) {
    return headingIntoGoal(b, vx, vy, side, horizon, this.mouth(side));
  }

  // The goal on `side` grows for HAZARDS.bigGoalTime of play.
  // Whether any power-up is working right now: a frozen, slippery, big or small player,
  // or a big goal.
  powerUpActive() {
    if (!this.hazardsOn) return false;
    const now = this.playTime;
    return [this.p1, this.p2].some((p) => now < p.frozenUntil || now < p.slipUntil || now < p.sizeUntil)
      || Object.values(this.bigGoal).some((g) => now < g.until);
  }

  enlargeGoal(side) {
    this.bigGoal[side].until = this.playTime + HAZARDS.bigGoalTime;
    const y = side === 'top' ? FIELD.top + 40 : FIELD.bottom - 40;
    floatText(this, CENTER_X, y, t('game.bigGoal'), PALETTE.yellow, 30);
    this.cameras.main.shake(120, 0.005);
  }

  // The posts slide out while the effect lasts and back when it ends.
  updateBigGoals(realDt) {
    const step = (HAZARDS.bigGoalExtra * realDt * 1000) / HAZARDS.bigGoalGrow;
    for (const g of Object.values(this.bigGoal)) {
      const target = this.playTime < g.until ? HAZARDS.bigGoalExtra : 0;
      g.extra = target > g.extra ? Math.min(target, g.extra + step) : Math.max(target, g.extra - step);
    }
  }

  // Draws a big goal over the normal one painted on the pitch: wider net, frame and
  // posts, with the old posts covered by the goal line. Blinks before shrinking back.
  drawBigGoals(now) {
    const g = this.bigGoalGfx;
    g.clear();
    for (const [side, lineY] of [['top', FIELD.top], ['bottom', FIELD.bottom]]) {
      const { extra, until } = this.bigGoal[side];
      if (extra < 0.5) continue;
      const { l, r } = this.mouth(side);
      const out = side === 'top' ? -1 : 1;
      const backY = lineY + out * GOAL_DEPTH;
      const y0 = Math.min(lineY, backY);
      g.fillStyle(COLORS.ink, 0.55);
      g.fillRect(l, y0, r - l, GOAL_DEPTH);
      g.lineStyle(1.5, 0xffffff, 0.55);
      for (let x = l + 10; x < r; x += 12) g.lineBetween(x, y0, x, y0 + GOAL_DEPTH);
      for (let y = y0 + 10; y < y0 + GOAL_DEPTH; y += 12) g.lineBetween(l, y, r, y);
      // Goal line across the mouth hides the normal posts.
      g.lineStyle(14, COLORS.ink, 1);
      g.lineBetween(MOUTH_L - 9, lineY, MOUTH_R + 9, lineY);
      g.lineStyle(6, 0xffffff, 1);
      g.lineBetween(MOUTH_L - 9, lineY, MOUTH_R + 9, lineY);
      // Frame, in yellow so it's clear this goal is special (blinking near the end).
      const ending = until - this.playTime < 1500;
      const glow = ending && Math.sin(now / 90) > 0 ? 0xffffff : COLORS.yellow;
      for (const [w, color] of [[9, COLORS.ink], [4, glow]]) {
        g.lineStyle(w, color, 1);
        g.beginPath();
        g.moveTo(l, lineY);
        g.lineTo(l, backY);
        g.lineTo(r, backY);
        g.lineTo(r, lineY);
        g.strokePath();
      }
      for (const x of [l, r]) {
        g.fillStyle(COLORS.ink, 1);
        g.fillCircle(x, lineY, POST_R + 2);
        g.fillStyle(glow, 1);
        g.fillCircle(x, lineY, POST_R);
      }
    }
  }

  rivalOf(p) {
    return p === this.p1 ? this.p2 : this.p1;
  }

  statFor(p) {
    return this.stats[p === this.p1 ? 'p1' : 'p2'];
  }

  // Dash ring around each kit in the score box: fills clockwise from the top, and pulses
  // yellow when the dash is ready.
  drawDashBars(now) {
    const g = this.dashBars;
    const r = SCORE_BOX.ringR;
    g.clear();
    for (const key of ['p1', 'p2']) {
      const p = this[key];
      const { x, y } = this.hudRows[key];
      g.lineStyle(7, COLORS.ink, 1);
      g.strokeCircle(x, y, r);
      if (p.dash <= 0) continue;
      const full = p.dash >= 1;
      const pulse = full ? 0.7 + 0.3 * Math.sin(now / 110) : 0.9;
      g.lineStyle(4, full ? COLORS.yellow : 0xffffff, pulse);
      g.strokeArc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p.dash));
    }
  }

  // On a phone the clock is over a corner of the pitch: see-through while the ball's there.
  fadeClockTag() {
    if (!this.clockTag) return;
    const { zoom, worldView } = this.cameras.main;
    const { right, bottom } = this.clockTag.box;
    const x = (this.ball.x - worldView.x) * zoom;
    const y = (this.ball.y - worldView.y) * zoom;
    const under = x < right + 40 && y < bottom + 40;
    this.clockTag.alpha += ((under ? MOBILE_LAYOUT.clock.fade : 1) - this.clockTag.alpha) * 0.2;
  }

  updateClock() {
    const secs = Math.ceil(Math.max(0, this.timeLeft) / 1000);
    // Changing a text (even to the same colour) draws it all over again: only once a second.
    if (secs === this.clockShown) return;
    this.clockShown = secs;
    this.clockText.setText(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`);
    this.clockText.setColor(secs <= 10 ? PALETTE.p2 : PALETTE.white);
  }

  updateHud() {
    this.hudRows.p1.score.setText(String(this.score.p1));
    this.hudRows.p2.score.setText(String(this.score.p2));
  }

  popScore(key) {
    const t = this.hudRows[key].score;
    this.tweens.killTweensOf(t);
    t.setScale(2).setColor(PALETTE.yellow);
    this.tweens.add({ targets: t, scale: 1, duration: 500, ease: 'Back.Out' });
    this.time.delayedCall(600, () => t.setColor(PALETTE.titleFill));
  }

  // ---------- flow ----------

  // Both players at their places and the ball in the middle (or in front of `from`).
  placePlayers(from = null) {
    for (const p of [this.p1, this.p2]) {
      p.x = CENTER_X;
      p.y = this.startY(p.side);
      p.vx = p.vy = 0;
      p.mood = 'normal';
      p.moodUntil = 0;
      p.dashLeft = 0;
      p.dash = 1;
      p.frozenUntil = p.slipUntil = p.sizeUntil = 0;
      p.mvx = p.mvy = 0;
      p.size = p.sizeTarget = 1;
      p.r = PLAYER_R;
    }
    if (!from) {
      this.hazards?.reset(this.playTime);
      // After a goal (or at the start) both goals go back to normal.
      this.bigGoal = { top: { extra: 0, until: 0 }, bottom: { extra: 0, until: 0 } };
    }
    // lastTouch: the player who last kicked or touched the ball (power-ups go to them).
    const ballY = from
      ? this.startY(from.side) + (from.side === 'bottom' ? -1 : 1) * (PLAYER_R + BALL_R + 40)
      : MID_Y;
    Object.assign(this.ball, { x: CENTER_X, y: ballY, vx: 0, vy: 0, lastTouch: null, hole: null });
  }

  // Resets the field and launches the ball from the centre toward `receiver`.
  // The first kickoff of a match gets a full "3, 2, 1, ¡YA!" countdown.
  // Both players start every kickoff (the first one and after each goal) with a full
  // dash bar.
  // `from`: after a stalling foul the ball starts in front of that player (the one who
  // didn't hold it) instead of the centre, and the power-ups on the pitch stay.
  kickoff(receiver, countdown = false, from = null) {
    this.state = 'kickoff';
    this.placePlayers(from);
    this.stall = { side: null, ms: 0 };
    this.stallText?.setVisible(false);
    this.trail.length = 0;
    this.replay.clear();
    this.rally = 0;
    this.onFire = false;
    this.camPunch = null;

    const numbers = countdown ? ['3', '2', '1'] : [];
    const wait = this.classicWait;
    this.classicWait = 0;
    numbers.forEach((label, i) => this.time.delayedCall(wait + i * COUNTDOWN_STEP, () => {
      if (this.state !== 'kickoff') return;
      this.countText(label, PALETTE.titleFill);
      sfx.countdown();
    }));
    const goAt = wait + (countdown ? numbers.length * COUNTDOWN_STEP : KICKOFF_DELAY);
    this.time.delayedCall(goAt, () => {
      if (this.state !== 'kickoff') return;
      this.countText(t('game.go'), PALETTE.yellow);
      sfx.go();
      const angle = Phaser.Math.DegToRad(Phaser.Math.Between(-35, 35));
      const dirY = receiver.side === 'bottom' ? 1 : -1;
      this.ball.vx = Math.sin(angle) * BALL.baseSpeed;
      this.ball.vy = Math.cos(angle) * BALL.baseSpeed * dirY;
      this.state = 'playing';
    });
  }

  // Last seconds of a tournament match: a big see-through number in the middle of the
  // pitch (red for the last 3) that pops and fades, without hiding the play.
  flashSeconds(secs) {
    const color = secs <= 3 ? PALETTE.p2 : PALETTE.titleFill;
    const t = this.asUI(() => titleText(this, CENTER_X, MID_Y, String(secs), 170, color).setDepth(11).setAlpha(0.45).setScale(1.4));
    this.tweens.add({ targets: t, scale: 1, alpha: 0, duration: 850, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }

  // A short notice in the middle of the screen (fixed, not in the zoomed world).
  shoutUI(text, color) {
    const t = this.asUI(() => titleText(this, CENTER_X, MID_Y - 150, text, 48, color).setDepth(12).setScale(0.3));
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 300, onComplete: () => t.destroy() });
  }

  // Anti-stalling: counts how long the ball stays in one half. From STALL.warn a
  // countdown follows the ball; at STALL.limit the one keeping it there gets a foul.
  updateStall(dt) {
    const side = this.ball.y > MID_Y ? 'bottom' : 'top';
    if (side !== this.stall.side) {
      this.stall = { side, ms: 0 };
      this.stallText?.setVisible(false);
      return;
    }
    this.stall.ms += dt * 1000;
    const left = STALL.limit - this.stall.ms;
    if (left <= 0) {
      this.stallFoul(this.playerOn(side));
      return;
    }
    if (this.stall.ms < STALL.warn) return;
    if (!this.stallText) this.stallText = titleText(this, 0, 0, '', 34).setDepth(6);
    const secs = Math.ceil(left / 1000);
    if (this.stallText.text !== String(secs)) {
      this.stallText.setText(String(secs)).setColor(secs <= 2 ? PALETTE.p2 : PALETTE.yellow).setScale(1.5);
      this.tweens.add({ targets: this.stallText, scale: 1, duration: 200, ease: 'Back.Out' });
      sfx.tick();
    }
    this.stallText.setPosition(this.ball.x, this.ball.y - 38).setVisible(true);
  }

  // The ball stayed too long in `holder`'s half: whistle, "¡DEMORA!", and the play
  // restarts from the rival's side, heading at the holder.
  stallFoul(holder) {
    this.stallText?.setVisible(false);
    sfx.whistle();
    this.shoutUI(t('game.stall'), PALETTE.p2);
    holder.mood = 'dizzy';
    holder.moodUntil = this.time.now + 1500;
    this.kickoff(holder, false, this.rivalOf(holder));
  }

  countText(label, color) {
    const t = this.asUI(() => titleText(this, CENTER_X, MID_Y - 150, label, 120, color).setDepth(12).setScale(2).setAlpha(0));
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, scale: 0.8, delay: 380, duration: 180, onComplete: () => t.destroy() });
  }

  goal(scorer) {
    if (this.tutorial) {
      this.tutorial.goal();
      return;
    }
    this.state = 'goal';
    this.stallText?.setVisible(false);
    const key = scorer === this.p1 ? 'p1' : 'p2';
    const conceder = scorer === this.p1 ? this.p2 : this.p1;
    this.score[key]++;
    // Every goal was a shot on target, even a lucky bounce the detection missed.
    this.stats[key].shots = Math.max(this.stats[key].shots, this.score[key]);
    this.updateHud();
    this.popScore(key);

    const now = this.time.now;
    // The scorer attacks the goal opposite their side (sides can swap in 1 vs 1).
    const intoTop = scorer.side === 'bottom';
    const goalY = intoTop ? FIELD.top : FIELD.bottom;
    this.net = { top: intoTop, x: Phaser.Math.Clamp(this.ball.x, MOUTH_L + 15, MOUTH_R - 15), t0: now };
    this.celebration = { t0: now, side: scorer.side };
    this.camPunch = { x: this.ball.x, y: goalY, until: now + GOAL_PAUSE };
    scorer.mood = 'happy';
    conceder.mood = 'dizzy';
    scorer.moodUntil = conceder.moodUntil = Infinity;
    this.confetti(this.ball.x, goalY, intoTop ? 1 : -1);
    this.grass.emit(this.ball.x, goalY, {
      count: 18, speed: [120, 320], spread: 360, life: [400, 800], size: [3, 6],
      colors: [0x6fbf2a, 0x9be33b, 0x4f9a1f], shape: 'rect', drag: 3,
    });
    playSound('goal');

    this.ball.vx = this.ball.vy = 0;
    this.trail.length = 0;
    this.trailGfx.clear();
    this.speedText.setText('x1.0');
    this.cameras.main.shake(250, 0.01);
    this.cameras.main.flash(150, 255, 255, 255);

    const name = scorer === this.p1 ? this.p1Name : this.p2Name;
    // Tournament matches and timed friendlies are played against the clock instead of to
    // a number of goals; a golden
    // goal ends the match.
    const won = this.timeLeft === null && (this.score.p1 >= this.winGoals || this.score.p2 >= this.winGoals);
    const golden = this.goldenGoal;

    sfx.goal();
    if (won || golden) {
      this.musicOver = true;
      stopChant();
    } else {
      changeMatchTrack(this.powerUpActive());
      this.heatGoal(key);
    }
    this.showBanner(t(golden ? 'game.goldenGoal' : 'game.golazo'), name.toUpperCase(), true);

    this.time.delayedCall(GOAL_PAUSE, () => this.startReplay(() => {
      if (won) this.showWin(scorer);
      else if (golden && this.match) this.endLeagueMatch();
      else if (golden) this.showWin(scorer);
      else this.kickoff(conceder);
    }));
  }

  // Knockout match tied at full time: play on until someone scores.
  startGoldenGoal() {
    this.goldenGoal = true;
    this.timeLeft = 0;
    this.clockText.setText(t('game.gold')).setColor(PALETTE.yellow);
    sfx.whistle();
    this.asUI(() => {
      const title = titleText(this, CENTER_X, MID_Y - 150, t('game.goldenGoal'), 72, PALETTE.yellow).setDepth(12).setScale(0.3);
      const sub = uiText(this, CENTER_X, MID_Y - 85, t('game.nextGoalWins'), 24).setDepth(12).setAlpha(0);
      this.tweens.add({ targets: title, scale: 1, duration: 300, ease: 'Back.Out' });
      this.tweens.add({ targets: sub, alpha: 1, duration: 300 });
      this.tweens.add({ targets: [title, sub], alpha: 0, delay: 1800, duration: 400, onComplete: () => { title.destroy(); sub.destroy(); } });
    });
  }

  showWin(scorer) {
    this.state = 'over';
    const loser = scorer === this.p1 ? this.p2 : this.p1;
    scorer.mood = 'happy';
    loser.mood = 'dizzy';
    scorer.moodUntil = loser.moodUntil = Infinity;
    this.renderFrame(0, 0);
    stopMatchMusic();
    const lost = this.bot && scorer === this.p2;
    if (lost) sfx.whistle();
    else sfx.win();
    const name = scorer === this.p1 ? this.p1Name : this.p2Name;
    this.showEndCard({
      title: t(lost ? 'cal.loss' : this.bot ? 'cal.win' : 'game.won'),
      winner: scorer,
      verdict: [t('game.winsMatch', { name: name.toUpperCase() }), PALETTE.yellow],
      buttons: this.friendlyButtons(),
    });
  }

  friendlyButtons() {
    return [
      { title: t('game.playAgain'), sub: 'R', color: MAIN_COLOR, drawIcon: drawPlayIcon, action: () => this.rematch() },
      { title: t('game.menu'), sub: 'Esc / B', color: COLORS.p2, drawIcon: drawExitIcon, action: () => goTo(this, 'Menu') },
    ];
  }

  // Final whistle of a friendly played to the clock with someone ahead (a tie goes to
  // golden goal instead): the one ahead wins.
  endTimedFriendly() {
    stopChant();
    this.timeLeft = 0;
    this.updateClock();
    this.ball.vx = this.ball.vy = 0;
    this.trailGfx.clear();
    this.speedText.setText('x1.0');
    sfx.whistle();
    this.showWin(this.score.p1 > this.score.p2 ? this.p1 : this.p2);
  }

  endFocus(i, silent = false) {
    if (!silent && i !== this.endIndex) sfx.select();
    this.endIndex = i;
    this.endButtons.forEach((btn, j) => btn.setActive(j === i));
  }

  endAction(i) {
    if (this.leaving) return;
    this.endFocus(i, true);
    this.endButtons[i].action();
  }

  // Up/down for the pause menu and the end card: arrows, W / S, the cross, or the stick
  // (one step each time it's pushed). Returns -1, 1 or 0.
  menuUpDown(pressed, padPressed, pads) {
    const k = this.keys;
    const stickY = pads.map((p) => p.move.y).find((y) => Math.abs(y) > 0.5) ?? 0;
    const stickDir = Math.sign(stickY);
    const stickMoved = stickDir !== 0 && stickDir !== this.menuStick;
    this.menuStick = stickDir;
    if (pressed(k.up) || pressed(k.w) || padPressed(BTN.UP) || (stickMoved && stickDir < 0)) return -1;
    if (pressed(k.down) || pressed(k.s) || padPressed(BTN.DOWN) || (stickMoved && stickDir > 0)) return 1;
    return 0;
  }

  rematch() {
    goTo(this, 'Game', {
      mode: this.mode, level: this.level, teams: this.teams, hazards: this.hazardsOn, p1Side: this.p1Side,
      goals: this.winGoals, minutes: this.minutes, pitch: this.pitchChoice,
    });
  }

  // Back to the league table / cup screen after a tournament match.
  leaveMatch() {
    goTo(this, this.match.back.scene, this.match.back.data);
  }

  // End-of-match card: both kits with the score (a trophy over the winner), a verdict
  // line, the match stats side by side (the better number of each row in yellow) and
  // the buttons. Keys keep working as before (see the 'over' state in update()).
  //   winner: the winning player or null (draw); verdict: [text, colour]
  //   buttons: [{ title, sub, color, drawIcon, action }]
  showEndCard({ title, winner, verdict, buttons }) {
    const cx = CENTER_X;
    const w = 620;
    const top = 170;
    const st = this.stats;
    const pct = (key) => {
      const total = st.p1.attack + st.p2.attack;
      return total ? Math.round((st[key].attack / total) * 100) : 50;
    };
    const rows = [
      [t('game.statShots'), (k) => st[k].shots],
      [t('game.statSaves'), (k) => st[k].saves],
      [t('game.statKicks'), (k) => st[k].kicks],
      [t('game.statDashes'), (k) => st[k].dashes],
      ...(this.hazardsOn ? [[t('game.statPowerups'), (k) => st[k].powerups]] : []),
      [t('game.statControl'), (k) => pct(k), '%'],
    ];
    // On a phone everything has more room and bigger letters (and then growPanel).
    const l = this.mobile
      ? { head: 285, dy: 32, rowGap: 58, label: 21, number: 34, extras: 19, line: 34, btnGap: 122, btnH: 106 }
      : { head: 250, dy: 0, rowGap: 42, label: 16, number: 26, extras: 15, line: 28, btnGap: 92, btnH: 78 };
    const { rowGap, dy } = l;
    const rowsTop = top + l.head + 50 + (rowGap - 42) / 2;
    const extrasY = rowsTop + rows.length * rowGap + 12;
    const buttonsTop = extrasY + 64 + l.line;
    const height = buttonsTop - top + buttons.length * l.btnGap + 10;

    this.asUI(() => {
      const shade = this.screenShade(this.mobile ? 0.8 : 0.65);
      const parts = [];
      const card = this.add.graphics();
      card.fillStyle(COLORS.ink, 1);
      card.fillRoundedRect(cx - w / 2 - 6, top + 8, w + 12, height, 30);
      card.fillStyle(COLORS.purpleDark, 1);
      card.fillRoundedRect(cx - w / 2, top, w, height, 28);
      card.fillStyle(COLORS.purple, 1);
      card.fillRoundedRect(cx - w / 2, top, w, l.head, { tl: 28, tr: 28, bl: 0, br: 0 });
      card.fillStyle(0xffffff, 0.14);
      card.fillRoundedRect(cx - w / 2 + 14, top + 12, w - 28, 44, 18);
      card.lineStyle(6, COLORS.ink, 1);
      card.strokeRoundedRect(cx - w / 2, top, w, height, 28);
      card.lineBetween(cx - w / 2, top + l.head, cx + w / 2, top + l.head);
      parts.push(card, titleText(this, cx, top - 10, title, 76));

      // Header: kits, names, score, a trophy over the winner and the verdict.
      for (const [key, x] of [['p1', cx - 190], ['p2', cx + 190]]) {
        const p = this[key];
        const kit = key === 'p1' ? this.p1Kit : this.p2Kit;
        const name = key === 'p1' ? this.p1Name : this.p2Name;
        const img = this.add.image(x, top + 120 + dy, kitTexture(this, kit, key === 'p1' ? '10' : '9')).setScale(p === winner ? 0.85 : 0.7);
        if (winner && p !== winner) img.setAlpha(0.75);
        parts.push(img, uiText(this, x, top + 185 + dy, name.toUpperCase(), this.mobile ? 20 : 16));
        if (p === winner) {
          // It drops onto the winner and then sways.
          const trophy = this.add.image(x, top + 52 + dy, 'trophy').setScale(0);
          this.tweens.add({ targets: trophy, scale: 0.17, delay: 200, duration: 450, ease: 'Back.Out' });
          this.tweens.add({ targets: trophy, y: top + 44 + dy, angle: { from: -8, to: 8 }, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
          parts.push(trophy);
        }
      }
      parts.push(titleText(this, cx, top + 112 + dy, `${this.score.p1}  -  ${this.score.p2}`, 64, PALETTE.yellow));
      if (verdict) {
        const text = fitWidth(uiText(this, cx, top + 222 + dy, verdict[0], this.mobile ? 26 : 22, verdict[1]), w - 40);
        const { scale } = text;
        text.setScale(0);
        this.tweens.add({ targets: text, scale, delay: 350, duration: 400, ease: 'Back.Out' });
        parts.push(text);
      }

      // Stats.
      parts.push(uiText(this, cx, top + l.head + 22, t('game.stats'), l.label, '#aeb6c6'));
      rows.forEach(([label, value, unit = ''], i) => {
        const y = rowsTop + i * rowGap;
        const a = value('p1');
        const b = value('p2');
        const band = this.add.graphics();
        band.fillStyle(0xffffff, i % 2 ? 0 : 0.06);
        band.fillRoundedRect(cx - w / 2 + 24, y - rowGap / 2 + 3, w - 48, rowGap - 6, 10);
        const texts = [[-1, a, b], [1, b, a]].map(([side, value, other]) => {
          const text = titleText(this, cx + side * 210, y, '', l.number, value > other ? PALETTE.yellow : PALETTE.titleFill);
          countUp(this, text, 0, value, { delay: REWARDS.stats.delay + i * REWARDS.stats.gap, format: (n) => `${n}${unit}` });
          return text;
        });
        parts.push(band, uiText(this, cx, y, label, l.label, '#d5dae3'), ...texts);
      });
      const secs = Math.round(this.playTime / 1000);
      const duration = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      parts.push(
        fitWidth(uiText(this, cx, extrasY + 10, t('game.extras', { speed: st.topSpeed.toFixed(1), rally: st.longestRally }), l.extras, PALETTE.cyan), w - 40),
        uiText(this, cx, extrasY + 10 + l.line, t('game.played', { time: duration }), l.extras, PALETTE.cyan),
      );

      // Buttons: up/down (keys, cross or stick) or the mouse pick one, Enter / A presses it.
      this.endButtons = buttons.map((b, i) => {
        const btn = iconButton(this, cx, buttonsTop + l.btnH / 2 + 1 + i * l.btnGap, w - (this.mobile ? 60 : 120), l.btnH, { ...b, sub: this.mobile ? '' : b.sub }, () => this.endAction(i));
        btn.zone.on('pointerover', () => this.endFocus(i));
        btn.action = b.action;
        parts.push(btn.container, btn.zone);
        return btn;
      });
      this.endIndex = 0;
      this.endFocus(0, true);

      const panel = this.add.container(0, 0, parts);
      this.growPanel(panel, w, top, height);
      const layer = this.add.container(0, 0, [shade, panel]).setDepth(this.mobile ? 50 : 30).setAlpha(0);
      this.tweens.add({ targets: layer, alpha: 1, duration: 250 });
      // Against the computer, only the user's wins are celebrated.
      if (winner && (winner === this.p1 || this.mode === 'pvp')) {
        const extra = this.mobile ? this.uiCam.height : 0;
        confettiRain(this, { add: (piece) => layer.add(piece), top: -20 - extra / 2, bottom: GAME_H + 20 + extra / 2 });
      }
    });
  }

  // A classic: "¡CLÁSICO!" in the middle of the pitch before the first kickoff (which waits
  // for it), and the stands jumping.
  classicIntro() {
    const parts = this.asUI(() => [
      titleText(this, CENTER_X, MID_Y - 50, t('game.classic'), 92, PALETTE.yellow).setDepth(11),
      titlePlate(this, CENTER_X, MID_Y + 44, `${this.p1Name}  VS  ${this.p2Name}`).setDepth(11),
    ]);
    parts.forEach((part) => part.setScale(0.2));
    this.tweens.add({ targets: parts, scale: 1, duration: 380, ease: 'Back.Out' });
    this.tweens.add({
      targets: parts, alpha: 0, delay: CLASSIC_CROWD.bannerMs - 500, duration: 400,
      onComplete: () => parts.forEach((part) => part.destroy()),
    });
    this.celebration = { t0: this.time.now };
  }

  // ---------- crowd temperature and the "losing" chant ----------

  // The human players: against the bot only player 1 has fans to worry about.
  heatKeys() {
    return this.bot ? ['p1'] : ['p1', 'p2'];
  }

  goalsBehind(key) {
    const other = key === 'p1' ? 'p2' : 'p1';
    return Math.max(0, this.score[other] - this.score[key]);
  }

  // Heat goes between a floor (higher the more goals you're behind) and a ceiling: while
  // you're level or ahead the fans get nervous at most, never red.
  addHeat(key, amount) {
    if (!this.heatKeys().includes(key)) return;
    const behind = this.goalsBehind(key);
    const floor = Math.min(0.9, CROWD_HEAT.perGoalBehind * behind);
    const ceiling = behind > 0 ? 1 : CROWD_HEAT.levelMax;
    this.heat[key] = Phaser.Math.Clamp(this.heat[key] + amount, floor, ceiling);
  }

  // A goal heats up the side that conceded and cools down the scorer's; if the scorer's
  // fans were singing the losing chant, it stops right away (and updateChant stops it too
  // for anyone who isn't behind any more).
  heatGoal(scorerKey) {
    const concederKey = scorerKey === 'p1' ? 'p2' : 'p1';
    this.addHeat(concederKey, CROWD_HEAT.goalAgainst);
    this.addHeat(scorerKey, -CROWD_HEAT.goalFor);
    if (this.chant.playing && this.chant.side === scorerKey) this.stopLosingChant();
    this.updateChant();
  }

  // A shot heading into a goal: that keeper's fans get nervous.
  heatShot(attacker) {
    this.addHeat(this.rivalOf(attacker) === this.p1 ? 'p1' : 'p2', CROWD_HEAT.shotAgainst);
  }

  // Every frame of play: the ball in your half heats you up, in the rival's half cools you
  // down, and the crowd calms down a little on its own.
  updateHeat(dt) {
    const ballSide = this.ball.y < MID_Y ? 'top' : 'bottom';
    for (const key of this.heatKeys()) {
      const mine = this[key].side === ballSide;
      this.addHeat(key, (mine ? CROWD_HEAT.attackPerSec : -CROWD_HEAT.attackPerSec - CROWD_HEAT.coolPerSec) * dt);
    }
    this.updateChant();
  }

  // The losing chant is only for a side that's behind on the scoreboard: the hottest of
  // them gets it when it's past chantAt. It stops as soon as they're level or ahead, or
  // when they cool below stopAt, and plays again after a while if they're still hot.
  updateChant() {
    const now = this.time.now;
    if (this.chant.playing) {
      const side = this.chant.side;
      if (this.heat[side] < CROWD_HEAT.stopAt || this.goalsBehind(side) === 0) this.stopLosingChant();
      return;
    }
    const losing = this.heatKeys().filter((key) => this.goalsBehind(key) > 0);
    if (!losing.length) return;
    const hottest = losing.reduce((a, b) => (this.heat[b] > this.heat[a] ? b : a));
    if (this.heat[hottest] < this.crowdHeat.chantAt || now < this.chant.nextAt || this.musicOver) return;
    const angry = this.heat[hottest] >= CROWD_HEAT.hardAt || this.goalsBehind(hottest) >= 4;
    this.chant = { side: hottest, playing: true, nextAt: 0 };
    playChant(angry ? 'losing4' : 'losing2', () => {
      if (this.chant.side !== hottest || !this.chant.playing) return;
      this.chant.playing = false;
      this.chant.nextAt = this.time.now + this.crowdHeat.replayAfter;
    });
  }

  stopLosingChant() {
    this.chant.playing = false;
    this.chant.nextAt = this.time.now + this.crowdHeat.replayAfter;
    stopChant();
  }

  // Final whistle of a tournament match: save the result and show it.
  endLeagueMatch() {
    this.state = 'over';
    stopChant();
    stopMatchMusic();
    if (!this.goldenGoal) {
      this.timeLeft = 0;
      this.updateClock();
    }
    this.ball.vx = this.ball.vy = 0;
    this.trailGfx.clear();
    this.speedText.setText('x1.0');
    sfx.whistle();
    this.match.record(this.score.p1, this.score.p2);
    this.showResult(t('game.fullTime'));
  }

  // Level at full time: the score, or in a second leg the aggregate.
  tieLevel() {
    const agg = this.match?.aggregate;
    return this.score.p1 + (agg?.user ?? 0) === this.score.p2 + (agg?.rival ?? 0);
  }

  showResult(title) {
    const { p1, p2 } = this.score;
    const agg = this.match.aggregate;
    let verdict = [t('game.draw'), PALETTE.white];
    if (this.match.leg === 1) {
      verdict = [t('game.firstLeg'), p1 >= p2 ? PALETTE.yellow : '#ff9aa3'];
    } else if (this.match.knockout) {
      const through = p1 + (agg?.user ?? 0) > p2 + (agg?.rival ?? 0);
      verdict = through ? [t('game.winThrough'), PALETTE.yellow] : [t('game.loseOut'), '#ff9aa3'];
      if (agg) verdict[0] = t('game.withAggregate', { verdict: verdict[0], a: p1 + agg.user, b: p2 + agg.rival });
    } else if (p1 > p2) verdict = [t('game.win3'), PALETTE.yellow];
    else if (p1 < p2) verdict = [t('game.lose0'), '#ff9aa3'];
    if (p1 > p2) sfx.win();
    let winner = null;
    if (p1 !== p2) winner = p1 > p2 ? this.p1 : this.p2;
    this.showEndCard({
      title,
      winner,
      verdict,
      buttons: [
        { title: t('game.continue'), sub: 'Enter / A', color: MAIN_COLOR, drawIcon: drawPlayIcon, action: () => this.leaveMatch() },
      ],
    });
  }

  // Esc / Start pauses. You can resume, or quit: leaving a league match counts as a 0-3 loss.
  togglePause() {
    this.paused = !this.paused;
    this.time.paused = this.paused;
    sfx.confirm();
    if (this.paused) {
      pauseChant();
      pauseLoops();
      this.tweens.pauseAll();
      this.pauseLayer = this.asUI(() => this.makePauseMenu()).setDepth(this.mobile ? 50 : 20);
    } else {
      resumeChant();
      resumeLoops();
      this.tweens.resumeAll();
      this.pauseLayer.destroy();
    }
  }

  // Pause card: the score (and clock), then four big buttons with icons. Nothing here is
  // animated because tweens are stopped while paused.
  makePauseMenu() {
    const cx = CENTER_X;
    const w = 560;
    const top = 220;
    // On a phone the buttons are taller, and there's no keyboard hint at the bottom.
    const l = this.mobile ? { first: 280, gap: 134, btnH: 112, height: 640 } : { first: 262, gap: 104, btnH: 84, height: 600 };
    const { height } = l;
    const shade = this.screenShade(0.7);
    const parts = [];

    const card = this.add.graphics();
    card.fillStyle(COLORS.ink, 1);
    card.fillRoundedRect(cx - w / 2 - 6, top + 8, w + 12, height, 30);
    card.fillStyle(COLORS.purpleDark, 1);
    card.fillRoundedRect(cx - w / 2, top, w, height, 28);
    card.fillStyle(COLORS.purple, 1);
    card.fillRoundedRect(cx - w / 2, top, w, 190, { tl: 28, tr: 28, bl: 0, br: 0 });
    card.fillStyle(0xffffff, 0.14);
    card.fillRoundedRect(cx - w / 2 + 14, top + 12, w - 28, 44, 18);
    card.lineStyle(6, COLORS.ink, 1);
    card.strokeRoundedRect(cx - w / 2, top, w, height, 28);
    card.lineBetween(cx - w / 2, top + 190, cx + w / 2, top + 190);
    parts.push(card, titleText(this, cx, top - 6, t('game.pause'), 84));

    // Scoreboard: both kits, the names and the score (plus the clock in a league match).
    const hasClock = this.timeLeft !== null;
    const scoreY = top + 108;
    parts.push(
      this.add.image(cx - 205, scoreY, kitTexture(this, this.p1Kit, '10')).setScale(0.6),
      this.add.image(cx + 205, scoreY, kitTexture(this, this.p2Kit, '9')).setScale(0.6),
      titleText(this, cx, scoreY - 4, `${this.score.p1}  -  ${this.score.p2}`, 52, PALETTE.yellow),
      uiText(this, cx - 205, scoreY + 52, this.p1Name.toUpperCase(), 15),
      uiText(this, cx + 205, scoreY + 52, this.p2Name.toUpperCase(), 15),
    );
    if (hasClock) {
      const secs = Math.ceil(Math.max(0, this.timeLeft) / 1000);
      parts.push(uiText(this, cx, scoreY + 50, `⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 20));
    }

    const quitLabel = t(this.match ? 'common.quit' : 'game.quitToMenu');
    const quitSub = this.match ? t('game.quitMatchSub') : '';
    const items = [
      { title: t('game.resume'), sub: this.mobile ? '' : 'Esc / Start', color: MAIN_COLOR, drawIcon: drawPlayIcon, action: () => this.togglePause() },
      { title: t('options.title'), sub: this.mobile ? '' : 'O / Y', drawIcon: drawGearIcon, action: () => openOptions(this) },
      { title: quitLabel, sub: quitSub, color: COLORS.p2, drawIcon: drawExitIcon, action: () => this.quitFromPause() },
    ];
    this.pauseButtons = items.map((item, i) => {
      const btn = iconButton(this, cx, top + l.first + i * l.gap, w - 80, l.btnH, item, () => this.pauseAction(i));
      btn.zone.on('pointerover', () => this.pauseFocus(i));
      btn.action = item.action;
      parts.push(btn.container, btn.zone);
      return btn;
    });
    parts.push(uiText(this, cx, top + height - 30, t('game.pauseHint'), 15, '#aeb6c6').setVisible(SHOW_KEY_HINTS));

    this.pauseIndex = 0;
    this.pauseFocus(0, true);
    const panel = this.add.container(0, 0, parts);
    this.growPanel(panel, w, top, height);
    return this.add.container(0, 0, [shade, panel]);
  }

  // The O key: pauses first, then opens the options over the pause menu.
  openOptionsFromMatch() {
    if (!this.paused) {
      if (this.state === 'over') return;
      this.togglePause();
    }
    openOptions(this);
  }

  pauseFromButton() {
    if (this.state === 'over' || this.leaving) return;
    this.togglePause();
  }

  pauseFocus(i, silent = false) {
    if (!silent && i !== this.pauseIndex) sfx.select();
    this.pauseIndex = i;
    this.pauseButtons.forEach((btn, j) => btn.setActive(j === i));
  }

  pauseAction(i) {
    this.pauseFocus(i, true);
    this.pauseButtons[i].action();
  }

  // Q / Select while paused: leave the league match (as a loss) or the friendly.
  quitFromPause() {
    if (this.match) {
      this.abandonLeagueMatch();
      return;
    }
    this.togglePause(); // resume first: the screen transition runs on tweens
    goTo(this, 'Menu');
  }

  abandonLeagueMatch() {
    sfx.back();
    this.togglePause();
    this.time.removeAllEvents();
    this.clearReplay();
    this.banner?.destroy();
    this.banner = null;
    this.state = 'over';
    stopChant();
    stopMatchMusic();
    this.score = { p1: 0, p2: 3 };
    this.updateHud();
    this.match.record(0, 3);
    this.showResult(t('game.abandoned'));
  }

  showBanner(title, subtitle, autoHide) {
    if (this.banner) {
      this.tweens.killTweensOf(this.banner);
      this.banner.destroy();
    }
    const banner = this.asUI(() => {
      const big = titleText(this, 0, -40, title, 96);
      const band = titlePlate(this, 0, 68, subtitle);
      return this.add.container(CENTER_X, MID_Y, [band, big]).setDepth(10).setScale(0.2);
    });
    this.banner = banner;
    this.tweens.add({ targets: banner, scale: 1, duration: 380, ease: 'Back.Out' });
    if (autoHide) {
      this.tweens.add({
        targets: banner, alpha: 0, scale: 1.3, delay: GOAL_PAUSE - 350, duration: 300,
        onComplete: () => banner.destroy(),
      });
    }
  }

  confetti(x, y, dirY) {
    for (let i = 0; i < 70; i++) {
      const piece = this.add.rectangle(x, y, 8, 14, Phaser.Utils.Array.GetRandom(CONFETTI))
        .setStrokeStyle(2, COLORS.ink).setDepth(7);
      this.tweens.add({
        targets: piece,
        x: x + Phaser.Math.Between(-330, 330),
        y: y + dirY * Phaser.Math.Between(120, 520),
        angle: Phaser.Math.Between(-900, 900),
        alpha: 0,
        duration: Phaser.Math.Between(900, 1500),
        ease: 'Cubic.Out',
        onComplete: () => piece.destroy(),
      });
    }
  }

  burst(x, y, size) {
    const b = this.add.image(x, y, 'burst').setDepth(6).setScale(size * 0.3).setAngle(Phaser.Math.Between(0, 360));
    this.tweens.add({
      targets: b, scale: size, alpha: 0, angle: b.angle + 40, duration: 260, ease: 'Cubic.Out',
      onComplete: () => b.destroy(),
    });
  }

  // Shows a floating word unless the same one was shown in the last `cooldown` ms.
  shout(id, text, color, cooldown = 900, size = 34) {
    const now = this.time.now;
    if (now < (this.cooldowns[id] ?? 0)) return false;
    this.cooldowns[id] = now + cooldown;
    floatText(this, this.ball.x, this.ball.y - 40, text, color, size);
    return true;
  }

  slowmo(ms) {
    this.slowmoUntil = Math.max(this.slowmoUntil, this.time.now + ms);
  }

  // Counts every bounce of the rally and celebrates every 10.
  touch() {
    this.rally++;
    this.stats.longestRally = Math.max(this.stats.longestRally, this.rally);
    if (this.rally % 10 === 0) this.shout('rally', t('game.rally', { n: this.rally }), PALETTE.cyan, 0, 28);
  }

  // ---------- replay ----------

  startReplay(done) {
    const clip = this.replay.clip(REPLAY_CLIP);
    if (clip.length < 5) {
      done();
      return;
    }
    this.state = 'replay';
    this.replayClip = clip;
    this.replayT = 0;
    this.replayIdx = 0;
    this.replayDone = done;
    this.trail.length = 0;
    for (const p of [this.p1, this.p2]) p.moodUntil = 0;
    if (this.banner) this.banner.destroy();
    this.banner = null;

    // Two dark strips, "REPETICIÓN" at the top and the way to skip it at the bottom. On a PC
    // they slide in from the screen's edges. On a phone they frame the pitch on screen: the
    // top one just under the scoreboard bar, the bottom one just above the touch controls
    // (and the DASH button, which sticks out of their strip), with a big button in it.
    const strips = { topY: 0, topH: 100, bottomY: GAME_H - 80, bottomH: 80 };
    if (this.mobile) {
      const { band, barH } = this.mobile;
      const { h, pad, gap } = MOBILE_LAYOUT.skip;
      const { dash } = MOBILE_LAYOUT.touch;
      const sy = this.uiCam.scrollY; // UI y = screen y + scrollY
      const controlsTop = Math.min(band.top, (band.top + band.bottom) / 2 + dash.dy - dash.r);
      strips.topY = barH + sy;
      strips.topH = MOBILE_LAYOUT.skip.topH;
      // The button sits above the DASH; the strip goes on down to the controls' strip.
      strips.skipY = controlsTop - gap - h / 2 + sy;
      strips.bottomY = strips.skipY - h / 2 - pad;
      strips.bottomH = band.top + sy - strips.bottomY;
    }
    this.replayUI = this.asUI(() => {
      const { topY, topH, bottomY, bottomH } = strips;
      const top = this.add.rectangle(0, topY, GAME_W, topH, COLORS.ink, 0.92).setOrigin(0);
      const bottom = this.add.rectangle(0, bottomY, GAME_W, bottomH, COLORS.ink, 0.92).setOrigin(0);
      const dot = this.add.circle(46, topY + topH / 2, 11, 0xff3040).setStrokeStyle(3, 0xffffff);
      const label = titleText(this, 72, topY + topH / 2, t('game.replay'), 36).setOrigin(0, 0.5);
      // On a phone the touch button says it.
      const skip = this.mobile ? null : uiText(this, GAME_W - 90, bottomY + bottomH / 2, t('game.skip'), 18, PALETTE.yellow).setOrigin(1, 0.5);
      if (this.mobile) {
        // Dot and word centered together on the screen.
        const dotGap = 34;
        const left = CENTER_X - (label.width + dotGap) / 2;
        dot.x = left + 11;
        label.x = left + dotGap;
        // Over the pitch: they fade in instead of sliding from the edges.
        for (const part of [top, bottom, label]) part.setAlpha(0);
        this.tweens.add({ targets: [top, bottom, label], alpha: { from: 0, to: 1 }, duration: 200 });
      } else {
        for (const part of [top, dot, label]) part.y -= topH;
        for (const part of [bottom, skip]) part.y += bottomH;
        this.tweens.add({ targets: [top, dot, label], y: `+=${topH}`, duration: 250, ease: 'Cubic.Out' });
        this.tweens.add({ targets: [bottom, skip], y: `-=${bottomH}`, duration: 250, ease: 'Cubic.Out' });
      }
      this.tweens.add({ targets: dot, alpha: 0.2, duration: 400, yoyo: true, repeat: -1 });
      return this.add.container(0, 0, [top, bottom, dot, label, skip].filter(Boolean)).setDepth(15);
    });
    if (this.mobile) {
      const { w, h } = MOBILE_LAYOUT.skip;
      const y = strips.skipY;
      this.skipButton = this.asUI(() => button(this, CENTER_X, y, w, h, t('game.skipTouch'), () => {
        if (this.state === 'replay' && !this.paused) this.endReplay();
      }, 30));
      this.skipButton.setPrimary(true);
      this.skipButton.container.setDepth(40);
      this.skipButton.zone.setDepth(40);
    }
  }

  stepReplay(delta) {
    this.replayT += delta * REPLAY_SPEED;
    const clip = this.replayClip;
    while (this.replayIdx < clip.length - 1 && clip[this.replayIdx + 1].t <= this.replayT) this.replayIdx++;
    const f = clip[this.replayIdx];
    Object.assign(this.ball, { x: f.bx, y: f.by, vx: f.bvx, vy: f.bvy });
    Object.assign(this.p1, { x: f.p1x, y: f.p1y, vx: 0, vy: 0, kickHeld: f.p1k, size: f.p1s, r: PLAYER_R * f.p1s });
    Object.assign(this.p2, { x: f.p2x, y: f.p2y, vx: 0, vy: 0, kickHeld: f.p2k, size: f.p2s, r: PLAYER_R * f.p2s });
    this.renderFrame((delta / 1000) * REPLAY_SPEED, delta / 1000);
    if (this.replayT > clip[clip.length - 1].t + 350) this.endReplay();
  }

  // Takes away the replay's strips and its skip button.
  clearReplay() {
    if (this.replayUI) this.replayUI.destroy();
    this.replayUI = null;
    if (this.skipButton) {
      this.skipButton.container.destroy();
      this.skipButton.zone.destroy();
      this.skipButton = null;
    }
  }

  endReplay() {
    this.clearReplay();
    this.trail.length = 0;
    this.ball.vx = this.ball.vy = 0;
    this.state = 'goal';
    const done = this.replayDone;
    this.replayDone = null;
    if (done) done();
  }

  // ---------- loop ----------

  update(time, delta) {
    const k = this.keys;
    const pressed = (key) => Phaser.Input.Keyboard.JustDown(key);
    const realDt = Math.min(delta / 1000, 1 / 20);

    pollPads().forEach((n) => padToast(this, n));
    const pads = [pad(0), pad(1)].filter(Boolean);
    const padPressed = (...btns) => pads.some((p) => btns.some((b) => p.pressed(b)));

    if (this.state === 'over') {
      // End card: move between its buttons and press one; R and Esc are shortcuts too.
      if (!this.endButtons || this.leaving) return;
      const n = this.endButtons.length;
      const dir = this.menuUpDown(pressed, padPressed, pads);
      if (dir) this.endFocus((this.endIndex + dir + n) % n);
      else if (pressed(k.enter) || pressed(k.space) || padPressed(BTN.A)) this.endAction(this.endIndex);
      else if (this.match) {
        if (padPressed(BTN.START)) this.leaveMatch();
      } else if (pressed(k.esc) || padPressed(BTN.B, BTN.START)) goTo(this, 'Menu');
      else if (pressed(k.r)) this.rematch();
      return;
    }
    if (this.paused) {
      // Pause menu: up/down (keys, cross or stick) pick a button, Enter / A presses it.
      const n = this.pauseButtons.length;
      const dir = this.menuUpDown(pressed, padPressed, pads);
      if (pressed(k.c) || padPressed(BTN.Y)) openOptions(this);
      else if (pressed(k.esc) || padPressed(BTN.START, BTN.B)) this.togglePause();
      else if (pressed(k.enter) || pressed(k.space) || padPressed(BTN.A)) this.pauseAction(this.pauseIndex);
      else if (pressed(k.q) || padPressed(BTN.SELECT)) this.quitFromPause();
      else if (dir) this.pauseFocus((this.pauseIndex + dir + n) % n);
      return;
    }
    if (pressed(k.esc) || padPressed(BTN.START)) {
      this.togglePause();
      return;
    }

    if (this.state === 'replay') {
      if (pressed(k.space) || pressed(k.enter) || padPressed(BTN.A, BTN.START)) this.endReplay();
      else this.stepReplay(delta);
      return;
    }
    if (this.state === 'goal') {
      this.renderFrame(realDt, realDt);
      return;
    }
    // Hit-stop: freeze the action for a few frames after a big hit.
    if (this.hitstop > 0) {
      this.hitstop -= delta;
      this.updateCamera(realDt);
      return;
    }

    if (this.state === 'tutorial') {
      if (padPressed(BTN.A)) this.tutorial.finish();
      else this.tutorial.update(time, delta, realDt);
      return;
    }

    const scale = time < this.slowmoUntil ? SLOWMO : 1;

    if (this.timeLeft !== null && this.state === 'playing' && !this.goldenGoal) {
      const before = Math.ceil(this.timeLeft / 1000);
      this.timeLeft -= delta * scale;
      const after = Math.ceil(this.timeLeft / 1000);
      if (after !== before && after <= 10 && after > 0) {
        // Last 10 seconds: a beep each second and the number flashes in the middle.
        sfx.clockBeep(after);
        this.tweens.add({ targets: this.clockText, scale: 1.35, duration: 90, yoyo: true });
        this.flashSeconds(after);
      } else if (before > 60 && after <= 60) {
        sfx.oneMinute();
        this.tweens.add({ targets: this.clockText, scale: 1.35, duration: 120, yoyo: true, repeat: 1 });
        this.shoutUI(t('game.oneMinute'), PALETTE.yellow);
      }
      this.updateClock();
      if (this.timeLeft <= 0) {
        // Tied at the end of a timed friendly or a cup knockout: golden goal. Otherwise
        // the match is over (a league match can end in a draw).
        const tied = this.tieLevel();
        if (tied && (!this.match || this.match.knockout)) {
          this.startGoldenGoal();
        } else {
          if (this.match) this.endLeagueMatch();
          else this.endTimedFriendly();
          return;
        }
      }
    }

    const dt = realDt * scale;

    // Joysticks: in 1 vs 1 the first one is player 1 and the second player 2; against
    // the bot any joystick controls player 1. The keyboard works alongside.
    const p1Pads = this.bot ? pads : pads.slice(0, 1);
    const p2Pads = this.bot ? [] : pads.slice(1, 2);

    // Player 1 also gets the arrows when there's no second human.
    const p1Keys = normalize(
      (k.d.isDown || (this.bot && k.right.isDown) ? 1 : 0) - (k.a.isDown || (this.bot && k.left.isDown) ? 1 : 0),
      (k.s.isDown || (this.bot && k.down.isDown) ? 1 : 0) - (k.w.isDown || (this.bot && k.up.isDown) ? 1 : 0),
    );
    // On a phone the touch controls drive player 1 (a joystick, if connected, still works).
    const touch = this.touchPad?.read();
    const touchMoving = touch && (touch.move.x || touch.move.y);
    this.applyInput(this.p1, touchMoving ? touch.move : mergeMove(p1Keys, p1Pads), time, {
      kickPressed: Phaser.Input.Keyboard.JustDown(k.space) || (this.bot && Phaser.Input.Keyboard.JustDown(k.enter))
        || p1Pads.some((p) => p.kickPressed) || !!touch?.kickPressed,
      kickHeld: k.space.isDown || (this.bot && k.enter.isDown) || p1Pads.some((p) => p.kickHeld) || !!touch?.kickHeld,
    });

    if (p1Pads.some((p) => p.dashPressed) || touch?.dash) this.dashQueued.add(this.p1);
    if (p2Pads.some((p) => p.dashPressed)) this.dashQueued.add(this.p2);

    if (this.bot) {
      const { move, kick, dash } = this.bot.update(time);
      this.applyInput(this.p2, move, time, { kickPressed: kick, kickHeld: kick });
      if (dash) this.dashQueued.add(this.p2);
    } else {
      const p2Keys = normalize(
        (k.right.isDown ? 1 : 0) - (k.left.isDown ? 1 : 0),
        (k.down.isDown ? 1 : 0) - (k.up.isDown ? 1 : 0),
      );
      this.applyInput(this.p2, mergeMove(p2Keys, p2Pads), time, {
        kickPressed: Phaser.Input.Keyboard.JustDown(k.enter) || p2Pads.some((p) => p.kickPressed),
        kickHeld: k.enter.isDown || p2Pads.some((p) => p.kickHeld),
      });
    }

    if (this.state === 'playing') this.playTime += dt * 1000;
    this.updateBigGoals(realDt);
    if (this.state === 'playing') {
      // Whoever has the ball in the rival's half is attacking.
      const attacker = this.playerOn(this.ball.y < MID_Y ? 'bottom' : 'top');
      this.statFor(attacker).attack += dt * 1000;
      this.updateStall(dt);
      this.updateHeat(dt);
    }
    this.updateDash(dt);
    for (const p of [this.p1, this.p2]) this.applyStatus(p, dt);
    for (const p of [this.p1, this.p2]) this.movePlayer(p, dt);

    if (this.state === 'playing') {
      for (const p of [this.p1, this.p2]) this.tryKick(p, time);
      this.stepBall(dt);
      if (this.state === 'playing') {
        this.hazards?.update(this.playTime, this.ball, [this.p1, this.p2]);
        this.replay.record(time, this.ball, this.p1, this.p2);
        this.checkDrama();
      }
    }

    this.renderFrame(dt, realDt);
  }

  // Slow motion when a goal is about to decide the match: last seconds of a league
  // match, or match point in the 5-goal modes.
  checkDrama() {
    const now = this.time.now;
    if (now < (this.cooldowns.drama ?? 0)) return;
    const b = this.ball;
    for (const side of ['top', 'bottom']) {
      const attacker = this.playerOn(side === 'top' ? 'bottom' : 'top') === this.p1 ? 'p1' : 'p2';
      if (!this.heading(b, b.vx, b.vy, side, 0.2)) continue;
      const decisive = this.timeLeft !== null ? this.timeLeft < 6000 : this.score[attacker] === this.winGoals - 1;
      if (decisive) {
        this.slowmo(650);
        this.cooldowns.drama = now + 2000;
      }
    }
  }

  // Dash bars fill during play. A queued dash (Shift / R1 / bot) fires only with a full
  // bar and while moving: for DASH.duration the player shoots along their direction.
  updateDash(dt) {
    const playing = this.state === 'playing' || this.state === 'tutorial';
    for (const p of [this.p1, this.p2]) {
      if (playing && p.dash < 1) {
        p.dash = Math.min(1, p.dash + (dt * 1000) / DASH.charge);
        if (p.dash === 1) {
          sfx.dashReady();
          if (p === this.p1) vibrate(30);
          floatText(this, p.x, p.y - 50, t('game.dashReady'), PALETTE.cyan, 22);
        }
      }

      const moving = p.vx || p.vy;
      const frozen = this.playTime < p.frozenUntil;
      if (playing && this.dashQueued.has(p) && p.dash >= 1 && p.dashLeft <= 0 && moving && !frozen) {
        const len = Math.hypot(p.vx, p.vy);
        p.dashDir = { x: p.vx / len, y: p.vy / len };
        p.dashLeft = DASH.duration;
        p.dash = 0;
        p.squash = 0.8;
        sfx.dash();
        this.statFor(p).dashes++;
        this.cameras.main.shake(80, 0.003);
        this.dust.emit(p.x - p.dashDir.x * p.r, p.y - p.dashDir.y * p.r, {
          count: 8, speed: [60, 160], angle: Phaser.Math.RadToDeg(Math.atan2(-p.dashDir.y, -p.dashDir.x)), spread: 70,
          life: [300, 500], size: [5, 8], grow: 1, colors: [0xffffff, 0xe8ffd0], alpha: 0.7, drag: 3,
        });
      }

      if (p.dashLeft > 0) {
        p.dashLeft -= dt * 1000;
        p.vx = p.dashDir.x * DASH.speed;
        p.vy = p.dashDir.y * DASH.speed;
        // Fading after-images of the player.
        this.dust.emit(p.x, p.y, { count: 1, speed: 0, life: 200, size: p.r * 0.95, grow: -0.3, colors: [p.color], alpha: 0.4 });
      }
    }
    this.dashQueued.clear();
  }

  // Ice: the player moves at HAZARDS.freezeSpeed (0: stuck in place). Soap: the velocity only slowly
  // catches up with the input, so the player slides and overshoots. A dash ignores both.
  applyStatus(p, dt) {
    // Mushroom / shrink ray: ease toward the target size, back to normal when it runs out.
    if (this.playTime >= p.sizeUntil) p.sizeTarget = 1;
    p.size += (p.sizeTarget - p.size) * (1 - Math.exp(-HAZARDS.resizeSpeed * dt));
    if (Math.abs(p.sizeTarget - p.size) < 0.002) p.size = p.sizeTarget;
    p.r = PLAYER_R * p.size;

    if (p.dashLeft > 0) {
      p.mvx = p.vx;
      p.mvy = p.vy;
      return;
    }
    if (this.playTime < p.frozenUntil) {
      p.vx *= HAZARDS.freezeSpeed;
      p.vy *= HAZARDS.freezeSpeed;
    }
    if (this.pitch === 'rough' && this.inPuddle(p.x, p.y)) {
      p.vx *= PITCH.puddlePlayer;
      p.vy *= PITCH.puddlePlayer;
    }
    // Soap: very slippery for a while. Rain: a little slippery all match.
    const soap = this.playTime < p.slipUntil;
    if (soap || this.pitch === 'rain') {
      const grip = 1 - Math.exp(-(soap ? HAZARDS.soapGrip : PITCH.rainGrip) * dt);
      p.mvx += (p.vx - p.mvx) * grip;
      p.mvy += (p.vy - p.mvy) * grip;
      p.vx = p.mvx;
      p.vy = p.mvy;
    } else {
      p.mvx = p.vx;
      p.mvy = p.vy;
    }
  }

  applyInput(p, move, time, { kickPressed, kickHeld }) {
    p.vx = move.x * PLAYER_SPEED;
    p.vy = move.y * PLAYER_SPEED;
    if (kickPressed) p.armedUntil = time + KICK.buffer;
    p.kickHeld = kickHeld;
  }

  movePlayer(p, dt) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    this.clampPlayer(p);
  }

  // Each player stays fully inside their own half and inside the rounded corners.
  clampPlayer(p) {
    p.x = Phaser.Math.Clamp(p.x, FIELD.left + p.r, FIELD.right - p.r);
    if (p.side === 'bottom') p.y = Phaser.Math.Clamp(p.y, MID_Y + p.r, FIELD.bottom - p.r);
    else p.y = Phaser.Math.Clamp(p.y, FIELD.top + p.r, MID_Y - p.r);

    const corner = cornerCenter(p.x, p.y);
    if (corner) {
      const dx = p.x - corner.x;
      const dy = p.y - corner.y;
      const dist = Math.hypot(dx, dy);
      const max = CORNER_R - p.r;
      if (dist > max) {
        p.x = corner.x + (dx / dist) * max;
        p.y = corner.y + (dy / dist) * max;
      }
    }
  }

  // The bot's settings if `p` is the bot-controlled player, else null.
  botCfg(p) {
    return this.bot && p === this.p2 ? this.bot.cfg : null;
  }

  tryKick(p, time) {
    if (time > p.armedUntil || time - p.lastKick < KICK.cooldown) return;
    const b = this.ball;
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > p.r + BALL_R + KICK.reach || dist === 0) return;
    const wasShot = this.heading(b, b.vx, b.vy, p.side);

    // Haxball-style: the ball flies along the line from the player's centre to the ball.
    const nx = dx / dist;
    const ny = dy / dist;
    // Kicking in the middle of a dash is a power shot.
    const dashing = p.dashLeft > 0;
    const power = (dashing ? DASH.kickBoost : 1) * (this.botCfg(p)?.kickPower ?? 1);
    const speed = Math.min(BALL.maxSpeed, Math.max(this.ballSpeed() * BALL.kickBoost, BALL.kickMin) * power);
    b.vx = nx * speed;
    b.vy = ny * speed;
    if (dist < p.r + BALL_R) {
      b.x = p.x + nx * (p.r + BALL_R + 0.5);
      b.y = p.y + ny * (p.r + BALL_R + 0.5);
    }
    p.lastKick = time;
    this.statFor(p).kicks++;
    if (this.heading(b, b.vx, b.vy, this.rivalOf(p).side)) {
      this.statFor(p).shots++;
      this.heatShot(p);
    }
    p.armedUntil = 0;
    p.squash = 1;
    b.lastTouch = p;

    const ratio = this.speedRatio();
    sfx.kick();
    this.burst(b.x, b.y, 0.55 + 0.45 * ratio);
    this.grass.emit(b.x, b.y, {
      count: 9, speed: [120, 280], angle: Phaser.Math.RadToDeg(Math.atan2(ny, nx)) + 180, spread: 80,
      life: [300, 600], size: [3, 5], colors: [0x6fbf2a, 0x9be33b, 0x4f9a1f], shape: 'rect', drag: 4,
    });
    this.cameras.main.shake(60, 0.002 + 0.006 * ratio);
    if (ratio > 0.45 || dashing) {
      this.hitstop = 45 + 70 * Math.max(ratio, 0.6);
      this.shout('zap', t(dashing ? 'game.superShot' : 'game.shot'), PALETTE.yellow);
    }
    if (wasShot) {
      this.statFor(p).saves++;
      this.shout('save', t('game.save'), PALETTE.cyan, 1200);
    }
    this.touch();
  }

  // Moves the ball in small sub-steps (never more than half its radius) so it can't
  // tunnel through walls, posts or players no matter how fast it goes.
  stepBall(dt) {
    const b = this.ball;
    const travel = this.ballSpeed() * dt;
    const steps = Math.max(1, Math.ceil(travel / (BALL_R * 0.5)));
    const h = dt / steps;

    for (let i = 0; i < steps; i++) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      this.terrainBall(h);
      this.collideWalls();
      for (const post of this.posts()) this.collidePost(post);
      for (const p of [this.p1, this.p2]) this.collidePlayer(p);

      if (b.y < FIELD.top - BALL_R) return this.goal(this.playerOn('bottom'));
      if (b.y > FIELD.bottom + BALL_R) return this.goal(this.playerOn('top'));
    }
  }

  // `boost` is off when re-checking a ball squeezed by a player, so pinning the ball
  // against a wall can't be used to pump its speed up.
  collideWalls(boost = true) {
    const b = this.ball;
    const { left, right, top, bottom } = FIELD;
    // Each goal has its own width (one can be big for a while: "arco gigante").
    const inMouth = (side) => {
      const { l, r } = this.mouth(side);
      return b.x > l && b.x < r;
    };
    const bounce = (endLine = false) => boost && this.wallBounce(endLine);

    if (b.x - BALL_R < left) { b.x = left + BALL_R; b.vx = Math.abs(b.vx); bounce(); }
    if (b.x + BALL_R > right) { b.x = right - BALL_R; b.vx = -Math.abs(b.vx); bounce(); }
    if (!inMouth('top') && b.y - BALL_R < top) { b.y = top + BALL_R; b.vy = Math.abs(b.vy); bounce(true); }
    if (!inMouth('bottom') && b.y + BALL_R > bottom) { b.y = bottom - BALL_R; b.vy = -Math.abs(b.vy); bounce(true); }

    // Rounded corners: keep the ball inside the quarter circle and reflect off the curve.
    const corner = cornerCenter(b.x, b.y);
    if (corner) {
      const dx = b.x - corner.x;
      const dy = b.y - corner.y;
      const dist = Math.hypot(dx, dy);
      const max = CORNER_R - BALL_R;
      if (dist > max) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x = corner.x + nx * max;
        b.y = corner.y + ny * max;
        const dot = b.vx * nx + b.vy * ny;
        if (dot > 0) {
          b.vx -= 2 * dot * nx;
          b.vy -= 2 * dot * ny;
          bounce();
        }
      }
    }
  }

  collidePost(post) {
    const b = this.ball;
    const dx = b.x - post.x;
    const dy = b.y - post.y;
    const dist = Math.hypot(dx, dy);
    const minDist = BALL_R + POST_R;
    if (dist >= minDist || dist === 0) return;
    const nx = dx / dist;
    const ny = dy / dist;
    b.x = post.x + nx * minDist;
    b.y = post.y + ny * minDist;
    const dot = b.vx * nx + b.vy * ny;
    if (dot < 0) {
      b.vx -= 2 * dot * nx;
      b.vy -= 2 * dot * ny;
      this.wallBounce();
      if (this.shout('post', t('game.post'), PALETTE.white, 700)) {
        sfx.post();
        playSound('ooh');
        this.slowmo(350);
        this.burst(post.x, post.y, 0.5);
      }
    }
  }

  collidePlayer(p) {
    const b = this.ball;
    let dx = b.x - p.x;
    let dy = b.y - p.y;
    let dist = Math.hypot(dx, dy);
    const minDist = p.r + BALL_R;
    if (dist >= minDist) return;
    if (dist === 0) { dx = 0; dy = p.side === 'bottom' ? -1 : 1; dist = 1; }
    const nx = dx / dist;
    const ny = dy / dist;

    b.x = p.x + nx * minDist;
    b.y = p.y + ny * minDist;

    // Bounce off the body relative to how the player is moving, then cushion it.
    const rvx = b.vx - p.vx;
    const rvy = b.vy - p.vy;
    const dot = rvx * nx + rvy * ny;
    if (dot < 0) {
      const preVx = b.vx;
      const preVy = b.vy;
      const preRatio = this.speedRatio();
      b.vx = rvx - 2 * dot * nx + p.vx;
      b.vy = rvy - 2 * dot * ny + p.vy;
      this.setBallSpeed(this.ballSpeed() * (this.botCfg(p)?.bodyDamp ?? BALL.bodyDamp));
      b.lastTouch = p;
      // A body touch that turns the ball toward the rival's goal also counts as a shot.
      const rivalSide = this.rivalOf(p).side;
      if (this.heading(b, b.vx, b.vy, rivalSide) && !this.heading(b, preVx, preVy, rivalSide)) {
        this.statFor(p).shots++;
        this.heatShot(p);
      }
      sfx.body();
      p.squash = Math.max(p.squash, 0.4 + 0.6 * preRatio);
      if (preRatio > 0.5) this.hitstop = Math.max(this.hitstop, 40);
      if (this.heading(b, preVx, preVy, p.side) && !this.heading(b, b.vx, b.vy, p.side)) {
        this.statFor(p).saves++;
        this.shout('save', t('game.save'), PALETTE.cyan, 1200);
      }
      this.touch();
    }

    // If the ball got pinned against a wall, push the player back instead.
    this.collideWalls(false);
    const odx = b.x - p.x;
    const ody = b.y - p.y;
    const overlap = minDist - Math.hypot(odx, ody);
    if (overlap > 0) {
      p.x -= nx * overlap;
      p.y -= ny * overlap;
      this.clampPlayer(p);
    }
  }

  // endLine: the bounce was on a goal line. If it was right next to a post, the crowd
  // goes "uuuh".
  wallBounce(endLine = false) {
    const b = this.ball;
    this.setBallSpeed(this.ballSpeed() * BALL.wallBoost);
    const ratio = this.speedRatio();
    sfx.wall(ratio);
    this.ballSquash = 1;
    this.touch();
    if (ratio > 0.3) {
      this.dust.emit(b.x, b.y, {
        count: 4, speed: [30, 90], life: [250, 450], size: [3, 6], grow: 0.8,
        colors: [0xffffff, 0xe8ffd0], alpha: 0.7, drag: 3,
      });
    }
    if (endLine && ratio > 0.15) {
      const { l, r } = this.mouth(b.y < MID_Y ? 'top' : 'bottom');
      const nearPost = Math.min(Math.abs(b.x - l), Math.abs(b.x - r)) < 55;
      if (nearPost && this.shout('uuh', t('game.ooh'), PALETTE.white, 1200)) {
        playSound('ooh');
        this.slowmo(300);
      }
    }
  }

  ballSpeed() {
    return Math.hypot(this.ball.vx, this.ball.vy);
  }

  speedRatio() {
    return Math.max(0, (this.ballSpeed() - BALL.baseSpeed) / (BALL.maxSpeed - BALL.baseSpeed));
  }

  // Sets the speed (keeping the direction), within [baseSpeed, maxSpeed], and makes
  // sure the ball always keeps some vertical movement.
  setBallSpeed(speed) {
    const b = this.ball;
    const current = this.ballSpeed();
    if (current === 0) return;
    const s = Phaser.Math.Clamp(speed, BALL.baseSpeed, BALL.maxSpeed);
    let vx = (b.vx / current) * s;
    let vy = (b.vy / current) * s;
    const minVy = s * BALL.minVerticalRatio;
    if (Math.abs(vy) < minVy) {
      vy = (vy < 0 || (vy === 0 && b.y > MID_Y) ? -1 : 1) * minVy;
      vx = Math.sign(vx || 1) * Math.sqrt(s * s - vy * vy);
    }
    b.vx = vx;
    b.vy = vy;
  }

  // ---------- drawing ----------

  // dt: game time (slowed down in slow motion); realDt: wall-clock time, for things
  // like the camera that shouldn't slow down.
  renderFrame(dt, realDt) {
    const b = this.ball;
    const now = this.time.now;
    const live = this.state === 'playing' || this.state === 'replay';
    const ratio = live ? this.speedRatio() : 0;
    this.drawBigGoals(now);
    this.drawRain(realDt);

    this.shadows.clear();
    this.shadows.fillStyle(COLORS.ink, 0.3);
    for (const p of [this.p1, this.p2]) this.shadows.fillCircle(p.x + 5, p.y + 7, p.r);
    this.shadows.fillCircle(b.x + 4, b.y + 6, BALL_R);

    // Status effects: a soapy puddle with bubbles under slippery players, an ice cube
    // around frozen ones (the eyes are drawn on top, peeking out).
    this.statusGfx.clear();
    for (const p of [this.p1, this.p2]) {
      if (this.playTime < p.slipUntil) {
        this.shadows.fillStyle(0xffc2e2, 0.45);
        this.shadows.fillEllipse(p.x, p.y + 10, p.r * 3, p.r * 1.6);
        p.bubbleTimer = (p.bubbleTimer ?? 0) + realDt;
        if (p.bubbleTimer > 0.12) {
          p.bubbleTimer = 0;
          this.dust.emit(p.x + (Math.random() - 0.5) * p.r * 2, p.y + (Math.random() - 0.5) * p.r, {
            count: 1, speed: [10, 30], life: [500, 800], size: [3, 6], grow: 0.5,
            colors: [0xffffff, 0xffc2e2, 0xd8f4ff], alpha: 0.85,
          });
        }
      }
      if (this.playTime < p.frozenUntil) {
        const half = p.r + 6;
        const g = this.statusGfx;
        g.fillStyle(0xbff0ff, 0.55);
        g.fillRoundedRect(p.x - half, p.y - half, half * 2, half * 2, 10);
        g.lineStyle(3, 0xffffff, 0.9);
        g.strokeRoundedRect(p.x - half, p.y - half, half * 2, half * 2, 10);
        g.lineStyle(3, 0xffffff, 0.8);
        g.lineBetween(p.x - half + 8, p.y - half + 10, p.x - half + 8, p.y + 4);
        g.lineBetween(p.x - half + 15, p.y - half + 10, p.x - half + 15, p.y - 6);
      }
    }

    // Players: squash after hits, dust while running, a white ring while the kick key
    // is held (like in Haxball).
    this.rings.clear();
    this.drawDashBars(now);
    this.fadeClockTag();
    this.touchPad?.draw(now, this.p1.dash);
    // Dash charge ring around each player: a growing arc, a pulsing yellow circle when full.
    for (const p of [this.p1, this.p2]) {
      const r = p.r + 11;
      if (p.dash >= 1) {
        this.rings.lineStyle(4, COLORS.yellow, 0.6 + 0.4 * Math.sin(now / 120));
        this.rings.strokeCircle(p.x, p.y, r);
      } else if (p.dash > 0) {
        this.rings.lineStyle(3, 0xffffff, 0.35);
        this.rings.strokeArc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + p.dash * Math.PI * 2);
      }
    }
    for (const p of [this.p1, this.p2]) {
      p.squash = Math.max(0, p.squash - realDt * 5);
      p.sprite.setPosition(p.x, p.y);
      // Kits are drawn the right way up looking up the pitch; they turn to face the ball,
      // like the eyes (drawEyes), so the top of the drawing is always where the eyes are.
      p.sprite.setRotation(Math.atan2(b.y - p.y, b.x - p.x) + Math.PI / 2);
      p.sprite.setScale(SPRITE_SCALE * p.size * (1 + 0.2 * p.squash), SPRITE_SCALE * p.size * (1 - 0.2 * p.squash));
      if (p.kickHeld) {
        this.rings.lineStyle(5, 0xffffff, 0.9);
        this.rings.strokeCircle(p.x, p.y, p.r + 6);
      }
      const speed = Math.hypot(p.vx, p.vy);
      p.dustTimer += dt;
      if (speed > 50 && p.dustTimer > 0.08) {
        p.dustTimer = 0;
        this.dust.emit(p.x - (p.vx / speed) * p.r * 0.7, p.y - (p.vy / speed) * p.r * 0.7, {
          count: 1, speed: [10, 30], angle: Phaser.Math.RadToDeg(Math.atan2(-p.vy, -p.vx)), spread: 90,
          life: [350, 500], size: [4, 6], grow: 1.2, colors: [0xf3ffe0, 0xd9f5b0], alpha: 0.55,
        });
      }
    }

    this.eyesGfx.clear();
    for (const p of [this.p1, this.p2]) {
      const mood = p.moodUntil > now ? p.mood : (p.kickHeld ? 'angry' : 'normal');
      drawEyes(this.eyesGfx, p, b, now, mood);
    }

    // Speed trail, brighter and longer the faster the ball goes.
    this.trailGfx.clear();
    if (live) {
      this.trail.push({ x: b.x, y: b.y });
      if (this.trail.length > TRAIL_LEN) this.trail.shift();
      if (ratio > 0.12) {
        const color = ratio > 0.55 ? COLORS.yellow : 0xffffff;
        this.trail.forEach((pt, i) => {
          const t = i / this.trail.length;
          this.trailGfx.fillStyle(color, t * 0.55 * Math.min(1, ratio * 2));
          this.trailGfx.fillCircle(pt.x, pt.y, BALL_R * (0.35 + 0.65 * t));
        });
      }
    }

    // On fire near top speed.
    if (live && ratio > FIRE_ON && !this.onFire) {
      this.onFire = true;
      if (this.state === 'playing') {
        this.shout('fire', t('game.fire'), '#ff8a3d', 3000, 40);
        sfx.fire();
      }
    } else if (ratio < FIRE_OFF) {
      this.onFire = false;
    }
    if (this.onFire && live) {
      const back = Phaser.Math.RadToDeg(Math.atan2(-b.vy, -b.vx));
      this.fire.emit(b.x, b.y, {
        count: 3, speed: [40, 110], angle: back, spread: 50, life: [250, 420], size: [7, 11],
        grow: -0.7, colors: FIRE_COLORS, gradient: true, alpha: 0.9,
      });
      this.fire.emit(b.x, b.y, { count: 1, speed: 0, life: 60, size: 24, colors: [0xff8a3d], alpha: 0.35 });
    }

    // Ball: stretched along its velocity when fast, squashed right after a bounce.
    const speed = this.ballSpeed();
    this.ballSquash = Math.max(0, this.ballSquash - realDt * 9);
    const stretch = 1 + 0.45 * ratio;
    const sprite = b.sprite;
    if (speed > 1) sprite.rotation = Math.atan2(b.vy, b.vx);
    sprite.setPosition(b.x, b.y);
    sprite.setScale(stretch * (1 - 0.35 * this.ballSquash), (1 / stretch) * (1 + 0.3 * this.ballSquash));
    this.ballSpin += (speed * dt / BALL_R) * 0.35 * Math.sign(b.vx || 1);
    this.ballBody.rotation = this.ballSpin - sprite.rotation;

    this.dust.update(dt);
    this.fire.update(dt);
    this.grass.update(dt);
    if (!drawNetRipple(this.netGfx, this.net, now, this.apronColor)) this.net = null;
    if (!drawCrowd(this.crowdGfx, this.crowd, this.celebration, now, this.floorColor)) this.celebration = null;
    this.updateCamera(realDt);

    if (this.state === 'playing' && !this.mobile) this.speedText.setText(`x${(speed / BALL.baseSpeed).toFixed(1)}`);
    if (this.state === 'playing') this.stats.topSpeed = Math.max(this.stats.topSpeed, speed / BALL.baseSpeed);
  }

  // Gentle zoom that follows the ball as it speeds up; punches in on goals and slow
  // motion, and goes close for the replay.
  // On a phone the camera is closer (MOBILE_LAYOUT.viewW) and follows the ball, never
  // showing past the edge of the pitch.
  updateCamera(realDt) {
    const b = this.ball;
    const now = this.time.now;
    const home = this.cameraHome();
    let zoom = 1;
    let x = home.x;
    let y = home.y;
    if (this.state === 'replay') {
      zoom = 1.35;
      x = b.x;
      y = b.y;
    } else if (this.camPunch && now < this.camPunch.until) {
      zoom = 1.18;
      x = this.camPunch.x;
      y = this.camPunch.y;
    } else if (this.mobile) {
      x = b.x;
      y = b.y;
    } else if (this.state === 'playing') {
      const ratio = this.speedRatio();
      const slow = now < this.slowmoUntil;
      zoom = 1 + 0.07 * ratio + (slow ? 0.12 : 0);
      const follow = slow ? 0.8 : 0.45;
      x = CENTER_X + (b.x - CENTER_X) * follow;
      y = GAME_H / 2 + (b.y - GAME_H / 2) * follow;
    }
    const a = 1 - Math.exp(-realDt * 5);
    this.cam.zoom += (zoom - this.cam.zoom) * a;
    this.cam.x += (x - this.cam.x) * a;
    this.cam.y += (y - this.cam.y) * a;
    const cam = this.cameras.main;
    cam.setZoom(this.cam.zoom * (this.mobile ? this.mobile.zoom : 1));
    if (this.mobile) this.clampToPitch(cam);
    cam.centerOn(this.cam.x, this.cam.y);
  }

  // Phone: keeps the camera's centre where the view stays inside the pitch (or in the
  // middle, if the pitch fits).
  clampToPitch(cam) {
    const { crop } = this.mobile;
    const halfW = cam.width / cam.zoom / 2;
    const halfH = cam.height / cam.zoom / 2;
    const clamp = (v, from, size, half) => (half * 2 >= size ? from + size / 2 : Math.max(from + half, Math.min(from + size - half, v)));
    this.cam.x = clamp(this.cam.x, crop.x, crop.w, halfW);
    this.cam.y = clamp(this.cam.y, crop.y, crop.h, halfH);
  }
}

// Centre of the rounded corner the point is in, or null if it isn't in a corner zone.
function cornerCenter(x, y) {
  const { left, right, top, bottom } = FIELD;
  const cx = x < left + CORNER_R ? left + CORNER_R : x > right - CORNER_R ? right - CORNER_R : null;
  const cy = y < top + CORNER_R ? top + CORNER_R : y > bottom - CORNER_R ? bottom - CORNER_R : null;
  return cx !== null && cy !== null ? { x: cx, y: cy } : null;
}

// Keyboard direction if any key is held, otherwise the first joystick that's moving
// (analog: a half-tilted stick walks at half speed).
function mergeMove(keys, pads) {
  if (keys.x || keys.y) return keys;
  const moving = pads.find((p) => p.move.x || p.move.y);
  return moving ? moving.move : keys;
}

function normalize(x, y) {
  const len = Math.hypot(x, y);
  return len === 0 ? { x: 0, y: 0 } : { x: x / len, y: y / len };
}

// Every gameplay number lives here so the game can be tuned in one place.

export const GAME_W = 820;
export const GAME_H = 1120;

// Who made the game, in the credits panel. Names aren't translated.
export const CREATORS = ['Lautaro Perez Campos', 'Fernando Rodriguez'];
// Recordings by other people whose licence asks to name them (credits panel). Titles aren't
// translated.
export const SOUND_CREDITS = [
  { title: 'Porra de futbol', author: 'Soonus', url: 'freesound.org/s/388336', license: 'CC BY 4.0', trimmed: true },
  {
    title: 'Drums and marches in Buenos Aires during Day of Remembrance', author: 'branlory',
    url: 'freesound.org/s/385847', license: 'CC BY 4.0', trimmed: true,
  },
];
// The game's logo on the cover (w: its width on screen, in game units).
export const LOGO = { key: 'gameLogo', file: 'logo-tejo-futbol.png', w: 740 };
export const STUDIO_LOGO = { key: 'studioLogo', file: 'logo-lagartija.png', w: 250, h: 201 };
// The studio's logo when the game opens (StudioScene): its width, how long it takes to come
// in, stays and goes, and the black behind it (the same as the logo's).
export const STUDIO_INTRO = { w: 520, inMs: 500, holdMs: 1200, outMs: 350, background: '#070707' };

// Playable area (inside the white lines). The stands and scoreboard sit around it.
export const FIELD = { left: 70, right: 750, top: 130, bottom: 1050 };
export const CORNER_R = 90; // rounded corners; the ball bounces off the curve
export const MID_Y = (FIELD.top + FIELD.bottom) / 2;
export const CENTER_X = (FIELD.left + FIELD.right) / 2;

export const GOAL_W = 200;
export const GOAL_DEPTH = 36;
export const MOUTH_L = CENTER_X - GOAL_W / 2;
export const MOUTH_R = CENTER_X + GOAL_W / 2;
export const POST_R = 7;

export const PLAYER_R = 32; // was 28: bigger players leave more room for the kit designs
// Kits shown in menus, tables and the scoreboard are drawn at this radius (what every
// screen was laid out for), so making the players bigger only changes the pitch.
export const KIT_MENU_R = 28;
export const PLAYER_SPEED = 380; // px/s
export const KICKOFF_OFFSET = 150; // distance from the goal line where players restart

export const BALL_R = 13;
export const BALL = {
  baseSpeed: 340, // speed after every kickoff
  maxSpeed: 1550, // hard cap; sub-steps keep it from tunnelling even at this speed
  wallBoost: 1.04, // each wall/post bounce
  bodyDamp: 0.88, // touching a body without kicking cushions the ball
  kickBoost: 1.15, // a kick multiplies the current speed...
  kickMin: 700, // ...but always leaves at least this fast
  minVerticalRatio: 0.22, // stops the ball from bouncing side to side forever
};

export const KICK = {
  reach: 15, // extra gap between body and ball where a kick still connects
  cooldown: 280, // ms between kicks
  buffer: 140, // ms a key press stays "armed" waiting for the ball
};

// Dash: a short burst of speed (Shift / R1). The bar fills in `charge` ms of play; the
// dash covers about duration × speed = 130 px, a short burst.
export const DASH = {
  charge: 5000, // ms to fill the bar
  duration: 120, // ms
  speed: 1100, // px/s
  kickBoost: 1.35, // kicking during a dash: dash + kick = power shot
};

// Optional power-ups: every so often an item appears in one of the two halves (ice, soap,
// big goal, mushroom or shrink potion; see src/game/Hazards.js). Whoever hits it with the
// ball wins it: most go to the rival, the mushroom makes its owner bigger.
export const HAZARDS = {
  firstMin: 3000, // ms from each kickoff to the first item (random in this range)
  firstMax: 4500,
  spawnMin: 6000, // ms between the next ones (random in this range)
  spawnMax: 12000,
  lifetime: 9000, // ms an item stays on the pitch
  maxOnField: 2,
  radius: 24,
  freezeTime: 2000, // ms frozen
  freezeSpeed: 0, // speed multiplier while frozen (0 = can't move at all)
  soapTime: 3000, // ms slippery
  soapGrip: 1.2, // how fast you can change direction on soap (lower = slipperier)
  throwTime: 350, // ms the item takes to fly to the rival
  bigGoalTime: 6000, // ms the rival's goal stays big ("arco gigante")
  bigGoalExtra: 60, // px added on each side of that goal (200 -> 320 wide)
  bigGoalGrow: 350, // ms the posts take to slide out or back
  sizeTime: 6000, // ms a player stays big (mushroom) or small (shrink potion)
  growScale: 1.5, // mushroom: whoever hit it with the ball gets 50% bigger
  shrinkScale: 0.5, // shrink potion: the rival gets 50% smaller
  resizeSpeed: 6, // how fast the size changes (higher = snappier)
};

// Volumes (0..1, before the sound button's level). The hits are synthesized and quiet on
// their own, so they go through a boost; the recorded music and crowd stay lower so the
// hits can be heard over them.
export const AUDIO = {
  sfxBoost: 2.2, // every synthesized effect (kicks, bounces, post...)
  menuMusic: 0.4,
  matchMusic: 0.2,
  clubSongChance: 0.4, // how often the next track is the club's own song (CLUB_SONGS in music.js)
  trackGain: { songRiv: 1.6, songBoc: 1.5, songRac: 1.2, bg5: 1.3 }, // files recorded quieter than the rest
  matchMusicDucked: 0.08, // while a chant is playing
  chant: 0.3,
  goalShout: 0.55,
  ooh: 0.6,
};

// Score box in the top-left corner of the match: position, width without the clock, row
// height, width of the clock column (tournaments), kit size and dash ring radius.
// Crowd temperature (0 cold .. 1 boiling) of each human player's fans. It goes up when
// things go wrong and down when they go right; hot enough, the fans sing the "losing"
// chant, and it stops when they cool down. Per goal, shot or second of play.
export const CROWD_HEAT = {
  goalAgainst: 0.35,
  goalFor: 0.45,
  shotAgainst: 0.06,
  attackPerSec: 0.02, // ball in your half: up; in the rival's half: down
  coolPerSec: 0.012, // calming down on its own
  perGoalBehind: 0.2, // it never drops below this × the goals you're behind
  levelMax: 0.6, // while you're not behind it can't go past this (nervous, never red)
  chantAt: 0.7, // the chant starts (only while you're behind on the scoreboard)
  stopAt: 0.45, // the chant stops
  hardAt: 0.95, // the angrier chant (also when 4 or more goals behind)
  replayAfter: 8000, // ms before singing again if it's still hot
};

export const SCORE_BOX = { x: 16, y: 12, w: 132, rowH: 56, clockW: 72, kitScale: 0.3, ringR: 24 };

// Traducila, the translation API: the game asks it for English and Portuguese when it
// starts, and gives up after `timeout` ms (src/lang/ covers whatever doesn't arrive).
export const TRADUCILA = {
  url: 'https://traducila.vercel.app/api/translations',
  projectId: '0f146251-dbc0-48bb-b8f9-3b12d5bd417d',
  timeout: 2500, // ms
};

export const WIN_GOALS = 5; // default length of a friendly

// Friendly lengths to pick from in "Antes de jugar": first to N goals, or N minutes on the
// clock (a draw is possible then).
export const FRIENDLY_LENGTHS = [
  { goals: 3 }, { goals: 5 }, { goals: 7 }, { goals: 10 },
  { minutes: 1 }, { minutes: 2 }, { minutes: 3 }, { minutes: 5 },
];
// Anti-stalling: the ball may stay this long in one half before it's a foul ("¡DEMORA!").
// From `warn` on, a countdown shows over the ball. On a foul the play restarts from the
// other player's side, heading at the one who held it.
export const STALL = { limit: 10000, warn: 5000 };

// Pitches for friendlies ("Antes de jugar"): normal, rain or in bad shape; random picks
// one of the three when the match starts. Their names are in src/lang/ (pitch.<id>).
export const PITCHES = [
  { id: 'normal' },
  { id: 'rain' },
  { id: 'rough' },
  { id: 'random' },
];
export const PITCH = {
  rainGrip: 4, // like soap (HAZARDS.soapGrip) but much milder: players slide a little
  rainDrops: 140,
  rainTint: 0.18, // darker sky over the pitch
  holes: 2, // per half (mirrored in the other half, so it's fair)
  puddles: 2,
  holeR: 24,
  puddleR: 38,
  holeTurn: 0.45, // radians a hole knocks the ball off its line (either way)
  holeSlow: 0.85, // speed kept after a hole
  puddleDrag: 8, // per second while the ball is in a puddle (crossing one about halves it)
  puddleMin: 170, // px/s a puddle can slow the ball down to
  puddlePlayer: 0.7, // players move slower through puddles
  dryTint: 0x8a6a3a, // bad pitch: brown wash over the grass...
  dryAlpha: 0.32,
  dirtPatches: 5, // ...and worn dirt patches per half (mirrored)
};
export const GOAL_PAUSE = 1600; // ms celebrating before the kickoff
export const KICKOFF_DELAY = 700; // ms the ball waits in the centre

// The brand's palette: near-black, dark greys and floodlight lime, with
// blue and red for the two players. `yellow` is the highlight colour (the lime) and `purple`
// / `purpleDark` the greys of buttons and panels: they kept the names of the first palette.
export const PALETTE = {
  ink: '#16181d', // outlines and shadows
  purple: '#3b4252',
  purpleDark: '#242833',
  pink: '#ff5470',
  yellow: '#c6f135',
  green: '#2f9e5b',
  gold: '#ffc42e', // the marks of the first places in the tables
  cyan: '#6fb4ff',
  league: '#1f3f94', // the calendar: league days in dark blue...
  cup: '#c2560a', // ...and international cup days in dark orange
  white: '#ffffff',
  titleFill: '#ffffff',
  p1: '#4a7dff',
  p1Dark: '#2f5bd1',
  p2: '#ff5470',
  p2Dark: '#c9334d',
};

// The stadium by day (always in the menus) and by night. Matches take turns: one by day, the
// next one by night (GameScene). `shade` is how much the crowd is darkened, `floor` what's
// behind the fans, `apron` the grass around the pitch.
export const STADIUM = {
  day: {
    grassA: '#6cc03a', grassB: '#5fb133', apron: '#478f29', floor: '#4a5162', shade: 0.12, fans: 0xffffff,
    glow: 'rgba(255, 250, 190, 0.2)', edge: 'rgba(20, 60, 0, 0.08)',
  },
  night: {
    grassA: '#2a6e35', grassB: '#225f2d', apron: '#173f20', floor: '#14171d', shade: 0.58, fans: 0xa4a8b4,
    glow: 'rgba(225, 255, 190, 0.1)', edge: 'rgba(6, 12, 30, 0.5)',
    lamp: 'rgba(225, 255, 170, 0.42)', // the floodlights' pools of light, from the four corners
  },
};
// Two kits whose difference (kitDistance in src/league/teams.js) is under this look too much
// alike: the visitor changes to its alternative one.
export const KIT_CLASH = 36;
// The fans in a tournament match wear their team's colours (matchCrowd in src/art.js): how
// many go in its main colour and in the second one (the rest, in `other`), and how far, in px,
// the two sets of fans mix on neutral ground.
export const CROWD_SHIRTS = { main: 0.6, second: 0.32, other: '#c9d0da', blend: 24 };
// The menus' stands (art.js): how tilted they are and where, before tilting.
export const MENU_STANDS = { angle: -0.16, y: 180, h: 230 };
// What moves in the menus (src/menuLife.js).
export const MENU_LIFE = {
  // w, h: the cloud's texture. x: where it starts (0 to 1), speed: px/s.
  clouds: {
    w: 140, h: 94, margin: 60,
    list: [{ x: 0.1, y: 40, scale: 1.2, speed: 9 }, { x: 0.52, y: 16, scale: 1, speed: 6 }, { x: 0.78, y: 128, scale: 0.8, speed: 12 }, { x: 0.36, y: 156, scale: 0.7, speed: 14 }],
  },
};
// The hand that shows the controls before the first match on a phone (src/game/FirstMatch.js).
export const TUTORIAL = {
  shade: 0.5, // how dark the grass gets
  near: 0.6, // fraction of KICK.reach: how close to the ball the first step ends
  ballDrag: 0.9, // per second, once kicked
  idleMs: 900, // without touching the control, the hand comes back
  wonMs: 850, // the tick, before the next step
  dragMs: 2200, tapMs: 1100, ringMs: 900, // one round of each movement
  // The hand's texture, where its fingertip is in it, and how far it lifts between taps.
  hand: { w: 330, h: 330, tipX: 70, tipY: 60, scale: 1, lift: 26 },
  skip: { w: 170, h: 66, x: 22, y: 22 }, // from the pitch's top right corner
};

// Numbers that count up, the table that moves after a match and the trophy (src/rewards.js).
export const REWARDS = {
  countMs: 550,
  stats: { delay: 350, gap: 90 },
  table: { delay: 450, moveMs: 750, newsMs: 2300 },
  trophy: { dropMs: 950, popMs: 380, popGap: 160, sparkMs: 260 },
};
export const MENU_SKY = { top: '#2fb8ff', bottom: '#a6ecff', cloud: 'rgba(255, 255, 255, 0.9)' };

// Same colours as numbers, for Phaser APIs that want 0xRRGGBB.
export const COLORS = Object.fromEntries(
  Object.entries(PALETTE).map(([k, v]) => [k, parseInt(v.slice(1), 16)]),
);

// The plates of the screens' titles (titlePlate in src/ui.js). font, slant and pad are
// fractions of the height, which grows on a phone; maxW: what fits between the back and the
// options buttons.
export const PLATE = { h: 72, maxW: 610, font: 0.57, slant: 0.24, pad: 0.55 };

// Buttons' letters, compared with the size each screen asks for: Lilita One is narrow.
export const BUTTON_FONT = 1.14;

export const FONTS = {
  title: '"Lilita One", "Arial Black", sans-serif',
  ui: '"Rubik", "Arial", sans-serif',
  number: '"Lilita One", "Arial Black", sans-serif', // the number on the kits
};

// The number on the kits (menus, tables, end card; on the pitch the eyes go there instead),
// as fractions of the player's radius: Lilita One in white with a thick black outline and
// a soft black shadow down and to the right.
export const KIT_NUMBER = { size: 0.8, stroke: 0.13, shadowX: 0.05, shadowY: 0.07, shadowBlur: 0.05 };

// "Antes de jugar" (src/setupPanel.js): each option row is a bar with a ◀ and a ▶ button
// at its sides and dots under the value that show where it is in the list. On a tall
// phone screen all of it is GROW times bigger (src/mobile.js).
export const SETUP_ROW = {
  w: 440, // the bar in the middle (narrower if the arrows wouldn't fit)
  h: 70,
  font: 22, // shrinks for values that don't fit
  gap: 90, // from one row to the next
  arrowR: 32, // round arrow buttons
  arrowGap: 12, // between the bar and each arrow
  dotR: 5,
  dotGap: 16,
  slide: 26, // px the new value slides in from
};

// Phone version (src/mobile.js), in game units (the screen is 820 wide). The match shows
// only the pitch (crop), under a scoreboard bar, and leaves at least minBand at the
// bottom for the touch controls.
export const MOBILE_LAYOUT = {
  crop: { x: 60, y: 86, w: 700, h: 1008 }, // the pitch with its border, without the stands
  barH: 118,
  // The camera shows viewW of the pitch's width (it's 700 with its border), so the pitch
  // looks bigger, and slides sideways following the ball. If the screen is short, it also
  // follows up and down, leaving at least minBand at the bottom for the touch controls.
  viewW: 600,
  minBand: 340,
  touch: {
    joyX: 190, // the joystick's place (it never moves), from its side
    joyR: 130, // how far the knob goes from the centre
    knobR: 56,
    deadZone: 0.15, // fraction of joyR that doesn't move the player
    // Fraction of joyR that already gives full speed: on a small screen the thumb rarely
    // gets to the edge, so a short push is enough to run.
    fullSpeedAt: 0.45,
    // The buttons, in a diagonal on the other side: x from that side, dy from the middle
    // of the strip (positive: lower). The whole KICK has to fit in minBand.
    kick: { x: 160, dy: 24, r: 118 },
    dash: { x: 355, dy: -112, r: 78 },
  },
  // Match clock: a tag hanging from the scoreboard bar, over the pitch's top left corner.
  // It turns see-through (fade) when the ball goes under it.
  clock: { x: 14, y: 6, h: 68, font: 42, pad: 20, fade: 0.35 },
  // Windows (pause, end of the match, options, confirmations...) take this much of the
  // 820 of the screen's width, and leave at least panelPad above and below.
  panelW: 776,
  panelPad: 60,
  // Replay strips (GameScene.startReplay): the top one (topH) under the scoreboard bar;
  // the bottom one this gap above the controls, with the "saltar repetición" button (w x h)
  // and pad above and below it.
  skip: { w: 440, h: 84, pad: 14, gap: 16, topH: 84 },
};

// League: two zones (see src/league/league.js). The top of each zone goes to the playoffs.
export const LEAGUE = {
  qualifiers: 8, // teams per zone that reach the round of 16
  classicRound: 8, // the matchday of the classics (1-based)
};

// B Nacional: two zones of 18, home and away, plus one interzonal matchday of classics
// (src/league/league.js). The zone winners play the final for the first promotion; 2nd to
// 8th of each zone (and the final's loser) play the "reducido" for the second one.
// The other countries' leagues (src/league/worldTeams.js), each with its own system:
//   double    everyone against everyone home and away; the first is the champion and the
//             last `relegated` go down (`playoff`: the place just above plays a promotion tie)
//   ac        Apertura and Clausura, each home and away: a champion for each
//   uruguay   Apertura and Clausura, each single; their champions play a semi-final and the
//             winner the final against the best of the whole year's table (if one club wins
//             both, it's the champion)
//   colombia  everyone against everyone once; the top `qualifiers` go to two groups of 4
//             (home and away, the "cuadrangulares") and the group winners play the final
// spots: how many clubs go to each continental cup, from the top of the year's table
// (lib / sud: Copa Libertad and Copa Sudamérica; ucl / uel: Copa de Campeones and Copa
// Europa). The European cups take their clubs from these leagues (src/cup/tournament.js).
export const WORLD_RULES = {
  bra: { system: 'double', relegated: 4, spots: { lib: 6, sud: 6 } },
  uru: { system: 'uruguay', spots: { lib: 4, sud: 4 } },
  col: { system: 'colombia', qualifiers: 8, spots: { lib: 4, sud: 4 } },
  chi: { system: 'double', relegated: 2, spots: { lib: 4, sud: 4 } },
  par: { system: 'ac', spots: { lib: 4, sud: 4 } },
  eng: { system: 'double', relegated: 3, spots: { ucl: 4, uel: 2 } },
  esp: { system: 'double', relegated: 3, spots: { ucl: 4, uel: 2 } },
  ita: { system: 'double', relegated: 3, spots: { ucl: 4, uel: 2 } },
  ger: { system: 'double', relegated: 2, playoff: true, spots: { ucl: 4, uel: 2 } },
  fra: { system: 'double', relegated: 2, playoff: true, spots: { ucl: 3, uel: 2 } },
};

// The European cups (src/cup/tournament.js): 36 clubs in a league phase of 8 matchdays
// (8 different rivals each); the top 8 go to the round of 16, 9th to 24th play a playoff
// round for the other 8 places. rest: how many clubs each country without a league in the
// game sends (the strongest; the Copa Europa takes the ones after the Copa de Campeones').
export const EURO_CUP = {
  teams: 36,
  matchdays: 8,
  direct: 8,
  playoff: 24,
  rest: {
    ucl: { POR: 3, NED: 3, BEL: 2, TUR: 2, AUT: 1, SUI: 1, CRO: 1, SRB: 1, DEN: 1, SWE: 1, POL: 1 },
    uel: { POR: 3, NED: 3, BEL: 3, TUR: 3, AUT: 2, SUI: 2, CRO: 2, SRB: 2, DEN: 2, SWE: 2, POL: 2 },
  },
};

// The custom cup (src/scenes/CustomCupScene.js): its formats and how many teams each can have.
export const CUSTOM_CUP = {
  formats: ['groups', 'knockout', 'league'],
  sizes: { groups: [8, 16, 32], knockout: [4, 8, 16, 32], league: [4, 6, 8, 10, 12, 16, 20] },
};

export const LEAGUE_B = {
  reducidoTo: 8, // last zone position in the reducido
  relegated: 2, // per zone
  classicRound: 18, // the matchday of the classics (1-based)
};

// Career mode (src/career/career.js): cup places and relegation from the Primera's whole
// table, what the board asks for and the prestige each result is worth.
export const CAREER = {
  libPlaces: 7, // Copa Libertad: the finalists and the next best (the 7th plays its preliminary round)
  sudPlaces: 6, // Copa Sudamérica: the next 6
  relegatedFromA: 2, // the last 2 of the whole Primera table go down
  // Board objective by how the club ranks in strength within its division (1 = strongest).
  objectiveRanks: {
    A: { champion: 4, cup: 12 }, // top 4: win the league; 5th to 12th: get into a cup; the rest: stay up
    B: { promotion: 6, playoffs: 18 }, // top 6: go up; 7th to 18th: make the reducido; the rest: stay up
    W: { champion: 2 }, // other countries: top 2 win the league; up to its cup places: get into a cup
  },
  prestige: {
    objectiveMet: 10, objectiveFailed: -5, league: 15, promotion: 10, lib: 25, sud: 15, ucl: 30, uel: 18, start: 0,
  },
  // The season's dates (src/career/calendar.js): the year of the first one, the month it
  // starts (0 = January) and how many weeks it lasts, in each continent.
  calendar: { firstYear: 2027, america: { month: 1, weeks: 42 }, europe: { month: 7, weeks: 40 } },
  firedAfter: 2, // objectives missed in a row before the board sacks the coach
  // Offers from other clubs at the end of each season: the best club that calls is as
  // strong as baseStrength + perPrestige x prestige (strength is 0..1). count offers are
  // picked at random among the pool strongest clubs under that.
  offers: { count: 3, pool: 8, baseStrength: 0.45, perPrestige: 0.005 },
  // The World Cup, every `every` seasons: with prestige >= all the coach picks any of the
  // 48 nations; >= half, the weaker half; below that, only the `few` weakest.
  worldCup: { every: 4, all: 80, half: 40, few: 8, prestige: 20 },
};

// Classics (a league match between rivals in CLASSICS / B_CLASSICS): a banner at kickoff,
// the fans jumping, and the losing chant comes sooner and more often.
export const CLASSIC_CROWD = { chantAt: 0.5, replayAfter: 4000, bannerMs: 2600 }; // bannerMs: on screen before the countdown

// Club editor (src/scenes/EditorScene.js): the colours and kit designs to choose from,
// how many clubs of their own a player can create and how strong those are (0..1).
export const EDITOR = {
  colors: [
    '#ffffff', '#111111', '#d0021b', '#7a1230', '#0b3d91', '#0b2a63', '#6cc4ee', '#0a7a3b',
    '#3dd68c', '#f7c600', '#ff7a1a', '#ff4fa3', '#6a2c91', '#5c3a1e', '#8a8a8a', '#f3e6c8',
  ],
  patterns: ['solid', 'trim', 'stripes', 'band', 'sash', 'halves', 'v', 'checks'],
  maxCustom: 8,
  customStrength: 0.5,
  codeLength: [2, 14], // the club's name in the game (a code like RIV, or up to 14 letters)
  nameLength: 20,
};

export const BOT_LEVELS = {
  // dash: 'none' never; 'defense' only to save a shot it can't reach walking;
  // 'smart' also to hit a power shot when it's lined up with the opponent's goal.
  // The four levels go up in even steps between very easy and hard: every number moves
  // about a third of the way at each level, so no step is much bigger than the others.
  // Gentle enough for someone playing for the first time. Very easy barely plays: it
  // walks, reacts very late, almost never kicks and its kicks and body are soft. Its
  // kicks are weak (kickPower), its body soaks up the ball (bodyDamp), so its shots can
  // be stopped, and it only goes after the ball some of the time (aggression). Easy
  // and medium keep less of that each; levels without these use the normal values.
  veryEasy: {
    speed: 0.2, reaction: 850, predict: 'none', kickChance: 0.05, error: 140, dash: 'none',
    kickPower: 0.4, bodyDamp: 0.45, aggression: 0.15,
  },
  easy: {
    speed: 0.37, reaction: 500, predict: 'none', kickChance: 0.28, error: 100, dash: 'none',
    kickPower: 0.6, bodyDamp: 0.6, aggression: 0.45,
  },
  medium: {
    speed: 0.54, reaction: 290, predict: 'straight', kickChance: 0.52, error: 60, dash: 'none',
    kickPower: 0.8, bodyDamp: 0.75, aggression: 0.72,
  },
  hard: { speed: 0.72, reaction: 160, predict: 'straight', kickChance: 0.75, error: 24, dash: 'defense' },
};

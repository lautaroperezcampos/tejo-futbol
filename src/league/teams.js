// The 30 league teams with their colours (home kit) and an alternative kit for colour
// clashes. No crests and no club names (they're trademarks): each one goes by a
// three-letter code (short, also used as name) and its city. Players can rename them in
// the editor.
//
// Kit patterns (seen from above, on the round player):
//   solid   one colour
//   trim    one colour with a ring of the second colour (collar/sleeves)
//   stripes vertical "bastones"
//   band    horizontal band across the chest
//   sash    diagonal band (River)
//   halves  left/right halves (Newell's)
//   v       chest V (Vélez)
//
// strength (0..1) mixes titles, international cups, history and recent form. It sets how
// well the team's bot plays and how it fares in the simulated matches.

import { B_TEAMS } from './teamsB.js';
import { INTL_CLUBS } from '../cup/clubs.js';
import { WORLD_CLUBS } from './worldTeams.js';
import { KIT_CLASH } from '../config.js';

export const TEAMS = [
  { id: 'river', short: 'RIV', name: 'RIV', city: 'Buenos Aires', strength: 0.95,
    home: { pattern: 'sash', colors: ['#ffffff', '#e30613'], image: 'riv-titular' },
    away: { pattern: 'sash', colors: ['#7b2a96', '#e30613'], image: 'riv-suplente' } },
  { id: 'boca', short: 'BOC', name: 'BOC', city: 'Buenos Aires', strength: 0.95,
    home: { pattern: 'band', colors: ['#0b3d91', '#f7c600'], image: 'boc-titular' },
    away: { pattern: 'stripes', colors: ['#ffffff', '#0b0a4a'], image: 'boc-suplente' } },
  { id: 'racing', short: 'RAC', name: 'RAC', city: 'Avellaneda', strength: 0.85,
    home: { pattern: 'stripes', colors: ['#6cc4ee', '#ffffff'], image: 'rac-titular' },
    away: { pattern: 'stripes', colors: ['#1a1a1a', '#ffef00'], image: 'rac-suplente' } },
  { id: 'independiente', short: 'IND', name: 'IND', city: 'Avellaneda', strength: 0.8,
    home: { pattern: 'trim', colors: ['#d6001c', '#ffffff'], image: 'ind-titular' },
    away: { pattern: 'trim', colors: ['#f2f2f2', '#0a0a5a'], image: 'ind-suplente' } },
  { id: 'estudiantes', short: 'EST', name: 'EST', city: 'La Plata', strength: 0.8,
    home: { pattern: 'stripes', colors: ['#e30613', '#ffffff'], image: 'est-titular' },
    away: { pattern: 'trim', colors: ['#ffffff', '#e30613'], image: 'est-suplente' } },
  { id: 'velez', short: 'VEL', name: 'VEL', city: 'Buenos Aires', strength: 0.78,
    home: { pattern: 'v', colors: ['#ffffff', '#1446a0'], image: 'vel-titular' },
    away: { pattern: 'v', colors: ['#0d0a75', '#3a55e0'], image: 'vel-suplente' } },
  { id: 'sanlorenzo', short: 'SLO', name: 'SLO', city: 'Buenos Aires', strength: 0.72,
    home: { pattern: 'stripes', colors: ['#1a3a8a', '#d0021b'], image: 'slo-titular' },
    away: { pattern: 'trim', colors: ['#ffffff', '#0a0a8a'], image: 'slo-suplente' } },
  { id: 'talleres', short: 'TAL', name: 'TAL', city: 'Córdoba', strength: 0.7,
    home: { pattern: 'stripes', colors: ['#0b2a63', '#ffffff'], image: 'tal-titular' },
    away: { pattern: 'trim', colors: ['#0a1aa0', '#ffffff'], image: 'tal-suplente' } },
  { id: 'central', short: 'CEN', name: 'CEN', city: 'Rosario', strength: 0.68,
    home: { pattern: 'stripes', colors: ['#0a3d8f', '#f9c80e'], image: 'cen-titular' },
    away: { pattern: 'trim', colors: ['#ffffff', '#1f5bff'], image: 'cen-suplente' } },
  { id: 'argentinos', short: 'AAJ', name: 'AAJ', city: 'Buenos Aires', strength: 0.62,
    home: { pattern: 'trim', colors: ['#e30613', '#ffffff'], image: 'aaj-titular' },
    away: { pattern: 'trim', colors: ['#0b2a63', '#e0c97a'], image: 'aaj-suplente' } },
  { id: 'lanus', short: 'LAN', name: 'LAN', city: 'Lanús', strength: 0.62,
    home: { pattern: 'trim', colors: ['#7a1230', '#ffffff'], image: 'lan-titular' },
    away: { pattern: 'trim', colors: ['#ffffff', '#5c0000'], image: 'lan-suplente' } },
  { id: 'newells', short: 'NOB', name: 'NOB', city: 'Rosario', strength: 0.6,
    home: { pattern: 'halves', colors: ['#d6001c', '#111111'], image: 'nob-titular' },
    away: { pattern: 'trim', colors: ['#f2f2f2', '#e30613'], image: 'nob-suplente' } },
  { id: 'huracan', short: 'HUR', name: 'HUR', city: 'Buenos Aires', strength: 0.58,
    home: { pattern: 'trim', colors: ['#ffffff', '#e30613'], image: 'hur-titular' },
    away: { pattern: 'trim', colors: ['#1c1c1c', '#e30613'], image: 'hur-suplente' } },
  { id: 'defensa', short: 'DYJ', name: 'DYJ', city: 'Florencio Varela', strength: 0.52,
    home: { pattern: 'trim', colors: ['#f5d000', '#0a7a3b'], image: 'dyj-titular' },
    away: { pattern: 'trim', colors: ['#2f5a33', '#0a120a'], image: 'dyj-suplente' } },
  { id: 'gimnasia', short: 'GIM', name: 'GIM', city: 'La Plata', strength: 0.5,
    home: { pattern: 'band', colors: ['#ffffff', '#0a2a6b'], image: 'gim-titular' },
    away: { pattern: 'band', colors: ['#000058', '#ffffff'], image: 'gim-suplente' } },
  { id: 'platense', short: 'PLA', name: 'PLA', city: 'Vicente López', strength: 0.48,
    home: { pattern: 'band', colors: ['#ffffff', '#5c3a1e'], image: 'pla-titular' },
    away: { pattern: 'band', colors: ['#3d3000', '#ffffff'], image: 'pla-suplente' } },
  { id: 'belgrano', short: 'BEL', name: 'BEL', city: 'Córdoba', strength: 0.48,
    home: { pattern: 'trim', colors: ['#5bc2e7', '#0b2a63'], image: 'bel-titular' },
    away: { pattern: 'trim', colors: ['#000000', '#44ccff'], image: 'bel-suplente' } },
  { id: 'instituto', short: 'INS', name: 'INS', city: 'Córdoba', strength: 0.44,
    home: { pattern: 'stripes', colors: ['#e30613', '#ffffff'], image: 'ins-titular' },
    away: { pattern: 'trim', colors: ['#8a3fa8', '#d04a8a'], image: 'ins-suplente' } },
  { id: 'union', short: 'UNI', name: 'UNI', city: 'Santa Fe', strength: 0.42,
    home: { pattern: 'stripes', colors: ['#e30613', '#ffffff'], image: 'uni-titular' },
    away: { pattern: 'trim', colors: ['#d42a2a', '#7a1020'], image: 'uni-suplente' } },
  { id: 'tigre', short: 'TIG', name: 'TIG', city: 'Victoria', strength: 0.4,
    home: { pattern: 'band', colors: ['#0b2a7a', '#e30613'], image: 'tig-titular' },
    away: { pattern: 'trim', colors: ['#e30613', '#1a3fa0'], image: 'tig-suplente' } },
  { id: 'banfield', short: 'BAN', name: 'BAN', city: 'Banfield', strength: 0.4,
    home: { pattern: 'sash', colors: ['#ffffff', '#0a9a2b'], image: 'ban-titular' },
    away: { pattern: 'sash', colors: ['#111111', '#0a9a2b'], image: 'ban-suplente' } },
  { id: 'indrivadavia', short: 'IRV', name: 'IRV', city: 'Mendoza', strength: 0.4,
    home: { pattern: 'checks', colors: ['#1a1aee', '#0b0b9a'], image: 'irv-titular' },
    away: { pattern: 'trim', colors: ['#ffffff', '#1a1aee'], image: 'irv-suplente' } },
  { id: 'barracas', short: 'BAR', name: 'BAR', city: 'Buenos Aires', strength: 0.4,
    home: { pattern: 'stripes', colors: ['#c8102e', '#ffffff'], image: 'bar-titular' },
    away: { pattern: 'trim', colors: ['#e01010', '#a00000'], image: 'bar-suplente' } },
  { id: 'tucuman', short: 'ATU', name: 'ATU', city: 'Tucumán', strength: 0.38,
    home: { pattern: 'stripes', colors: ['#6cc4ee', '#ffffff'], image: 'atu-titular' },
    away: { pattern: 'stripes', colors: ['#0a0aee', '#111111'], image: 'atu-suplente' } },
  { id: 'centralcordoba', short: 'CCO', name: 'CCO', city: 'Santiago del Estero', strength: 0.37,
    home: { pattern: 'stripes', colors: ['#ffffff', '#111111'], image: 'cco-titular' },
    away: { pattern: 'trim', colors: ['#ffffff', '#111111'], image: 'cco-suplente' } },
  { id: 'sarmiento', short: 'SAR', name: 'SAR', city: 'Junín', strength: 0.36,
    home: { pattern: 'trim', colors: ['#0a7a3b', '#ffffff'], image: 'sar-titular' },
    away: { pattern: 'trim', colors: ['#ffffff', '#0a7a3b'], image: 'sar-suplente' } },
  { id: 'aldosivi', short: 'ALD', name: 'ALD', city: 'Mar del Plata', strength: 0.36,
    home: { pattern: 'stripes', colors: ['#f7e600', '#0a7a3b'], image: 'ald-titular' },
    away: { pattern: 'stripes', colors: ['#7ac060', '#3a8a3a'], image: 'ald-suplente' } },
  { id: 'riestra', short: 'RIE', name: 'RIE', city: 'Buenos Aires', strength: 0.35,
    home: { pattern: 'band', colors: ['#111111', '#ffffff'], image: 'rie-titular' },
    away: { pattern: 'band', colors: ['#ffffff', '#111111'], image: 'rie-suplente' } },
  { id: 'gimnasiamza', short: 'GMZ', name: 'GMZ', city: 'Mendoza', strength: 0.34,
    home: { pattern: 'stripes', colors: ['#111111', '#ffffff'], image: 'gmz-titular' },
    away: { pattern: 'trim', colors: ['#e8e8e8', '#111111'], image: 'gmz-suplente' } },
  { id: 'estudiantesrc', short: 'ERC', name: 'ERC', city: 'Río Cuarto', strength: 0.32,
    home: { pattern: 'stripes', colors: ['#6cc4ee', '#ffffff'], image: 'erc-titular' },
    away: { pattern: 'trim', colors: ['#333333', '#3aa0ff'], image: 'erc-suplente' } },
];

// Each classic goes in opposite zones and is played in the "fecha de clásicos". The
// teams that aren't here get a random zone and a random rival for that round.
export const CLASSICS = [
  ['river', 'boca'], ['racing', 'independiente'], ['sanlorenzo', 'huracan'],
  ['estudiantes', 'gimnasia'], ['central', 'newells'], ['talleres', 'belgrano'],
  ['velez', 'argentinos'], ['lanus', 'banfield'], ['platense', 'tigre'],
  ['indrivadavia', 'gimnasiamza'], ['tucuman', 'centralcordoba'],
];

// Clubs created in the editor (src/league/clubEdits.js adds them when the game starts).
export const CUSTOM_CLUBS = [];

// Every club the game knows, by id: Primera, B Nacional, the foreign ones of the club cups
// (src/cup/clubs.js), the other countries' leagues (worldTeams.js) and the custom ones. Clubs without
// a long name go by their code.
export const TEAM_BY_ID = Object.fromEntries([...TEAMS, ...B_TEAMS, ...INTL_CLUBS, ...WORLD_CLUBS].map((t) => {
  t.name ??= t.short;
  return [t.id, t];
}));

// How much of the first colour shows in each pattern (the rest is the second one).
const MAIN_SHARE = { solid: 1, trim: 0.95, stripes: 0.5, band: 0.65, sash: 0.75, halves: 0.5, v: 0.8, checks: 0.5 };

// A colour in CIELAB, where the distance between two colours is how different they look. Very
// bright colours are toned down (MAX_CHROMA): two reds are still two reds.
const MAX_CHROMA = 75;
function lab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92;
  });
  const f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  const a = 500 * (x - y);
  const bb = 200 * (y - z);
  const tone = Math.min(1, MAX_CHROMA / Math.max(1, Math.hypot(a, bb)));
  return [116 * y - 16, a * tone, bb * tone];
}

function colorDistance(c1, c2) {
  const a = lab(c1);
  const b = lab(c2);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

// How different two kits look: each colour of one against the closest of the other, by how
// much of it shows (0: the same colours; River and Boca, 84).
export function kitDistance(k1, k2) {
  const s1 = MAIN_SHARE[k1.pattern] ?? 1;
  const s2 = MAIN_SHARE[k2.pattern] ?? 1;
  const [a, b] = [k1.colors[0], k1.colors[1] ?? k1.colors[0]];
  const [c, d] = [k2.colors[0], k2.colors[1] ?? k2.colors[0]];
  // x: how much of a is matched with c. The best match is always at one end.
  const cost = (x) => x * colorDistance(a, c) + (s1 - x) * colorDistance(a, d)
    + (s2 - x) * colorDistance(b, c) + (1 - s1 - s2 + x) * colorDistance(b, d);
  return Math.min(cost(Math.max(0, s1 + s2 - 1)), cost(Math.min(s1, s2)));
}

export const kitsClash = (k1, k2) => kitDistance(k1, k2) < KIT_CLASH;

// What a club wears against a kit: its home kit, or the alternative one if the home kit
// looks too much like it (and the alternative doesn't look even more alike).
function kitAgainst(kit, club) {
  const alt = kitsClash(kit, club.home) && kitDistance(kit, club.away) > kitDistance(kit, club.home);
  return alt ? club.away : club.home;
}

// Which kit the player wears with each club ('home' or 'away'), picked in the club selector
// (TeamSelectScene) and kept in localStorage. Only for friendlies: in leagues, cups and the
// career both wear their home kits (matchKits). Clubs not in it wear their home kit.
const KIT_CHOICE_KEY = 'tejo-futbol-camisetas';

function loadKitChoices() {
  try {
    return JSON.parse(localStorage.getItem(KIT_CHOICE_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function kitChoice(id) {
  return loadKitChoices()[id] === 'away' ? 'away' : 'home';
}

export function setKitChoice(id, side) {
  const choices = loadKitChoices();
  if (side === 'away') choices[id] = 'away';
  else delete choices[id];
  try {
    localStorage.setItem(KIT_CHOICE_KEY, JSON.stringify(choices));
  } catch {
    // Private mode or storage full: the choice lasts until the game is closed.
  }
}

// The kits of a friendly. user ('home' | 'away' | null) says which side is the player's club:
// the player always wears the kit they picked; the rival wears its home kit, or its
// alternative one if the home kit looks too much like the player's (against the same
// club, always the other one) unless rivalSide ('home' | 'away') was picked for it. With no user, the home team wears its home kit and the
// visitor switches to the alternative one when the two would look too alike.
export function pickKits(home, away, user = null, rivalSide = null) {
  if (user) {
    const mine = user === 'home' ? home : away;
    const other = user === 'home' ? away : home;
    const side = kitChoice(mine.id);
    const myKit = mine[side];
    let rivalKit;
    if (other.id === mine.id) rivalKit = other[side === 'home' ? 'away' : 'home'];
    else if (rivalSide) rivalKit = other[rivalSide];
    else rivalKit = kitAgainst(myKit, other);
    return user === 'home' ? { home: myKit, away: rivalKit } : { home: rivalKit, away: myKit };
  }
  return matchKits(home, away);
}

// The kits of a league, cup or career match: both in their home kits; only if they look too
// much alike does the visitor change to its alternative one.
export function matchKits(home, away) {
  return { home: home.home, away: kitAgainst(home.home, away) };
}

// The kit's dominant colour, used for the scoreboard.
export function mainColor(kit) {
  return kit.colors[0];
}

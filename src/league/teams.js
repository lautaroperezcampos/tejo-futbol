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
    home: { pattern: 'trim', colors: ['#f5d000', '#0a7a3b'] },
    away: { pattern: 'trim', colors: ['#0a7a3b', '#f5d000'] } },
  { id: 'gimnasia', short: 'GIM', name: 'GIM', city: 'La Plata', strength: 0.5,
    home: { pattern: 'band', colors: ['#ffffff', '#0a2a6b'] },
    away: { pattern: 'band', colors: ['#0a2a6b', '#ffffff'] } },
  { id: 'platense', short: 'PLA', name: 'PLA', city: 'Vicente López', strength: 0.48,
    home: { pattern: 'band', colors: ['#ffffff', '#5c3a1e'] },
    away: { pattern: 'band', colors: ['#5c3a1e', '#ffffff'] } },
  { id: 'belgrano', short: 'BEL', name: 'BEL', city: 'Córdoba', strength: 0.48,
    home: { pattern: 'trim', colors: ['#5bc2e7', '#0b2a63'] },
    away: { pattern: 'trim', colors: ['#0b2a63', '#5bc2e7'] } },
  { id: 'instituto', short: 'INS', name: 'INS', city: 'Córdoba', strength: 0.44,
    home: { pattern: 'stripes', colors: ['#e30613', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#1d1d1d', '#e30613'] } },
  { id: 'union', short: 'UNI', name: 'UNI', city: 'Santa Fe', strength: 0.42,
    home: { pattern: 'stripes', colors: ['#e30613', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#1d1d1d', '#e30613'] } },
  { id: 'tigre', short: 'TIG', name: 'TIG', city: 'Victoria', strength: 0.4,
    home: { pattern: 'band', colors: ['#0b2a7a', '#e30613'] },
    away: { pattern: 'band', colors: ['#ffffff', '#0b2a7a'] } },
  { id: 'banfield', short: 'BAN', name: 'BAN', city: 'Banfield', strength: 0.4,
    home: { pattern: 'stripes', colors: ['#0a7a3b', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#ffffff', '#0a7a3b'] } },
  { id: 'indrivadavia', short: 'IRV', name: 'IRV', city: 'Mendoza', strength: 0.4,
    home: { pattern: 'trim', colors: ['#0b2a7a', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#ffffff', '#0b2a7a'] } },
  { id: 'barracas', short: 'BAR', name: 'BAR', city: 'Buenos Aires', strength: 0.4,
    home: { pattern: 'stripes', colors: ['#c8102e', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#ffffff', '#c8102e'] } },
  { id: 'tucuman', short: 'ATU', name: 'ATU', city: 'Tucumán', strength: 0.38,
    home: { pattern: 'stripes', colors: ['#6cc4ee', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#0b2a63', '#6cc4ee'] } },
  { id: 'centralcordoba', short: 'CCO', name: 'CCO', city: 'Santiago del Estero', strength: 0.37,
    home: { pattern: 'stripes', colors: ['#ffffff', '#111111'] },
    away: { pattern: 'trim', colors: ['#c8102e', '#ffffff'] } },
  { id: 'sarmiento', short: 'SAR', name: 'SAR', city: 'Junín', strength: 0.36,
    home: { pattern: 'trim', colors: ['#0a7a3b', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#ffffff', '#0a7a3b'] } },
  { id: 'aldosivi', short: 'ALD', name: 'ALD', city: 'Mar del Plata', strength: 0.36,
    home: { pattern: 'stripes', colors: ['#0a7a3b', '#f7c600'] },
    away: { pattern: 'trim', colors: ['#f7c600', '#0a7a3b'] } },
  { id: 'riestra', short: 'RIE', name: 'RIE', city: 'Buenos Aires', strength: 0.35,
    home: { pattern: 'band', colors: ['#111111', '#ffffff'] },
    away: { pattern: 'band', colors: ['#ffffff', '#111111'] } },
  { id: 'gimnasiamza', short: 'GMZ', name: 'GMZ', city: 'Mendoza', strength: 0.34,
    home: { pattern: 'stripes', colors: ['#111111', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#ffffff', '#111111'] } },
  { id: 'estudiantesrc', short: 'ERC', name: 'ERC', city: 'Río Cuarto', strength: 0.32,
    home: { pattern: 'stripes', colors: ['#6cc4ee', '#ffffff'] },
    away: { pattern: 'trim', colors: ['#1b2a5c', '#6cc4ee'] } },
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

// How much of each colour shows for each pattern, to estimate the kit's overall colour.
const MAIN_SHARE = { solid: 1, trim: 0.8, stripes: 0.5, band: 0.65, sash: 0.75, halves: 0.5, v: 0.8, checks: 0.5 };

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function averageColor(kit) {
  const share = MAIN_SHARE[kit.pattern] ?? 1;
  const a = rgb(kit.colors[0]);
  const b = rgb(kit.colors[1] ?? kit.colors[0]);
  return a.map((v, i) => v * share + b[i] * (1 - share));
}

function kitDistance(k1, k2) {
  const a = averageColor(k1);
  const b = averageColor(k2);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

// The home team always wears its home kit; the visitor switches to the alternative
// one when the two would look too alike.
export function pickKits(home, away) {
  const homeKit = home.home;
  const clash = kitDistance(homeKit, away.home) < 100;
  const useAlt = clash && kitDistance(homeKit, away.away) > kitDistance(homeKit, away.home);
  return { home: homeKit, away: useAlt ? away.away : away.home };
}

// The kit's dominant colour, used for the scoreboard.
export function mainColor(kit) {
  return kit.colors[0];
}

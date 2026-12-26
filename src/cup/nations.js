// The 48 national teams of the cup, picked by World Cup history (titles, finals, appearances)
// and current level, with a World-Cup-like spread per confederation: 16 Europe,
// 8 South America, 6 North/Central America, 9 Africa, 8 Asia, 1 Oceania.
// Kits use the same patterns as the clubs (see src/league/teams.js); `checks` is
// Croatia's checkerboard. The away kit is the home one with the colours swapped unless
// it's given. strength (0..1) drives the bots and the simulated matches.
// The names here are the Spanish ones; other languages override them in src/lang/.
import { t, nationName } from '../i18n.js';

const RAW = [
  // South America
  ['argentina', 'Argentina', 'ARGENTINA', 0.96, 'stripes', '#6cc4ee', '#ffffff', { pattern: 'trim', colors: ['#1b2a5c', '#6cc4ee'] }],
  ['brasil', 'Brasil', 'BRASIL', 0.95, 'trim', '#ffdf00', '#009c3b', { pattern: 'trim', colors: ['#1d4fa8', '#ffdf00'] }],
  ['uruguay', 'Uruguay', 'URUGUAY', 0.8, 'trim', '#5cb8e6', '#ffffff'],
  ['colombia', 'Colombia', 'COLOMBIA', 0.74, 'trim', '#fcd116', '#003893'],
  ['ecuador', 'Ecuador', 'ECUADOR', 0.66, 'trim', '#ffdd00', '#034ea2', { pattern: 'trim', colors: ['#034ea2', '#ffdd00'] }],
  ['paraguay', 'Paraguay', 'PARAGUAY', 0.6, 'stripes', '#d52b1e', '#ffffff'],
  ['chile', 'Chile', 'CHILE', 0.6, 'trim', '#d52b1e', '#0039a6'],
  ['peru', 'Perú', 'PERÚ', 0.56, 'sash', '#ffffff', '#d91023', { pattern: 'sash', colors: ['#d91023', '#ffffff'] }],
  // Europe
  ['francia', 'Francia', 'FRANCIA', 0.94, 'trim', '#1c2a5a', '#e2001a', { pattern: 'trim', colors: ['#ffffff', '#1c2a5a'] }],
  ['alemania', 'Alemania', 'ALEMANIA', 0.9, 'band', '#ffffff', '#1d1d1d', { pattern: 'trim', colors: ['#1d1d1d', '#e30613'] }],
  ['espana', 'España', 'ESPAÑA', 0.91, 'trim', '#c8102e', '#ffc400', { pattern: 'trim', colors: ['#ffffff', '#c8102e'] }],
  ['inglaterra', 'Inglaterra', 'INGLATERRA', 0.88, 'trim', '#ffffff', '#1d2a5c', { pattern: 'trim', colors: ['#c8102e', '#ffffff'] }],
  ['portugal', 'Portugal', 'PORTUGAL', 0.86, 'trim', '#c8102e', '#046a38'],
  ['paisesbajos', 'Países Bajos', 'P. BAJOS', 0.85, 'trim', '#ff6c00', '#1d1d1d', { pattern: 'trim', colors: ['#1d2a5c', '#ff6c00'] }],
  ['belgica', 'Bélgica', 'BÉLGICA', 0.8, 'trim', '#c8102e', '#1d1d1d', { pattern: 'trim', colors: ['#ffffff', '#c8102e'] }],
  ['croacia', 'Croacia', 'CROACIA', 0.82, 'checks', '#ffffff', '#e30613', { pattern: 'trim', colors: ['#1d2a5c', '#ffffff'] }],
  ['suiza', 'Suiza', 'SUIZA', 0.68, 'trim', '#d52b1e', '#ffffff'],
  ['noruega', 'Noruega', 'NORUEGA', 0.76, 'trim', '#e8101c', '#00205b'],
  ['austria', 'Austria', 'AUSTRIA', 0.64, 'band', '#ed2939', '#ffffff'],
  ['escocia', 'Escocia', 'ESCOCIA', 0.64, 'trim', '#0a2450', '#ffffff'],
  ['chequia', 'República Checa', 'R. CHECA', 0.62, 'trim', '#d40000', '#11457e'],
  ['bosnia', 'Bosnia', 'BOSNIA', 0.56, 'trim', '#ffffff', '#0a4fd0'],
  ['suecia', 'Suecia', 'SUECIA', 0.66, 'trim', '#fecc00', '#006aa7'],
  ['turquia', 'Turquía', 'TURQUÍA', 0.62, 'trim', '#e30a17', '#ffffff'],
  // North and Central America
  ['mexico', 'México', 'MÉXICO', 0.7, 'trim', '#006847', '#ce1126'],
  ['eeuu', 'Estados Unidos', 'EE. UU.', 0.68, 'trim', '#ffffff', '#1d2a5c', { pattern: 'trim', colors: ['#1d2a5c', '#c8102e'] }],
  ['canada', 'Canadá', 'CANADÁ', 0.56, 'trim', '#d80621', '#ffffff'],
  ['costarica', 'Costa Rica', 'COSTA RICA', 0.52, 'trim', '#ce1126', '#002b7f'],
  ['panama', 'Panamá', 'PANAMÁ', 0.44, 'trim', '#da121a', '#ffffff'],
  // Africa
  ['marruecos', 'Marruecos', 'MARRUECOS', 0.74, 'trim', '#c1272d', '#006233'],
  ['senegal', 'Senegal', 'SENEGAL', 0.66, 'trim', '#ffffff', '#00853f'],
  ['egipto', 'Egipto', 'EGIPTO', 0.54, 'trim', '#c8102e', '#ffffff'],
  ['ghana', 'Ghana', 'GHANA', 0.54, 'trim', '#ffffff', '#1d1d1d'],
  ['argelia', 'Argelia', 'ARGELIA', 0.52, 'trim', '#ffffff', '#006233'],
  ['costamarfil', 'Costa de Marfil', 'C. DE MARFIL', 0.58, 'trim', '#ff8200', '#009e60'],
  ['tunez', 'Túnez', 'TÚNEZ', 0.48, 'trim', '#e70013', '#ffffff'],
  ['congo', 'RD Congo', 'RD CONGO', 0.52, 'trim', '#55ddff', '#ffffff'],
  ['sudafrica', 'Sudáfrica', 'SUDÁFRICA', 0.5, 'trim', '#ffff00', '#007749'],
  ['caboverde', 'Cabo Verde', 'CABO VERDE', 0.46, 'trim', '#0054d0', '#cf2027'],
  // Asia
  ['japon', 'Japón', 'JAPÓN', 0.7, 'trim', '#1b3f9c', '#ffffff'],
  ['corea', 'Corea del Sur', 'COREA', 0.64, 'trim', '#cd2e3a', '#1d1d1d'],
  ['iran', 'Irán', 'IRÁN', 0.56, 'trim', '#ffffff', '#da0000'],
  ['australia', 'Australia', 'AUSTRALIA', 0.56, 'trim', '#ffcd00', '#00843d'],
  ['arabia', 'Arabia Saudita', 'ARABIA', 0.48, 'trim', '#ffffff', '#006c35'],
  ['qatar', 'Qatar', 'QATAR', 0.42, 'trim', '#8a1538', '#ffffff'],
  ['irak', 'Irak', 'IRAK', 0.4, 'trim', '#007a3d', '#ffffff'],
  ['uzbekistan', 'Uzbekistán', 'UZBEKISTÁN', 0.4, 'trim', '#ffffff', '#1eb53a'],
  // Oceania
  ['nzelanda', 'Nueva Zelanda', 'N. ZELANDA', 0.34, 'trim', '#ffffff', '#1d1d1d'],
];

// Out of the 48 (no World Cup nor selector has them), but still known: saved cups may have
// them, and leagues and clubs use their flag and name (src/league/worldTeams.js).
const RETIRED = [
  ['italia', 'Italia', 'ITALIA', 0.86, 'trim', '#1f5fbf', '#ffffff'],
  ['dinamarca', 'Dinamarca', 'DINAMARCA', 0.68, 'trim', '#c8102e', '#ffffff'],
  ['polonia', 'Polonia', 'POLONIA', 0.62, 'band', '#ffffff', '#dc143c'],
  ['serbia', 'Serbia', 'SERBIA', 0.6, 'trim', '#c6363c', '#0c4076'],
  ['nigeria', 'Nigeria', 'NIGERIA', 0.6, 'trim', '#008751', '#ffffff'],
  ['camerun', 'Camerún', 'CAMERÚN', 0.56, 'trim', '#007a5e', '#ce1126'],
  ['jamaica', 'Jamaica', 'JAMAICA', 0.4, 'trim', '#fed100', '#009b3a'],
];

// Confederations, in the order the selector shows them (labels: conf.<id> in src/lang/).
export const CONFEDERATIONS = [
  { id: 'conmebol', ids: ['argentina', 'brasil', 'uruguay', 'colombia', 'ecuador', 'paraguay', 'chile', 'peru'] },
  {
    id: 'uefa',
    ids: ['francia', 'espana', 'alemania', 'inglaterra', 'portugal', 'paisesbajos', 'croacia', 'belgica',
      'noruega', 'suiza', 'suecia', 'austria', 'escocia', 'turquia', 'chequia', 'bosnia'],
  },
  { id: 'concacaf', ids: ['mexico', 'eeuu', 'canada', 'costarica', 'panama'] },
  { id: 'caf', ids: ['marruecos', 'senegal', 'costamarfil', 'egipto', 'ghana', 'argelia', 'congo', 'sudafrica', 'tunez', 'caboverde'] },
  { id: 'afc', ids: ['japon', 'corea', 'iran', 'australia', 'arabia', 'qatar', 'irak', 'uzbekistan'] },
  { id: 'ofc', ids: ['nzelanda'] },
].map((conf) => ({ ...conf, get label() { return t(`conf.${conf.id}`); } }));

// World Cups won (shown as stars in the selector).
const WORLD_CUPS = { brasil: 5, alemania: 4, italia: 4, argentina: 3, francia: 2, uruguay: 2, inglaterra: 1, espana: 1 };

// Kits drawn by hand (src/kitImages.js): public/kits/sel-<id>-titular.png / -suplente.png.
// The pattern and colours are the fallback and what the colour-clash check uses; `home: null`
// keeps the ones in RAW. `only`: the one kit that is drawn, when the other isn't yet.
const DRAWN_KITS = {
  argentina: { home: null, away: ['trim', '#10131f', '#1f6fd0'] },
  brasil: { home: null, away: ['trim', '#14235f', '#ffdf00'] },
  uruguay: { home: ['trim', '#80e5ff', '#000000'], away: ['trim', '#10152c', '#3a66e0'] },
  colombia: { home: null, away: ['trim', '#127a94', '#fcd116'] },
  ecuador: { home: null, away: ['trim', '#f0f0f0', '#034ea2'] },
  paraguay: { home: null, away: ['trim', '#101c24', '#2a98a8'] },
  francia: { home: ['trim', '#17306e', '#ffffff'], away: ['trim', '#80ffb4', '#1c2a5a'] },
  alemania: { home: ['trim', '#ffffff', '#1d1d1d'], away: ['trim', '#14203a', '#ffffff'] },
  espana: { home: null, away: ['trim', '#f4ecd8', '#c8102e'] },
  inglaterra: { home: null, away: ['trim', '#ff0000', '#ffffff'] },
  portugal: { home: ['trim', '#ff4646', '#046a38'], away: ['trim', '#c0f0ec', '#20b0a8'] },
  paisesbajos: { home: null, away: ['band', '#ffffff', '#ff6c00'] },
  belgica: { home: null, away: ['trim', '#a8dce8', '#f08098'] },
  croacia: { home: null, away: ['trim', '#0000ff', '#101060'] },
  suiza: { home: null, away: ['trim', '#80ee90', '#ffffff'] },
  austria: { home: ['trim', '#d40000', '#ffffff'], away: ['trim', '#e4f0e8', '#80b8a0'] },
  suecia: { home: null, away: ['trim', '#1c5a9c', '#fecc00'] },
  noruega: { home: null, away: ['trim', '#111111', '#ffffff'] },
  escocia: { home: null, away: ['trim', '#f24a00', '#111111'] },
  chequia: { home: null, away: ['trim', '#f0ece4', '#c0a070'] },
  bosnia: { home: null, away: ['trim', '#0a4fd0', '#f7e600'] },
  turquia: { home: ['band', '#ffffff', '#d00000'], away: ['trim', '#d80000', '#ffffff'] },
  argelia: { home: ['trim', '#10ff60', '#006233'], away: ['trim', '#f5eed4', '#006233'] },
  marruecos: { home: ['trim', '#f30000', '#006233'], away: ['trim', '#ffffff', '#c1272d'] },
  senegal: { home: ['trim', '#2ca02c', '#fdef42'], away: ['trim', '#ffffff', '#00853f'] },
  costamarfil: { home: ['trim', '#ff6600', '#009e60'], away: ['trim', '#f0e8c8', '#d0b050'] },
  egipto: { home: ['trim', '#ff0000', '#1d1d1d'], away: ['trim', '#ffffff', '#1d1d1d'] },
  ghana: { home: ['trim', '#ffcf27', '#ce1126'], away: ['trim', '#ffffff', '#1d1d1d'] },
  congo: { home: null, away: ['trim', '#ff0000', '#f7d618'] },
  sudafrica: { home: null, away: ['trim', '#268c26', '#ffb81c'] },
  tunez: { home: ['trim', '#ff0000', '#ffffff'], away: ['trim', '#ffffff', '#e70013'] },
  caboverde: { home: null, away: ['trim', '#ffffff', '#cf2027'] },
  australia: { home: ['trim', '#ed7f36', '#00843d'], away: ['band', '#00804a', '#ff3c28'] },
  arabia: { home: ['trim', '#006c35', '#ffffff'], away: ['trim', '#ffffff', '#c8b070'], only: 'away' },
};

function drawnKit(id, side, base) {
  const drawn = DRAWN_KITS[id];
  if (!drawn) return base;
  const spec = drawn[side];
  const kit = spec ? { pattern: spec[0], colors: [spec[1], spec[2]] } : { ...base };
  if (!drawn.only || drawn.only === side) kit.image = `sel-${id}-${side === 'home' ? 'titular' : 'suplente'}`;
  return kit;
}

const nation = ([id, name, short, strength, pattern, c1, c2, away]) => ({
  id, strength,
  get name() { return nationName(id, 0, name); },
  get short() { return nationName(id, 1, short); },
  home: drawnKit(id, 'home', { pattern, colors: [c1, c2] }),
  away: drawnKit(id, 'away', away ?? { pattern: 'trim', colors: [c2, c1] }),
  titles: WORLD_CUPS[id] ?? 0,
  confederation: CONFEDERATIONS.find((c) => c.ids.includes(id))?.id ?? null, // the retired ones have none
});

export const NATIONS = RAW.map(nation).sort((a, b) => b.strength - a.strength);

export const NATION_BY_ID = Object.fromEntries([...NATIONS, ...RETIRED.map(nation)].map((n) => [n.id, n]));

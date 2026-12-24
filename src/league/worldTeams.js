// The leagues of other countries: the five big ones of Europe and the South American ones
// whose clubs always go to the big continental cup. Each is a single table, everyone
// against everyone once (league.format 'world' in league.js).
// Like the Argentine clubs (src/league/teams.js), no real names: a three-letter code, the
// city and the kit colours. The South American leagues reuse the clubs of the club cups
// (src/cup/clubs.js) and add the rest here.
// strength (0..1) works like in the Argentine leagues: it drives the bot and the
// simulated matches.

// [id, code, city, strength, pattern, colour 1, colour 2]; the away kit swaps the colours
// (on a plain "trim" pattern).
// Hand-drawn kits (public/kits/<id>-titular.png / -suplente.png, src/kitImages.js): the
// clubs that have them, with the fallback colours of their away kit (and of the home one,
// when the drawing changed it): [away colour 1, away colour 2, home colours or null]. With
// no away colours only the home kit is drawn (the away one stays the usual swap).
const DRAWN_KITS = {
  arsenal: ['#1a2a5a', '#ffffff', null],
  athletic: ['#7ad0f0', '#ffffff', null],
  atletico: ['#1a1a1a', '#d8e04a', null],
  barcelona: ['#1a1a1a', '#8a2ad0', null],
  bayern: ['#3a2060', '#d04080', ['#e01010', '#ffffff']],
  realsociedad: ['#111111', '#ffffff', null],
  villarreal: ['#30f090', '#ffffff', ['#d8f030', '#ffffff']],
  chelsea: ['#1a1a1a', '#e0c020', ['#1010e0', '#ffffff']],
  inter: ['#ffffff', '#2020a0', null],
  juventus: ['#f080d8', '#ffffff', null],
  liverpool: ['#f5f5f5', '#c8102e', null],
  mancity: ['#ffffff', '#2080e0', ['#80d0f0', '#ffffff']],
  milan: ['#f5f5f5', '#c00000', null],
  napoli: ['#ffffff', '#80d0f0', ['#10c8f0', '#ffffff']],
  realmadrid: ['#1a4a4a', '#ffffff', null],
  manutd: ['#2060e0', '#ffffff', null],
  newcastle: ['#1a2a50', '#40a0c0', null],
  leverkusen: ['#ffffff', '#1a5a80', ['#111111', '#e32221']],
  dortmund: ['#111111', '#fde100', null],
  leipzig: ['#ff0000', '#f7d000', null],
  psg: [null, null, null],
  atalanta: ['#ffffff', '#1e3fb8', null],
  roma: ['#f4ecd8', '#a03030', ['#d40000', '#f0bc42']],
};

const raw = (country, rows) => rows.map(([id, short, city, strength, pattern, a, b]) => {
  const drawn = DRAWN_KITS[id];
  if (!drawn) {
    return {
      id, short, city, country, strength,
      home: { pattern, colors: [a, b] },
      away: { pattern: 'trim', colors: [b, a] },
    };
  }
  const [awayA, awayB, home] = drawn;
  return {
    id, short, city, country, strength,
    home: { pattern, colors: home ?? [a, b], image: `${id}-titular` },
    away: awayA
      ? { pattern: 'trim', colors: [awayA, awayB], image: `${id}-suplente` }
      : { pattern: 'trim', colors: [b, a] },
  };
});

const ENG = raw('ENG', [
  ['mancity', 'MCI', 'Mánchester', 0.95, 'trim', '#6cabdd', '#ffffff'],
  ['liverpool', 'LIV', 'Liverpool', 0.94, 'trim', '#c8102e', '#ffffff'],
  ['arsenal', 'ARS', 'Londres', 0.93, 'trim', '#ef0107', '#ffffff'],
  ['chelsea', 'CHE', 'Londres', 0.88, 'trim', '#034694', '#ffffff'],
  ['manutd', 'MUN', 'Mánchester', 0.84, 'trim', '#da291c', '#ffffff'],
  ['newcastle', 'NEW', 'Newcastle', 0.82, 'stripes', '#111111', '#ffffff'],
  ['tottenham', 'TOT', 'Londres', 0.82, 'trim', '#ffffff', '#132257'],
  ['astonvilla', 'AVL', 'Birmingham', 0.8, 'trim', '#670e36', '#95bfe5'],
  ['brighton', 'BHA', 'Brighton', 0.74, 'stripes', '#0057b8', '#ffffff'],
  ['nottingham', 'NFO', 'Nottingham', 0.7, 'trim', '#dd0000', '#ffffff'],
  ['crystalpalace', 'CRY', 'Londres', 0.7, 'halves', '#1b458f', '#c4122e'],
  ['bournemouth', 'BOU', 'Bournemouth', 0.7, 'stripes', '#da291c', '#111111'],
  ['westham', 'WHU', 'Londres', 0.72, 'trim', '#7a263a', '#1bb1e7'],
  ['fulham', 'FUL', 'Londres', 0.68, 'trim', '#ffffff', '#111111'],
  ['brentford', 'BRE', 'Londres', 0.68, 'stripes', '#e30613', '#ffffff'],
  ['everton', 'EVE', 'Liverpool', 0.68, 'trim', '#003399', '#ffffff'],
  ['wolves', 'WOL', 'Wolverhampton', 0.66, 'trim', '#fdb913', '#231f20'],
  ['leeds', 'LEE', 'Leeds', 0.62, 'trim', '#ffffff', '#1d428a'],
  ['sunderland', 'SUN', 'Sunderland', 0.6, 'stripes', '#eb172b', '#ffffff'],
  ['burnley', 'BUR', 'Burnley', 0.58, 'trim', '#6c1d45', '#99d6ea'],
]);

const ESP = raw('ESP', [
  ['realmadrid', 'RMA', 'Madrid', 0.96, 'trim', '#ffffff', '#febe10'],
  ['barcelona', 'BAR', 'Barcelona', 0.95, 'stripes', '#a50044', '#004d98'],
  ['atletico', 'ATM', 'Madrid', 0.88, 'stripes', '#cb3524', '#ffffff'],
  ['athletic', 'ATH', 'Bilbao', 0.8, 'stripes', '#ee2523', '#ffffff'],
  ['villarreal', 'VIL', 'Villarreal', 0.8, 'trim', '#ffe667', '#005187'],
  ['realsociedad', 'RSO', 'San Sebastián', 0.76, 'stripes', '#0067b1', '#ffffff'],
  ['betis', 'BET', 'Sevilla', 0.76, 'stripes', '#0bb363', '#ffffff'],
  ['sevilla', 'SEV', 'Sevilla', 0.72, 'trim', '#ffffff', '#d8031c'],
  ['valencia', 'VAL', 'Valencia', 0.68, 'trim', '#ffffff', '#111111'],
  ['celta', 'CEL', 'Vigo', 0.68, 'trim', '#8ac3ee', '#ffffff'],
  ['girona', 'GIR', 'Girona', 0.66, 'stripes', '#cd2534', '#ffffff'],
  ['osasuna', 'OSA', 'Pamplona', 0.64, 'trim', '#d91a21', '#0a346f'],
  ['rayo', 'RAY', 'Madrid', 0.64, 'sash', '#ffffff', '#e53027'],
  ['getafe', 'GET', 'Getafe', 0.62, 'trim', '#005999', '#ffffff'],
  ['mallorca', 'MLL', 'Palma', 0.62, 'trim', '#e20613', '#111111'],
  ['espanyol', 'ESY', 'Barcelona', 0.62, 'stripes', '#007fc8', '#ffffff'],
  ['alaves', 'ALA', 'Vitoria', 0.6, 'stripes', '#0761af', '#ffffff'],
  ['levante', 'LEV', 'Valencia', 0.58, 'halves', '#b4053f', '#004d98'],
  ['elche', 'ELC', 'Elche', 0.58, 'band', '#ffffff', '#05642c'],
  ['oviedo', 'OVI', 'Oviedo', 0.56, 'trim', '#0047ab', '#ffffff'],
]);

const ITA = raw('ITA', [
  ['inter', 'INT', 'Milán', 0.92, 'stripes', '#0068a8', '#111111'],
  ['napoli', 'NAP', 'Nápoles', 0.9, 'trim', '#12a0d7', '#ffffff'],
  ['milan', 'MIL', 'Milán', 0.88, 'stripes', '#fb090b', '#111111'],
  ['juventus', 'JUV', 'Turín', 0.88, 'stripes', '#ffffff', '#111111'],
  ['atalanta', 'ATA', 'Bérgamo', 0.84, 'stripes', '#1e71b8', '#111111'],
  ['roma', 'ROM', 'Roma', 0.84, 'trim', '#8e1f2f', '#f0bc42'],
  ['lazio', 'LAZ', 'Roma', 0.8, 'trim', '#87d8f7', '#ffffff'],
  ['fiorentina', 'FIO', 'Florencia', 0.78, 'trim', '#482e92', '#ffffff'],
  ['bologna', 'BOL', 'Bolonia', 0.78, 'halves', '#1a2f48', '#a21c26'],
  ['como', 'COM', 'Como', 0.74, 'trim', '#1c5aa8', '#ffffff'],
  ['torino', 'TOR', 'Turín', 0.7, 'trim', '#881f19', '#ffffff'],
  ['udinese', 'UDI', 'Udine', 0.66, 'stripes', '#ffffff', '#111111'],
  ['genoa', 'GEN', 'Génova', 0.64, 'halves', '#ad1919', '#002c5f'],
  ['sassuolo', 'SAS', 'Sassuolo', 0.64, 'stripes', '#00a752', '#111111'],
  ['cagliari', 'CAG', 'Cagliari', 0.62, 'halves', '#a8072a', '#002350'],
  ['parma', 'PRM', 'Parma', 0.62, 'trim', '#ffffff', '#ffd200'],
  ['lecce', 'LEC', 'Lecce', 0.6, 'stripes', '#ffed00', '#d3181d'],
  ['verona', 'VER', 'Verona', 0.6, 'trim', '#ffd200', '#002e6d'],
  ['cremonese', 'CRE', 'Cremona', 0.58, 'stripes', '#9b1b30', '#a8a9ad'],
  ['pisa', 'PIS', 'Pisa', 0.58, 'stripes', '#0b2a63', '#111111'],
]);

const GER = raw('GER', [
  ['bayern', 'FCB', 'Múnich', 0.96, 'trim', '#dc052d', '#ffffff'],
  ['leverkusen', 'B04', 'Leverkusen', 0.88, 'trim', '#e32221', '#111111'],
  ['dortmund', 'BVB', 'Dortmund', 0.88, 'trim', '#fde100', '#111111'],
  ['leipzig', 'RBL', 'Leipzig', 0.84, 'trim', '#ffffff', '#dd0741'],
  ['stuttgart', 'VFB', 'Stuttgart', 0.8, 'band', '#ffffff', '#e32219'],
  ['frankfurt', 'SGE', 'Fráncfort', 0.8, 'trim', '#111111', '#e1000f'],
  ['hoffenheim', 'TSG', 'Sinsheim', 0.74, 'trim', '#1c63b7', '#ffffff'],
  ['freiburg', 'SCF', 'Friburgo', 0.74, 'trim', '#111111', '#e2001a'],
  ['wolfsburg', 'WOB', 'Wolfsburgo', 0.7, 'trim', '#65b32e', '#ffffff'],
  ['gladbach', 'BMG', 'Mönchengladbach', 0.7, 'trim', '#ffffff', '#1e8c45'],
  ['unionberlin', 'FCU', 'Berlín', 0.68, 'trim', '#eb1923', '#ffffff'],
  ['werder', 'SVW', 'Bremen', 0.68, 'trim', '#1d9053', '#ffffff'],
  ['mainz', 'M05', 'Maguncia', 0.68, 'trim', '#c3141e', '#ffffff'],
  ['augsburg', 'FCA', 'Augsburgo', 0.64, 'trim', '#ffffff', '#ba3733'],
  ['hamburg', 'HSV', 'Hamburgo', 0.64, 'trim', '#ffffff', '#0a3f86'],
  ['koln', 'KOE', 'Colonia', 0.62, 'trim', '#ffffff', '#ed1c24'],
  ['heidenheim', 'HDH', 'Heidenheim', 0.6, 'trim', '#e30613', '#003b79'],
  ['stpauli', 'STP', 'Hamburgo', 0.6, 'trim', '#6a4a3a', '#ffffff'],
]);

const FRA = raw('FRA', [
  ['psg', 'PSG', 'París', 0.95, 'band', '#004170', '#da291c'],
  ['marseille', 'OLM', 'Marsella', 0.84, 'trim', '#ffffff', '#2faee0'],
  ['monaco', 'ASM', 'Mónaco', 0.82, 'halves', '#e51b22', '#ffffff'],
  ['lille', 'LOS', 'Lille', 0.8, 'trim', '#e01e13', '#20325f'],
  ['lyon', 'OLY', 'Lyon', 0.8, 'trim', '#ffffff', '#da0812'],
  ['nice', 'NIZ', 'Niza', 0.76, 'stripes', '#c8102e', '#111111'],
  ['lens', 'RCL', 'Lens', 0.76, 'stripes', '#ffe600', '#e30613'],
  ['rennes', 'REN', 'Rennes', 0.74, 'trim', '#e13327', '#111111'],
  ['strasbourg', 'RCS', 'Estrasburgo', 0.72, 'trim', '#009fe3', '#ffffff'],
  ['nantes', 'NAN', 'Nantes', 0.66, 'trim', '#fcd405', '#00843d'],
  ['toulouse', 'TFC', 'Toulouse', 0.66, 'trim', '#6a2c91', '#ffffff'],
  ['brest', 'STB', 'Brest', 0.64, 'trim', '#e30613', '#ffffff'],
  ['lorient', 'FCL', 'Lorient', 0.6, 'trim', '#f47920', '#111111'],
  ['parisfc', 'PFC', 'París', 0.6, 'trim', '#0b2a63', '#ffffff'],
  ['auxerre', 'AJA', 'Auxerre', 0.6, 'trim', '#ffffff', '#0b3d91'],
  ['angers', 'SCO', 'Angers', 0.58, 'stripes', '#ffffff', '#111111'],
  ['lehavre', 'HAC', 'El Havre', 0.58, 'halves', '#6cc4ee', '#0b2a63'],
  ['metz', 'FCM', 'Metz', 0.58, 'trim', '#7a1230', '#ffffff'],
]);

// The South American leagues: the clubs that aren't in the club cups.
const BRA = raw('BRA', [
  ['internacional', 'SCI', 'Porto Alegre', 0.74, 'trim', '#d0021b', '#ffffff'],
  ['athleticopr', 'CAP', 'Curitiba', 0.66, 'stripes', '#d0021b', '#111111'],
  ['fortaleza', 'FOR', 'Fortaleza', 0.64, 'stripes', '#0b3d91', '#d0021b'],
  ['vitoria', 'VIT', 'Salvador', 0.6, 'stripes', '#d0021b', '#111111'],
  ['ceara', 'CEA', 'Fortaleza', 0.6, 'stripes', '#111111', '#ffffff'],
  ['juventude', 'JUE', 'Caxias do Sul', 0.56, 'stripes', '#0a7a3b', '#ffffff'],
]);

const URU = raw('URU', [
  ['danubio', 'DAN', 'Montevideo', 0.45, 'band', '#ffffff', '#111111'],
  ['wanderers', 'MWA', 'Montevideo', 0.42, 'stripes', '#111111', '#ffffff'],
  ['cerrouy', 'CER', 'Montevideo', 0.4, 'trim', '#6cc4ee', '#ffffff'],
  ['riverplateuy', 'RPM', 'Montevideo', 0.4, 'band', '#ffffff', '#d0021b'],
  ['fenix', 'FEN', 'Montevideo', 0.38, 'trim', '#6a2c91', '#ffffff'],
  ['plazacolonia', 'PCO', 'Colonia', 0.38, 'stripes', '#ffffff', '#0a7a3b'],
  ['progreso', 'PRO', 'Montevideo', 0.38, 'stripes', '#d0021b', '#f7c600'],
  ['cerrolargo', 'CLA', 'Melo', 0.36, 'trim', '#0b3d91', '#ffffff'],
]);

const COL = raw('COL', [
  ['oncecaldas', 'OCA', 'Manizales', 0.52, 'trim', '#ffffff', '#111111'],
  ['deportivocali', 'DCA', 'Cali', 0.52, 'trim', '#0a7a3b', '#ffffff'],
  ['pereira', 'DPE', 'Pereira', 0.48, 'trim', '#f7c600', '#d0021b'],
  ['aguilas', 'AGD', 'Rionegro', 0.45, 'trim', '#d0021b', '#111111'],
  ['fortalezaco', 'FCF', 'Bogotá', 0.45, 'trim', '#ff7a1a', '#111111'],
  ['pasto', 'DPA', 'Pasto', 0.42, 'trim', '#d0021b', '#0b3d91'],
  ['envigado', 'ENV', 'Envigado', 0.4, 'trim', '#ff7a1a', '#0a7a3b'],
  ['llaneros', 'LLA', 'Villavicencio', 0.4, 'trim', '#0a7a3b', '#f7c600'],
]);

const CHI = raw('CHI', [
  ['colocolo', 'CCO', 'Santiago', 0.6, 'trim', '#ffffff', '#111111'],
  ['uespanola', 'UES', 'Santiago', 0.45, 'trim', '#d0021b', '#f7c600'],
  ['evertoncl', 'EVR', 'Viña del Mar', 0.45, 'trim', '#0b3d91', '#f7c600'],
  ['nublense', 'NUB', 'Chillán', 0.42, 'trim', '#d0021b', '#ffffff'],
  ['laserena', 'DLS', 'La Serena', 0.42, 'trim', '#d0021b', '#111111'],
  ['ulacalera', 'ULC', 'La Calera', 0.4, 'trim', '#d0021b', '#ffffff'],
  ['iquique', 'DIQ', 'Iquique', 0.4, 'trim', '#6cc4ee', '#ffffff'],
  ['limache', 'DLI', 'Limache', 0.38, 'trim', '#ffffff', '#0b3d91'],
]);

const PAR = raw('PAR', [
  ['sportivoluqueno', 'SLU', 'Luque', 0.4, 'trim', '#f7c600', '#0b3d91'],
  ['tacuary', 'TCY', 'Asunción', 0.36, 'stripes', '#111111', '#ffffff'],
  ['ameliano', 'SAM', 'Asunción', 0.36, 'trim', '#0b3d91', '#ffffff'],
  ['tembetary', 'TEM', 'Ypané', 0.34, 'trim', '#d0021b', '#ffffff'],
]);

// The rest of Europe: only the clubs that play the two European cups (src/cup/tournament.js),
// a few per country, strongest first. They have no league of their own.
const POR = raw('POR', [
  ['benfica', 'BEN', 'Lisboa', 0.84, 'trim', '#e30613', '#ffffff'],
  ['sporting', 'SCP', 'Lisboa', 0.84, 'band', '#00a650', '#ffffff'],
  ['porto', 'FCP', 'Oporto', 0.83, 'stripes', '#0047ab', '#ffffff'],
  ['braga', 'SCB', 'Braga', 0.74, 'trim', '#d5102b', '#ffffff'],
  ['guimaraes', 'VSC', 'Guimarães', 0.66, 'trim', '#ffffff', '#111111'],
  ['famalicao', 'FCF', 'Famalicão', 0.62, 'trim', '#00319c', '#ffffff'],
]);
const NED = raw('NED', [
  ['psv', 'PSV', 'Eindhoven', 0.82, 'stripes', '#ed1c24', '#ffffff'],
  ['feyenoord', 'FEY', 'Róterdam', 0.8, 'halves', '#ed1c24', '#ffffff'],
  ['ajax', 'AJX', 'Ámsterdam', 0.8, 'band', '#ffffff', '#d2122e'],
  ['azalkmaar', 'AZA', 'Alkmaar', 0.72, 'trim', '#db0021', '#ffffff'],
  ['twente', 'TWE', 'Enschede', 0.68, 'trim', '#e2001a', '#ffffff'],
  ['utrecht', 'UTR', 'Utrecht', 0.63, 'halves', '#e30613', '#ffffff'],
]);
const BEL = raw('BEL', [
  ['brujas', 'CLB', 'Brujas', 0.77, 'stripes', '#0b2d6e', '#111111'],
  ['unionsg', 'USG', 'Bruselas', 0.73, 'trim', '#ffd200', '#003da5'],
  ['anderlecht', 'AND', 'Bruselas', 0.72, 'trim', '#4c2683', '#ffffff'],
  ['genk', 'GNK', 'Genk', 0.68, 'trim', '#004b93', '#ffffff'],
  ['gante', 'GNT', 'Gante', 0.65, 'trim', '#00539f', '#ffffff'],
]);
const TUR = raw('TUR', [
  ['galatasaray', 'GAL', 'Estambul', 0.8, 'halves', '#a90432', '#fdb912'],
  ['fenerbahce', 'FEN', 'Estambul', 0.79, 'stripes', '#002d72', '#ffed00'],
  ['besiktas', 'BJK', 'Estambul', 0.74, 'stripes', '#111111', '#ffffff'],
  ['trabzonspor', 'TRA', 'Trebisonda', 0.68, 'stripes', '#800020', '#00aeef'],
  ['basaksehir', 'IBF', 'Estambul', 0.63, 'trim', '#f26522', '#002855'],
]);
const AUT = raw('AUT', [
  ['salzburgo', 'RBS', 'Salzburgo', 0.74, 'trim', '#ffffff', '#d6001c'],
  ['sturmgraz', 'STU', 'Graz', 0.67, 'stripes', '#111111', '#ffffff'],
  ['rapidviena', 'RAP', 'Viena', 0.63, 'band', '#00843d', '#ffffff'],
]);
const SUI = raw('SUI', [
  ['youngboys', 'YBB', 'Berna', 0.72, 'trim', '#ffd200', '#111111'],
  ['basilea', 'BAS', 'Basilea', 0.68, 'halves', '#e2001a', '#1c3f94'],
  ['lugano', 'LUG', 'Lugano', 0.62, 'stripes', '#111111', '#ffffff'],
]);
const CRO = raw('CRO', [
  ['dinamozagreb', 'DZG', 'Zagreb', 0.72, 'trim', '#0047ab', '#ffffff'],
  ['hajduk', 'HAJ', 'Split', 0.66, 'trim', '#ffffff', '#0047ab'],
  ['rijeka', 'RIJ', 'Rijeka', 0.6, 'band', '#ffffff', '#0072bc'],
]);
const SRB = raw('SRB', [
  ['crvenazvezda', 'CZV', 'Belgrado', 0.72, 'stripes', '#e4002b', '#ffffff'],
  ['partizan', 'PTZ', 'Belgrado', 0.66, 'stripes', '#111111', '#ffffff'],
  ['backatopola', 'TSC', 'Bačka Topola', 0.58, 'trim', '#0052a5', '#ffffff'],
]);
const DEN = raw('DEN', [
  ['copenhague', 'FCK', 'Copenhague', 0.7, 'trim', '#ffffff', '#0a2240'],
  ['midtjylland', 'FCM', 'Herning', 0.68, 'halves', '#111111', '#e30613'],
  ['brondby', 'BIF', 'Brøndby', 0.62, 'trim', '#ffd700', '#0a4595'],
]);
const SWE = raw('SWE', [
  ['malmo', 'MFF', 'Malmö', 0.66, 'trim', '#84c4ea', '#ffffff'],
  ['djurgarden', 'DIF', 'Estocolmo', 0.6, 'stripes', '#0a4595', '#87ceeb'],
  ['hammarby', 'HIF', 'Estocolmo', 0.6, 'stripes', '#00843d', '#ffffff'],
]);
const POL = raw('POL', [
  ['legia', 'LEG', 'Varsovia', 0.64, 'trim', '#ffffff', '#00843d'],
  ['lechpoznan', 'LPO', 'Poznań', 0.62, 'trim', '#1e3f99', '#ffffff'],
  ['jagiellonia', 'JAG', 'Białystok', 0.6, 'halves', '#ffd700', '#e30613'],
]);
const EURO_REST = [...POR, ...NED, ...BEL, ...TUR, ...AUT, ...SUI, ...CRO, ...SRB, ...DEN, ...SWE, ...POL];

// The flag (src/cup/nations.js) of each country code of the European clubs.
export const EURO_NATION = {
  ENG: 'inglaterra', ESP: 'espana', ITA: 'italia', GER: 'alemania', FRA: 'francia', POR: 'portugal', NED: 'paisesbajos',
  BEL: 'belgica', TUR: 'turquia', AUT: 'austria', SUI: 'suiza', CRO: 'croacia', SRB: 'serbia', DEN: 'dinamarca',
  SWE: 'suecia', POL: 'polonia',
};
// The clubs of the countries without a league in the game, by country code.
export const EURO_REST_BY_COUNTRY = Object.fromEntries(
  Object.keys(EURO_NATION).map((code) => [code, EURO_REST.filter((club) => club.country === code).map((club) => club.id)]),
);

// Every club added here (src/league/teams.js puts them in TEAM_BY_ID).
export const WORLD_CLUBS = [...ENG, ...ESP, ...ITA, ...GER, ...FRA, ...BRA, ...URU, ...COL, ...CHI, ...PAR, ...EURO_REST];

const ids = (list) => list.map((club) => club.id);

// The leagues, in the order of the menu. nation: the flag and the country's name
// (src/cup/nations.js). teams: the clubs, by id (the South American ones also have the
// club cups' clubs of their country).
export const WORLD_LEAGUES = [
  {
    id: 'bra', nation: 'brasil',
    teams: ['flamengo', 'palmeiras', 'botafogo', 'corinthians', 'cruzeiro', 'fluminense', 'saopaulo', 'atleticomg', 'gremio',
      'santos', 'bahia', 'bragantino', 'vasco', 'mirassol', ...ids(BRA)],
  },
  {
    id: 'uru', nation: 'uruguay',
    teams: ['nacionaluy', 'penarol', 'defensor', 'liverpooluy', 'mctorque', 'bostonriver', 'juventudlp', 'racinguy', ...ids(URU)],
  },
  {
    id: 'col', nation: 'colombia',
    teams: ['nacionalco', 'junior', 'america', 'millonarios', 'santafe', 'medellin', 'tolima', 'bucaramanga', ...ids(COL)],
  },
  {
    id: 'chi', nation: 'chile',
    teams: ['ucatolica', 'udechile', 'coquimbo', 'ohiggins', 'huachipato', 'audax', 'palestino', 'cobresal', ...ids(CHI)],
  },
  {
    id: 'par', nation: 'paraguay',
    teams: ['olimpia', 'libertad', 'cerro', 'nacionalpy', 'guarani', 'trinidense', 'dosdemayo', 'recoleta', ...ids(PAR)],
  },
  { id: 'eng', nation: 'inglaterra', teams: ids(ENG) },
  { id: 'esp', nation: 'espana', teams: ids(ESP) },
  { id: 'ita', nation: 'italia', teams: ids(ITA) },
  { id: 'ger', nation: 'alemania', teams: ids(GER) },
  { id: 'fra', nation: 'francia', teams: ids(FRA) },
];

export const WORLD_LEAGUE_BY_ID = Object.fromEntries(WORLD_LEAGUES.map((league) => [league.id, league]));

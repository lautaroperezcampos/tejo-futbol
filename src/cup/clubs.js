// The foreign clubs of the two continental club cups (src/cup/clubCup.js), with a
// three-letter code, city, country and kit colours, no real names (like the Argentine ones).
// The Argentine entries are Primera clubs (src/league/teams.js).
//
// LIB_GROUPS / LIB_PRELIM: foreign clubs straight into the groups of the big cup ("Copa
// Libertad"), and those that start in its preliminary round. SUD_GROUPS: foreign clubs
// straight into the groups of the second cup ("Copa Sudamérica"); SUD_FIRST: the ones that
// first play a tie against a club of their own country (four per country, two ties each).
// ARG_LIB / ARG_SUD: the Argentine clubs of each cup (the last ARG_LIB one starts in the
// preliminary round). SUD_TRANSFERS: the 4 clubs of the big cup's preliminary round that go
// to the groups of the second one. cupClubs(kind): every club of a cup (the ones you can
// play with), and COUNTRIES the order of the picker's tabs.

const kit = (pattern, a, b, image) => (image ? { pattern, colors: [a, b], image } : { pattern, colors: [a, b] });
const club = (id, short, city, country, strength, home, away) => ({ id, short, city, country, strength, home, away });

export const INTL_CLUBS = [
  // Brasil
  club('flamengo', 'FLA', 'Río de Janeiro', 'BRA', 0.9, kit('stripes', '#d0021b', '#111111', 'fla-titular'), kit('trim', '#ffffff', '#d0021b', 'fla-suplente')),
  club('corinthians', 'COR', 'San Pablo', 'BRA', 0.82, kit('trim', '#ffffff', '#111111', 'cor-titular'), kit('trim', '#111111', '#ffffff', 'cor-suplente')),
  club('palmeiras', 'PAL', 'San Pablo', 'BRA', 0.9, kit('trim', '#0a7a3b', '#ffffff', 'pal-titular'), kit('trim', '#ffffff', '#0a7a3b', 'pal-suplente')),
  club('cruzeiro', 'CRU', 'Belo Horizonte', 'BRA', 0.8, kit('trim', '#0b3d91', '#ffffff', 'cru-titular'), kit('trim', '#ffffff', '#0b3d91', 'cru-suplente')),
  club('mirassol', 'MIR', 'Mirassol', 'BRA', 0.62, kit('trim', '#f7e600', '#0a9a2b', 'mir-titular'), kit('stripes', '#111111', '#f7c600', 'mir-suplente')),
  club('fluminense', 'FLU', 'Río de Janeiro', 'BRA', 0.8, kit('stripes', '#7a1230', '#0a7a3b', 'flu-titular'), kit('trim', '#ffffff', '#7a1230', 'flu-suplente')),
  club('botafogo', 'BOT', 'Río de Janeiro', 'BRA', 0.82, kit('stripes', '#111111', '#ffffff', 'bot-titular'), kit('trim', '#111111', '#ffffff', 'bot-suplente')),
  club('bahia', 'BAH', 'Salvador', 'BRA', 0.7, kit('stripes', '#1a3fd0', '#e01010', 'bah-titular'), kit('sash', '#ffffff', '#1a3fd0', 'bah-suplente')),
  club('saopaulo', 'SAO', 'San Pablo', 'BRA', 0.78, kit('band', '#ffffff', '#d0021b', 'sao-titular'), kit('trim', '#f3ecd8', '#7a1230', 'sao-suplente')),
  club('gremio', 'GRE', 'Porto Alegre', 'BRA', 0.75, kit('stripes', '#0b9ad8', '#111111', 'gre-titular'), kit('stripes', '#ffffff', '#7aeaff', 'gre-suplente')),
  club('bragantino', 'RBB', 'Bragança Paulista', 'BRA', 0.7, kit('trim', '#ffffff', '#d0021b', 'rbb-titular'), kit('trim', '#800000', '#111111', 'rbb-suplente')),
  club('atleticomg', 'CAM', 'Belo Horizonte', 'BRA', 0.76, kit('stripes', '#111111', '#ffffff', 'cam-titular'), kit('trim', '#1a1a1a', '#d8b84a', 'cam-suplente')),
  club('santos', 'SAN', 'Santos', 'BRA', 0.72, kit('trim', '#ffffff', '#111111', 'san-titular'), kit('trim', '#1a1a1a', '#ffffff', 'san-suplente')),
  club('vasco', 'VAS', 'Río de Janeiro', 'BRA', 0.7, kit('sash', '#111111', '#ffffff', 'vas-titular'), kit('sash', '#ffffff', '#111111', 'vas-suplente')),
  // Bolivia
  club('alwaysready', 'ARE', 'El Alto', 'BOL', 0.45, kit('trim', '#d0021b', '#ffffff'), kit('trim', '#ffffff', '#d0021b')),
  club('bolivar', 'BOV', 'La Paz', 'BOL', 0.5, kit('trim', '#6cc4ee', '#ffffff'), kit('trim', '#0b2a63', '#6cc4ee')),
  club('nacionalpotosi', 'NPO', 'Potosí', 'BOL', 0.4, kit('trim', '#ffffff', '#d0021b'), kit('trim', '#d0021b', '#ffffff')),
  club('thestrongest', 'STR', 'La Paz', 'BOL', 0.48, kit('stripes', '#f7c600', '#111111'), kit('trim', '#111111', '#f7c600')),
  club('bulobulo', 'SAB', 'Bulo Bulo', 'BOL', 0.35, kit('trim', '#0a7a3b', '#ffffff'), kit('trim', '#ffffff', '#0a7a3b')),
  club('blooming', 'BLO', 'Santa Cruz', 'BOL', 0.4, kit('trim', '#6cc4ee', '#ffffff'), kit('trim', '#ffffff', '#6cc4ee')),
  club('petrolero', 'IPE', 'Sucre', 'BOL', 0.36, kit('trim', '#f7c600', '#0b2a63'), kit('trim', '#0b2a63', '#f7c600')),
  club('guabira', 'GBR', 'Montero', 'BOL', 0.35, kit('trim', '#d0021b', '#ffffff'), kit('trim', '#ffffff', '#d0021b')),
  // Chile
  club('coquimbo', 'COQ', 'Coquimbo', 'CHI', 0.5, kit('stripes', '#f7c600', '#111111'), kit('trim', '#111111', '#f7c600')),
  club('ucatolica', 'UCA', 'Santiago', 'CHI', 0.58, kit('band', '#ffffff', '#0b3d91'), kit('band', '#0b3d91', '#ffffff')),
  club('ohiggins', 'OHI', 'Rancagua', 'CHI', 0.48, kit('trim', '#6cc4ee', '#ffffff'), kit('trim', '#ffffff', '#6cc4ee')),
  club('huachipato', 'HUA', 'Talcahuano', 'CHI', 0.48, kit('stripes', '#0b3d91', '#111111'), kit('trim', '#ffffff', '#0b3d91')),
  club('udechile', 'UCH', 'Santiago', 'CHI', 0.58, kit('trim', '#0b3d91', '#d0021b'), kit('trim', '#ffffff', '#0b3d91')),
  club('audax', 'AUD', 'Santiago', 'CHI', 0.45, kit('trim', '#0a7a3b', '#ffffff'), kit('trim', '#ffffff', '#0a7a3b')),
  club('palestino', 'PAE', 'Santiago', 'CHI', 0.45, kit('stripes', '#0a7a3b', '#ffffff'), kit('trim', '#d0021b', '#ffffff')),
  club('cobresal', 'COB', 'El Salvador', 'CHI', 0.42, kit('trim', '#ff7a1a', '#ffffff'), kit('trim', '#ffffff', '#ff7a1a')),
  // Colombia
  club('santafe', 'SFE', 'Bogotá', 'COL', 0.55, kit('trim', '#d0021b', '#ffffff'), kit('trim', '#ffffff', '#d0021b')),
  club('junior', 'JUN', 'Barranquilla', 'COL', 0.58, kit('stripes', '#d0021b', '#ffffff'), kit('trim', '#0b2a63', '#d0021b')),
  club('tolima', 'TOL', 'Ibagué', 'COL', 0.52, kit('trim', '#7a1230', '#f7c600'), kit('trim', '#f7c600', '#7a1230')),
  club('medellin', 'DIM', 'Medellín', 'COL', 0.55, kit('trim', '#d0021b', '#0b3d91'), kit('trim', '#0b3d91', '#d0021b')),
  club('nacionalco', 'ANA', 'Medellín', 'COL', 0.62, kit('stripes', '#0a7a3b', '#ffffff'), kit('trim', '#ffffff', '#0a7a3b')),
  club('america', 'AME', 'Cali', 'COL', 0.58, kit('trim', '#d0021b', '#ffffff'), kit('trim', '#ffffff', '#d0021b')),
  club('bucaramanga', 'BUC', 'Bucaramanga', 'COL', 0.5, kit('trim', '#f7c600', '#0a7a3b'), kit('trim', '#0a7a3b', '#f7c600')),
  club('millonarios', 'MIL', 'Bogotá', 'COL', 0.58, kit('trim', '#0b3d91', '#ffffff'), kit('trim', '#ffffff', '#0b3d91')),
  // Ecuador
  club('idv', 'IDV', 'Quito', 'ECU', 0.65, kit('stripes', '#0b2a63', '#111111'), kit('trim', '#ffffff', '#0b2a63')),
  club('ldu', 'LDU', 'Quito', 'ECU', 0.65, kit('trim', '#ffffff', '#d0021b'), kit('trim', '#0b2a63', '#ffffff')),
  club('barcelonaec', 'BSC', 'Guayaquil', 'ECU', 0.6, kit('trim', '#f7c600', '#111111'), kit('trim', '#111111', '#f7c600')),
  club('ucatolicaec', 'UCE', 'Quito', 'ECU', 0.45, kit('trim', '#6cc4ee', '#0b2a63'), kit('trim', '#0b2a63', '#6cc4ee')),
  club('orense', 'ORE', 'Machala', 'ECU', 0.42, kit('trim', '#0a7a3b', '#ffffff'), kit('trim', '#ffffff', '#0a7a3b')),
  club('libertadec', 'LIE', 'Loja', 'ECU', 0.38, kit('trim', '#ffffff', '#0b3d91'), kit('trim', '#0b3d91', '#ffffff')),
  club('macara', 'MAC', 'Ambato', 'ECU', 0.4, kit('trim', '#6cc4ee', '#0b2a63'), kit('trim', '#0b2a63', '#6cc4ee')),
  club('cuenca', 'CUE', 'Cuenca', 'ECU', 0.45, kit('trim', '#d0021b', '#111111'), kit('trim', '#111111', '#d0021b')),
  // Paraguay
  club('cerro', 'CCP', 'Asunción', 'PAR', 0.6, kit('stripes', '#0b3d91', '#d0021b'), kit('trim', '#ffffff', '#0b3d91')),
  club('libertad', 'LIB', 'Asunción', 'PAR', 0.62, kit('stripes', '#111111', '#ffffff'), kit('trim', '#ffffff', '#111111')),
  club('guarani', 'GUA', 'Asunción', 'PAR', 0.45, kit('stripes', '#f7c600', '#111111'), kit('trim', '#111111', '#f7c600')),
  club('dosdemayo', 'DDM', 'Pedro Juan Caballero', 'PAR', 0.38, kit('trim', '#ffffff', '#0a7a3b'), kit('trim', '#0a7a3b', '#ffffff')),
  club('trinidense', 'TRI', 'Asunción', 'PAR', 0.4, kit('trim', '#0b3d91', '#ffffff'), kit('trim', '#ffffff', '#0b3d91')),
  club('nacionalpy', 'NAP', 'Asunción', 'PAR', 0.48, kit('trim', '#ffffff', '#0b3d91'), kit('trim', '#0b3d91', '#d0021b')),
  club('recoleta', 'REC', 'Asunción', 'PAR', 0.36, kit('trim', '#6cc4ee', '#ffffff'), kit('trim', '#ffffff', '#6cc4ee')),
  club('olimpia', 'OLI', 'Asunción', 'PAR', 0.62, kit('band', '#ffffff', '#111111'), kit('band', '#111111', '#ffffff')),
  // Perú
  club('universitario', 'UNV', 'Lima', 'PER', 0.55, kit('trim', '#f3e6c8', '#7a1230'), kit('trim', '#7a1230', '#f3e6c8')),
  club('cusco', 'CUS', 'Cusco', 'PER', 0.42, kit('trim', '#6cc4ee', '#ffffff'), kit('trim', '#ffffff', '#6cc4ee')),
  club('cristal', 'SCR', 'Lima', 'PER', 0.55, kit('trim', '#6cc4ee', '#ffffff'), kit('trim', '#ffffff', '#6cc4ee')),
  club('alianza', 'ALI', 'Lima', 'PER', 0.55, kit('stripes', '#0b2a63', '#ffffff'), kit('trim', '#ffffff', '#0b2a63')),
  club('alianzaatl', 'AAT', 'Sullana', 'PER', 0.4, kit('stripes', '#0b3d91', '#ffffff'), kit('trim', '#ffffff', '#0b3d91')),
  club('melgar', 'MEL', 'Arequipa', 'PER', 0.5, kit('halves', '#d0021b', '#111111'), kit('trim', '#ffffff', '#d0021b')),
  club('garcilaso', 'GAR', 'Cusco', 'PER', 0.42, kit('trim', '#6cc4ee', '#0b2a63'), kit('trim', '#0b2a63', '#6cc4ee')),
  club('cienciano', 'CIE', 'Cusco', 'PER', 0.45, kit('trim', '#d0021b', '#ffffff'), kit('trim', '#ffffff', '#d0021b')),
  // Uruguay
  club('nacionaluy', 'NAC', 'Montevideo', 'URU', 0.62, kit('trim', '#ffffff', '#0b3d91', 'nac-titular'), kit('trim', '#ee1111', '#111111', 'nac-suplente')),
  club('penarol', 'PEN', 'Montevideo', 'URU', 0.62, kit('stripes', '#f7c600', '#111111', 'pen-titular'), kit('band', '#f7c600', '#111111', 'pen-suplente')),
  club('liverpooluy', 'LIV', 'Montevideo', 'URU', 0.48, kit('stripes', '#0b3d91', '#111111'), kit('trim', '#ffffff', '#0b3d91')),
  club('juventudlp', 'JLP', 'Las Piedras', 'URU', 0.4, kit('trim', '#0a7a3b', '#ffffff'), kit('trim', '#ffffff', '#0a7a3b')),
  club('defensor', 'DSP', 'Montevideo', 'URU', 0.52, kit('trim', '#6a2c91', '#ffffff'), kit('trim', '#ffffff', '#6a2c91')),
  club('bostonriver', 'BRI', 'Montevideo', 'URU', 0.42, kit('stripes', '#0a7a3b', '#ffffff'), kit('trim', '#ffffff', '#0a7a3b')),
  club('racinguy', 'RAU', 'Montevideo', 'URU', 0.4, kit('stripes', '#0a7a3b', '#ffffff'), kit('trim', '#111111', '#0a7a3b')),
  club('mctorque', 'MCT', 'Montevideo', 'URU', 0.45, kit('trim', '#6cc4ee', '#0b2a63'), kit('trim', '#0b2a63', '#6cc4ee')),
  // Venezuela
  club('ucv', 'UCV', 'Caracas', 'VEN', 0.4, kit('trim', '#0b2a63', '#6cc4ee'), kit('trim', '#6cc4ee', '#0b2a63')),
  club('laguaira', 'LGU', 'La Guaira', 'VEN', 0.42, kit('trim', '#ff7a1a', '#0b2a63'), kit('trim', '#0b2a63', '#ff7a1a')),
  club('carabobo', 'CAR', 'Valencia', 'VEN', 0.38, kit('trim', '#7a1230', '#ffffff'), kit('trim', '#ffffff', '#7a1230')),
  club('tachira', 'TAC', 'San Cristóbal', 'VEN', 0.42, kit('stripes', '#f7c600', '#111111'), kit('trim', '#111111', '#f7c600')),
  club('puertocabello', 'APC', 'Puerto Cabello', 'VEN', 0.4, kit('trim', '#d0021b', '#f7c600'), kit('trim', '#f7c600', '#d0021b')),
  club('monagas', 'MON', 'Maturín', 'VEN', 0.4, kit('trim', '#0b3d91', '#ffffff'), kit('trim', '#ffffff', '#0b3d91')),
  club('caracas', 'CCS', 'Caracas', 'VEN', 0.45, kit('trim', '#d0021b', '#ffffff'), kit('trim', '#ffffff', '#d0021b')),
  club('metropolitanos', 'MET', 'Caracas', 'VEN', 0.38, kit('trim', '#6a2c91', '#ffffff'), kit('trim', '#ffffff', '#6a2c91')),
];

export const ARG_LIB = ['lanus', 'platense', 'estudiantes', 'indrivadavia', 'central', 'boca', 'argentinos'];
export const ARG_SUD = ['river', 'racing', 'riestra', 'sanlorenzo', 'tigre', 'barracas'];

export const LIB_GROUPS = [
  'flamengo', 'corinthians', 'palmeiras', 'cruzeiro', 'mirassol', 'fluminense',
  'alwaysready', 'bolivar', 'coquimbo', 'ucatolica', 'santafe', 'junior', 'idv', 'ldu',
  'cerro', 'libertad', 'universitario', 'cusco', 'nacionaluy', 'penarol', 'ucv', 'laguaira',
];

export const LIB_PRELIM = [
  'botafogo', 'bahia', 'nacionalpotosi', 'thestrongest', 'ohiggins', 'huachipato', 'tolima', 'medellin',
  'barcelonaec', 'ucatolicaec', 'guarani', 'dosdemayo', 'cristal', 'alianza', 'liverpooluy', 'juventudlp',
  'carabobo', 'tachira',
];

export const SUD_GROUPS = ['saopaulo', 'gremio', 'bragantino', 'atleticomg', 'santos', 'vasco'];

export const SUD_TRANSFERS = ['juventudlp', 'ohiggins', 'botafogo', 'carabobo'];

export const COUNTRIES = ['ARG', 'BRA', 'BOL', 'CHI', 'COL', 'ECU', 'PAR', 'PER', 'URU', 'VEN'];
// The flag of each country (src/cup/nations.js; Bolivia and Venezuela only have the flag).
export const COUNTRY_FLAG = {
  ARG: 'argentina', BRA: 'brasil', BOL: 'bolivia', CHI: 'chile', COL: 'colombia', ECU: 'ecuador',
  PAR: 'paraguay', PER: 'peru', URU: 'uruguay', VEN: 'venezuela',
};

export function cupClubs(kind) {
  return kind === 'lib'
    ? [...ARG_LIB, ...LIB_GROUPS, ...LIB_PRELIM]
    : [...ARG_SUD, ...SUD_GROUPS, ...SUD_TRANSFERS, ...SUD_FIRST];
}

export const SUD_FIRST = [
  'bulobulo', 'blooming', 'petrolero', 'guabira', 'udechile', 'audax', 'palestino', 'cobresal',
  'nacionalco', 'america', 'bucaramanga', 'millonarios', 'orense', 'libertadec', 'macara', 'cuenca',
  'trinidense', 'nacionalpy', 'recoleta', 'olimpia', 'alianzaatl', 'melgar', 'garcilaso', 'cienciano',
  'defensor', 'bostonriver', 'racinguy', 'mctorque', 'puertocabello', 'monagas', 'caracas', 'metropolitanos',
];

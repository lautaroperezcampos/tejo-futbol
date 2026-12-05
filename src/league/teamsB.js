// The 36 clubs of the B Nacional, like the Primera ones (src/league/teams.js): a three-letter
// code, the city and the kit colours, no real names. strength is lower than in Primera.

const kit = (pattern, a, b) => ({ pattern, colors: [a, b] });

export const B_TEAMS = [
  { id: 'acassuso', short: 'ACA', city: 'San Isidro', strength: 0.3, home: kit('trim', '#6cc4ee', '#0b2a63'), away: kit('trim', '#0b2a63', '#6cc4ee') },
  { id: 'agropecuario', short: 'AGR', city: 'Carlos Casares', strength: 0.3, home: kit('trim', '#ffffff', '#0a7a3b'), away: kit('trim', '#0a7a3b', '#ffffff') },
  { id: 'allboys', short: 'ALL', city: 'Buenos Aires', strength: 0.3, home: kit('band', '#ffffff', '#111111'), away: kit('band', '#111111', '#ffffff') },
  { id: 'almagro', short: 'ALM', city: 'José Ingenieros', strength: 0.27, home: kit('stripes', '#0b2a63', '#ffffff'), away: kit('trim', '#ffffff', '#0b2a63') },
  { id: 'almirantebrown', short: 'ALB', city: 'Isidro Casanova', strength: 0.28, home: kit('stripes', '#f7c600', '#111111'), away: kit('trim', '#111111', '#f7c600') },
  { id: 'atlanta', short: 'ATL', city: 'Buenos Aires', strength: 0.3, home: kit('band', '#0b3d91', '#f7c600'), away: kit('band', '#f7c600', '#0b3d91') },
  { id: 'centralnorte', short: 'CNO', city: 'Salta', strength: 0.24, home: kit('stripes', '#111111', '#ffffff'), away: kit('trim', '#ffffff', '#111111') },
  { id: 'rafaela', short: 'RAF', city: 'Rafaela', strength: 0.29, home: kit('stripes', '#6cc4ee', '#ffffff'), away: kit('trim', '#1b2a5c', '#6cc4ee') },
  { id: 'chacoforever', short: 'CFE', city: 'Resistencia', strength: 0.24, home: kit('stripes', '#ffffff', '#111111'), away: kit('trim', '#111111', '#ffffff') },
  { id: 'chacarita', short: 'CHA', city: 'San Martín', strength: 0.29, home: kit('stripes', '#d0021b', '#111111'), away: kit('trim', '#ffffff', '#d0021b') },
  { id: 'ciudadbolivar', short: 'CBO', city: 'Bolívar', strength: 0.27, home: kit('trim', '#6cc4ee', '#ffffff'), away: kit('trim', '#ffffff', '#6cc4ee') },
  { id: 'colegiales', short: 'COL', city: 'Munro', strength: 0.22, home: kit('stripes', '#0b2a7a', '#d0021b'), away: kit('trim', '#ffffff', '#0b2a7a') },
  { id: 'colon', short: 'CLN', city: 'Santa Fe', strength: 0.34, home: kit('halves', '#d0021b', '#111111'), away: kit('trim', '#ffffff', '#d0021b') },
  { id: 'maipu', short: 'MAI', city: 'Maipú', strength: 0.27, home: kit('stripes', '#d0021b', '#ffffff'), away: kit('trim', '#111111', '#d0021b') },
  { id: 'defensores', short: 'DEB', city: 'Buenos Aires', strength: 0.27, home: kit('stripes', '#d0021b', '#111111'), away: kit('trim', '#ffffff', '#111111') },
  { id: 'midland', short: 'MID', city: 'Libertad', strength: 0.22, home: kit('stripes', '#0b2a7a', '#6cc4ee'), away: kit('trim', '#ffffff', '#0b2a7a') },
  { id: 'madryn', short: 'MAD', city: 'Puerto Madryn', strength: 0.27, home: kit('stripes', '#111111', '#f7c600'), away: kit('trim', '#f7c600', '#111111') },
  { id: 'gimnasiajujuy', short: 'GEJ', city: 'San Salvador de Jujuy', strength: 0.28, home: kit('band', '#ffffff', '#0a2a6b'), away: kit('band', '#0a2a6b', '#ffffff') },
  { id: 'moron', short: 'MOR', city: 'Morón', strength: 0.28, home: kit('trim', '#ffffff', '#d0021b'), away: kit('trim', '#d0021b', '#ffffff') },
  { id: 'gimnasiatiro', short: 'GYT', city: 'Salta', strength: 0.26, home: kit('band', '#ffffff', '#6cc4ee'), away: kit('band', '#6cc4ee', '#ffffff') },
  { id: 'estudiantescaseros', short: 'ESC', city: 'Caseros', strength: 0.26, home: kit('trim', '#ffffff', '#111111'), away: kit('trim', '#111111', '#ffffff') },
  { id: 'guemes', short: 'GUE', city: 'Santiago del Estero', strength: 0.25, home: kit('trim', '#0b2a7a', '#d0021b'), away: kit('trim', '#ffffff', '#0b2a7a') },
  { id: 'ferro', short: 'FER', city: 'Buenos Aires', strength: 0.3, home: kit('trim', '#0a7a3b', '#ffffff'), away: kit('trim', '#ffffff', '#0a7a3b') },
  { id: 'nuevachicago', short: 'NCH', city: 'Buenos Aires', strength: 0.28, home: kit('stripes', '#0a7a3b', '#111111'), away: kit('trim', '#ffffff', '#0a7a3b') },
  { id: 'godoycruz', short: 'GOD', city: 'Mendoza', strength: 0.34, home: kit('stripes', '#0b2a7a', '#ffffff'), away: kit('trim', '#ffffff', '#0b2a7a') },
  { id: 'patronato', short: 'PAT', city: 'Paraná', strength: 0.28, home: kit('stripes', '#d0021b', '#111111'), away: kit('trim', '#ffffff', '#d0021b') },
  { id: 'losandes', short: 'AND', city: 'Lomas de Zamora', strength: 0.26, home: kit('stripes', '#d0021b', '#ffffff'), away: kit('trim', '#ffffff', '#d0021b') },
  { id: 'quilmes', short: 'QUI', city: 'Quilmes', strength: 0.3, home: kit('trim', '#ffffff', '#0b2a63'), away: kit('trim', '#0b2a63', '#ffffff') },
  { id: 'mitre', short: 'MIT', city: 'Santiago del Estero', strength: 0.27, home: kit('stripes', '#f7c600', '#111111'), away: kit('trim', '#111111', '#f7c600') },
  { id: 'sanmartinsj', short: 'SMJ', city: 'San Juan', strength: 0.3, home: kit('stripes', '#0a7a3b', '#111111'), away: kit('trim', '#ffffff', '#0a7a3b') },
  { id: 'racingcordoba', short: 'RCO', city: 'Córdoba', strength: 0.24, home: kit('stripes', '#6cc4ee', '#ffffff'), away: kit('trim', '#1b2a5c', '#6cc4ee') },
  { id: 'sanmartintuc', short: 'SMT', city: 'Tucumán', strength: 0.32, home: kit('stripes', '#d0021b', '#ffffff'), away: kit('trim', '#1d1d1d', '#d0021b') },
  { id: 'sanmiguel', short: 'SMI', city: 'San Miguel', strength: 0.25, home: kit('trim', '#0a7a3b', '#f7c600'), away: kit('trim', '#f7c600', '#0a7a3b') },
  { id: 'temperley', short: 'TEM', city: 'Temperley', strength: 0.28, home: kit('trim', '#6cc4ee', '#ffffff'), away: kit('trim', '#ffffff', '#6cc4ee') },
  { id: 'santelmo', short: 'STE', city: 'Dock Sud', strength: 0.24, home: kit('band', '#6cc4ee', '#ffffff'), away: kit('band', '#ffffff', '#6cc4ee') },
  { id: 'tristansuarez', short: 'TSU', city: 'Tristán Suárez', strength: 0.26, home: kit('trim', '#0b2a63', '#f7c600'), away: kit('trim', '#f7c600', '#0b2a63') },
];

// Classics of the B, played in the interzonal matchday (each pair in opposite zones). The
// rest get a random zone and a random interzonal rival, like in Primera.
export const B_CLASSICS = [
  ['chacarita', 'atlanta'], ['losandes', 'temperley'], ['mitre', 'guemes'], ['centralnorte', 'gimnasiatiro'],
];

// League mode, in two formats (league.format):
//   'primera' (the default): two zones of 15 and then knockout playoffs. Everyone plays
//     their zone once (14 matches) plus two interzonal matches: the classic, all on the same
//     matchday, and a random one against the team that rests in the other zone that round.
//     That makes 16 matchdays with every team playing. The top 8 of each zone go to the
//     round of 16.
//   'b' (B Nacional): two zones of 18, home and away (34 matchdays) plus the interzonal
//     matchday of classics, 35 in all. The zone winners play a final for the first
//     promotion; 2nd to 8th of each zone play the "reducido" (single matches), which the
//     final's loser joins in the quarter-finals, for the second one. The last 2 of each
//     zone go down.
//   'world' (another country's league, league.country: src/league/worldTeams.js): a single
//     table, everyone against everyone once; the first is the champion.
// A league is saved under league.storage (each league keeps its own).
import { TEAMS, TEAM_BY_ID, CLASSICS } from './teams.js';
import { B_TEAMS, B_CLASSICS } from './teamsB.js';
import { WORLD_LEAGUE_BY_ID } from './worldTeams.js';
import { BOT_LEVELS, BALL, LEAGUE, LEAGUE_B } from '../config.js';

export const LEAGUE_KEYS = {
  primera: 'tejo-futbol-liga-v2',
  b: 'tejo-futbol-liga-b-v1',
  career: 'tejo-futbol-carrera-liga-v1', // the career mode's season (src/career/career.js)
};
// Where another country's league is saved.
export function worldLeagueKey(country) {
  return `tejo-futbol-liga-${country}-v1`;
}

// Which picker starts the league saved under a storage key (after abandoning it, or if
// there's none): { purpose, country } for TeamSelectScene.
export function purposeFor(storage) {
  if (storage === LEAGUE_KEYS.b) return { purpose: 'leagueB' };
  const country = Object.keys(WORLD_LEAGUE_BY_ID).find((id) => worldLeagueKey(id) === storage);
  return country ? { purpose: 'leagueWorld', country } : { purpose: 'league' };
}

// Where simulateSeason keeps its league while it plays it (removed right after).
const SIM_KEY = 'tejo-futbol-carrera-simulada';
const STORAGE_KEY = LEAGUE_KEYS.primera;
export const MATCH_SECONDS = 90;

// ---------- creation and saving ----------

// difficulty: 'veryEasy' | 'easy' | 'medium' | 'hard' (see botConfigFor). hazards: ice & soap on/off.
// format: 'primera' | 'b' | 'world' (with country). teams: the clubs taking part (ids), by
// default all of that division. storage: where it's saved.
export function newLeague(userId, difficulty = 'medium', hazards = false, { format = 'primera', teams = null, storage = null, country = null } = {}) {
  if (format === 'world') {
    const ids = teams ?? WORLD_LEAGUE_BY_ID[country].teams;
    return {
      format, country, storage: storage ?? worldLeagueKey(country),
      userId, difficulty, hazards, zones: { A: [...ids], B: [] }, round: 0, schedule: singleRoundRobin(ids),
      results: [], prevPositions: null,
      stage: 'zones', rounds: [], bracketSeen: true, eliminated: false, champion: null,
      promoted: [], relegated: [], userDone: false,
    };
  }
  const b = format === 'b';
  const ids = teams ?? (b ? B_TEAMS : TEAMS).map((t) => t.id);
  const { zones, pairs } = drawZones(ids, b ? B_CLASSICS : CLASSICS);
  return {
    format, storage: storage ?? (b ? LEAGUE_KEYS.b : STORAGE_KEY),
    userId, difficulty, hazards, zones, round: 0, schedule: b ? buildScheduleB(pairs) : buildSchedule(pairs),
    results: [], prevPositions: null,
    stage: 'zones', rounds: [], bracketSeen: false, eliminated: false, champion: null,
    promoted: [], relegated: [], userDone: false,
  };
}

// Whether two clubs are classic rivals (Primera's or the B's classics).
export function isClassicMatch(a, b) {
  return [...CLASSICS, ...B_CLASSICS].some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

export function isB(league) {
  return league.format === 'b';
}

// Another country's league: one table, no playoffs.
export function isWorld(league) {
  return league.format === 'world';
}

// The user's results in trailerLeague, repeated: a good campaign, not a perfect one.
const TRAILER_RESULTS = [[2, 1], [1, 0], [1, 1], [3, 1], [0, 1], [2, 0], [2, 2], [2, 1]];

// A league with all 16 matchdays played and the user through to the round of 16, to
// record the playoffs without playing the zones (see the ?trailer link in src/main.js).
export function trailerLeague(userId, difficulty = 'medium') {
  let league;
  do {
    league = newLeague(userId, difficulty, true);
    for (let i = 0; league.stage === 'zones'; i++) {
      const [userGoals, rivalGoals] = TRAILER_RESULTS[i % TRAILER_RESULTS.length];
      recordUserMatch(league, userGoals, rivalGoals);
    }
  } while (league.eliminated);
  return league;
}

export function loadLeague(key = STORAGE_KEY) {
  try {
    const raw = localStorage.getItem(key);
    const league = raw ? JSON.parse(raw) : null;
    if (!league || !league.zones || !TEAM_BY_ID[league.userId]) return null;
    // Leagues saved by earlier versions lack the newer fields: they get the defaults.
    return {
      format: 'primera', storage: key, promoted: [], relegated: [], userDone: false, bracketSeen: true, ...league,
    };
  } catch {
    return null;
  }
}

export function saveLeague(league) {
  try {
    localStorage.setItem(league.storage ?? STORAGE_KEY, JSON.stringify(league));
  } catch {
    // Private mode or storage full: the league still works until the tab is closed.
  }
}

export function clearLeague(key = STORAGE_KEY) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to clear.
  }
}

// Classics are split between the zones, each side picked at random; the teams without a
// classic are shared out at random and paired up among themselves for that matchday.
// (Only the classics with both clubs in this league count.)
function drawZones(ids, classics) {
  const present = new Set(ids);
  const pairsOfClassics = classics.filter(([a, b]) => present.has(a) && present.has(b));
  const inClassic = new Set(pairsOfClassics.flat());
  const free = shuffle(ids.filter((id) => !inClassic.has(id)));
  const freePairs = [];
  for (let i = 0; i < free.length; i += 2) freePairs.push([free[i], free[i + 1]]);
  const pairs = shuffle([...pairsOfClassics.map((p) => [...p]), ...freePairs]).map(([a, b]) => (Math.random() < 0.5 ? [a, b] : [b, a]));
  return { zones: { A: pairs.map((p) => p[0]), B: pairs.map((p) => p[1]) }, pairs };
}

// The 16 matchdays. Each zone rests one team per round, and the two teams resting play
// each other: the random interzonal. Zone B's rounds are reordered to make those pairs.
function buildSchedule(pairs) {
  const a = roundRobin(pairs.map((p) => p[0]));
  const b = roundRobin(pairs.map((p) => p[1]));
  const rivalOf = randomRivals(pairs);
  const rounds = a.map(({ matches, rest }) => {
    const other = b.find((r) => r.rest === rivalOf[rest]);
    const interzonal = Math.random() < 0.5 ? [rest, other.rest] : [other.rest, rest];
    return [...matches, ...other.matches, interzonal];
  });
  shuffle(rounds);
  const classics = pairs.map(([x, y]) => (Math.random() < 0.5 ? [x, y] : [y, x]));
  rounds.splice(LEAGUE.classicRound - 1, 0, classics);
  return rounds;
}

// B Nacional: each zone plays home and away (the second half mirrors the first with the
// homes swapped), and both zones play on the same matchdays. The classics (one pair per
// club, across the zones) go on matchday LEAGUE_B.classicRound.
function buildScheduleB(pairs) {
  const a = doubleRoundRobin(pairs.map((p) => p[0]));
  const b = doubleRoundRobin(pairs.map((p) => p[1]));
  const rounds = a.map((matches, r) => [...matches, ...b[r]]);
  const classics = pairs.map(([x, y]) => (Math.random() < 0.5 ? [x, y] : [y, x]));
  rounds.splice(LEAGUE_B.classicRound - 1, 0, classics);
  return rounds;
}

// Everyone against everyone once (an even number of teams), the matchdays shuffled.
function singleRoundRobin(ids) {
  const rounds = doubleRoundRobin(ids);
  return shuffle(rounds.slice(0, rounds.length / 2));
}

// Circle method for an even number of teams, twice: the return leg swaps the homes.
function doubleRoundRobin(ids) {
  const list = shuffle([...ids]);
  const n = list.length;
  const first = [];
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    for (let i = 0; i < n / 2; i++) {
      const pair = [list[i], list[n - 1 - i]];
      matches.push(r % 2 ? pair.reverse() : pair);
    }
    first.push(matches);
    list.splice(1, 0, list.pop());
  }
  return [...first, ...first.map((matches) => matches.map(([h, a]) => [a, h]))];
}

// Gives every team of zone A a rival from zone B that isn't its classic rival.
function randomRivals(pairs) {
  const rivals = pairs.map((p) => p[1]);
  do shuffle(rivals); while (pairs.some((p, i) => p[1] === rivals[i]));
  return Object.fromEntries(pairs.map((p, i) => [p[0], rivals[i]]));
}

// Circle method for an odd number of teams: everyone plays everyone once and rests one
// round (paired with the `null` ghost). Each match is hosted by whichever team has played
// fewer home games so far.
function roundRobin(ids) {
  const list = [...ids, null];
  const n = list.length;
  const rounds = [];
  const homeGames = Object.fromEntries(ids.map((id) => [id, 0]));
  for (let r = 0; r < n - 1; r++) {
    const matches = [];
    let rest = null;
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a === null || b === null) {
        rest = a ?? b;
        continue;
      }
      const aHosts = homeGames[a] < homeGames[b] || (homeGames[a] === homeGames[b] && Math.random() < 0.5);
      const [home, away] = aHosts ? [a, b] : [b, a];
      homeGames[home]++;
      matches.push([home, away]);
    }
    rounds.push({ matches, rest });
    list.splice(1, 0, list.pop()); // rotate everyone except the first team
  }
  return rounds;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------- rounds ----------

export function totalRounds(league) {
  return league.schedule.length;
}

export function isFinished(league) {
  return league.stage === 'done';
}

export function currentPlayoffRound(league) {
  return league.rounds[league.rounds.length - 1];
}

// Whether the matchday about to be played is the classics one.
export function isClassicRound(league) {
  if (isWorld(league)) return false;
  return league.stage === 'zones' && league.round === (isB(league) ? LEAGUE_B : LEAGUE).classicRound - 1;
}

export function userZone(league) {
  return league.zones.A.includes(league.userId) ? 'A' : 'B';
}

// The user's next match: { home, away, userIsHome, knockout }, or null if they're out
// (or, in the B, already promoted as champions).
export function nextUserMatch(league) {
  if (league.stage === 'done' || league.eliminated || league.userDone) return null;
  if (league.stage === 'zones') {
    const [home, away] = league.schedule[league.round].find(([h, a]) => h === league.userId || a === league.userId);
    return { home, away, userIsHome: home === league.userId, knockout: false };
  }
  const m = currentPlayoffRound(league).find((x) => x.a === league.userId || x.b === league.userId);
  return m ? { home: m.a, away: m.b, userIsHome: m.a === league.userId, knockout: true } : null;
}

// Stores the user's score, simulates the rest of the round and moves to the next one.
export function recordUserMatch(league, userGoals, rivalGoals) {
  if (league.stage === 'playoffs') {
    const m = nextUserMatch(league);
    if (m) playRound(league, { a: m.home, ag: m.userIsHome ? userGoals : rivalGoals, bg: m.userIsHome ? rivalGoals : userGoals });
    saveLeague(league);
    return;
  }
  const prev = positionsById(league);
  const round = league.schedule[league.round].map(([home, away]) => {
    if (home === league.userId) return { home, away, hg: userGoals, ag: rivalGoals, user: true };
    if (away === league.userId) return { home, away, hg: rivalGoals, ag: userGoals, user: true };
    return { home, away, ...simulateMatch(TEAM_BY_ID[home], TEAM_BY_ID[away]) };
  });
  league.results.push(round);
  league.prevPositions = prev;
  league.round++;
  if (league.round === league.schedule.length) {
    if (isWorld(league)) finishTable(league);
    else (isB(league) ? startPlayoffsB : startPlayoffs)(league);
  }
  saveLeague(league);
}

// "Simular": the user's match is played by the computer too. In a knockout a draw is
// settled like a golden goal, leaning toward the stronger team.
export function simulateUserMatch(league) {
  const m = nextUserMatch(league);
  if (!m) return;
  let { hg, ag } = simulateMatch(TEAM_BY_ID[m.home], TEAM_BY_ID[m.away]);
  if (m.knockout && hg === ag) {
    const ph = 0.5 + (TEAM_BY_ID[m.home].strength - TEAM_BY_ID[m.away].strength) * 0.6;
    if (Math.random() < ph) hg++;
    else ag++;
  }
  recordUserMatch(league, m.userIsHome ? hg : ag, m.userIsHome ? ag : hg);
}

// Name of a playoff round (index in league.rounds) for the screens: "OCTAVOS DE FINAL",
// or in the B "REDUCIDO · CUARTOS"...; the B's first round also has the final.
export function playoffRoundKey(league, index) {
  if (!isB(league)) return null;
  return ['leagueB.round1', 'leagueB.qf', 'leagueB.sf', 'leagueB.reducidoFinal'][index];
}

// The user is out (or already promoted): plays every remaining match.
export function simulateToEnd(league) {
  while (league.stage === 'playoffs') playRound(league, null);
  saveLeague(league);
}

function playRound(league, userResult) {
  (isB(league) ? playPlayoffRoundB : playPlayoffRound)(league, userResult);
}

// A single-table league ends with its last matchday: the leader is the champion.
function finishTable(league) {
  league.champion = standings(league, 'A')[0].id;
  league.stage = 'done';
}

const tie = (a, b, kind = null) => ({ a, b, ag: null, bg: null, winner: null, pens: false, kind });

// B Nacional: the final between the zone winners (first promotion) and the first round of
// the reducido, 2nd to 8th of a zone against 8th to 2nd of the other, on the same matchday.
// Every team keeps its zone position as a seed for the reducido's later rounds.
function startPlayoffsB(league) {
  const a = standings(league, 'A').map((r) => r.id);
  const b = standings(league, 'B').map((r) => r.id);
  const last = LEAGUE_B.reducidoTo - 1;
  league.seeds = {};
  [a, b].forEach((zone) => zone.forEach((id, i) => { league.seeds[id] = i; }));
  const first = [tie(a[0], b[0], 'final')];
  for (let i = 1; i <= Math.ceil(last / 2); i++) {
    first.push(tie(a[i], b[last + 1 - i], 'reducido'));
    if (i !== last + 1 - i) first.push(tie(b[i], a[last + 1 - i], 'reducido'));
  }
  league.rounds = [first];
  league.relegated = [...a.slice(-LEAGUE_B.relegated), ...b.slice(-LEAGUE_B.relegated)];
  league.stage = 'playoffs';
  if (!first.some((m) => m.a === league.userId || m.b === league.userId)) league.eliminated = true;
}

function playPlayoffRoundB(league, userResult) {
  const round = currentPlayoffRound(league);
  for (const m of round) playTie(league, m, userResult);
  const final = round.find((m) => m.kind === 'final');
  const userIn = round.some((m) => m.a === league.userId || m.b === league.userId);
  const userWon = round.some((m) => m.winner === league.userId);

  if (final) {
    // First promotion; the final's loser gets a second chance in the reducido.
    league.champion = final.winner;
    league.promoted = [final.winner];
    if (final.winner === league.userId) league.userDone = true;
    const loser = final.winner === final.a ? final.b : final.a;
    league.seeds[loser] = -1;
    const teams = [loser, ...round.filter((m) => m.kind === 'reducido').map((m) => m.winner)]
      .sort((x, y) => league.seeds[x] - league.seeds[y]);
    // Best against worst, with 1st and 2nd seeds on opposite halves.
    const s = teams;
    league.rounds.push([tie(s[0], s[7]), tie(s[3], s[4]), tie(s[1], s[6]), tie(s[2], s[5])].map((m) => ({ ...m, kind: 'reducido' })));
    if (userIn && !userWon && final.a !== league.userId && final.b !== league.userId) league.eliminated = true;
    return;
  }
  if (userIn && !userWon) league.eliminated = true;
  if (round.length === 1) {
    league.promoted.push(round[0].winner);
    league.stage = 'done';
    return;
  }
  const next = [];
  for (let i = 0; i < round.length; i += 2) next.push({ ...tie(round[i].winner, round[i + 1].winner), kind: 'reducido' });
  league.rounds.push(next);
}

// Plays one tie: the user's result (golden goal decides a draw, so only an abandoned
// match ends level, which counts as a loss) or a simulated one, with penalties if level.
function playTie(league, m, userResult) {
  if (userResult && m.a === userResult.a) {
    Object.assign(m, { ag: userResult.ag, bg: userResult.bg, user: true });
    m.winner = m.ag > m.bg ? m.a : m.bg > m.ag ? m.b : (m.a === league.userId ? m.b : m.a);
    return;
  }
  const { hg, ag } = simulateMatch(TEAM_BY_ID[m.a], TEAM_BY_ID[m.b]);
  m.ag = hg;
  m.bg = ag;
  if (hg !== ag) m.winner = hg > ag ? m.a : m.b;
  else {
    // Penalties: a coin flip leaning toward the stronger team.
    const pa = 0.5 + (TEAM_BY_ID[m.a].strength - TEAM_BY_ID[m.b].strength) * 0.6;
    m.winner = Math.random() < pa ? m.a : m.b;
    m.pens = true;
  }
}

// Round of 16: first of a zone against the eighth of the other and so on, with the two
// zone winners on opposite sides of the bracket so they can only meet in the final.
// Each pair of neighbouring matches feeds the same next-round match.
function startPlayoffs(league) {
  const a = standings(league, 'A').map((r) => r.id);
  const b = standings(league, 'B').map((r) => r.id);
  const m = (x, y) => ({ a: x, b: y, ag: null, bg: null, winner: null, pens: false });
  league.rounds = [[
    m(a[0], b[7]), m(b[3], a[4]), m(a[2], b[5]), m(b[1], a[6]),
    m(b[0], a[7]), m(a[3], b[4]), m(b[2], a[5]), m(a[1], b[6]),
  ]];
  league.stage = 'playoffs';
  const qualified = [...a.slice(0, LEAGUE.qualifiers), ...b.slice(0, LEAGUE.qualifiers)];
  if (!qualified.includes(league.userId)) league.eliminated = true;
}

function playPlayoffRound(league, userResult) {
  const round = currentPlayoffRound(league);
  for (const m of round) playTie(league, m, userResult);
  const userIn = round.some((m) => m.a === league.userId || m.b === league.userId);
  if (userIn && !round.some((m) => m.winner === league.userId)) league.eliminated = true;

  if (round.length === 1) {
    league.champion = round[0].winner;
    league.stage = 'done';
    return;
  }
  const next = [];
  for (let i = 0; i < round.length; i += 2) {
    next.push({ a: round[i].winner, b: round[i + 1].winner, ag: null, bg: null, winner: null, pens: false });
  }
  league.rounds.push(next);
}

// Goals follow a Poisson distribution whose average depends on the strength gap,
// with a small home advantage. Draws happen naturally.
export function simulateMatch(home, away) {
  const diff = home.strength - away.strength;
  const hg = poisson(clamp(1.6 + 2.4 * diff + 0.2, 0.25, 4));
  const ag = poisson(clamp(1.6 - 2.4 * diff, 0.25, 4));
  return { hg, ag };
}

function poisson(lambda) {
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = Math.random();
  while (p > limit) {
    k++;
    p *= Math.random();
  }
  return k;
}

// A whole season played by the computer (the career mode's other division): every match,
// playoffs included. Returns the finished league.
export function simulateSeason(format, teams) {
  const league = newLeague(teams[0], 'medium', false, { format, teams, storage: SIM_KEY });
  while (!isFinished(league)) {
    if (nextUserMatch(league)) simulateUserMatch(league);
    else simulateToEnd(league);
  }
  clearLeague(SIM_KEY);
  return league;
}

// ---------- standings ----------

// Both zones in one table (the career's cup places and relegation from the Primera).
export function combinedStandings(league) {
  const rows = tableRows(league);
  const list = [...league.zones.A, ...league.zones.B].map((id) => rows[id]);
  sortRows(list);
  return list;
}

// The table of a zone ('A' or 'B'). Interzonal matches count too.
export function standings(league, zone) {
  const rows = tableRows(league);
  const list = league.zones[zone].map((id) => rows[id]);
  sortRows(list);
  return list;
}

// Points, then goal difference, then goals scored, then code.
function sortRows(list) {
  list.sort((x, y) => y.pts - x.pts || y.dg - x.dg || y.gf - x.gf
    || TEAM_BY_ID[x.id].short.localeCompare(TEAM_BY_ID[y.id].short));
  list.forEach((r, i) => { r.pos = i + 1; });
}

function tableRows(league) {
  const rows = Object.fromEntries([...league.zones.A, ...league.zones.B].map((id) => [id, {
    id, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, dg: 0, pts: 0,
  }]));

  for (const round of league.results) {
    for (const { home, away, hg, ag } of round) {
      const h = rows[home];
      const a = rows[away];
      h.pj++; a.pj++;
      h.gf += hg; h.gc += ag;
      a.gf += ag; a.gc += hg;
      if (hg > ag) { h.pg++; a.pp++; h.pts += 3; }
      else if (hg < ag) { a.pg++; h.pp++; a.pts += 3; }
      else { h.pe++; a.pe++; h.pts++; a.pts++; }
    }
  }

  for (const r of Object.values(rows)) r.dg = r.gf - r.gc;
  return rows;
}

function positionsById(league) {
  return Object.fromEntries(['A', 'B'].flatMap((zone) => standings(league, zone)).map((r) => [r.id, r.pos]));
}

// ---------- bots ----------

// How the league difficulty shifts every rival: on easy even the big teams play like a
// medium bot, on hard even the small ones do. Strong teams are always tougher than weak ones.
const DIFFICULTY_SHIFT = { veryEasy: -0.5, easy: -0.35, medium: 0, hard: 0.35 };

// Weakest bot of each league: the level itself, except on hard, where small teams play
// like a medium bot (so the big ones are a real step up).
const LEAGUE_FLOOR = { veryEasy: 'veryEasy', easy: 'easy', medium: 'medium', hard: 'medium' };

// Turns a team's strength (and the league difficulty) into bot settings, blending the
// weakest and hard levels.
export function botConfigFor(strength, difficulty = 'medium') {
  const t = clamp((strength - 0.35) / 0.6 + (DIFFICULTY_SHIFT[difficulty] ?? 0), 0, 1);
  const { hard } = BOT_LEVELS;
  const low = BOT_LEVELS[LEAGUE_FLOOR[difficulty] ?? 'medium'];
  return {
    speed: lerp(low.speed, hard.speed, t),
    reaction: lerp(low.reaction, hard.reaction, t),
    kickChance: lerp(low.kickChance, hard.kickChance, t),
    error: lerp(low.error, hard.error, t),
    predict: t > 0.6 ? hard.predict : low.predict,
    dash: t > 0.5 ? hard.dash : 'none',
    // Soft kicks and body only at the weak end of a league.
    kickPower: lerp(low.kickPower ?? 1, 1, t),
    bodyDamp: lerp(low.bodyDamp ?? BALL.bodyDamp, BALL.bodyDamp, t),
    aggression: lerp(low.aggression ?? 1, 1, t),
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

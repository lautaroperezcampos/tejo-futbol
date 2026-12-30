// The European cups and the custom cup. One engine with four formats:
//   'swiss'    the European cups: 36 clubs in one table, 8 matchdays against 8 different
//              rivals; the top 8 go to the round of 16, 9th-24th play a playoff round
//              (9th vs 24th, 10th vs 23rd...) whose winners meet them (EURO_CUP in config).
//   'groups'   groups of 4 (once or home and away), the top two to a knockout bracket.
//   'knockout' single ties from the first round.
//   'league'   everyone against everyone (once or home and away); the leader is champion.
// Knockout ties are single matches: golden goal for the user, penalties for simulated draws.
// kind: 'ucl' (Copa de Campeones), 'uel' (Copa Europa) or 'custom'; each one is saved in
// its own key (TOURNAMENT_KEYS). teamType: 'clubs' (TEAM_BY_ID) or 'nations' (NATION_BY_ID).
// The fields match the nations cup's (groups, groupResults, rounds...) so CupScene can show
// it (TournamentScene).
import { TEAM_BY_ID } from '../league/teams.js';
import { NATION_BY_ID } from './nations.js';
import {
  simulateMatch, loadLeague, worldLeagueKey, mainStandings, isFinished as leagueFinished,
} from '../league/league.js';
import { WORLD_LEAGUES, EURO_REST_BY_COUNTRY } from '../league/worldTeams.js';
import { WORLD_RULES, EURO_CUP } from '../config.js';
import { t } from '../i18n.js';
import { roundName } from './cup.js';
import { hostBest, isNeutral } from './hosts.js';

export const TOURNAMENT_KEYS = {
  ucl: 'tejo-futbol-copa-campeones-v1',
  uel: 'tejo-futbol-copa-europa-v1',
  custom: 'tejo-futbol-copa-propia-v1',
};
export const EURO_KINDS = ['ucl', 'uel'];
const GROUP_NAMES = 'ABCDEFGH';

export const teamOf = (cup, id) => (cup.teamType === 'nations' ? NATION_BY_ID[id] : TEAM_BY_ID[id]);
const strength = (cup, id) => teamOf(cup, id).strength;
const tie = (a, b) => ({ a, b, ag: null, bg: null, winner: null, pens: false });

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Everyone against everyone (circle method): one matchday per list of [home, away]. With
// an odd number one team rests each matchday. Swapping the sides every matchday keeps home and
// away games even. legs 2 adds the return matches.
function roundRobin(ids, legs = 1) {
  const list = [...ids];
  if (list.length % 2) list.push(null);
  const n = list.length;
  const days = [];
  for (let r = 0; r < n - 1; r++) {
    const day = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a && b) day.push(r % 2 ? [b, a] : [a, b]);
    }
    days.push(day);
    list.splice(1, 0, list.pop());
  }
  return legs === 2 ? [...days, ...days.map((day) => day.map(([a, b]) => [b, a]))] : days;
}

// ---------- who plays the European cups ----------

// A country's clubs, best first: the final table of its saved league if it's over (so a
// league you play decides who goes), otherwise by strength. order: given by the caller
// (the career's league).
function countryOrder(leagueId, order = null) {
  if (order) return order;
  const league = WORLD_LEAGUES.find((l) => l.id === leagueId);
  const saved = loadLeague(worldLeagueKey(leagueId));
  if (saved && leagueFinished(saved)) return mainStandings(saved).map((r) => r.id);
  return [...league.teams].sort((x, y) => TEAM_BY_ID[y].strength - TEAM_BY_ID[x].strength);
}

// The 36 clubs of a European cup: the leagues' places (WORLD_RULES spots; the Copa Europa
// takes the ones after the Copa de Campeones') and the strongest of the other countries.
// orders: { leagueId: [club ids, best first] } to use instead of the saved leagues.
export function euroCupClubs(kind, orders = {}) {
  const ids = [];
  for (const [leagueId, rules] of Object.entries(WORLD_RULES)) {
    if (!rules.spots?.ucl) continue;
    const order = countryOrder(leagueId, orders[leagueId]);
    const from = kind === 'ucl' ? 0 : rules.spots.ucl;
    ids.push(...order.slice(from, from + rules.spots[kind]));
  }
  for (const [code, n] of Object.entries(EURO_CUP.rest[kind])) {
    const from = kind === 'ucl' ? 0 : EURO_CUP.rest.ucl[code];
    ids.push(...EURO_REST_BY_COUNTRY[code].slice(from, from + n));
  }
  return ids;
}

// ---------- new cup ----------

// opts: { kind, teamType, format, legs, teams (ids, the user's among them), userId,
// difficulty, hazards, storage (the career keeps its own) }. The European cups only need
// kind and userId.
export function newTournament({
  kind, userId, difficulty = 'medium', hazards = false, teamType = 'clubs', format = 'swiss', legs = 1, teams = null,
  storage = null,
}) {
  const ids = teams ?? euroCupClubs(kind);
  const cup = {
    kind, storage: storage ?? TOURNAMENT_KEYS[kind], teamType, format, legs, userId, difficulty, hazards,
    teams: [...ids], stage: 'league', groups: [], schedule: [], groupRound: 0, groupResults: [],
    rounds: [], prelim: [], champion: null, eliminated: false,
  };
  if (format === 'swiss') cup.schedule = swissSchedule(cup, ids);
  else if (format === 'league') cup.schedule = roundRobin(shuffle([...ids]), legs);
  else if (format === 'groups') drawGroups(cup, ids);
  else {
    cup.stage = 'knockout';
    const order = shuffle([...ids]);
    cup.rounds = [[]];
    for (let i = 0; i < order.length; i += 2) cup.rounds[0].push(tie(order[i], order[i + 1]));
  }
  return cup;
}

// 8 matchdays of the European cups: the first rounds of a shuffled round robin, the draw
// redone a few times to keep clubs of the same country apart.
function swissSchedule(cup, ids) {
  let best = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const days = roundRobin(shuffle([...ids])).slice(0, EURO_CUP.matchdays);
    let clashes = 0;
    for (const day of days) for (const [a, b] of day) if (TEAM_BY_ID[a].country === TEAM_BY_ID[b].country) clashes++;
    if (!best || clashes < best.clashes) best = { days, clashes };
    if (!clashes) break;
  }
  return best.days;
}

// Groups of 4 from four pots by strength; each group plays its own round robin.
function drawGroups(cup, ids) {
  const n = ids.length / 4;
  const sorted = [...ids].sort((x, y) => strength(cup, y) - strength(cup, x));
  cup.groups = GROUP_NAMES.slice(0, n).split('').map((name) => ({ name, teams: [] }));
  for (let p = 0; p < 4; p++) {
    const pot = shuffle(sorted.slice(p * n, p * n + n));
    cup.groups.forEach((g, i) => g.teams.push(pot[i]));
  }
  const perGroup = cup.groups.map((g) => roundRobin(g.teams, cup.legs));
  cup.schedule = perGroup[0].map((_, d) => perGroup.flatMap((days, i) => days[d].map(([a, b]) => [a, b, cup.groups[i].name])));
  cup.stage = 'groups';
}

// ---------- saving ----------

export function loadTournament(kind, storage = null) {
  try {
    const raw = localStorage.getItem(storage ?? TOURNAMENT_KEYS[kind]);
    const cup = raw ? JSON.parse(raw) : null;
    if (cup?.stage === 'knockout') hostBest(currentRound(cup), hostOrder(cup)); // rounds drawn by earlier versions
    return cup;
  } catch {
    return null;
  }
}

export function saveTournament(cup) {
  try {
    localStorage.setItem(cup.storage ?? TOURNAMENT_KEYS[cup.kind], JSON.stringify(cup));
  } catch {
    // Private mode or storage full.
  }
}

export function clearTournament(kind, storage = null) {
  try {
    localStorage.removeItem(storage ?? TOURNAMENT_KEYS[kind]);
  } catch {
    // Nothing to clear.
  }
}

// ---------- tables ----------

function tableOf(cup, ids, group = null) {
  const rows = Object.fromEntries(ids.map((id) => [id, {
    id, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, dg: 0, pts: 0,
  }]));
  for (const md of cup.groupResults) {
    for (const r of md) {
      if (group && r.group !== group) continue;
      const h = rows[r.home];
      const a = rows[r.away];
      if (!h || !a) continue;
      h.pj++; a.pj++;
      h.gf += r.hg; h.gc += r.ag; a.gf += r.ag; a.gc += r.hg;
      if (r.hg > r.ag) { h.pg++; a.pp++; h.pts += 3; } else if (r.hg < r.ag) { a.pg++; h.pp++; a.pts += 3; } else {
        h.pe++; a.pe++; h.pts++; a.pts++;
      }
    }
  }
  const list = Object.values(rows);
  for (const r of list) r.dg = r.gf - r.gc;
  list.sort((x, y) => y.pts - x.pts || y.dg - x.dg || y.gf - x.gf || strength(cup, y.id) - strength(cup, x.id));
  list.forEach((r, i) => { r.pos = i + 1; });
  return list;
}

export function groupStandings(cup, group) {
  return tableOf(cup, group.teams, group.name);
}

// The one table of the 'swiss' and 'league' formats.
export function tableStandings(cup) {
  return tableOf(cup, cup.teams);
}

// Clubs from best to worst placed before the knockout rounds: the best of each tie plays at
// home. Straight knockout cups have no table: the draw decides.
function hostOrder(cup) {
  if (cup.format === 'swiss') return tableStandings(cup).map((r) => r.id);
  return cup.groups.flatMap((g) => groupStandings(cup, g))
    .sort((x, y) => x.pos - y.pos || y.pts - x.pts || y.dg - x.dg || y.gf - x.gf)
    .map((r) => r.id);
}

// Finals are on neutral ground, and so is every match between national teams.
const neutral = (cup, round, m) => cup.teamType === 'nations' || (!!round && isNeutral(round, m));

export const hasTable = (cup) => cup.format === 'swiss' || cup.format === 'league';

// ---------- playing ----------

export function isFinished(cup) {
  return cup.stage === 'done';
}

export function currentRound(cup) {
  return cup.rounds[cup.rounds.length - 1];
}

// The user's next match: { home, away, userIsHome, knockout, neutral }, or null (out, or resting
// this matchday / round).
export function nextUserMatch(cup) {
  if (cup.eliminated || cup.stage === 'done') return null;
  if (cup.stage === 'knockout') {
    const m = currentRound(cup).find((x) => x.a === cup.userId || x.b === cup.userId);
    return m ? { home: m.a, away: m.b, userIsHome: m.a === cup.userId, knockout: true, neutral: neutral(cup, currentRound(cup), m) } : null;
  }
  const m = cup.schedule[cup.groupRound].find(([a, b]) => a === cup.userId || b === cup.userId);
  return m ? { home: m[0], away: m[1], userIsHome: m[0] === cup.userId, knockout: false, neutral: neutral(cup) } : null;
}

export function recordUserMatch(cup, userGoals, rivalGoals) {
  const m = nextUserMatch(cup);
  if (!m) return;
  const hg = m.userIsHome ? userGoals : rivalGoals;
  const ag = m.userIsHome ? rivalGoals : userGoals;
  if (cup.stage === 'knockout') playKnockoutRound(cup, { a: m.home, ag: hg, bg: ag });
  else playMatchday(cup, { home: m.home, away: m.away, hg, ag });
  saveTournament(cup);
}

// "Simular": the computer plays the user's match too.
export function simulateUserMatch(cup) {
  const m = nextUserMatch(cup);
  if (!m) return;
  let { hg, ag } = simulateMatch(teamOf(cup, m.home), teamOf(cup, m.away));
  if (m.knockout && hg === ag) {
    if (Math.random() < 0.5 + (strength(cup, m.home) - strength(cup, m.away)) * 0.6) hg++;
    else ag++;
  }
  recordUserMatch(cup, m.userIsHome ? hg : ag, m.userIsHome ? ag : hg);
}

// The user rests (top 8 of the European cups in the playoff round, or an odd league):
// plays the matchday or round without them.
export function simulateRound(cup) {
  if (cup.stage === 'knockout') playKnockoutRound(cup, null);
  else if (cup.stage !== 'done') playMatchday(cup, null);
  saveTournament(cup);
}

// The user is out: plays everything left.
export function simulateToEnd(cup) {
  while (cup.stage !== 'done') {
    if (cup.stage === 'knockout') playKnockoutRound(cup, null);
    else playMatchday(cup, null);
  }
  saveTournament(cup);
}

function playMatchday(cup, userResult) {
  const md = cup.schedule[cup.groupRound].map(([home, away, group]) => {
    if (userResult && userResult.home === home && userResult.away === away) return { ...userResult, group, user: true };
    return { home, away, ...simulateMatch(teamOf(cup, home), teamOf(cup, away)), group };
  });
  cup.groupResults.push(md);
  cup.groupRound++;
  if (cup.groupRound < cup.schedule.length) return;
  if (cup.format === 'league') {
    cup.champion = tableStandings(cup)[0].id;
    cup.stage = 'done';
  } else if (cup.format === 'swiss') startPlayoff(cup);
  else startKnockout(cup);
}

// European cups: 9th to 24th play for the places next to the top 8.
function startPlayoff(cup) {
  const table = tableStandings(cup).map((r) => r.id);
  const pos = table.indexOf(cup.userId);
  cup.seeds = table.slice(0, EURO_CUP.direct);
  const playoff = table.slice(EURO_CUP.direct, EURO_CUP.playoff);
  cup.rounds = [playoff.slice(0, playoff.length / 2).map((id, i) => tie(id, playoff[playoff.length - 1 - i]))];
  cup.playoffFirst = true;
  cup.stage = 'knockout';
  if (pos >= EURO_CUP.playoff) cup.eliminated = true;
}

// Groups: each group winner against the runner-up of the neighbouring group, with the
// winners of A and B on opposite halves of the bracket.
function startKnockout(cup) {
  const tables = cup.groups.map((g) => groupStandings(cup, g));
  const first = (i) => tables[i][0].id;
  const second = (i) => tables[i][1].id;
  const top = [];
  const bottom = [];
  for (let i = 0; i < tables.length; i += 2) {
    top.push(tie(first(i), second(i + 1)));
    bottom.push(tie(first(i + 1), second(i)));
  }
  cup.rounds = [[...top, ...bottom]];
  cup.stage = 'knockout';
  if (!cup.rounds[0].some((m) => m.a === cup.userId || m.b === cup.userId)) cup.eliminated = true;
}

// Plays one tie: the user's result (an abandoned match that ends level counts as a loss)
// or a simulated one, with penalties if level.
function playTie(cup, m, userResult) {
  if (userResult && m.a === userResult.a) {
    Object.assign(m, { ag: userResult.ag, bg: userResult.bg, user: true });
    m.winner = m.ag > m.bg ? m.a : m.bg > m.ag ? m.b : (m.a === cup.userId ? m.b : m.a);
    return;
  }
  const { hg, ag } = simulateMatch(teamOf(cup, m.a), teamOf(cup, m.b));
  m.ag = hg;
  m.bg = ag;
  if (hg !== ag) m.winner = hg > ag ? m.a : m.b;
  else {
    m.winner = Math.random() < 0.5 + (strength(cup, m.a) - strength(cup, m.b)) * 0.6 ? m.a : m.b;
    m.pens = true;
  }
}

function playKnockoutRound(cup, userResult) {
  const round = currentRound(cup);
  for (const m of round) playTie(cup, m, userResult);
  const userIn = round.some((m) => m.a === cup.userId || m.b === cup.userId);
  if (userIn && !round.some((m) => m.winner === cup.userId)) cup.eliminated = true;
  if (round.length === 1) {
    cup.champion = round[0].winner;
    cup.stage = 'done';
    return;
  }
  const next = [];
  if (cup.playoffFirst && cup.rounds.length === 1) {
    // Round of 16: 1st against the winner of 16th-17th, 8th against 9th-24th's... with 1st
    // and 2nd on opposite halves of the bracket.
    const w = (seed) => round[EURO_CUP.direct - 1 - seed].winner; // the tie whose top side is 16 - seed
    for (const s of [0, 7, 4, 3, 1, 6, 5, 2]) next.push(tie(cup.seeds[s], w(s)));
  } else {
    for (let i = 0; i < round.length; i += 2) next.push(tie(round[i].winner, round[i + 1].winner));
  }
  cup.rounds.push(hostBest(next, hostOrder(cup)));
}

// ---------- names ----------

// The name of a knockout round (by its index in cup.rounds): the European cups' first one
// is the playoff round.
export function roundLabel(cup, index) {
  if (cup.playoffFirst && index === 0) return t('tour.playoff');
  return roundName(cup.rounds[index].length * 2);
}

// What's being played now: "FASE LIGA · FECHA 3 DE 8", "FASE DE GRUPOS · FECHA 2 DE 3", a round...
export function stageLabel(cup) {
  if (cup.stage === 'done') return t('common.finished');
  if (cup.stage === 'knockout') return roundLabel(cup, cup.rounds.length - 1);
  const key = cup.format === 'swiss' ? 'tour.stageLeague' : cup.format === 'groups' ? 'tour.stageGroups' : 'tour.stageRound';
  return t(key, { n: cup.groupRound + 1, total: cup.schedule.length });
}

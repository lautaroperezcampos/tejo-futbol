// The two continental club cups: 'lib' ("Copa Gloria Eterna", the big one) and 'sud' ("Copa
// Gran Conquista"). No real tournament names (trademarks). 32 clubs in 8 groups of 4, home and
// away (6 matchdays); the top two of each group go to the round of 16, then single
// matches up to the final, with golden goal for the user and penalties for simulated draws.
//   lib: 22 foreign clubs and 6 Argentine ones go straight into the groups; 4 more come
//     from a preliminary round of single ties between the 8 strongest of the rest (the 7th
//     Argentine club among them).
//   sud: 6 foreign clubs and 6 Argentine ones straight into the groups, 16 winners of a
//     preliminary round of ties between clubs of the same country, and 4 that come from
//     the 'lib' preliminary round.
// The user plays with one of the cup's clubs (cupClubs in src/cup/clubs.js); if its club
// starts in the preliminary round, it plays it. Each cup is saved in its own key
// (CLUB_CUP_KEYS).
import { TEAM_BY_ID } from '../league/teams.js';
import { simulateMatch } from '../league/league.js';
import { t } from '../i18n.js';
import { roundName } from './cup.js';
import {
  LIB_GROUPS, LIB_PRELIM, SUD_GROUPS, SUD_FIRST, SUD_TRANSFERS, ARG_LIB, ARG_SUD, cupClubs,
} from './clubs.js';

export const CLUB_CUP_KEYS = { lib: 'tejo-futbol-copa-continental-v1', sud: 'tejo-futbol-copa-sur-v1' };
const GROUP_NAMES = 'ABCDEFGH';
// Home and away in a group of 4: [i, j] are positions in the group.
const GROUP_SCHEDULE = [
  [[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]],
  [[1, 0], [3, 2]], [[2, 0], [3, 1]], [[3, 0], [2, 1]],
];

const strength = (id) => TEAM_BY_ID[id].strength;
const country = (id) => TEAM_BY_ID[id].country ?? 'ARG';
const tie = (a, b) => ({ a, b, ag: null, bg: null, winner: null, pens: false });

// The cup's Argentine clubs (the career passes the ones that qualified). A club from outside
// the cup (only possible by hand) takes the place of the weakest one that goes straight
// into the groups.
function argentineClubs(kind, userId, given = null) {
  if (given) return [...given];
  const list = kind === 'lib' ? ARG_LIB : ARG_SUD;
  if (cupClubs(kind).includes(userId)) return [...list];
  const direct = list.slice(0, 6);
  let weakest = 0;
  direct.forEach((id, i) => { if (strength(id) < strength(direct[weakest])) weakest = i; });
  direct[weakest] = userId;
  return [...direct, ...list.slice(6)];
}

// kind: 'lib' | 'sud'. transfers ('sud' only): the clubs that dropped from the 'lib'
// preliminary round. argentine: the Argentine clubs, in order (the career's qualified ones;
// in the 'lib' the first 6 go to the groups and the rest to the preliminary round).
// storage: where it's saved (the career keeps its own cup).
export function newClubCup(kind, userId, {
  difficulty = 'medium', hazards = false, transfers = SUD_TRANSFERS, argentine = null, storage = null,
} = {}) {
  const argIds = argentineClubs(kind, userId, argentine);
  const cup = {
    kind, storage, userId, difficulty, hazards, stage: 'groups', prelim: [], prelimLosers: [],
    groups: [], groupRound: 0, groupResults: [], rounds: [], champion: null, eliminated: false,
  };
  if (kind === 'lib') {
    const direct = [...LIB_GROUPS, ...argIds.slice(0, 6)];
    const pool = [...LIB_PRELIM, ...argIds.slice(6)].filter((id) => !direct.includes(id));
    // The 8 strongest play it (the user's club always, if it's in the pool).
    const entrants = [...pool].sort((x, y) => strength(y) - strength(x)).slice(0, 8);
    if (pool.includes(userId) && !entrants.includes(userId)) entrants[7] = userId;
    shuffle(entrants);
    for (let i = 0; i < 8; i += 2) cup.prelim.push(tie(entrants[i], entrants[i + 1]));
    cup.direct = direct;
    if (entrants.includes(userId)) cup.stage = 'prelim';
    else playPrelim(cup, null);
  } else {
    // Ties between clubs of the same country (SUD_FIRST goes four by four, country by country).
    for (let i = 0; i < SUD_FIRST.length; i += 2) cup.prelim.push(tie(SUD_FIRST[i], SUD_FIRST[i + 1]));
    cup.direct = [...SUD_GROUPS, ...argIds.slice(0, 6), ...transfers.slice(0, 4)];
    if (SUD_FIRST.includes(userId)) cup.stage = 'prelim';
    else playPrelim(cup, null);
  }
  if (cup.stage === 'groups' && !cup.groups.some((g) => g.teams.includes(userId))) cup.eliminated = true;
  return cup;
}

export function loadClubCup(kind, storage = null) {
  try {
    const raw = localStorage.getItem(storage ?? CLUB_CUP_KEYS[kind]);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveClubCup(cup) {
  try {
    localStorage.setItem(cup.storage ?? CLUB_CUP_KEYS[cup.kind], JSON.stringify(cup));
  } catch {
    // Private mode or storage full.
  }
}

export function clearClubCup(kind, storage = null) {
  try {
    localStorage.removeItem(storage ?? CLUB_CUP_KEYS[kind]);
  } catch {
    // Nothing to clear.
  }
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Preliminary round: the winners join the groups.
function playPrelim(cup, userResult) {
  for (const m of cup.prelim) playTie(cup, m, userResult);
  cup.prelimLosers = cup.prelim.map((m) => (m.winner === m.a ? m.b : m.a));
  if (cup.prelimLosers.includes(cup.userId)) cup.eliminated = true;
  drawGroups(cup, [...cup.direct, ...cup.prelim.map((m) => m.winner)]);
}

// 8 groups of 4 from four pots by strength, trying to keep clubs of the same country
// apart (the draw is redone a few times if it can't).
function drawGroups(cup, teams) {
  const sorted = [...teams].sort((x, y) => strength(y) - strength(x));
  const pots = [0, 1, 2, 3].map((p) => sorted.slice(p * 8, p * 8 + 8));
  let best = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const groups = GROUP_NAMES.split('').map((name) => ({ name, teams: [] }));
    let clashes = 0;
    for (const pot of pots) {
      const order = shuffle([...pot]);
      groups.forEach((g, i) => {
        const id = order[i];
        if (g.teams.some((other) => country(other) === country(id))) clashes++;
        g.teams.push(id);
      });
    }
    if (!best || clashes < best.clashes) best = { groups, clashes };
    if (!clashes) break;
  }
  cup.groups = best.groups;
  cup.stage = 'groups';
}

// Plays one tie: the user's result (golden goal settles a draw, so only an abandoned
// match ends level, which counts as a loss) or a simulated one, with penalties if level.
function playTie(cup, m, userResult) {
  if (userResult && m.a === userResult.a) {
    Object.assign(m, { ag: userResult.ag, bg: userResult.bg, user: true });
    m.winner = m.ag > m.bg ? m.a : m.bg > m.ag ? m.b : (m.a === cup.userId ? m.b : m.a);
    return;
  }
  const { hg, ag } = simulateMatch(TEAM_BY_ID[m.a], TEAM_BY_ID[m.b]);
  m.ag = hg;
  m.bg = ag;
  if (hg !== ag) m.winner = hg > ag ? m.a : m.b;
  else {
    const pa = 0.5 + (strength(m.a) - strength(m.b)) * 0.6;
    m.winner = Math.random() < pa ? m.a : m.b;
    m.pens = true;
  }
}

export function isFinished(cup) {
  return cup.stage === 'done';
}

export function currentRound(cup) {
  return cup.rounds[cup.rounds.length - 1];
}

export function userGroup(cup) {
  return cup.groups.find((g) => g.teams.includes(cup.userId)) ?? null;
}

export function groupStandings(cup, group) {
  const rows = Object.fromEntries(group.teams.map((id) => [id, {
    id, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, dg: 0, pts: 0,
  }]));
  for (const md of cup.groupResults) {
    for (const r of md) {
      if (r.group !== group.name) continue;
      const h = rows[r.home];
      const a = rows[r.away];
      h.pj++; a.pj++;
      h.gf += r.hg; h.gc += r.ag; a.gf += r.ag; a.gc += r.hg;
      if (r.hg > r.ag) { h.pg++; a.pp++; h.pts += 3; } else if (r.hg < r.ag) { a.pg++; h.pp++; a.pts += 3; } else {
        h.pe++; a.pe++; h.pts++; a.pts++;
      }
    }
  }
  const list = Object.values(rows);
  for (const r of list) r.dg = r.gf - r.gc;
  list.sort((x, y) => y.pts - x.pts || y.dg - x.dg || y.gf - x.gf || strength(y.id) - strength(x.id));
  list.forEach((r, i) => { r.pos = i + 1; });
  return list;
}

// The user's next match: { home, away, userIsHome, knockout }, or null.
export function nextUserMatch(cup) {
  if (cup.eliminated || cup.stage === 'done') return null;
  if (cup.stage === 'prelim') {
    const m = cup.prelim.find((x) => x.a === cup.userId || x.b === cup.userId);
    return { home: m.a, away: m.b, userIsHome: m.a === cup.userId, knockout: true };
  }
  if (cup.stage === 'groups') {
    const g = userGroup(cup);
    const [i, j] = GROUP_SCHEDULE[cup.groupRound].find(([x, y]) => g.teams[x] === cup.userId || g.teams[y] === cup.userId);
    return { home: g.teams[i], away: g.teams[j], userIsHome: g.teams[i] === cup.userId, knockout: false };
  }
  const m = currentRound(cup).find((x) => x.a === cup.userId || x.b === cup.userId);
  return m ? { home: m.a, away: m.b, userIsHome: m.a === cup.userId, knockout: true } : null;
}

// Stores the user's result, simulates the rest of that matchday or round and moves on.
export function recordUserMatch(cup, userGoals, rivalGoals) {
  const m = nextUserMatch(cup);
  if (!m) return;
  const hg = m.userIsHome ? userGoals : rivalGoals;
  const ag = m.userIsHome ? rivalGoals : userGoals;
  if (cup.stage === 'prelim') playPrelim(cup, { a: m.home, ag: hg, bg: ag });
  else if (cup.stage === 'groups') playGroupRound(cup, { home: m.home, away: m.away, hg, ag });
  else playKnockoutRound(cup, { a: m.home, ag: hg, bg: ag });
  saveClubCup(cup);
}

// "Simular": the computer plays the user's match too; in a knockout a draw goes to the
// stronger side more often, like a golden goal.
export function simulateUserMatch(cup) {
  const m = nextUserMatch(cup);
  if (!m) return;
  let { hg, ag } = simulateMatch(TEAM_BY_ID[m.home], TEAM_BY_ID[m.away]);
  if (m.knockout && hg === ag) {
    if (Math.random() < 0.5 + (strength(m.home) - strength(m.away)) * 0.6) hg++;
    else ag++;
  }
  recordUserMatch(cup, m.userIsHome ? hg : ag, m.userIsHome ? ag : hg);
}

// The user is out: plays everything left.
export function simulateToEnd(cup) {
  if (cup.stage === 'prelim') playPrelim(cup, null);
  while (cup.stage === 'groups') playGroupRound(cup, null);
  while (cup.stage === 'knockout') playKnockoutRound(cup, null);
  saveClubCup(cup);
}

function playGroupRound(cup, userResult) {
  const md = [];
  for (const g of cup.groups) {
    for (const [i, j] of GROUP_SCHEDULE[cup.groupRound]) {
      const home = g.teams[i];
      const away = g.teams[j];
      if (userResult && userResult.home === home && userResult.away === away) {
        md.push({ ...userResult, group: g.name, user: true });
      } else {
        md.push({ home, away, ...simulateMatch(TEAM_BY_ID[home], TEAM_BY_ID[away]), group: g.name });
      }
    }
  }
  cup.groupResults.push(md);
  cup.groupRound++;
  if (cup.groupRound === GROUP_SCHEDULE.length) startKnockout(cup);
}

// Round of 16: each group winner against the runner-up of the neighbouring group, with the
// winners of A and B on opposite halves of the bracket.
function startKnockout(cup) {
  const tables = cup.groups.map((g) => groupStandings(cup, g));
  const first = (i) => tables[i][0].id;
  const second = (i) => tables[i][1].id;
  cup.rounds = [[
    tie(first(0), second(1)), tie(first(2), second(3)), tie(first(4), second(5)), tie(first(6), second(7)),
    tie(first(1), second(0)), tie(first(3), second(2)), tie(first(5), second(4)), tie(first(7), second(6)),
  ]];
  cup.stage = 'knockout';
  if (!cup.rounds[0].some((m) => m.a === cup.userId || m.b === cup.userId)) cup.eliminated = true;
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
  for (let i = 0; i < round.length; i += 2) next.push(tie(round[i].winner, round[i + 1].winner));
  cup.rounds.push(next);
}

// Name of what's being played now: "FASE PREVIA", "FASE DE GRUPOS · FECHA 2" or a round.
export function stageLabel(cup) {
  if (cup.stage === 'prelim') return t('clubCup.prelim');
  if (cup.stage === 'groups') return t('clubCup.stageGroups', { n: cup.groupRound + 1 });
  if (cup.stage === 'knockout') return roundName(currentRound(cup).length * 2);
  return t('common.finished');
}

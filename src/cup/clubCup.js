// The two continental club cups: 'lib' ("Copa Libertad", the big one) and 'sud' ("Copa
// Sudamérica"). No real tournament names (trademarks). 32 clubs in 8 groups of 4, home and
// away (6 matchdays); the top two of each group go to the round of 16. Every knockout tie
// (preliminary rounds included) is home and away, except the final, a single match. A tie
// level on aggregate goes to golden goal in the user's second leg, and to penalties in
// simulated ones (no away goals rule).
//   lib: 22 foreign clubs and 6 Argentine ones go straight into the groups; 4 more come
//     from a preliminary round of ties between the 8 strongest of the rest (the 7th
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
import { hostBest, isNeutral } from './hosts.js';
import {
  LIB_GROUPS, LIB_PRELIM, SUD_GROUPS, SUD_FIRST, SUD_TRANSFERS, ARG_LIB, ARG_SUD, cupClubs,
} from './clubs.js';

export const CLUB_CUP_KEYS = { lib: 'tejo-futbol-copa-continental-v1', sud: 'tejo-futbol-copa-sur-v1' };
const GROUP_NAMES = 'ABCDEFGH';
// Home and away in a group of 4: [i, j] are positions in the group.
export const GROUP_SCHEDULE = [
  [[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]],
  [[1, 0], [3, 2]], [[2, 0], [3, 1]], [[3, 0], [2, 1]],
];

const strength = (id) => TEAM_BY_ID[id].strength;
// The preliminary ties have no table before them: the stronger club is the better placed.
const byStrength = (ids) => [...ids].sort((x, y) => strength(y) - strength(x));
const country = (id) => TEAM_BY_ID[id].country ?? 'ARG';
// A knockout tie. Two-legged ties (legs: 2) play the first leg at b's ground and the
// second at a's (a is the better-placed side: see hostOrder). l1 / l2: each leg's
// goals ({ ag, bg }); ag / bg: the aggregate so far. Ties without `legs` (single match:
// the final, and cups saved before two legs existed) work as before.
const tie = (a, b, legs = 1) => (legs === 2
  ? { a, b, legs: 2, l1: null, l2: null, ag: null, bg: null, winner: null, pens: false }
  : { a, b, ag: null, bg: null, winner: null, pens: false });
const twoLegs = (m) => m.legs === 2;
// Which leg of a two-legged round is next (1 or 2); 0 for single matches.
const nextLeg = (ties) => (ties.length && twoLegs(ties[0]) ? (ties[0].l1 ? 2 : 1) : 0);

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
    for (let i = 0; i < 8; i += 2) cup.prelim.push(tie(entrants[i], entrants[i + 1], 2));
    hostBest(cup.prelim, byStrength(entrants));
    cup.direct = direct;
    cup.stage = 'prelim';
    if (!entrants.includes(userId)) while (cup.stage === 'prelim') playPrelim(cup, null);
  } else {
    // Ties between clubs of the same country (SUD_FIRST goes four by four, country by country).
    for (let i = 0; i < SUD_FIRST.length; i += 2) cup.prelim.push(tie(SUD_FIRST[i], SUD_FIRST[i + 1], 2));
    hostBest(cup.prelim, byStrength(SUD_FIRST));
    cup.direct = [...SUD_GROUPS, ...argIds.slice(0, 6), ...transfers.slice(0, 4)];
    cup.stage = 'prelim';
    if (!SUD_FIRST.includes(userId)) while (cup.stage === 'prelim') playPrelim(cup, null);
  }
  if (cup.stage === 'groups' && !cup.groups.some((g) => g.teams.includes(userId))) cup.eliminated = true;
  return cup;
}

export function loadClubCup(kind, storage = null) {
  try {
    const raw = localStorage.getItem(storage ?? CLUB_CUP_KEYS[kind]);
    const cup = raw ? JSON.parse(raw) : null;
    // Rounds drawn before the best-placed side hosted the second leg.
    if (cup?.stage === 'knockout') hostBest(currentRound(cup), hostOrder(cup));
    return cup;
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

// Clubs from best to worst placed in the groups (the winners first, then the runners-up...,
// by points): the best of each tie plays the second leg at home.
function hostOrder(cup) {
  return cup.groups.flatMap((g) => groupStandings(cup, g))
    .sort((x, y) => x.pos - y.pos || y.pts - x.pts || y.dg - x.dg || y.gf - x.gf || strength(y.id) - strength(x.id))
    .map((r) => r.id);
}

// Preliminary round (one leg at a time when it's home and away): the winners join the groups.
function playPrelim(cup, userResult) {
  const leg = nextLeg(cup.prelim);
  for (const m of cup.prelim) playTie(cup, m, userResult);
  if (leg === 1) return;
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

// Plays the next match of a tie: the user's result ({ home, away, hg, ag }) or a simulated
// one. A single match or a second leg is decided there: golden goal settles the user's
// draws (so only an abandoned match ends level, which counts as a loss), and simulated
// ones go to penalties.
function playTie(cup, m, userResult) {
  const leg = twoLegs(m) ? (m.l1 ? 2 : 1) : 0;
  // The first leg is at b's ground.
  const home = leg === 1 ? m.b : m.a;
  const away = leg === 1 ? m.a : m.b;
  const mine = userResult && userResult.home === home && userResult.away === away;
  const { hg, ag } = mine ? userResult : simulateMatch(TEAM_BY_ID[home], TEAM_BY_ID[away]);
  const goals = leg === 1 ? { ag, bg: hg } : { ag: hg, bg: ag };
  if (mine) m.user = true;
  if (leg === 1) {
    Object.assign(m, { l1: goals, ag: goals.ag, bg: goals.bg });
    return;
  }
  if (leg === 2) Object.assign(m, { l2: goals, ag: m.l1.ag + goals.ag, bg: m.l1.bg + goals.bg });
  else Object.assign(m, goals);
  if (m.ag !== m.bg) m.winner = m.ag > m.bg ? m.a : m.b;
  else if (mine) m.winner = m.a === cup.userId ? m.b : m.a;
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

// The user's match in a tie: { home, away, userIsHome, knockout, leg, neutral, agg }. leg: 1 / 2 in
// home-and-away ties (0 for a single match); agg: in a second leg, the first leg's goals
// of the home and away sides (knockout then means golden goal if level on aggregate).
function tieMatch(cup, m, round) {
  if (!m) return null;
  const leg = twoLegs(m) ? (m.l1 ? 2 : 1) : 0;
  const home = leg === 1 ? m.b : m.a;
  const away = leg === 1 ? m.a : m.b;
  return {
    home, away, userIsHome: home === cup.userId, knockout: leg !== 1, leg, neutral: isNeutral(round, m),
    agg: leg === 2 ? { home: m.l1.ag, away: m.l1.bg } : null,
  };
}

// The user's next match: { home, away, userIsHome, knockout, leg, agg }, or null.
export function nextUserMatch(cup) {
  if (cup.eliminated || cup.stage === 'done') return null;
  if (cup.stage === 'prelim') return tieMatch(cup, cup.prelim.find((x) => x.a === cup.userId || x.b === cup.userId), cup.prelim);
  if (cup.stage === 'groups') {
    const g = userGroup(cup);
    const [i, j] = GROUP_SCHEDULE[cup.groupRound].find(([x, y]) => g.teams[x] === cup.userId || g.teams[y] === cup.userId);
    return { home: g.teams[i], away: g.teams[j], userIsHome: g.teams[i] === cup.userId, knockout: false };
  }
  return tieMatch(cup, currentRound(cup).find((x) => x.a === cup.userId || x.b === cup.userId), currentRound(cup));
}

// Stores the user's result, simulates the rest of that matchday or round and moves on.
export function recordUserMatch(cup, userGoals, rivalGoals) {
  const m = nextUserMatch(cup);
  if (!m) return;
  const hg = m.userIsHome ? userGoals : rivalGoals;
  const ag = m.userIsHome ? rivalGoals : userGoals;
  const result = { home: m.home, away: m.away, hg, ag };
  if (cup.stage === 'prelim') playPrelim(cup, result);
  else if (cup.stage === 'groups') playGroupRound(cup, result);
  else playKnockoutRound(cup, result);
  saveClubCup(cup);
}

// "Simular": the computer plays the user's match too; when it decides a tie, a draw (on
// aggregate in a second leg) goes to the stronger side more often, like a golden goal.
export function simulateUserMatch(cup) {
  const m = nextUserMatch(cup);
  if (!m) return;
  let { hg, ag } = simulateMatch(TEAM_BY_ID[m.home], TEAM_BY_ID[m.away]);
  if (m.knockout && hg + (m.agg?.home ?? 0) === ag + (m.agg?.away ?? 0)) {
    if (Math.random() < 0.5 + (strength(m.home) - strength(m.away)) * 0.6) hg++;
    else ag++;
  }
  recordUserMatch(cup, m.userIsHome ? hg : ag, m.userIsHome ? ag : hg);
}

// The user is out: plays everything left.
export function simulateToEnd(cup) {
  while (cup.stage === 'prelim') playPrelim(cup, null);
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
    tie(first(0), second(1), 2), tie(first(2), second(3), 2), tie(first(4), second(5), 2), tie(first(6), second(7), 2),
    tie(first(1), second(0), 2), tie(first(3), second(2), 2), tie(first(5), second(4), 2), tie(first(7), second(6), 2),
  ]];
  cup.stage = 'knockout';
  if (!cup.rounds[0].some((m) => m.a === cup.userId || m.b === cup.userId)) cup.eliminated = true;
}

function playKnockoutRound(cup, userResult) {
  const round = currentRound(cup);
  const leg = nextLeg(round);
  for (const m of round) playTie(cup, m, userResult);
  if (leg === 1) return;
  const userIn = round.some((m) => m.a === cup.userId || m.b === cup.userId);
  if (userIn && !round.some((m) => m.winner === cup.userId)) cup.eliminated = true;
  if (round.length === 1) {
    cup.champion = round[0].winner;
    cup.stage = 'done';
    return;
  }
  const next = [];
  // Home and away up to the semi-finals; the final is a single match.
  const legs = round.length > 2 ? 2 : 1;
  for (let i = 0; i < round.length; i += 2) next.push(tie(round[i].winner, round[i + 1].winner, legs));
  cup.rounds.push(hostBest(next, hostOrder(cup)));
}

// Which leg the current two-legged round plays next (1 or 2); 0 otherwise.
export function currentLeg(cup) {
  if (cup.stage === 'prelim') return nextLeg(cup.prelim);
  if (cup.stage === 'knockout') return nextLeg(currentRound(cup));
  return 0;
}

// Name of what's being played now: "FASE PREVIA · IDA", "FASE DE GRUPOS · FECHA 2" or a round.
export function stageLabel(cup) {
  const leg = currentLeg(cup);
  const withLeg = (name) => (leg ? t('clubCup.withLeg', { name, leg: t(leg === 1 ? 'clubCup.leg1' : 'clubCup.leg2') }) : name);
  if (cup.stage === 'prelim') return withLeg(t('clubCup.prelim'));
  if (cup.stage === 'groups') return t('clubCup.stageGroups', { n: cup.groupRound + 1 });
  if (cup.stage === 'knockout') return withLeg(roundName(currentRound(cup).length * 2));
  return t('common.finished');
}

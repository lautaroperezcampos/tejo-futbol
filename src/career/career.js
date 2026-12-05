// Career mode: the user picks any club, of Primera or of the B Nacional, and plays season
// after season. Each season is the club's league (src/league/league.js, saved under
// LEAGUE_KEYS.career) and then, if the club qualified the season before, one of the two
// continental cups (src/career/intlCup.js). Winning the big one ('lib') wins the career.
//   Primera: the playoff champion and runner-up and the next best of the whole table (7
//     in all, the last one through the preliminary round) go to next season's 'lib'; the
//     next 6 to the 'sud'. The last 2 of the whole table go down to the B.
//   B Nacional: the two promoted clubs go up; if the user's club goes down from the B,
//     the career is over.
//   Winning the 'sud' also gives a place in next season's 'lib'. The division the user
//   isn't in is simulated, so promotions and relegations happen on both sides.
import { TEAMS, TEAM_BY_ID, CUSTOM_CLUBS } from '../league/teams.js';
import { B_TEAMS } from '../league/teamsB.js';
import {
  newLeague, saveLeague, loadLeague, clearLeague, combinedStandings, simulateSeason, LEAGUE_KEYS, isFinished as leagueOver,
} from '../league/league.js';
import {
  newIntlCup, loadIntlCup, saveIntlCup, clearIntlCup, isFinished as cupOver, DEFAULT_SUD_TRANSFERS,
} from './intlCup.js';
import { CAREER } from '../config.js';

const KEY = 'tejo-futbol-carrera-v1';

// The Argentine clubs of the first season's cups.
const FIRST_CUPS = {
  lib: ['lanus', 'platense', 'estudiantes', 'indrivadavia', 'central', 'boca', 'argentinos'],
  sud: ['river', 'racing', 'riestra', 'sanlorenzo', 'tigre', 'barracas'],
};

export function loadCareer() {
  try {
    const raw = localStorage.getItem(KEY);
    const career = raw ? JSON.parse(raw) : null;
    return career && TEAM_BY_ID[career.userId] ? career : null;
  } catch {
    return null;
  }
}

export function saveCareer(career) {
  try {
    localStorage.setItem(KEY, JSON.stringify(career));
  } catch {
    // Private mode or storage full.
  }
}

export function clearCareer() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
  clearLeague(LEAGUE_KEYS.career);
  clearIntlCup();
}

// A custom club starts in the B, in place of its weakest club.
export function newCareer(userId, difficulty = 'medium', hazards = false) {
  const divisions = { A: TEAMS.map((t) => t.id), B: B_TEAMS.map((t) => t.id) };
  if (!divisions.A.includes(userId) && !divisions.B.includes(userId)) {
    const weakest = [...divisions.B].sort((x, y) => TEAM_BY_ID[x].strength - TEAM_BY_ID[y].strength)[0];
    divisions.B[divisions.B.indexOf(weakest)] = userId;
  }
  const career = {
    userId, difficulty, hazards, season: 1, divisions,
    cups: { lib: [...FIRST_CUPS.lib], sud: [...FIRST_CUPS.sud] }, nextCups: null,
    phase: 'league', cupKind: null, history: [], trophies: [], status: 'playing', lastSeason: null,
  };
  startSeason(career);
  return career;
}

export function userDivision(career) {
  return career.divisions.A.includes(career.userId) ? 'A' : 'B';
}

function startSeason(career) {
  const division = userDivision(career);
  clearIntlCup();
  saveLeague(newLeague(career.userId, career.difficulty, career.hazards, {
    format: division === 'A' ? 'primera' : 'b', teams: career.divisions[division], storage: LEAGUE_KEYS.career,
  }));
  career.phase = 'league';
  career.cupKind = null;
  saveCareer(career);
}

export function careerLeague() {
  return loadLeague(LEAGUE_KEYS.career);
}

// The user's league is over: the other division is simulated, promotions and relegations
// are applied, next season's cup places are worked out, and the season goes on with this
// season's cup if the club is in one.
export function finishLeague(career) {
  const league = careerLeague();
  if (!league || !leagueOver(league) || career.phase !== 'league') return;
  const division = userDivision(career);
  const primera = division === 'A' ? league : simulateSeason('primera', career.divisions.A);
  const b = division === 'B' ? league : simulateSeason('b', career.divisions.B);

  // The Primera's whole table: cup places and relegation.
  const table = combinedStandings(primera).map((r) => r.id);
  const runnerUp = primera.rounds[primera.rounds.length - 1][0];
  const finalists = [primera.champion, runnerUp.winner === runnerUp.a ? runnerUp.b : runnerUp.a];
  const lib = [...new Set([...finalists, ...table])].slice(0, CAREER.libPlaces);
  const sud = table.filter((id) => !lib.includes(id)).slice(0, CAREER.sudPlaces);
  const down = table.slice(-CAREER.relegatedFromA);
  const up = b.promoted;

  const user = career.userId;
  const entry = { season: career.season, division, cup: null, cupResult: null };
  if (division === 'A') {
    entry.position = table.indexOf(user) + 1;
    entry.champion = primera.champion === user;
    entry.relegated = down.includes(user);
    if (entry.champion) career.trophies.push({ season: career.season, kind: 'primera' });
  } else {
    entry.promoted = up.includes(user);
    entry.champion = b.champion === user;
    entry.relegated = b.relegated.includes(user);
    if (entry.champion) career.trophies.push({ season: career.season, kind: 'b' });
  }
  career.history.push(entry);

  career.divisions.A = [...career.divisions.A.filter((id) => !down.includes(id)), ...up];
  career.divisions.B = [...career.divisions.B.filter((id) => !up.includes(id)), ...down];
  career.nextCups = { lib, sud };

  if (division === 'B' && entry.relegated) {
    career.status = 'over';
    career.phase = 'summary';
    saveCareer(career);
    return;
  }
  // This season's cup (places won last season).
  const kind = career.cups.lib.includes(user) ? 'lib' : career.cups.sud.includes(user) ? 'sud' : null;
  if (kind) startCup(career, kind, DEFAULT_SUD_TRANSFERS);
  else career.phase = 'summary';
  saveCareer(career);
}

function startCup(career, kind, transfers) {
  const arg = career.cups[kind].filter((id) => TEAM_BY_ID[id]);
  if (kind === 'sud' && !arg.includes(career.userId) && !transfers.includes(career.userId)) arg.unshift(career.userId);
  career.phase = 'cup';
  career.cupKind = kind;
  career.history[career.history.length - 1].cup = kind;
  saveIntlCup(newIntlCup(kind, arg, career.userId, { difficulty: career.difficulty, hazards: career.hazards, transfers }));
}

export function careerCup() {
  return loadIntlCup();
}

// The cup is over (or the user dropped from the 'lib' preliminary round to the 'sud').
export function finishCup(career) {
  const cup = careerCup();
  if (!cup || career.phase !== 'cup') return;
  if (cup.droppedToSud) {
    // The 'lib' preliminary round's losers, the user among them, go to the 'sud'.
    startCup(career, 'sud', cup.prelimLosers);
    saveCareer(career);
    return;
  }
  if (!cupOver(cup)) return;
  const user = career.userId;
  const entry = career.history[career.history.length - 1];
  entry.cup = cup.kind;
  entry.cupResult = cupResult(cup);
  if (cup.champion === user) {
    career.trophies.push({ season: career.season, kind: cup.kind });
    if (cup.kind === 'lib') career.status = 'won';
    else if (!career.nextCups.lib.includes(user)) career.nextCups.lib.push(user);
  }
  career.phase = 'summary';
  saveCareer(career);
}

// How far the user got in a cup: 'champion', 'final', 'semis', 'quarters', 'r16', 'groups'
// or 'prelim'.
function cupResult(cup) {
  if (cup.champion === cup.userId) return 'champion';
  const rounds = cup.rounds.filter((r) => r.some((m) => m.a === cup.userId || m.b === cup.userId));
  if (rounds.length) return ['r16', 'quarters', 'semis', 'final'][rounds.length - 1];
  return cup.groups.some((g) => g.teams.includes(cup.userId)) ? 'groups' : 'prelim';
}

export function nextSeason(career) {
  if (career.status !== 'playing') return;
  career.season++;
  career.cups = career.nextCups ?? career.cups;
  career.nextCups = null;
  startSeason(career);
}

// Clubs the user can pick for a career: Primera, B and their own.
export function careerClubs() {
  return [...TEAMS, ...B_TEAMS, ...CUSTOM_CLUBS];
}

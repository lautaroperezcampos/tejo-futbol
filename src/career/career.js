// Career mode: the user is the coach of a club (Primera, B Nacional or one of their own)
// and plays season after season. Each season is the club's league (saved under
// LEAGUE_KEYS.career) and then, if the club qualified the season before, one of the two
// club cups (src/cup/clubCup.js, saved under CUP_KEY). The other division is simulated, so
// clubs go up and down on both sides.
//   Primera: the playoff finalists and the next best of the whole table (CAREER.libPlaces
//     in all, the last one through the preliminary round) go to next season's Copa Gloria
//     Eterna; the next CAREER.sudPlaces to the Copa Gran Conquista. The last
//     CAREER.relegatedFromA of the whole table go down to the B.
//   B Nacional: the two promoted clubs go up. If the user's club goes down from the B, the
//     career is over.
//   Winning the Gran Conquista also gives a place in next season's Gloria Eterna.
// Every season the board sets an objective, by how strong the club is in its division;
// meeting it (and winning things) gives prestige. Missing it CAREER.firedAfter times in a
// row gets the coach sacked. At the end of each season other clubs make offers (better
// ones with more prestige): the coach can take one, or stay (unless sacked). The trophy
// cabinet keeps the titles and the records (wins, goals, streaks, biggest win).
// Every CAREER.worldCup.every seasons the coach is called to the World Cup (the nations cup,
// 48 teams, saved under WORLD_CUP): which nations they can pick depends on the prestige.
// Between matchdays the club's newspaper has a headline (careerNews).
// Saved apart from everything else: it never touches the league, the cups or the editor.
import { TEAMS, TEAM_BY_ID, CUSTOM_CLUBS } from '../league/teams.js';
import { B_TEAMS } from '../league/teamsB.js';
import {
  newLeague, saveLeague, loadLeague, clearLeague, combinedStandings, simulateSeason, standings,
  LEAGUE_KEYS, isFinished as leagueOver, nextUserMatch, isClassicMatch, userZone,
} from '../league/league.js';
import {
  newCup, loadCup, saveCup, clearCup, isFinished as worldCupOver, roundName,
} from '../cup/cup.js';
import { NATIONS } from '../cup/nations.js';
import {
  newClubCup, loadClubCup, saveClubCup, clearClubCup, isFinished as cupOver,
} from '../cup/clubCup.js';
import { ARG_LIB, ARG_SUD } from '../cup/clubs.js';
import { CAREER, LEAGUE_B } from '../config.js';

const KEY = 'tejo-futbol-carrera-v1';
export const CAREER_LEAGUE = LEAGUE_KEYS.career;
export const CAREER_CUP = 'tejo-futbol-carrera-copa-v1';
export const WORLD_CUP = 'tejo-futbol-carrera-mundial-v1';

// ---------- saving ----------

export function loadCareer() {
  try {
    const raw = localStorage.getItem(KEY);
    const career = raw ? JSON.parse(raw) : null;
    if (!career || !TEAM_BY_ID[career.userId]) return null;
    // Careers saved by earlier versions get the fields they lack.
    return {
      prestige: CAREER.prestige.start, objective: null, failedInRow: 0, fired: false, offers: null,
      records: emptyRecords(), worldCup: null, newsSeen: null, ...career,
    };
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

// Only when the player starts a new career (or confirms abandoning this one).
export function clearCareer() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
  clearLeague(CAREER_LEAGUE);
  for (const kind of ['lib', 'sud']) clearClubCup(kind, CAREER_CUP);
  clearCup(WORLD_CUP);
}

// ---------- starting ----------

// The clubs a career can start with: Primera, B and the user's own.
export function careerClubs() {
  return [...TEAMS, ...B_TEAMS, ...CUSTOM_CLUBS];
}

// A club of the user's own starts in the B, in place of its weakest club.
export function newCareer(userId, difficulty = 'medium', hazards = false) {
  clearCareer();
  const divisions = { A: TEAMS.map((t) => t.id), B: B_TEAMS.map((t) => t.id) };
  if (!divisions.A.includes(userId) && !divisions.B.includes(userId)) {
    const weakest = [...divisions.B].sort((x, y) => TEAM_BY_ID[x].strength - TEAM_BY_ID[y].strength)[0];
    divisions.B[divisions.B.indexOf(weakest)] = userId;
  }
  const career = {
    userId, difficulty, hazards, season: 1, divisions,
    // The first season's cups: the Argentine clubs the cups have by default.
    cups: { lib: [...ARG_LIB], sud: [...ARG_SUD] }, nextCups: null,
    phase: 'league', cupKind: null, history: [], trophies: [], status: 'playing',
    prestige: CAREER.prestige.start, objective: null, failedInRow: 0, fired: false, offers: null,
    records: emptyRecords(), worldCup: null, newsSeen: null,
  };
  startSeason(career);
  return career;
}

export function userDivision(career) {
  return career.divisions.A.includes(career.userId) ? 'A' : 'B';
}

function startSeason(career) {
  const division = userDivision(career);
  for (const kind of ['lib', 'sud']) clearClubCup(kind, CAREER_CUP);
  saveLeague(newLeague(career.userId, career.difficulty, career.hazards, {
    format: division === 'A' ? 'primera' : 'b', teams: career.divisions[division], storage: CAREER_LEAGUE,
  }));
  career.phase = 'league';
  career.cupKind = null;
  career.objective = boardObjective(career);
  saveCareer(career);
}

// ---------- the board's objective ----------

// 'champion' | 'cup' | 'stay' in the Primera; 'promotion' | 'playoffs' | 'stay' in the B.
// It depends on where the club ranks in strength within its division.
export function boardObjective(career) {
  const division = userDivision(career);
  const rank = [...career.divisions[division]]
    .sort((x, y) => TEAM_BY_ID[y].strength - TEAM_BY_ID[x].strength)
    .indexOf(career.userId) + 1;
  const ranks = CAREER.objectiveRanks[division];
  if (division === 'A') {
    if (rank <= ranks.champion) return 'champion';
    return rank <= ranks.cup ? 'cup' : 'stay';
  }
  if (rank <= ranks.promotion) return 'promotion';
  return rank <= ranks.playoffs ? 'playoffs' : 'stay';
}

// Whether this season's league met the objective (entry: the season's history entry).
function objectiveMet(objective, entry) {
  switch (objective) {
    case 'champion': return entry.champion;
    case 'cup': return entry.nextCup !== null;
    case 'promotion': return entry.promoted;
    case 'playoffs': return entry.playoffs;
    default: return !entry.relegated;
  }
}

function addPrestige(career, points) {
  career.prestige = Math.max(0, career.prestige + points);
}

// ---------- the season, step by step ----------

export function careerLeague() {
  return loadLeague(CAREER_LEAGUE);
}

export function careerCup(career) {
  return career.cupKind ? loadClubCup(career.cupKind, CAREER_CUP) : null;
}

// Moves the career on when its league or its cup has ended (CareerScene calls it every
// time it opens). Returns true if something changed.
export function syncCareer(career) {
  if (career.status !== 'playing') return false;
  if (career.phase === 'league') {
    const league = careerLeague();
    if (league && leagueOver(league)) {
      finishLeague(career, league);
      return true;
    }
  } else if (career.phase === 'cup') {
    const cup = careerCup(career);
    if (cup && cupOver(cup)) {
      finishCup(career, cup);
      return true;
    }
  } else if (career.worldCup?.status === 'playing') {
    const cup = loadCup(WORLD_CUP);
    if (cup && worldCupOver(cup)) {
      finishWorldCup(career, cup);
      return true;
    }
  }
  return false;
}

// The user's league is over: the other division is simulated, promotions and relegations
// are applied, next season's cup places are worked out, and the season goes on with this
// season's cup if the club is in one.
function finishLeague(career, league) {
  const division = userDivision(career);
  const primera = division === 'A' ? league : simulateSeason('primera', career.divisions.A);
  const b = division === 'B' ? league : simulateSeason('b', career.divisions.B);

  // The Primera's whole table: cup places and relegation.
  const table = combinedStandings(primera).map((r) => r.id);
  const final = primera.rounds[primera.rounds.length - 1][0];
  const finalists = [primera.champion, final.winner === final.a ? final.b : final.a];
  const lib = [...new Set([...finalists, ...table])].slice(0, CAREER.libPlaces);
  const sud = table.filter((id) => !lib.includes(id)).slice(0, CAREER.sudPlaces);
  const down = table.slice(-CAREER.relegatedFromA);
  const up = b.promoted;

  const user = career.userId;
  addRecords(career, leagueMatches(league));
  const entry = {
    season: career.season, club: user, division, objective: career.objective, cup: null, cupResult: null,
    champion: false, promoted: false, relegated: false, playoffs: false, nextCup: null,
  };
  if (division === 'A') {
    entry.position = table.indexOf(user) + 1;
    entry.champion = primera.champion === user;
    entry.relegated = down.includes(user);
    if (entry.champion) career.trophies.push({ season: career.season, kind: 'primera', club: user });
  } else {
    const zone = league.zones.A.includes(user) ? 'A' : 'B';
    entry.position = standings(league, zone).findIndex((r) => r.id === user) + 1;
    entry.zone = zone;
    entry.playoffs = entry.position <= LEAGUE_B.reducidoTo;
    entry.promoted = up.includes(user);
    entry.champion = b.champion === user;
    entry.relegated = b.relegated.includes(user);
    if (entry.champion) career.trophies.push({ season: career.season, kind: 'b', club: user });
  }
  if (lib.includes(user)) entry.nextCup = 'lib';
  else if (sud.includes(user)) entry.nextCup = 'sud';

  // The board's verdict and the prestige the season is worth.
  const p = CAREER.prestige;
  entry.objectiveMet = objectiveMet(career.objective, entry);
  let points = entry.objectiveMet ? p.objectiveMet : p.objectiveFailed;
  if (entry.champion && division === 'A') points += p.league;
  if (entry.promoted) points += p.promotion;
  entry.prestige = points;
  addPrestige(career, points);
  career.failedInRow = entry.objectiveMet ? 0 : career.failedInRow + 1;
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
  // This season's cup (the places won last season).
  const kind = career.cups.lib.includes(user) ? 'lib' : career.cups.sud.includes(user) ? 'sud' : null;
  if (kind) startCup(career, kind);
  else endSeason(career);
  saveCareer(career);
}

function startCup(career, kind) {
  career.phase = 'cup';
  career.cupKind = kind;
  career.history[career.history.length - 1].cup = kind;
  saveClubCup(newClubCup(kind, career.userId, {
    difficulty: career.difficulty, hazards: career.hazards, argentine: career.cups[kind], storage: CAREER_CUP,
  }));
}

// The cup is over: how far the club got, a trophy and prestige if it won it, and winning
// the Gran Conquista gives a place in next season's Gloria Eterna.
function finishCup(career, cup) {
  const user = career.userId;
  const entry = career.history[career.history.length - 1];
  entry.cupResult = cupResult(cup);
  addRecords(career, cupMatches(cup));
  if (cup.champion === user) {
    career.trophies.push({ season: career.season, kind: cup.kind, club: user });
    const points = CAREER.prestige[cup.kind];
    entry.prestige += points;
    addPrestige(career, points);
    if (cup.kind === 'sud' && !career.nextCups.lib.includes(user)) {
      career.nextCups.lib.push(user);
      career.nextCups.sud = career.nextCups.sud.filter((id) => id !== user);
    }
  }
  endSeason(career);
  saveCareer(career);
}

// The season is over: the board decides whether the coach stays, and other clubs call.
function endSeason(career) {
  career.phase = 'summary';
  const entry = currentEntry(career);
  if (career.failedInRow >= CAREER.firedAfter) {
    entry.fired = true;
    career.fired = true;
  }
  career.offers = makeOffers(career);
  // Every few seasons, the World Cup.
  const wc = CAREER.worldCup;
  if (career.season % wc.every === 0) {
    career.worldCup = { season: career.season, nations: worldCupNations(career.prestige), status: 'offered' };
  }
}

// ---------- the World Cup ----------

// The nations the coach can pick: all of them with a lot of prestige, the weaker half
// with some, only a few of the weakest with little.
export function worldCupNations(prestige) {
  const wc = CAREER.worldCup;
  const byStrength = [...NATIONS].sort((x, y) => y.strength - x.strength).map((n) => n.id);
  if (prestige >= wc.all) return byStrength;
  if (prestige >= wc.half) return byStrength.slice(Math.floor(byStrength.length / 2));
  return byStrength.slice(-wc.few);
}

// 'all' | 'half' | 'few': how many nations the prestige opened.
export function worldCupTier(prestige) {
  const wc = CAREER.worldCup;
  if (prestige >= wc.all) return 'all';
  return prestige >= wc.half ? 'half' : 'few';
}

// The coach picked a nation: a 48-team World Cup with groups, like the nations cup.
export function startWorldCup(career, nationId) {
  if (career.worldCup?.status !== 'offered' || !career.worldCup.nations.includes(nationId)) return;
  saveCup(newCup(nationId, {
    format: 'groups', size: 48, difficulty: career.difficulty, hazards: career.hazards, storage: WORLD_CUP,
  }));
  career.worldCup.status = 'playing';
  career.worldCup.nation = nationId;
  saveCareer(career);
}

function finishWorldCup(career, cup) {
  const wc = career.worldCup;
  wc.status = 'done';
  wc.result = cup.champion === cup.userId ? 'champion' : worldCupReach(cup);
  if (cup.champion === cup.userId) {
    career.trophies.push({ season: wc.season, kind: 'world', nation: wc.nation });
    addPrestige(career, CAREER.worldCup.prestige);
  }
  saveCareer(career);
}

// How far the nation got: the name of the last knockout round it played, or the groups.
function worldCupReach(cup) {
  const rounds = cup.rounds.filter((r) => r.some((m) => m.a === cup.userId || m.b === cup.userId));
  if (!rounds.length) return 'groups';
  return `round.${rounds[rounds.length - 1].length * 2}`;
}

export function worldCupName(result) {
  return result.startsWith('round.') ? roundName(Number(result.slice(6))) : null;
}

export function careerWorldCup() {
  return loadCup(WORLD_CUP);
}

// ---------- the club's newspaper ----------

// A headline between matchdays: { title, text, sub } as [key, params] pairs. Classics
// coming up go first, then the last result; the line underneath is about the table (and
// the rumours when the board is already unhappy).
export function careerNews(career, league) {
  const club = TEAM_BY_ID[career.userId].short;
  const user = career.userId;
  const news = {};
  const next = nextUserMatch(league);
  const rival = next ? (next.home === user ? next.away : next.home) : null;
  const last = lastUserMatch(league);
  if (!last) {
    news.title = ['news.start.title', { season: career.season }];
    news.text = ['news.start.text', { club, objective: `career.obj.${career.objective}` }];
  } else if (rival && isClassicMatch(user, rival)) {
    news.title = ['news.classic.title', {}];
    news.text = ['news.classic.text', { club, rival: TEAM_BY_ID[rival].short }];
  } else {
    const r = TEAM_BY_ID[last.rival].short;
    const kind = last.gf - last.ga >= 3 ? 'thrash' : last.gf > last.ga ? 'win' : last.gf === last.ga ? 'draw' : 'loss';
    news.title = [`news.${kind}.title`, {}];
    news.text = [`news.${kind}.text`, { club, rival: r, gf: last.gf, ga: last.ga }];
  }
  if (league.stage === 'zones' && league.results.length) {
    const zone = userZone(league);
    const table = standings(league, zone);
    const pos = table.findIndex((row) => row.id === user) + 1;
    let key = 'news.table.mid';
    if (pos <= 2) key = 'news.table.top';
    else if (pos > table.length - 3) key = career.failedInRow >= 1 ? 'news.table.rumours' : 'news.table.bottom';
    news.sub = [key, { pos }];
  } else if (league.stage === 'playoffs') {
    news.sub = [league.eliminated ? 'news.playoffs.out' : 'news.playoffs.in', {}];
  }
  return news;
}

// The user's last match of the league: { gf, ga, rival }, or null before the first one.
function lastUserMatch(league) {
  const user = league.userId;
  for (let i = league.rounds.length - 1; i >= 0; i--) {
    const m = league.rounds[i].find((x) => (x.a === user || x.b === user) && x.ag !== null);
    if (m) return m.a === user ? { gf: m.ag, ga: m.bg, rival: m.b } : { gf: m.bg, ga: m.ag, rival: m.a };
  }
  for (let i = league.results.length - 1; i >= 0; i--) {
    const m = league.results[i].find((x) => x.home === user || x.away === user);
    if (m) return m.home === user ? { gf: m.hg, ga: m.ag, rival: m.away } : { gf: m.ag, ga: m.hg, rival: m.home };
  }
  return null;
}

// Clubs that want the coach: the better the prestige, the stronger they can be. A sacked
// coach gets them too (and has to take one).
export function makeOffers(career) {
  const { count, pool, baseStrength, perPrestige } = CAREER.offers;
  const top = baseStrength + perPrestige * career.prestige;
  const clubs = [...career.divisions.A, ...career.divisions.B]
    .filter((id) => id !== career.userId && TEAM_BY_ID[id])
    .sort((x, y) => TEAM_BY_ID[y].strength - TEAM_BY_ID[x].strength);
  let candidates = clubs.filter((id) => TEAM_BY_ID[id].strength <= top).slice(0, pool);
  if (candidates.length < count) candidates = clubs.slice(-pool);
  const picked = [];
  while (picked.length < count && candidates.length) {
    picked.push(candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0]);
  }
  return picked.sort((x, y) => TEAM_BY_ID[y].strength - TEAM_BY_ID[x].strength);
}

// ---------- records ----------

function emptyRecords() {
  return {
    played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, bestWin: null,
    winStreak: 0, bestWinStreak: 0, unbeaten: 0, bestUnbeaten: 0,
  };
}

// The user's matches of a finished league, in the order they were played: [{ gf, ga, rival }].
function leagueMatches(league) {
  const user = league.userId;
  const list = [];
  for (const round of league.results) {
    for (const m of round) {
      if (m.home === user) list.push({ gf: m.hg, ga: m.ag, rival: m.away });
      else if (m.away === user) list.push({ gf: m.ag, ga: m.hg, rival: m.home });
    }
  }
  for (const round of league.rounds) list.push(...tieMatches(round, user));
  return list;
}

function cupMatches(cup) {
  const user = cup.userId;
  const list = tieMatches(cup.prelim ?? [], user);
  for (const md of cup.groupResults) {
    for (const m of md) {
      if (m.home === user) list.push({ gf: m.hg, ga: m.ag, rival: m.away });
      else if (m.away === user) list.push({ gf: m.ag, ga: m.hg, rival: m.home });
    }
  }
  for (const round of cup.rounds) list.push(...tieMatches(round, user));
  return list;
}

// Knockout ties the user played. A draw settled on penalties counts as a draw.
function tieMatches(ties, user) {
  return ties.filter((m) => (m.a === user || m.b === user) && m.ag !== null).map((m) => (m.a === user
    ? { gf: m.ag, ga: m.bg, rival: m.b }
    : { gf: m.bg, ga: m.ag, rival: m.a }));
}

function addRecords(career, matches) {
  const r = career.records;
  for (const m of matches) {
    r.played++;
    r.gf += m.gf;
    r.ga += m.ga;
    if (m.gf > m.ga) {
      r.won++;
      r.winStreak++;
      r.unbeaten++;
      const best = r.bestWin;
      if (!best || m.gf - m.ga > best.gf - best.ga || (m.gf - m.ga === best.gf - best.ga && m.gf > best.gf)) {
        r.bestWin = { gf: m.gf, ga: m.ga, rival: m.rival, season: career.season };
      }
    } else if (m.gf === m.ga) {
      r.drawn++;
      r.winStreak = 0;
      r.unbeaten++;
    } else {
      r.lost++;
      r.winStreak = 0;
      r.unbeaten = 0;
    }
    r.bestWinStreak = Math.max(r.bestWinStreak, r.winStreak);
    r.bestUnbeaten = Math.max(r.bestUnbeaten, r.unbeaten);
  }
}

// How far the user got in a cup: 'champion', 'final', 'semis', 'quarters', 'r16', 'groups'
// or 'prelim'.
function cupResult(cup) {
  if (cup.champion === cup.userId) return 'champion';
  const rounds = cup.rounds.filter((r) => r.some((m) => m.a === cup.userId || m.b === cup.userId));
  if (rounds.length) return ['r16', 'quarters', 'semis', 'final'][rounds.length - 1];
  return cup.groups.some((g) => g.teams.includes(cup.userId)) ? 'groups' : 'prelim';
}

// Next season, staying at the club or taking one of the offers (newClub). A sacked coach
// has to take one.
export function nextSeason(career, newClub = null) {
  if (career.status !== 'playing' || career.phase !== 'summary') return;
  if (career.fired && !newClub) return;
  if (newClub && newClub !== career.userId) {
    career.userId = newClub;
    career.failedInRow = 0;
  }
  career.fired = false;
  career.offers = null;
  career.worldCup = null;
  clearCup(WORLD_CUP);
  career.season++;
  career.cups = career.nextCups ?? career.cups;
  career.nextCups = null;
  startSeason(career);
}

// The last season's history entry (the one being played, or the one just finished).
export function currentEntry(career) {
  return career.history[career.history.length - 1] ?? null;
}

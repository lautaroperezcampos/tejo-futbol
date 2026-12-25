// Career mode: the user is the coach of a club (Primera, B Nacional or one of their own)
// and plays season after season. Each season is the club's league (saved under
// LEAGUE_KEYS.career) and, if the club qualified the season before, one of the two club
// cups (src/cup/clubCup.js, saved under CAREER_CUP), both at the same time: the calendar
// (src/career/calendar.js) says which one plays next. In the first season the clubs of the
// last real cups are in them. The other division is simulated, so clubs go up and down on
// both sides.
//   Primera: the playoff finalists and the next best of the whole table (CAREER.libPlaces
//     in all, the last one through the preliminary round) go to next season's Copa Gloria
//     Eterna; the next CAREER.sudPlaces to the Copa Sudamérica. The last
//     CAREER.relegatedFromA of the whole table go down to the B.
//   B Nacional: the two promoted clubs go up. If the user's club goes down from the B, the
//     career is over.
//   Winning the Sudamérica also gives a place in next season's Libertad.
// Every season the board sets an objective, by how strong the club is in its division;
// meeting it (and winning things) gives prestige. Missing it CAREER.firedAfter times in a
// row gets the coach sacked. At the end of each season other clubs make offers (better
// ones with more prestige): the coach can take one, or stay (unless sacked). The trophy
// cabinet keeps the titles and the records (wins, goals, streaks, biggest win).
// Every CAREER.worldCup.every seasons the coach is called to the World Cup (the nations cup,
// 48 teams, saved under WORLD_CUP): which nations they can pick depends on the prestige.
// Between matchdays the club's newspaper has a headline (careerNews).
// A club of another country's league (src/league/worldTeams.js) plays that league, with
// its own system; its places (spots in WORLD_RULES) go to that continent's cups: the Copa
// Libertad / Copa Sudamérica (src/cup/clubCup.js) or the Copa de Campeones / Copa Europa
// (src/cup/tournament.js). Those leagues have no second division: going down there gets
// the coach sacked. Offers come from clubs of every league.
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
  nextUserMatch as nextClubCupMatch, simulateToEnd as simulateClubCup,
} from '../cup/clubCup.js';
import { ARG_LIB, ARG_SUD, cupClubs } from '../cup/clubs.js';
import {
  newTournament, loadTournament, saveTournament, euroCupClubs, EURO_KINDS,
  nextUserMatch as nextTournamentMatch, simulateToEnd as simulateTournament, simulateRound as simulateTournamentRound,
} from '../cup/tournament.js';
import { mainStandings, simulateToEnd as simulateLeague } from '../league/league.js';
import { nextCompetition, currentWeek, seasonCalendar } from './calendar.js';
import { WORLD_LEAGUES, WORLD_LEAGUE_BY_ID } from '../league/worldTeams.js';
import { CAREER, LEAGUE_B, WORLD_RULES } from '../config.js';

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
      records: emptyRecords(), worldCup: null, newsSeen: null, abroadCups: null, nextAbroad: null, ...career,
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

// The clubs a career can start with: Primera, B, the user's own and every other league's.
export function careerClubs() {
  return [...TEAMS, ...B_TEAMS, ...CUSTOM_CLUBS, ...WORLD_LEAGUES.flatMap((l) => l.teams.map((id) => TEAM_BY_ID[id]))];
}

// The other country's league a club plays in (its id in WORLD_LEAGUES), or null for the
// Argentine ones.
export function clubLeague(id) {
  return WORLD_LEAGUES.find((league) => league.teams.includes(id))?.id ?? null;
}

// A league's continental places from its table (ids, best first): { lib, sud } or { ucl, uel }.
function placesFrom(country, order) {
  const places = {};
  let from = 0;
  for (const [kind, n] of Object.entries(WORLD_RULES[country].spots)) {
    places[kind] = order.slice(from, from + n);
    from += n;
  }
  return places;
}

// Before a season has been played there: in South America, the clubs that are in the cups'
// own lists (the last real ones, src/cup/clubs.js); in Europe, the strongest.
function firstPlaces(country) {
  const order = [...WORLD_LEAGUE_BY_ID[country].teams].sort((x, y) => TEAM_BY_ID[y].strength - TEAM_BY_ID[x].strength);
  const places = placesFrom(country, order);
  for (const kind of ['lib', 'sud']) {
    if (places[kind]) places[kind] = order.filter((id) => cupClubs(kind).includes(id));
  }
  return { country, order, places };
}

// The cup the user's club plays this season (places won last season), or null.
export function seasonCupKind(career) {
  const user = career.userId;
  if (clubLeague(user)) {
    const places = career.abroadCups?.places ?? {};
    return Object.keys(places).find((kind) => places[kind].includes(user)) ?? null;
  }
  return career.cups.lib.includes(user) ? 'lib' : career.cups.sud.includes(user) ? 'sud' : null;
}

// The cup the club has won a place in for next season, or null.
export function nextCupKind(career) {
  const user = career.userId;
  if (clubLeague(user)) {
    const places = career.nextAbroad?.country === clubLeague(user) ? career.nextAbroad.places : {};
    return Object.keys(places).find((kind) => places[kind].includes(user)) ?? null;
  }
  if (!career.nextCups) return null;
  return career.nextCups.lib.includes(user) ? 'lib' : career.nextCups.sud.includes(user) ? 'sud' : null;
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
    records: emptyRecords(), worldCup: null, newsSeen: null, abroadCups: null, nextAbroad: null,
  };
  startSeason(career);
  return career;
}

// 'A' (Primera), 'B' (B Nacional) or 'W' (another country's league).
export function userDivision(career) {
  if (clubLeague(career.userId)) return 'W';
  return career.divisions.A.includes(career.userId) ? 'A' : 'B';
}

function startSeason(career) {
  const division = userDivision(career);
  for (const kind of ['lib', 'sud']) clearClubCup(kind, CAREER_CUP);
  if (division === 'W') {
    const country = clubLeague(career.userId);
    // The places of this season's cups: last season's table, if it was this league.
    if (career.abroadCups?.country !== country) career.abroadCups = firstPlaces(country);
    saveLeague(newLeague(career.userId, career.difficulty, career.hazards, { format: 'world', country, storage: CAREER_LEAGUE }));
  } else {
    saveLeague(newLeague(career.userId, career.difficulty, career.hazards, {
      format: division === 'A' ? 'primera' : 'b', teams: career.divisions[division], storage: CAREER_LEAGUE,
    }));
  }
  career.phase = 'league';
  career.objective = boardObjective(career);
  career.calendar = true;
  career.cupFrom = 0;
  career.cupKind = seasonCupKind(career);
  if (career.cupKind) createCup(career, career.cupKind);
  saveCareer(career);
}

// ---------- the board's objective ----------

// 'champion' | 'cup' | 'stay' in the Primera; 'promotion' | 'playoffs' | 'stay' in the B.
// It depends on where the club ranks in strength within its division.
export function boardObjective(career) {
  const division = userDivision(career);
  if (division === 'W') {
    // Another country: by its strength among that league's clubs.
    const country = clubLeague(career.userId);
    const rank = [...WORLD_LEAGUE_BY_ID[country].teams]
      .sort((x, y) => TEAM_BY_ID[y].strength - TEAM_BY_ID[x].strength)
      .indexOf(career.userId) + 1;
    const places = Object.values(WORLD_RULES[country].spots).reduce((a, b) => a + b, 0);
    if (rank <= CAREER.objectiveRanks.W.champion) return 'champion';
    return rank <= places ? 'cup' : 'stay';
  }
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
  if (!career.cupKind) return null;
  return EURO_KINDS.includes(career.cupKind) ? loadTournament(career.cupKind, CAREER_CUP) : loadClubCup(career.cupKind, CAREER_CUP);
}

// Careers saved before the calendar played the cup after the league: if the league is still
// on, its cup starts now, with its matches spread over what's left of the season.
function addCalendar(career) {
  if (career.calendar || career.phase !== 'league') return;
  const league = careerLeague();
  if (!league) return;
  career.calendar = true;
  career.cupFrom = currentWeek(career, league);
  career.cupKind = seasonCupKind(career);
  if (career.cupKind) createCup(career, career.cupKind);
  saveCareer(career);
}

// Plays the league or the cup without the user while they have no match in it: they're
// out, or they rest a round.
function playWithoutUser(career, league, cup) {
  if (league && !leagueOver(league) && !nextUserMatch(league)) simulateLeague(league);
  if (!cup) return;
  const euro = EURO_KINDS.includes(career.cupKind);
  const next = euro ? nextTournamentMatch : nextClubCupMatch;
  while (!cupOver(cup) && !next(cup)) {
    if (!euro) simulateClubCup(cup);
    else if (cup.eliminated) simulateTournament(cup);
    else simulateTournamentRound(cup);
  }
}

// What the user plays next: 'league', 'cup' or null. Screens of the league and the cup use
// it to know if it's their turn.
export function careerTurn() {
  const career = loadCareer();
  if (!career || career.phase !== 'league' || !career.calendar) return null;
  return nextCompetition(career, careerLeague(), careerCup(career));
}

// The screen where the career goes on, [scene, data]: the competition that plays next, or
// the hub when the season (or the career) is over.
export function careerNext() {
  const career = loadCareer();
  if (!career) return ['Menu', {}];
  syncCareer(career);
  const turn = careerTurn();
  if (turn === 'league') return ['League', { storage: CAREER_LEAGUE }];
  if (turn === 'cup') return cupScreen(career);
  return ['Career', {}];
}

export function cupScreen(career) {
  return [EURO_KINDS.includes(career.cupKind) ? 'Tournament' : 'ClubCup', { kind: career.cupKind, storage: CAREER_CUP }];
}

export function careerCalendar(career) {
  return seasonCalendar(career, careerLeague(), careerCup(career));
}

// Moves the career on (CareerScene calls it every time it opens): plays what the user isn't
// in and, when both the league and the cup have ended, finishes the season. Returns true if
// something changed.
export function syncCareer(career) {
  if (career.status !== 'playing') return false;
  addCalendar(career);
  if (career.phase === 'league') {
    const league = careerLeague();
    const cup = careerCup(career);
    playWithoutUser(career, league, cup);
    if (league && leagueOver(league) && (!cup || cupOver(cup))) {
      finishLeague(career, league, cup);
      return true;
    }
  } else if (career.phase === 'cup') {
    // A career from before the calendar, in its cup (the league is already in the records).
    const cup = careerCup(career);
    if (cup && cupOver(cup)) {
      addRecords(career, playedMatches(career).filter((m) => m.comp === 'cup'));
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

// The league and the cup are over: the other division is simulated, promotions and
// relegations are applied, next season's cup places are worked out, and then the cup.
function finishLeague(career, league, cup) {
  addRecords(career, playedMatches(career));
  const division = userDivision(career);
  if (division === 'W') {
    finishWorldLeague(career, league, cup);
    return;
  }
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
  if (cup) finishCup(career, cup);
  else endSeason(career);
  saveCareer(career);
}

// Another country's league is over: its places for next season's cups, the trophy and
// the board's verdict (going down there gets the coach sacked: there's no B to go to).
function finishWorldLeague(career, league, cup) {
  const user = career.userId;
  const country = clubLeague(user);
  const order = mainStandings(league).map((r) => r.id);
  const places = placesFrom(country, order);
  const entry = {
    season: career.season, club: user, division: 'W', country, objective: career.objective, cup: null, cupResult: null,
    position: order.indexOf(user) + 1, champion: league.champion === user || league.champion2 === user,
    promoted: false, relegated: (league.relegated ?? []).includes(user), playoffs: false, nextCup: null,
  };
  entry.nextCup = Object.keys(places).find((kind) => places[kind].includes(user)) ?? null;
  if (entry.champion) career.trophies.push({ season: career.season, kind: 'league', country, club: user });
  const p = CAREER.prestige;
  entry.objectiveMet = objectiveMet(career.objective, entry);
  let points = entry.objectiveMet ? p.objectiveMet : p.objectiveFailed;
  if (entry.champion) points += p.league;
  entry.prestige = points;
  addPrestige(career, points);
  career.failedInRow = entry.objectiveMet ? 0 : career.failedInRow + 1;
  career.history.push(entry);
  career.nextAbroad = { country, order, places };
  if (cup) finishCup(career, cup);
  else endSeason(career);
  saveCareer(career);
}

function createCup(career, kind) {
  const settings = { difficulty: career.difficulty, hazards: career.hazards, storage: CAREER_CUP };
  if (EURO_KINDS.includes(kind)) {
    // The European cups take this league's clubs from the career's table.
    const { country, order } = career.abroadCups;
    saveTournament(newTournament({ kind, userId: career.userId, teams: euroCupClubs(kind, { [country]: order }), ...settings }));
    return;
  }
  const argentine = userDivision(career) === 'W' ? null : career.cups[kind];
  saveClubCup(newClubCup(kind, career.userId, { ...settings, argentine }));
}

// The cup is over: how far the club got, a trophy and prestige if it won it, and winning
// the Sudamérica gives a place in next season's Libertad.
function finishCup(career, cup) {
  const user = career.userId;
  const entry = career.history[career.history.length - 1];
  entry.cup = cup.kind;
  entry.cupResult = cupResult(cup);
  if (cup.champion === user) {
    career.trophies.push({ season: career.season, kind: cup.kind, club: user });
    const points = CAREER.prestige[cup.kind];
    entry.prestige += points;
    addPrestige(career, points);
    // Winning the second cup gives a place in next season's big one.
    const abroad = career.nextAbroad?.country === clubLeague(user) ? career.nextAbroad.places : null;
    const [big, second] = abroad ? Object.keys(abroad) : ['lib', 'sud'];
    const places = abroad ?? career.nextCups;
    if (places && cup.kind === second && !places[big].includes(user)) {
      places[big].push(user);
      places[second] = places[second].filter((id) => id !== user);
    }
  }
  endSeason(career);
  saveCareer(career);
}

// The season is over: the board decides whether the coach stays, and other clubs call.
function endSeason(career) {
  career.phase = 'summary';
  const entry = currentEntry(career);
  if (career.failedInRow >= CAREER.firedAfter || (entry.division === 'W' && entry.relegated)) {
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
  const clubs = [...career.divisions.A, ...career.divisions.B, ...WORLD_LEAGUES.flatMap((l) => l.teams)]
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

// The user's matches of the season (league and cup), in the order they were played:
// [{ comp, gf, ga, rival }]. A match settled on penalties counts as a draw.
function playedMatches(career) {
  return careerCalendar(career).filter((e) => e.played).map(({ comp, userIsHome, hg, ag, rival }) => ({
    comp, rival, gf: userIsHome ? hg : ag, ga: userIsHome ? ag : hg,
  }));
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

// How far the user got (or is) in a cup: 'champion', 'final', 'semis', 'quarters', 'r16', 'groups'
// or 'prelim'.
export function cupResult(cup) {
  if (cup.champion === cup.userId) return 'champion';
  const rounds = cup.rounds.filter((r) => r.some((m) => m.a === cup.userId || m.b === cup.userId));
  if (rounds.length) {
    const last = rounds[rounds.length - 1];
    if (cup.playoffFirst && last === cup.rounds[0]) return 'playoff';
    return { 1: 'final', 2: 'semis', 4: 'quarters', 8: 'r16' }[last.length];
  }
  if (cup.format === 'swiss') return 'leaguePhase';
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
  // Another country's places carry over (startSeason works them out again for a new country).
  if (career.nextAbroad) career.abroadCups = career.nextAbroad;
  career.nextAbroad = null;
  startSeason(career);
}

// The last season's history entry (the one being played, or the one just finished).
export function currentEntry(career) {
  return career.history[career.history.length - 1] ?? null;
}

// The career's calendar: the league and the cup are played at the same time, the league on
// Sundays and the cup on the Wednesdays in between, on real dates (February to November in
// South America, August to May in Europe; CAREER.calendar in src/config.js).
// Each competition has its slots, in order: a league matchday or playoff round, a cup
// matchday, a leg... Every slot has a fixed date from the start of the season, played or
// not, so the user's next match is just the competition whose next slot comes first.
// This file only reads the league and the cup; src/career/career.js moves them on.
import { CAREER, WORLD_RULES } from '../config.js';
import {
  isB, isWorld, worldSystem, worldPhases, isFinished as leagueOver, isClassicMatch,
} from '../league/league.js';
import { isFinished as clubCupOver, GROUP_SCHEDULE } from '../cup/clubCup.js';
import { roundName } from '../cup/cup.js';
import { isNeutral } from '../cup/hosts.js';
import { t } from '../i18n.js';

const DAY = 24 * 60 * 60 * 1000;
// The club cups (src/cup/clubCup.js): 2 legs of the preliminary round, 6 group matchdays,
// 2 legs of each round up to the semi-finals and the final. The European ones
// (src/cup/tournament.js): 8 matchdays, the playoff round and four more, single matches.
const CLUB_CUP = { groups: 2, knockout: 8, total: 15 };
const EURO = { knockout: 8, total: 13 };
const isEuro = (cup) => cup.format === 'swiss';

// ---------- slots ----------

// Rounds after the league's matchdays (at most).
function playoffRounds(league) {
  if (!isWorld(league)) return 4;
  return { colombia: 1, uruguay: 2 }[worldSystem(league)] ?? 0;
}

// Colombia's groups are drawn when its first phase ends: 6 matchdays still to come.
function groupsToCome(league) {
  return isWorld(league) && worldSystem(league) === 'colombia' && worldPhases(league).length === 1 ? 6 : 0;
}

export function leagueSlots(league) {
  return league.schedule.length + groupsToCome(league) + playoffRounds(league);
}

// The slot the league plays next.
export function leagueStep(league) {
  if (leagueOver(league)) return leagueSlots(league);
  return league.stage === 'zones' ? league.round : league.schedule.length + league.rounds.length - 1;
}

export function cupSlots(cup) {
  return isEuro(cup) ? EURO.total : CLUB_CUP.total;
}

export function cupStep(cup) {
  if (clubCupOver(cup)) return cupSlots(cup);
  if (isEuro(cup)) return cup.stage === 'knockout' ? EURO.knockout + cup.rounds.length - 1 : cup.groupRound;
  if (cup.stage === 'prelim') return cup.prelim[0].l1 ? 1 : 0;
  if (cup.stage === 'groups') return CLUB_CUP.groups + cup.groupRound;
  const round = cup.rounds[cup.rounds.length - 1];
  return CLUB_CUP.knockout + (cup.rounds.length - 1) * 2 + (round[0].l1 ? 1 : 0);
}

// ---------- dates ----------

// Dates are plain numbers (UTC midnight), so a phone's time zone never moves them.
function seasonStart(career, league) {
  const { firstYear, europe, america } = CAREER.calendar;
  const isEurope = isWorld(league) && 'ucl' in WORLD_RULES[league.country].spots;
  const { month, weeks } = isEurope ? europe : america;
  const first = new Date(Date.UTC(firstYear + career.season - 1, month, 1));
  const sunday = first.getTime() + ((7 - first.getUTCDay()) % 7) * DAY;
  // One league match a week at most: the longest seasons (Paraguay's) take a bit longer.
  return { sunday, weeks: Math.max(weeks, leagueSlots(league)) };
}

function leagueWeek(slot, slots, weeks) {
  return Math.round((slot * (weeks - 1)) / Math.max(1, slots - 1));
}

export function leagueDate(career, league, slot) {
  const { sunday, weeks } = seasonStart(career, league);
  return sunday + leagueWeek(slot, leagueSlots(league), weeks) * 7 * DAY;
}

// cupFrom: the week the cup starts (0, except in careers from before the calendar, whose
// cup starts halfway through the season).
export function cupDate(career, league, cup, slot) {
  const { sunday, weeks } = seasonStart(career, league);
  const from = career.cupFrom ?? 0;
  const gap = Math.max(1, (weeks - 1 - from) / cupSlots(cup));
  const week = from + 1 + Math.floor((slot + 0.3) * gap);
  return sunday + (week * 7 - 4) * DAY;
}

// The week of the season the league is in.
export function currentWeek(career, league) {
  const { weeks } = seasonStart(career, league);
  const slots = leagueSlots(league);
  return leagueWeek(Math.min(leagueStep(league), slots - 1), slots, weeks);
}

// Which competition plays next: 'league', 'cup' or null (both are over).
export function nextCompetition(career, league, cup) {
  const l = league && !leagueOver(league) ? leagueDate(career, league, leagueStep(league)) : Infinity;
  const c = cup && !clubCupOver(cup) ? cupDate(career, league, cup, cupStep(cup)) : Infinity;
  if (l === Infinity && c === Infinity) return null;
  return c < l ? 'cup' : 'league';
}

// ---------- the user's matches ----------

function leagueRoundName(league, index) {
  if (isWorld(league)) {
    if (worldSystem(league) === 'uruguay' && index === 0) return t('world.semi');
    return t('world.final');
  }
  if (isB(league)) return t(['leagueB.round1', 'leagueB.qf', 'leagueB.sf', 'leagueB.reducidoFinal'][index]);
  return roundName(16 >> index);
}

function leagueEvents(career, league) {
  const user = league.userId;
  const list = [];
  const add = (slot, label, m) => list.push({ comp: 'league', slot, date: leagueDate(career, league, slot), label, ...m });
  league.schedule.forEach((round, i) => {
    const pair = round.find(([h, a]) => h === user || a === user);
    if (!pair) return;
    const played = league.results[i]?.find((m) => m.home === user || m.away === user);
    const phase = worldPhases(league).find((p) => i < p.to);
    const n = i - (isWorld(league) ? phase.from : 0) + 1;
    const matchday = t('cal.matchday', { n });
    const label = isWorld(league) && phase.key !== 'regular' ? `${t(`world.phase.${phase.key}`)} · ${matchday}` : matchday;
    add(i, label, { home: pair[0], away: pair[1], hg: played?.hg ?? null, ag: played?.ag ?? null });
  });
  const alive = !leagueOver(league) && !league.eliminated && !league.userDone;
  if (groupsToCome(league) && alive) {
    for (let i = 0; i < 6; i++) add(league.schedule.length + i, t('world.phase.groups'), { tbd: true });
  }
  const from = league.schedule.length + groupsToCome(league);
  for (let k = 0; k < playoffRounds(league); k++) {
    const m = league.rounds[k]?.find((x) => x.a === user || x.b === user);
    const label = m?.kind === 'final' && isB(league) ? t('leagueB.finalTitle') : leagueRoundName(league, k);
    if (m) add(from + k, label, { neutral: isNeutral(league.rounds[k], m), home: m.a, away: m.b, hg: m.ag, ag: m.bg, won: m.winner ? m.winner === user : null, pens: m.pens });
    else if (alive && !league.rounds[k]) add(from + k, label, { tbd: true });
  }
  return list;
}

function cupEvents(career, league, cup) {
  const user = cup.userId;
  const list = [];
  const add = (slot, label, m) => list.push({ comp: 'cup', slot, date: cupDate(career, league, cup, slot), label, ...m });
  const alive = !clubCupOver(cup) && !cup.eliminated;
  // Both legs of a tie (the first one at b's ground), or its only match.
  const addTie = (slot, name, m, neutral = false) => {
    if (m.legs !== 2) {
      add(slot, name, { neutral, home: m.a, away: m.b, hg: m.ag, ag: m.bg, won: m.winner ? m.winner === user : null, pens: m.pens });
      return;
    }
    const leg = (n) => t('clubCup.withLeg', { name, leg: t(`clubCup.leg${n}`) });
    add(slot, leg(1), { home: m.b, away: m.a, hg: m.l1?.bg ?? null, ag: m.l1?.ag ?? null });
    add(slot + 1, leg(2), { home: m.a, away: m.b, hg: m.l2?.ag ?? null, ag: m.l2?.bg ?? null, through: m.winner ? m.winner === user : null });
  };
  const tieOf = (ties) => ties?.find((m) => m.a === user || m.b === user);
  const result = (i) => cup.groupResults[i]?.find((m) => m.home === user || m.away === user);

  if (isEuro(cup)) {
    cup.schedule.forEach((day, i) => {
      const pair = day.find(([a, b]) => a === user || b === user);
      if (pair) add(i, t('cal.matchday', { n: i + 1 }), { home: pair[0], away: pair[1], hg: result(i)?.hg ?? null, ag: result(i)?.ag ?? null });
    });
    for (let k = 0; k < EURO.total - EURO.knockout; k++) {
      const name = k === 0 ? t('tour.playoff') : roundName(32 >> k);
      const m = tieOf(cup.rounds[k]);
      if (m) addTie(EURO.knockout + k, name, m, isNeutral(cup.rounds[k], m));
      else if (alive && !cup.rounds[k]) add(EURO.knockout + k, name, { tbd: true });
    }
    return list;
  }

  const prelim = tieOf(cup.prelim);
  if (prelim) addTie(0, t('clubCup.prelim'), prelim);
  const group = cup.groups.find((g) => g.teams.includes(user));
  for (let i = 0; i < GROUP_SCHEDULE.length; i++) {
    const label = t('cal.groups', { n: i + 1 });
    if (group) {
      const [h, a] = GROUP_SCHEDULE[i].map((p) => p.map((k) => group.teams[k])).find((p) => p.includes(user));
      add(CLUB_CUP.groups + i, label, { home: h, away: a, hg: result(i)?.hg ?? null, ag: result(i)?.ag ?? null });
    } else if (alive) add(CLUB_CUP.groups + i, label, { tbd: true });
  }
  for (let k = 0; k < 4; k++) {
    const slot = CLUB_CUP.knockout + k * 2;
    const name = roundName(16 >> k);
    const m = tieOf(cup.rounds[k]);
    if (m) addTie(slot, name, m, isNeutral(cup.rounds[k], m));
    else if (alive && !cup.rounds[k]) {
      add(slot, name, { tbd: true });
      if (k < 3) add(slot + 1, name, { tbd: true });
    }
  }
  return list;
}

// Every match of the user's season, by date: { comp ('league' | 'cup'), slot, date, label,
// home, away, hg, ag (null until it's played), userIsHome, neutral (the finals), rival, outcome ('win' | 'draw' |
// 'loss' | null), classic, tbd (it depends on getting that far), next }.
export function seasonCalendar(career, league, cup) {
  const list = [...leagueEvents(career, league), ...(cup ? cupEvents(career, league, cup) : [])];
  list.sort((x, y) => x.date - y.date);
  const user = league.userId;
  const comp = nextCompetition(career, league, cup);
  const step = comp === 'cup' ? cupStep(cup) : comp ? leagueStep(league) : -1;
  for (const e of list) {
    if (e.tbd) continue;
    e.userIsHome = e.home === user;
    e.rival = e.userIsHome ? e.away : e.home;
    e.played = e.hg !== null;
    e.classic = e.comp === 'league' && isClassicMatch(e.home, e.away);
    e.next = !e.played && e.comp === comp && e.slot === step;
    if (!e.played) continue;
    const [mine, theirs] = e.userIsHome ? [e.hg, e.ag] : [e.ag, e.hg];
    e.outcome = mine > theirs ? 'win' : mine < theirs ? 'loss' : 'draw';
  }
  return list;
}

// "DOM 14 MAR"
export function dateLabel(date) {
  const d = new Date(date);
  const day = t('cal.weekdays').split(',')[d.getUTCDay()];
  const month = t('cal.months').split(',')[d.getUTCMonth()].slice(0, 3);
  return `${day} ${d.getUTCDate()} ${month}`;
}

// Every club of the game in groups, for the pickers that offer all of them (a normal match
// and the editor): Primera, B Nacional, each other country's league and the user's own.
// A group has its clubs (teams) and how it's shown: an i18n key (label) or a country
// (nation, with its flag).
import { TEAMS, TEAM_BY_ID, CUSTOM_CLUBS } from './teams.js';
import { B_TEAMS } from './teamsB.js';
import { WORLD_LEAGUES } from './worldTeams.js';
import { NATION_BY_ID } from '../cup/nations.js';
import { t } from '../i18n.js';

export function allClubGroups() {
  return [
    { label: 'team.group.primera', flag: 'argentina', teams: TEAMS },
    { label: 'team.group.b', flag: 'argentina', teams: B_TEAMS },
    ...WORLD_LEAGUES.map((league) => ({
      nation: league.nation, flag: league.nation, teams: league.teams.map((id) => TEAM_BY_ID[id]),
    })),
    ...(CUSTOM_CLUBS.length ? [{ label: 'team.group.custom', teams: CUSTOM_CLUBS }] : []),
  ];
}

// The name of a group, as shown on its tab.
export function groupLabel(group) {
  if (group.text) return group.text;
  if (group.nation) return NATION_BY_ID[group.nation]?.short ?? t(`country.${group.nation}`);
  return t(group.label);
}

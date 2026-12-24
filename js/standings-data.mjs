import {API, getJSON, parseStandings} from './data.mjs';

// ESPN franchise IDs, grouped within each conference.
export const divisions = {
  Atlantic: [2, 17, 18, 20, 28],
  Central: [4, 5, 8, 11, 15],
  Southeast: [1, 30, 14, 19, 27],
  Northwest: [7, 16, 25, 22, 26],
  Pacific: [9, 12, 13, 21, 23],
  Southwest: [6, 10, 29, 3, 24]
};

export async function fetchStandings() {
  const raw = await getJSON(API + '/apis/v2/sports/basketball/nba/standings');
  const ranks = parseStandings(raw);
  const teams = [];
  for (const group of raw.children.filter(group => group.isConference)) {
    const conference = /east/i.test(group.name || group.abbreviation) ? 'East' : 'West';
    for (const {team, stats} of group.standings.entries) {
      const rank = ranks[team.id];
      const record = rank.record?.split('-') || [];
      const wins = Number(stats.find(s => s.name === 'wins')?.value ?? record[0]);
      const losses = Number(stats.find(s => s.name === 'losses')?.value ?? record[1]);
      teams.push({
        id: Number(team.id), name: team.displayName, code: team.abbreviation,
        conference, wins, losses, rank: rank.derived ? null : rank.rank
      });
    }
  }
  const ids = new Set(teams.map(team => team.id));
  if (teams.length !== 30 || !Object.values(divisions).flat().every(id => ids.has(id)) ||
      teams.filter(team => team.conference === 'East').length !== 15 ||
      teams.some(team => !Number.isInteger(team.wins) || !Number.isInteger(team.losses))) {
    throw new Error('Incomplete standings');
  }
  return {teams, updatedAt: new Date().toISOString()};
}

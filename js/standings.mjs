import {getJSON} from './data.mjs';
import {esc, teamLogo} from './view.mjs';
import {divisions, fetchStandings} from './standings-data.mjs';

const filters = document.querySelector('#filters');
const refresh = document.querySelector('#refresh');
const updated = document.querySelector('#updated');
let view = 'Conference';
let standings;

const percentage = team => team.wins / (team.wins + team.losses || 1);

function table(title, teams, conference) {
  const official = conference && teams.every(team => team.rank > 0);
  teams.sort((a, b) => official ? a.rank - b.rank : percentage(b) - percentage(a) || a.name.localeCompare(b.name));
  const leader = teams[0];
  let rank;
  const rows = teams.map((team, index) => {
    if (official) rank = team.rank;
    else if (!index || percentage(team) !== percentage(teams[index - 1])) rank = index + 1;
    const behind = (leader.wins - team.wins + team.losses - leader.losses) / 2;
    const zone = conference && rank <= 10 ? (rank <= 6 ? 'playoff' : 'playin') : '';
    const pct = percentage(team).toFixed(3).replace(/^0/, '');
    return `<tr class="${zone}">
      <td>${esc(rank)}</td>
      <th scope="row"><span class="team">${teamLogo(team)}
        <span class="full">${esc(team.name)}</span>
        <span class="short" title="${esc(team.name)}">${esc(team.code)}</span>
      </span></th>
      <td>${team.wins}</td><td>${team.losses}</td><td>${pct}</td><td>${behind || '—'}</td>
    </tr>`;
  });
  return `<section><h2>${title}</h2><table aria-label="${title}">
    <thead><tr><th>#</th><th>TEAM</th><th>W</th><th>L</th><th>PCT</th><th>GB</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></section>`;
}

function render() {
  if (!standings) return;
  const {teams} = standings;
  const conference = ['Conference', 'East', 'West'].includes(view);
  let groups;
  if (view === 'League') groups = [['NBA', [...teams]]];
  else if (view === 'Division') {
    groups = Object.entries(divisions).map(([name, ids]) => [name, teams.filter(team => ids.includes(team.id))]);
  } else {
    const sides = view === 'Conference' ? ['East', 'West'] : [view];
    groups = sides.map(side => [side + 'ern Conference', teams.filter(team => team.conference === side)]);
  }
  document.querySelector('#tables').innerHTML = groups.map(([title, rows]) => table(title, rows, conference)).join('');
  document.querySelector('#legend').hidden = !conference;
  document.querySelector('#note').hidden = false;
}

function show(source) {
  const date = new Date(standings.updatedAt);
  updated.textContent = source + ' · ' + date.toLocaleString(undefined, {dateStyle:'medium', timeStyle:'short'});
  render();
}

async function load() {
  refresh.disabled = true;
  updated.textContent = 'Updating standings…';
  const snapshot = standings ? null : getJSON('./data/standings.json').then(saved => {
    if (!standings && saved.teams?.length === 30) {
      standings = saved;
      show('Saved standings');
    }
  }).catch(() => {}); // A first deployment may have no snapshot yet.
  try {
    standings = await fetchStandings();
    show('ESPN · Updated');
  } catch {
    await snapshot;
    if (standings) show('Saved standings');
    else updated.textContent = 'Standings unavailable. Try Refresh.';
  } finally {
    refresh.disabled = false;
  }
}

filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  view = button.textContent;
  for (const item of filters.children) item.setAttribute('aria-pressed', String(item === button));
  render();
});
refresh.addEventListener('click', load);
load();

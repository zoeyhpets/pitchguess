import {comparePlayers, positionGroups} from './comparison.js';

export const limit = 8;
export const hintThreshold = 3;
export const utcDay = (date = new Date()) => date.toISOString().slice(0, 10);
const dayMs = 86400000;

export function dailyNumber(day, firstDay) {
  return Math.max(1, Math.floor((Date.parse(day) - Date.parse(firstDay)) / dayMs) + 1);
}

export function dailyAnswer(day, version, ids) {
  const sorted = [...ids].sort();
  if (!sorted.length) return null;
  let hash = 2166136261;
  for (const char of version + ':' + day) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return sorted[(hash >>> 0) % sorted.length];
}

export function practiceAnswer(ids, previous, random = Math.random) {
  const alternatives = ids.filter(id => id !== previous);
  const pool = alternatives.length ? alternatives : ids;
  return pool[Math.floor(random() * pool.length)] || null;
}

export function phase(round) {
  if (round.guesses.includes(round.answerId)) return 'won';
  if (round.surrendered === true) return 'surrendered';
  return round.guesses.length === limit ? 'lost' : 'playing';
}

export function surrenderRound(round) {
  return phase(round) === 'playing' ? {...round, surrendered: true} : round;
}

export function submitGuess(round, id, players) {
  if (phase(round) !== 'playing' || !players.has(id) || round.guesses.includes(id)) return round;
  return {...round, guesses: [...round.guesses, id]};
}

export function hintFor(round, players, referenceDate) {
  if (phase(round) !== 'playing' || round.guesses.length < hintThreshold || round.hint) return null;
  const target = players.get(round.answerId);
  const feedback = round.guesses.map(id => comparePlayers(players.get(id), target, referenceDate));
  const hints = [
    ['league', 'League: ' + target.league],
    ['position', 'Position group: ' + positionGroups[target.position]],
    ['nationality', 'Sporting nationality: ' + target.nationality],
    ['club', 'Club: ' + target.club],
    ['age', 'Season age: ' + comparePlayers(target, target, referenceDate).age.value],
    ['shirtNumber', 'Shirt number: ' + target.shirtNumber],
  ];
  return hints.find(([key]) => feedback.every(clue => key === 'position'
    ? clue[key].status === 'miss' : clue[key].status !== 'exact'))?.[1] ?? null;
}

export const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/ß/g, 'ss')
  .replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const searchNames = player => [player.name, ...(player.aliases ?? []), ...(player.fullName ? [player.fullName] : [])].map(normalize);

export function exactPlayerId(players, query) {
  const key = normalize(query);
  if (!key) return null;
  const matches = players.filter(player => searchNames(player).includes(key));
  return matches.length === 1 ? matches[0].id : null;
}

export function playerMatches(players, query, alreadyGuessed = []) {
  const key = normalize(query);
  if (!key) return [];
  const terms = key.split(' ');
  const guessed = new Set(alreadyGuessed);
  const ranked = [];
  for (const player of players) {
    const names = searchNames(player);
    if (names.includes(key)) ranked.push({player, rank: 0});
    else if (names.some(name => name.startsWith(key) || name.includes(' ' + key))) ranked.push({player, rank: 1});
    else if (names.some(name => terms.every(term => name.includes(term)))) ranked.push({player, rank: 2});
  }
  ranked.sort((a, b) => a.rank - b.rank || a.player.name.localeCompare(b.player.name));
  const matches = ranked.map(match => match.player);
  return [...matches.filter(player => !guessed.has(player.id)).slice(0, 20),
    ...matches.filter(player => guessed.has(player.id))];
}

export function shareResult(label, status, rows) {
  const tiles = {exact: '🟩', close: '🟨', miss: '⬛'};
  const columns = ['nationality', 'league', 'club', 'position', 'age', 'shirtNumber'];
  const surrendered = status === 'surrendered';
  const score = (status === 'won' || surrendered ? rows.length : 'X') + '/' + limit;
  const grid = rows.map(row => columns.map(key => tiles[row[key].status]).join(''));
  return ['PITCHGUESS', label + ' — ' + score + (surrendered ? ' · Gave up' : ''), '',
    ...(grid.length ? [...grid, ''] : []),
    '1 Nation · 2 League · 3 Club',
    '4 Position · 5 Age · 6 Number', '',
    '🟩 Exact · 🟨 Close · ⬛ Different'].join('\n');
}

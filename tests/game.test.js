import test from 'node:test';
import assert from 'node:assert/strict';
import {comparePlayers} from '../src/utils/comparison.js';
import {exactPlayerId, dailyAnswer, dailyNumber, hintFor, phase, playerMatches, practiceAnswer, shareResult, submitGuess, utcDay} from '../src/utils/game.js';
import {dailyStats, emptySave, readSave, recordResult, writeSave} from '../src/utils/storage.js';
import roster from '../src/data/players.json' with {type: 'json'};
import meta from '../src/data/datasetMetadata.json' with {type: 'json'};

const day = '2026-09-01';
const target = {id: 'a', name: 'Álex Test', aliases: ['Example'], nationality: 'Spain', continent: 'Europe',
  league: 'La Liga', club: 'Test FC', position: 'CM', positionGroup: 'Midfielder', dateOfBirth: '2000-09-01', shirtNumber: 10};
const players = new Map([[target.id, target], ...Array.from({length: 9}, (_, i) => {
  const id = 'miss-' + i;
  return [id, {...target, id, league: 'Serie A', name: 'Fixture ' + i}];
})]);
const fresh = () => ({answerId: target.id, guesses: [], hint: null, version: 'test-v1'});

test('all categories, same continent and position group', () => {
  const exact = comparePlayers(target, target, day);
  assert.ok(Object.values(exact).every(clue => clue.status === 'exact'));
  const close = comparePlayers({...target, nationality: 'Germany', position: 'CAM'}, target, day);
  assert.equal(close.nationality.status, 'close');
  assert.equal(close.position.status, 'close');
  const miss = comparePlayers({...target, nationality: 'Japan', continent: 'Asia', league: 'Serie A',
    club: 'Other', position: 'GK'}, target, day);
  for (const key of ['nationality', 'league', 'club', 'position']) assert.equal(miss[key].status, 'miss');
});

test('both numerical directions, all thresholds and a birthday boundary', () => {
  for (const delta of [-3, -2, -1, 0, 1, 2, 3]) {
    const guess = {...target, shirtNumber: 10 - delta, dateOfBirth: (2000 + delta) + '-09-01'};
    const clues = comparePlayers(guess, target, day);
    for (const key of ['age', 'shirtNumber']) {
      assert.equal(clues[key].direction, Math.sign(delta));
      assert.equal(clues[key].status, !delta ? 'exact' : Math.abs(delta) <= 2 ? 'close' : 'miss');
    }
  }
  assert.equal(comparePlayers({...target, dateOfBirth: '2000-09-02'}, target, day).age.direction, 1);
});

test('partial, alias, accent and case search; excludes guesses', () => {
  assert.equal(playerMatches([...players.values()], 'aLeX', [])[0].id, 'a');
  assert.equal(playerMatches([...players.values()], 'exam', [])[0].id, 'a');
  assert.deepEqual(playerMatches([...players.values()], 'alex', ['a']), []);
});

test('invalid, duplicate, eight misses, and an eighth-guess win', () => {
  let round = fresh();
  assert.equal(submitGuess(round, 'nope', players), round);
  round = submitGuess(round, 'miss-0', players);
  assert.equal(submitGuess(round, 'miss-0', players), round);
  for (let i = 1; i < 7; i++) round = submitGuess(round, 'miss-' + i, players);
  assert.equal(phase(submitGuess(round, 'a', players)), 'won');
  const lost = submitGuess(round, 'miss-7', players);
  assert.equal(phase(lost), 'lost');
  assert.equal(submitGuess(lost, 'a', players), lost);
});

test('verified hint unlocks after three misses once, without consuming a guess', () => {
  const round = fresh();
  assert.equal(hintFor(round, players, day), null);
  round.guesses.push('miss-0', 'miss-1', 'miss-2');
  assert.equal(hintFor(round, players, day), 'League: La Liga');
  assert.equal(round.guesses.length, 3);
  round.hint = 'League: La Liga';
  assert.equal(hintFor(round, players, day), null);
});

test('UTC selection reproducible on reordered data and practice uses filtered pool', () => {
  assert.equal(utcDay(new Date('2026-12-04T01:00:00+08:00')), '2026-12-03');
  assert.equal(dailyNumber('2026-12-06', '2026-12-04'), 3);
  assert.equal(dailyAnswer(day, 'v1', ['a', 'b', 'c']), dailyAnswer(day, 'v1', ['c', 'a', 'b']));
  assert.equal(practiceAnswer(['a', 'b'], 'a', () => 0), 'b');
  assert.equal(practiceAnswer([], 'a', () => 0), null);
});

test('daily restoration/locking, streaks, practice independence and corrupt save', () => {
  let raw = 'broken';
  const storage = {getItem: () => raw, setItem: (_, value) => {raw = value;}};
  const save = readSave(storage);
  assert.deepEqual(save, emptySave());
  const completed = submitGuess(fresh(), 'a', players);
  save.daily['2026-12-04'] = completed;
  save.daily['2026-12-05'] = {...fresh(), guesses: ['miss-0']};
  save.daily['2026-12-06'] = completed;
  assert.equal(writeSave(storage, save), true);
  const refreshed = readSave(storage);
  assert.equal(phase(refreshed.daily['2026-12-04']), 'won');
  assert.equal(submitGuess(refreshed.daily['2026-12-04'], 'miss-0', players), refreshed.daily['2026-12-04']);
  assert.equal(refreshed.daily['2026-12-05'].guesses.length, 1);
  assert.equal(dailyStats(refreshed.daily, '2026-12-06').won, 2);
  assert.equal(dailyStats(refreshed.daily, '2026-12-06').streak, 1);
  assert.equal(dailyStats(refreshed.daily, '2026-12-08').streak, 0);
  assert.equal(refreshed.practice.played, 0);
  assert.equal(recordResult(refreshed.practice, completed).distribution[0], 1);
});

test('share text uses Guess Log order and includes only public labels and feedback', () => {
  const guess = {...target, nationality: 'Germany', club: 'Other FC', shirtNumber: 18};
  const feedback = comparePlayers(guess, target, day);
  const reordered = Object.fromEntries(Object.entries(feedback).reverse());
  const miss = '🟨🟩⬛🟩🟩⬛';
  const legend = '1 Nation · 2 League · 3 Club\n4 Position · 5 Age · 6 Number\n\n🟩 Exact · 🟨 Close · ⬛ Different';
  const win = shareResult('Daily #037', 'won', [reordered, comparePlayers(target, target, day)]);
  assert.equal(win, `PITCHGUESS\nDaily #037 — 2/8\n\n${miss}\n🟩🟩🟩🟩🟩🟩\n\n${legend}`);
  const loss = shareResult('Unlimited practice', 'lost', Array(8).fill(reordered));
  assert.equal(loss, `PITCHGUESS\nUnlimited practice — X/8\n\n${Array(8).fill(miss).join('\n')}\n\n${legend}`);
});

test('answer pool integrity', () => {
  assert.equal(new Set(roster.map(player => player.id)).size, roster.length);
  assert.deepEqual(roster.filter(player => player.eligibleAsAnswer).map(player => player.id).sort(), [...meta.answerIds].sort());
});

test('season roster has 30 curated answers per league and complete clue fields', () => {
  assert.equal(meta.season, '2026/27');
  assert.equal(roster.length, 2548);
  const leagues = new Map();
  for (const player of roster) {
    for (const field of ['name', 'nationality', 'continent', 'league', 'club', 'position']) assert.ok(player[field]);
    assert.match(player.dateOfBirth, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Number.isInteger(player.shirtNumber) && player.shirtNumber > 0);
    if (player.eligibleAsAnswer) leagues.set(player.league, (leagues.get(player.league) ?? 0) + 1);
  }
  assert.deepEqual([...leagues.values()], [30, 30, 30, 30, 30]);
  for (const query of ['Rudiger', 'Pavlovic', 'Mbappe']) assert.ok(playerMatches(roster, query, []).length);
});

test('typed submission and suggestions share normalized roster names and aliases', () => {
  for (const [name, queries] of [
    ['Harry Kane', ['kane', ' KANE ', 'KaNe']],
    ['Kylian Mbappé', ['mbappe', 'MBAPPE', 'Mbappé', '  kylian   MBAPPÉ ']],
  ]) {
    const player = roster.find(entry => entry.name === name);
    for (const query of queries) {
      assert.equal(exactPlayerId(roster, query), player.id);
      assert.ok(playerMatches(roster, query, []).some(entry => entry.id === player.id));
    }
  }
  assert.equal(exactPlayerId([target, {...target, id: 'duplicate'}], target.name), null);
  assert.equal(exactPlayerId(roster, 'mbap'), null);
});

test('real surname variants return the same players and preserve ambiguous surnames', () => {
  for (const [forms, names] of [
    [['rudiger', 'RUDIGER', 'Rüdiger'], ['Antonio Rüdiger']],
    [['pavlovic', 'PAVLOVIC', 'Pavlović'], ['Aleksandar Pavlović', 'Strahinja Pavlović']],
    [['mbappe', 'MBAPPE', 'Mbappé'], ['Kylian Mbappé', 'Ethan Mbappé']],
  ]) {
    const expected = playerMatches(roster, forms[0], []).map(player => player.name);
    for (const name of names) assert.ok(expected.includes(name));
    for (const form of forms) assert.deepEqual(playerMatches(roster, form, []).map(player => player.name), expected);
  }
  assert.equal(exactPlayerId(roster, 'PAVLOVIC'), null);
});

test('league can match while club differs', () => {
  const clues = comparePlayers({...target, club: 'Another club'}, target, day);
  assert.equal(clues.league.status, 'exact');
  assert.equal(clues.club.status, 'miss');
});

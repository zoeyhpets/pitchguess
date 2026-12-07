import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import test from 'node:test';
import {comparePlayers} from '../src/utils/comparison.js';
import {phase, submitGuess} from '../src/utils/game.js';
import {compatibleAnswers} from '../src/utils/deduction.js';
import roster from '../src/data/players.json' with {type: 'json'};
import sources from '../public/portrait-sources.json' with {type: 'json'};
import metadata from '../src/data/datasetMetadata.json' with {type: 'json'};

const date = metadata.ageReferenceDate;
const byId = new Map(roster.map(player => [player.id, player]));

test('deduction respects direction, excludes guess-only players and keeps compatible answers', () => {
  const guess = {id: 'guess', nationality: 'Spain', continent: 'Europe', league: 'La Liga',
    club: 'Example', position: 'MF', shirtNumber: 8, dateOfBirth: '2000-08-01'};
  const target = {...guess, id: 'target', nationality: 'Germany', shirtNumber: 9};
  const lower = {...target, id: 'lower', shirtNumber: 7};
  const other = {...target, id: 'other', shirtNumber: 10};
  const guessOnly = {...target, id: 'guess-only'};
  const players = new Map([guess, target, lower, other, guessOnly].map(p => [p.id, p]));
  const feedback = [comparePlayers(guess, target, date)];
  const result = compatibleAnswers(['target', 'lower', 'other'], players, ['guess'], feedback, date);
  assert.deepEqual(result.map(p => p.id), ['target', 'other']);
});

test('a missed player with six identical attributes is eliminated by identity', () => {
  const player = byId.get(metadata.answerIds[0]);
  const twin = {...player, id: 'twin'};
  const players = new Map([[player.id, player], [twin.id, twin]]);
  const ids = [player.id, twin.id];
  const clues = [comparePlayers(player, twin, date)];
  assert.deepEqual(compatibleAnswers(ids, players, [player.id], clues, date), [twin]);
  assert.deepEqual(compatibleAnswers(ids, players, [player.id], clues, date, true), [player]);
});

test('multiple actual guesses narrow curated and league-scoped pools without excluding the target', () => {
  const leagueIds = metadata.answerIds.filter(id => byId.get(id).league === 'Bundesliga');
  const target = byId.get(leagueIds[0]);
  const guesses = roster.filter(player => player.league !== target.league).slice(0, 5);
  const feedback = guesses.map(guess => comparePlayers(guess, target, date));
  assert.equal(compatibleAnswers(metadata.answerIds, byId, [], [], date).length, 150);
  let count = 30;
  for (let i = 0; i <= guesses.length; i++) {
    const candidates = compatibleAnswers(leagueIds, byId, guesses.slice(0, i).map(p => p.id), feedback.slice(0, i), date);
    assert.ok(candidates.includes(target));
    assert.ok(candidates.length <= count);
    assert.ok(candidates.every(p => leagueIds.includes(p.id)));
    count = candidates.length;
  }
  assert.ok(count < 30);
});

test('local photo references resolve and uncovered players remain in the roster', () => {
  const photos = roster.filter(player => player.photoUrl);
  assert.equal(photos.length, 18 + Object.keys(sources).length);
  assert.ok(photos.length < roster.length);
  for (const [id, source] of Object.entries(sources)) {
    const player = byId.get(id);
    assert.equal(source.name, player.name);
    assert.equal(source.verifiedBirthDate, player.dateOfBirth);
    assert.equal(source.localPath, player.photoUrl);
    assert.equal(new URL(source.filePage).hostname, 'commons.wikimedia.org');
    if (source.license === 'Attribution') {
      assert.equal(source.licenseUrl, 'https://en.mlsz.hu/imprint');
      assert.equal(new URL(source.publisherSource).hostname, 'en.mlsz.hu');
    } else {
      assert.equal(new URL(source.licenseUrl).hostname, 'creativecommons.org');
    }
    assert.ok(source.author && source.attribution && source.modifications);
  }
  for (const player of photos) {
    assert.equal(player.photoUrl, `photos/${player.id}.jpg`);
    assert.ok(existsSync(new URL(`../public/${player.photoUrl}`, import.meta.url)));
  }
});

test('comparison feedback never rules out any of the 150 true answers before or after a win', () => {
  for (const id of metadata.answerIds) {
    const target = byId.get(id);
    const wrong = roster.filter(player => player.id !== id).slice(0, 7);
    const guessed = wrong.map(player => player.id);
    const feedback = wrong.map(player => comparePlayers(player, target, date));
    const pool = metadata.answerIds.filter(candidate => byId.get(candidate).league === target.league);
    const remaining = compatibleAnswers(pool, byId, guessed, feedback, date);
    assert.ok(remaining.includes(target), target.name);
    assert.ok(remaining.every(player => !guessed.includes(player.id)));
    assert.deepEqual(compatibleAnswers(pool, byId, [...guessed, id],
      [...feedback, comparePlayers(target, target, date)], date, true), [target]);
  }
});

test('synthetic deduction follows all six clues across duplicate, invalid, and completed turns', () => {
  const target = {id: 'target', league: 'La Liga', club: 'Example FC', nationality: 'Spain',
    continent: 'Europe', position: 'CM', dateOfBirth: '2002-08-01', shirtNumber: 8};
  const first = {...target, id: 'first', nationality: 'France', club: 'Other FC',
    position: 'CAM', dateOfBirth: '2004-08-01', shirtNumber: 10};
  const second = {...target, id: 'second', dateOfBirth: '1996-08-01', shirtNumber: 4};
  const near = {...target, id: 'near', nationality: 'Portugal', dateOfBirth: '2003-08-01', shirtNumber: 9};
  const variants = [
    {nationality: 'France'}, {continent: 'Asia'}, {club: 'Other FC'}, {position: 'GK'},
    {dateOfBirth: '2006-08-01'}, {shirtNumber: 11},
  ].map((fields, index) => ({...target, ...fields, id: 'variant-' + index}));
  const wrongLeague = {...target, id: 'outside', league: 'Serie A'};
  const extra = Array.from({length: 6}, (_, i) => ({...second, id: 'extra-' + i}));
  const records = [target, first, second, near, ...variants, wrongLeague, ...extra];
  const players = new Map(records.map(player => [player.id, player]));
  const scopedPool = records.filter(player => player.league === 'La Liga').map(p => p.id);
  let round = {answerId: target.id, guesses: []};
  const remaining = () => compatibleAnswers(scopedPool, players, round.guesses,
    round.guesses.map(id => comparePlayers(players.get(id), target, date)), date, phase(round) === 'won').map(p => p.id);
  assert.deepEqual(remaining(), scopedPool);

  round = submitGuess(round, first.id, players);
  const firstClues = comparePlayers(first, target, date);
  assert.deepEqual(Object.values(firstClues).map(c => c.status), ['close', 'exact', 'miss', 'close', 'close', 'close']);
  assert.deepEqual([firstClues.age.direction, firstClues.shirtNumber.direction], [1, -1]);
  assert.deepEqual(remaining(), ['target', 'near']);
  assert.equal(submitGuess(round, first.id, players), round);
  assert.equal(submitGuess(round, 'invalid', players), round);
  assert.deepEqual(remaining(), ['target', 'near']);

  round = submitGuess(round, second.id, players);
  assert.equal(comparePlayers(second, target, date).age.direction, -1);
  assert.equal(comparePlayers(second, target, date).shirtNumber.direction, 1);
  assert.deepEqual(remaining(), ['target']);
  const several = round;

  for (const player of extra) round = submitGuess(round, player.id, players);
  assert.equal(phase(round), 'lost');
  assert.deepEqual(remaining(), ['target']);
  round = submitGuess(several, target.id, players);
  assert.equal(phase(round), 'won');
  assert.deepEqual(remaining(), ['target']);
});

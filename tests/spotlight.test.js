import assert from 'node:assert/strict';
import test from 'node:test';
import roster from '../src/data/players.json' with {type: 'json'};
import metadata from '../src/data/datasetMetadata.json' with {type: 'json'};
import profiles from '../src/data/spotlightProfiles.json' with {type: 'json'};
import {completedSpotlight} from '../src/utils/spotlight.js';
import {submitGuess} from '../src/utils/game.js';

const players = new Map(roster.map(player => [player.id, player]));
const roundFor = answerId => ({answerId, guesses: [], hint: null, version: metadata.version});

test('Spotlight stays locked for absent rounds and every unsolved turn', () => {
  let round = roundFor('Q969725');
  assert.equal(completedSpotlight(null, players), null);
  for (const guess of roster.filter(player => player.id !== round.answerId).slice(0, 7)) {
    assert.equal(completedSpotlight(round, players), null);
    round = submitGuess(round, guess.id, players);
  }
  assert.equal(completedSpotlight(round, players), null);
});

test('a completed Spotlight uses the answer ID for a win, loss, and basic fallback', () => {
  const kane = 'Q969725';
  const target = roundFor(kane);
  const guesses = roster.filter(player => player.id !== kane).slice(0, 8).map(player => player.id);
  const won = completedSpotlight(submitGuess(target, kane, players), players);
  const lost = completedSpotlight({...target, guesses}, players);
  assert.equal(won.player.name, 'Harry Kane');
  assert.equal(won.profile, profiles[kane]);
  assert.deepEqual(lost, won);

  const id = 'Q4979316';
  const basic = completedSpotlight(submitGuess(roundFor(id), id, players), players);
  assert.equal(basic.player.name, 'Bruno Fernandes');
  assert.equal(basic.profile.biography, undefined);
  assert.equal(basic.player.photoUrl, undefined);
  assert.equal(new URL(basic.profile.learnMore.url).hostname, 'en.wikipedia.org');
  assert.equal(completedSpotlight({answerId:'unknown', guesses:['unknown']}, players), null);
});

test('all curated IDs have dated HTTPS profile links and only sourced bios are shipped', () => {
  assert.deepEqual(Object.keys(profiles).sort(), [...metadata.answerIds].sort());
  const bios = Object.values(profiles).filter(profile => profile.biography);
  assert.equal(bios.length, 9);
  for (const profile of Object.values(profiles)) {
    for (const link of [profile.learnMore, ...profile.sources ?? []]) {
      assert.equal(new URL(link.url).protocol, 'https:');
      assert.match(link.retrievedOn, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(link.publisher);
    }
    if (!profile.biography) continue;
    const words = profile.biography.split(/\s+/).length;
    assert.ok(words >= 50 && words <= 80);
    assert.ok(profile.sources.length && profile.milestones.length && profile.playingStyle);
  }
});

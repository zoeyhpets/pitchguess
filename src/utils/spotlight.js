import profiles from '../data/spotlightProfiles.json' with {type: 'json'};
import {phase} from './game.js';

export function completedSpotlight(round, players) {
  if (!round || phase(round) === 'playing') return null;

  const player = players.get(round.answerId);
  const profile = profiles[round.answerId];
  return player && profile ? {player, profile} : null;
}

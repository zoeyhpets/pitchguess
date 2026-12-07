import {comparePlayers} from './comparison.js';

export function compatibleAnswers(answerIds, players, guesses, feedback, referenceDate, won = false) {
  const guessed = new Set(guesses);
  const winner = won ? guesses.at(-1) : null;
  const observed = guesses.map((id, index) => ({
    player: players.get(id),
    clues: Object.entries(feedback[index]),
  }));

  return answerIds.map(id => players.get(id)).filter(candidate => {
    if (!candidate || (winner ? candidate.id !== winner : guessed.has(candidate.id))) return false;

    return observed.every(({player, clues}) => {
      const simulated = comparePlayers(player, candidate, referenceDate);
      return clues.every(([field, clue]) => simulated[field].status === clue.status &&
        simulated[field].direction === clue.direction);
    });
  });
}

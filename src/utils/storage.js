import {phase, limit} from './game.js';

export const storageKey = 'pitchguess:v1';
export const emptyStats = () => ({played: 0, won: 0, streak: 0, best: 0, distribution: Array(limit).fill(0)});
export const emptySave = () => ({daily: {}, practice: emptyStats()});

function validRound(round) {
  return round && typeof round.version === 'string' &&
    typeof round.answerId === 'string' && Array.isArray(round.guesses) &&
    round.guesses.length <= limit && new Set(round.guesses).size === round.guesses.length &&
    round.guesses.every(id => typeof id === 'string') &&
    (round.hint === null || typeof round.hint === 'string') &&
    (!round.guesses.includes(round.answerId) || round.guesses.at(-1) === round.answerId) &&
    (round.surrendered === undefined || (round.surrendered === true &&
      round.guesses.length < limit && !round.guesses.includes(round.answerId)));
}

export function restorePractice(round, version, answerIds, players) {
  if (!validRound(round) || round.version !== version || !answerIds.includes(round.answerId) ||
      !round.guesses.every(id => players.has(id))) return null;
  const target = players.get(round.answerId);
  return target && (round.league === 'all' || round.league === target.league) ? round : null;
}

export function readSave(storage) {
  try {
    const value = JSON.parse(storage.getItem(storageKey));
    if (!value || !value.daily || typeof value.daily !== 'object' || Array.isArray(value.daily)) return emptySave();
    const daily = Object.fromEntries(Object.entries(value.daily).filter(([key, round]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(key) && validRound(round)));
    const practice = value.practice;
    const validCount = n => Number.isSafeInteger(n) && n >= 0;
    const valid = practice && ['played', 'won', 'streak', 'best'].every(key => validCount(practice[key])) &&
      Array.isArray(practice.distribution) && practice.distribution.length === limit &&
      practice.distribution.every(validCount) && practice.won <= practice.played &&
      practice.streak <= practice.best && practice.best <= practice.won &&
      practice.distribution.reduce((total, n) => total + n, 0) === practice.won;
    const practiceRound = value.practiceRound;
    return {daily, practice: valid ? practice : emptyStats(),
      ...(validRound(practiceRound) && typeof practiceRound.league === 'string' ? {practiceRound} : {})};
  } catch {
    return emptySave();
  }
}

export function writeSave(storage, save) {
  try {
    storage.setItem(storageKey, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function recordResult(stats, round) {
  const status = phase(round);
  if (status === 'playing') return stats;
  const won = status === 'won';
  const streak = won ? stats.streak + 1 : 0;
  return {
    played: stats.played + 1, won: stats.won + Number(won), streak,
    best: Math.max(stats.best, streak),
    distribution: stats.distribution.map((count, i) => count + Number(won && round.guesses.length === i + 1)),
  };
}

export function dailyStats(daily, today) {
  let stats = emptyStats();
  let previous = null;
  for (const day of Object.keys(daily).sort()) {
    if (day > today || phase(daily[day]) === 'playing') continue;
    if (previous && Date.parse(day) - Date.parse(previous) !== 86400000) stats.streak = 0;
    stats = recordResult(stats, daily[day]);
    previous = day;
  }
  if (previous && Date.parse(today) - Date.parse(previous) > 86400000) stats.streak = 0;
  return stats;
}

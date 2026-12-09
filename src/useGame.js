import {useEffect, useRef, useState} from 'react';
import metadata from './data/datasetMetadata.json';
import {byId} from './data/roster.js';
import {comparePlayers} from './utils/comparison.js';
import {dailyAnswer, dailyNumber, hintFor, phase, practiceAnswer, utcDay} from './utils/game.js';
import {readSave, recordResult, restorePractice, storageKey, writeSave} from './utils/storage.js';

const storage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};
const eligible = metadata.answerIds;
const restore = save => restorePractice(save.practiceRound, metadata.version, eligible, byId);
const poolFor = league => eligible.filter(id => league === 'all' || byId.get(id).league === league);
const newRound = answerId => ({answerId, version: metadata.version, guesses: [], hint: null});

export function useGame() {
  const [mode, setMode] = useState(null);
  const [day, setDay] = useState(utcDay);
  const [save, setSave] = useState(() => readSave(storage));
  const practice = restore(save);
  const [league, setLeague] = useState(() => practice?.league ?? 'all');
  const [practiceNumber, setPracticeNumber] = useState(0);
  const [storageWarning, setStorageWarning] = useState(false);
  const latest = useRef(save);

  useEffect(() => {
    const tick = () => setDay(utcDay());
    const timer = setInterval(tick, 1000);
    function sync(event) {
      if (event.key === storageKey) {
        latest.current = readSave(storage);
        setSave(latest.current);
      }
    }
    window.addEventListener('storage', sync);
    return () => {clearInterval(timer); window.removeEventListener('storage', sync);};
  }, []);

  const practiceLeague = practice?.league ?? league;
  const practiced = poolFor(practiceLeague);
  const dailyId = dailyAnswer(day, metadata.version, eligible);
  function dailyRound(store, date, answerId) {
    const stored = store.daily[date];
    if (!stored) return newRound(answerId);
    return byId.has(stored.answerId) && stored.guesses.every(id => byId.has(id)) ? stored : null;
  }
  const daily = dailyRound(save, day, dailyId);
  const round = mode === 'daily' ? daily : practice;
  const label = mode === 'daily' ? 'Daily #' + String(dailyNumber(day, metadata.firstDaily)).padStart(3, '0') : 'Unlimited practice';
  const status = round ? phase(round) : 'playing';
  const clues = round?.guesses.map(id => comparePlayers(byId.get(id), byId.get(round.answerId), metadata.ageReferenceDate)) ?? [];
  function persist(next) {
    latest.current = next;
    setSave(next);
    setStorageWarning(!writeSave(storage, next));
  }
  const currentSave = () => storageWarning ? latest.current : readSave(storage);
  function startPractice(selectedLeague = practiceLeague) {
    const base = currentSave();
    const id = practiceAnswer(poolFor(selectedLeague), restore(base)?.answerId);
    if (!id) return;
    persist({...base, practiceRound: {...newRound(id), league: selectedLeague}});
    setLeague(selectedLeague);
    setPracticeNumber(n => n + 1);
    setMode('practice');
  }
  function resumePractice() {
    if (!practice) return;
    setLeague(practice.league);
    setMode('practice');
  }
  function enterPractice() {
    if (practice) resumePractice();
    else startPractice(league);
  }
  function choosePractice() {
    if (practice && phase(practice) === 'playing') {
      if (practice.league === league) return resumePractice();
      if (!window.confirm('Start practice in a different league? Your unfinished practice round will be replaced.')) return;
    }
    startPractice(league);
  }
  function changeRound(update) {
    if (mode === 'daily' && utcDay() !== day) {
      setDay(utcDay());
      return false;
    }
    const base = currentSave();
    const current = mode === 'daily' ? dailyRound(base, day, dailyId) : restore(base);
    if (!current) return false;
    const next = update(current);
    if (next === current) return false;
    if (mode === 'daily') persist({...base, daily: {...base.daily, [day]: next}});
    else {
      persist({...base, practiceRound: next, practice: recordResult(base.practice, next)});
    }
    return true;
  }
  const availableHint = round && hintFor(round, byId, metadata.ageReferenceDate);

  return {mode, setMode, league, setLeague, day, save, practiceNumber, storageWarning,
    eligible, practiced, practice, practiceLeague, dailyId, round, label, status, clues, startPractice, enterPractice, choosePractice, resumePractice, changeRound, availableHint};
}

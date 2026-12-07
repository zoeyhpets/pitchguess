import {useEffect, useRef, useState} from 'react';
import metadata from './data/datasetMetadata.json';
import {byId} from './data/roster.js';
import {comparePlayers} from './utils/comparison.js';
import {dailyAnswer, dailyNumber, hintFor, phase, practiceAnswer, utcDay} from './utils/game.js';
import {readSave, recordResult, storageKey, writeSave} from './utils/storage.js';

const storage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};
const newRound = answerId => ({answerId, version: metadata.version, guesses: [], hint: null});

export function useGame() {
  const [mode, setMode] = useState(null);
  const [league, setLeague] = useState('all');
  const [day, setDay] = useState(utcDay);
  const [save, setSave] = useState(() => readSave(storage));
  const [practice, setPractice] = useState(null);
  const [practiceNumber, setPracticeNumber] = useState(0);
  const [storageWarning, setStorageWarning] = useState(false);
  const latest = useRef(save);
  const practiceRef = useRef(null);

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

  const eligible = metadata.answerIds;
  const practiced = eligible.filter(id => league === 'all' || byId.get(id).league === league);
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
  function startPractice() {
    const id = practiceAnswer(practiced, practiceRef.current?.answerId);
    if (!id) return;
    practiceRef.current = {...newRound(id), league};
    setPractice(practiceRef.current);
    setPracticeNumber(n => n + 1);
    setMode('practice');
  }
  function enterPractice() {
    const previous = practiceRef.current;
    if (previous && phase(previous) === 'playing' && previous.guesses.length) {
      if (previous.league === league) {
        setMode('practice');
        return;
      }
      if (!window.confirm('Start practice in a different league? Your unfinished practice round will be replaced.')) return;
    }
    startPractice();
  }
  function changeRound(update) {
    if (mode === 'daily' && utcDay() !== day) {
      setDay(utcDay());
      return false;
    }
    const base = storageWarning ? latest.current : readSave(storage);
    const current = mode === 'daily' ? dailyRound(base, day, dailyId) : practiceRef.current;
    if (!current) return false;
    const next = update(current);
    if (next === current) return false;
    if (mode === 'daily') persist({...base, daily: {...base.daily, [day]: next}});
    else {
      practiceRef.current = next;
      setPractice(next);
      if (phase(next) !== 'playing') persist({...base, practice: recordResult(base.practice, next)});
    }
    return true;
  }
  const availableHint = round && hintFor(round, byId, metadata.ageReferenceDate);

  return {mode, setMode, league, setLeague, day, save, practiceNumber, storageWarning,
    eligible, practiced, dailyId, round, label, status, clues, startPractice, enterPractice, changeRound, availableHint};
}

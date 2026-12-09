import {useState} from 'react';
import metadata from './data/datasetMetadata.json';
import {byId, leagueNames} from './data/roster.js';
import silhouette from './assets/footballer.svg';
import PlayerSearch from './PlayerSearch.jsx';
import {GiveUpAction, GuessGrid, LatestGuess, MatchdayScoreboard, Result} from './Matchday.jsx';
import Statistics from './Statistics.jsx';
import {hintFor, hintThreshold, phase, submitGuess, surrenderRound} from './utils/game.js';
import {compatibleAnswers} from './utils/deduction.js';
import {dailyStats} from './utils/storage.js';
import {useGame} from './useGame.js';

export default function App({players}) {
  const {mode, setMode, league, setLeague, day, save, practiceNumber, storageWarning,
    eligible, practiced, practice, practiceLeague, dailyId, round, label, status, clues, startPractice, enterPractice, choosePractice, resumePractice, changeRound, availableHint} = useGame();
  const [showDeduction, setShowDeduction] = useState(true);
  const candidates = mode && round ? compatibleAnswers(mode === 'daily' ? eligible : practiced, byId,
    round.guesses, clues, metadata.ageReferenceDate, status === 'won') : [];
  const guessesUsed = round?.guesses.length ?? 0;
  const unfinishedPractice = practice && practice.guesses.length > 0 && phase(practice) === 'playing';
  const latestGuess = guessesUsed > 0 && <LatestGuess player={byId.get(round.guesses.at(-1))} clues={clues.at(-1)}/>;
  const concealedPortraits = new Set(candidates.map(player => player.id));

  return <>
    <header className="masthead"><div className="masthead-inner">
      <button className="brand" onClick={() => setMode(null)}>PITCHGUESS</button>
      <span id="edition">{metadata.label}</span>
    </div></header>
    <main className={mode ? "matchday-ground" : undefined}>
      {storageWarning && <p role="status">Storage is unavailable. Progress is kept in this tab until you leave.</p>}
      {!mode ? <><section id="welcome" className="poster" aria-labelledby="title">
        <div className="poster-copy">
          <p className="eyebrow">EUROPE’S BIG FIVE</p>
          <h1 id="title">GUESS THE<br/>FOOTBALLER<span>.</span></h1>
          <p className="subtitle">8 GUESSES. 1 FOOTBALLER.</p>
          <p>Use six clues to identify the mystery player.</p>
        </div>
        <div className="poster-art" aria-hidden="true"><div className="star-card"><span>?</span><img src={silhouette} alt=""/></div><span className="ticket">MÜNCHEN · 1900</span></div>
        <ul className="league-strip" aria-label="Leagues">{['Bundesliga', 'Premier League', 'La Liga', 'Serie A', 'Ligue 1'].map(name => <li key={name}>{name}</li>)}</ul>
      </section>
      <div className="mode-lineup">
        <section className="mode-entry daily-entry" aria-labelledby="daily-entry-title">
          <p className="mode-tag">Today’s puzzle</p>
          <h2 id="daily-entry-title">Daily Challenge</h2>
          <p>Everyone gets the same mystery player each day. Build your streak and compare scores with friends.</p>
          <button onClick={() => setMode('daily')} disabled={!dailyId}>Start Daily Challenge</button>
        </section>
        <section className="mode-entry" aria-labelledby="practice-entry-title">
          <p className="mode-tag">Play anytime</p>
          <h2 id="practice-entry-title">Unlimited Practice</h2>
          <p>Choose a league and play as many rounds as you like. Ideal for warming up or testing your league knowledge.</p>
          <div className="practice-league">
            <label htmlFor="league">Mystery player's league</label>
            <select id="league" value={league} onChange={event => setLeague(event.target.value)}>
              <option value="all">All Big Five</option>
              {leagueNames.map(name => <option key={name} disabled={!eligible.some(id => byId.get(id).league === name)}>{name}</option>)}
            </select>
          </div>
          <button onClick={choosePractice} disabled={unfinishedPractice && practice.league === league || !eligible.length}>Start Unlimited Practice</button>
          {unfinishedPractice && <button className="resume-practice" onClick={resumePractice}>
            Resume {practice.league === 'all' ? 'Unlimited' : practice.league} Practice
          </button>}
          {practice && phase(practice) === 'surrendered' &&
            <button onClick={resumePractice}>View last practice result</button>}
        </section>
      </div></> : <>
        <nav className="matchday-rail flex flex-wrap gap-2 mb-3" aria-label="Game modes">
          <button className="all-modes" onClick={() => setMode(null)}><span aria-hidden="true">←</span> All Modes</button>
          <div className="mode-switch">
            <button aria-current={mode === 'daily' ? 'page' : undefined} onClick={() => setMode('daily')}>
              <span aria-hidden="true">⚑</span> Daily Challenge</button>
            <button aria-current={mode === 'practice' ? 'page' : undefined} onClick={() => mode !== 'practice' && enterPractice()}>
              <span aria-hidden="true">∞</span> Unlimited Practice</button>
          </div>
        </nav>
        {!round ? <p>This saved daily round belongs to an unavailable roster.</p> :
          <section id="round" aria-label={label}>
            <MatchdayScoreboard title={mode === 'daily' ? 'Daily Challenge' : 'Unlimited Practice'}
              subtitle={mode === 'daily' ? label : practiceLeague === 'all' ? 'All Big Five leagues' : practiceLeague}
              guessesUsed={guessesUsed} ongoing={status === 'playing'}/>
            {status === 'playing' && <div className="scouting-layout"><section className="guess-panel" aria-label="Submit a player guess">
              <h2 className="desk-title">Scouting desk</h2>
              <PlayerSearch key={mode === 'daily' ? day : practiceNumber}
                players={players} guessed={round.guesses} concealedPortraits={concealedPortraits}
                submit={id => changeRound(current => submitGuess(current, id, byId))}/>
              {latestGuess}
              {mode === 'practice' && <p className="practice-scope">{practiceLeague === 'all'
                ? 'The mystery player can be from any of the five leagues.'
                : 'The mystery player is in the ' + practiceLeague + '. You can guess players from any Big Five league.'}</p>}
              <div className="scouting-actions">
                <div className="guess-panel-hint">
                  {round.hint ? <p role="status" className="hint">{round.hint}</p> :
                    <button type="button" disabled={!availableHint} onClick={() => changeRound(current => {
                      const hint = hintFor(current, byId, metadata.ageReferenceDate);
                      return hint ? {...current, hint} : current;
                    })}>{guessesUsed < hintThreshold ? `Hint unlocks after ${hintThreshold} incorrect guesses (${guessesUsed}/${hintThreshold})` :
                      availableHint ? 'Reveal hint' : 'No new hint available'}</button>}
                </div>
                <GiveUpAction key={mode === 'daily' ? day : practiceNumber + ':' + round.answerId}
                  confirm={() => changeRound(current => current.answerId === round.answerId ? surrenderRound(current) : current)}/>
              </div>
            </section>
              <aside className="mystery-slot" aria-label="Mystery player card">
                <div className="mystery-print"><span aria-hidden="true">?</span><img src={silhouette} alt=""/><b>Mystery player</b></div>
              </aside>
            </div>}
            {status !== 'playing' && <>
              <Result key={mode === 'daily' ? day : practiceNumber} round={round} label={label}
                clues={clues} restart={mode === 'practice' ? () => startPractice() : null} back={choosePractice}/>
            </>}
            {status !== 'playing' && latestGuess}
            {status !== 'playing' && round.hint && <p className="hint">{round.hint}</p>}
            <GuessGrid guesses={round.guesses} clues={clues} ongoing={status === 'playing'}
              candidateCount={candidates.length} showDeduction={showDeduction}
              toggleDeduction={() => setShowDeduction(value => !value)}/>
          </section>}
      </>}
      {mode ? <div className="programme-footer">
        <details><summary>My Statistics</summary>
          <Statistics daily={dailyStats(save.daily, day)} unlimited={save.practice}/>
        </details>
        <span className="munich-ticket">MÜNCHEN · 1900</span>
      </div> : <Statistics daily={dailyStats(save.daily, day)} unlimited={save.practice}/>}
      <footer className="photo-credits">
        <a href={`${import.meta.env.BASE_URL}photo-credits.md`}>Player photo credits</a>
      </footer>
    </main>
  </>;
}


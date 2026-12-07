import {useState} from 'react';

const modes = [
  {id: 'daily', label: 'Daily Challenge'},
  {id: 'unlimited', label: 'Unlimited Mode'},
];

function GuessDistribution({distribution}) {
  const largest = Math.max(...distribution);
  return <div className="statistics-distribution">
    <h3 id="guess-distribution-title">Guess Distribution</h3>
    {largest === 0 ? <p>No wins to chart yet.</p> :
      <ol aria-labelledby="guess-distribution-title">
        {distribution.map((count, index) => <li key={index}>
          <span>{index + 1}<span className="sr-only">{index === 0 ? ' guess' : ' guesses'}</span></span>
          <span className="statistics-track" aria-hidden="true">
            <span style={{inlineSize: `${(count / largest) * 100}%`}}/>
          </span>
          <span>{count}<span className="sr-only">{count === 1 ? ' win' : ' wins'}</span></span>
        </li>)}
      </ol>}
  </div>;
}

export default function Statistics({daily, unlimited}) {
  const [mode, setMode] = useState('daily');
  const stats = mode === 'daily' ? daily : unlimited;
  const winRate = stats.played ? Math.round(stats.won / stats.played * 100) : 0;

  return <section className="statistics matchday-panel" aria-labelledby="statistics-title">
    <div className="statistics-header">
      <h2 id="statistics-title">My Statistics</h2>
      <fieldset className="statistics-modes">
        <legend className="sr-only">Statistics game mode</legend>
        {modes.map(({id, label}) => <label key={id}>
          <input className="sr-only" type="radio" name="statistics-mode" value={id}
            checked={mode === id} onChange={() => setMode(id)}/>
          <span>{label}</span>
        </label>)}
      </fieldset>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <dl className="statistics-scoreline">
        <div><dt>Games Played</dt><dd>{stats.played}</dd></div>
        <div><dt>Win Rate</dt><dd>{winRate}%</dd></div>
        <div><dt>Current Streak</dt><dd>{stats.streak}</dd></div>
      </dl>
      {stats.played === 0 && <p className="statistics-empty">No completed games in this mode yet.</p>}
    </div>
    <details className="statistics-details">
      <summary>Detailed Statistics</summary>
      <dl className="statistics-secondary">
        <div><dt>Games Won</dt><dd>{stats.won}</dd></div>
        {stats.best > 0 && <div><dt>Best Streak</dt><dd>{stats.best}</dd></div>}
      </dl>
      <GuessDistribution distribution={stats.distribution}/>
    </details>
  </section>;
}

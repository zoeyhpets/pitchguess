import {useEffect, useRef, useState} from 'react';
import PlayerPhoto from './PlayerPhoto.jsx';
import {byId} from './data/roster.js';
import {positionGroups} from './utils/comparison.js';
import {completedSpotlight} from './utils/spotlight.js';
import DeductionSummary from './DeductionSummary.jsx';
import {limit, phase, shareResult} from './utils/game.js';

const attempts = Array.from({length: limit}, (_, index) => index + 1);
const doubleDigit = count => String(count).padStart(2, '0');

export function MatchdayScoreboard({title, subtitle, guessesUsed, ongoing}) {
  const attemptsLeft = limit - guessesUsed;

  return <header className="scoreboard matchday-panel" aria-label="Matchday scoreboard">
    <div className="scoreboard-main">
      <div className="scoreboard-pitch" aria-hidden="true"/>
      <div className="scoreboard-heading">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="scoreboard-attempts">
        <div className="scoreboard-totals" role="status" aria-atomic="true">
          <p id="guess-counter">Guesses used <strong>{doubleDigit(guessesUsed)}/{doubleDigit(limit)}</strong></p>
          <p id="attempts-left">{ongoing ? <><strong>{attemptsLeft}</strong> {attemptsLeft === 1 ? 'attempt' : 'attempts'} left</> : title === 'Daily Challenge' ? "Today's Challenge Completed" : 'Round complete'}</p>
        </div>
        <div className="scoreboard-segments" aria-hidden="true">
          {attempts.map(attempt => <span key={attempt}
            className={attempt <= guessesUsed ? 'seg-used' : undefined}
            data-latest={ongoing && attempt === guessesUsed ? 'true' : undefined}/>)}
        </div>
      </div>
    </div>

  </header>;
}

const fields = ['Player', 'Nation', 'League', 'Club', 'Position', 'Age', 'Number'];
const marks = {exact: '✓', close: '≈', miss: '×'};
const labels = {exact: 'Exact', close: 'Close', miss: 'Different'};
export function GuessGrid({guesses, clues, ongoing, candidateCount, showDeduction, toggleDeduction}) {
  const rules = useRef(null);
  return <section className="tactical-log" aria-labelledby="guess-log">
    <div className="guess-log-heading">
      <h2 id="guess-log"><small>Match analysis</small> Guess history</h2>
      <ul id="legend" aria-label="Clue legend">
        <li className="exact">✓ Exact</li><li className="close">≈ Close</li><li className="miss">× Different</li>
        <li>↑ Target higher</li><li>↓ Target lower</li>
        <li><button className="rules-trigger" type="button" aria-label="Explain match clues" aria-haspopup="dialog"
          onClick={() => rules.current.showModal()}>?</button></li>
      </ul>
      <dialog ref={rules} className="rules-dialog" aria-labelledby="rules-title">
        <h3 id="rules-title">Reading match clues</h3>
        <p>You have eight attempts. Green means exact, yellow means close, and gray means different.</p>
        <ul>
          <li><strong>Nation</strong> is close for different sporting nationalities on the same continent.</li>
          <li><strong>League and club</strong> are scored separately. Each is either an exact match or different.</li>
          <li><strong>Position</strong> is close for different roles in the same group: goalkeeper, defender, midfielder or forward.</li>
          <li><strong>Age and shirt number</strong> are close when they differ by one or two, and different beyond two. ↑ means the target is higher; ↓ means lower.</li>
        </ul>
        <p>After three incorrect guesses, you can reveal one hint if a clue is available. It costs no attempt.</p>
        <form method="dialog"><button>Close rules</button></form>
      </dialog>
    </div>
    {ongoing && guesses.length > 0 && <div className="scoreboard-deduction">
      <DeductionSummary count={candidateCount} visible={showDeduction}/>
      <button type="button" className="deduction-toggle" onClick={toggleDeduction}
        aria-controls="deduction-count" aria-expanded={showDeduction}
        aria-label={showDeduction ? 'Hide deduction progress' : 'Show deduction progress'}>
        {showDeduction ? 'Hide' : 'Show deduction progress'}
      </button>
    </div>}
    <p id="guess-scroll-hint">Scroll to see every clue.</p>
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable guess log" aria-describedby="guess-scroll-hint">
      <table className="guess-grid" aria-describedby="legend">
        <thead><tr>{fields.map(field => <th key={field} scope="col">{field}</th>)}</tr></thead>
        <tbody>{guesses.map((id, index) => <tr key={id}>
          <th scope="row"><span className="guess-player">
            <PlayerPhoto player={byId.get(id)}/>
            <span>{byId.get(id).name}</span>
          </span></th>
          {Object.entries(clues[index]).map(([key, clue]) => {
            const numeric = key === 'age' || key === 'shirtNumber';
            const value = key === 'shirtNumber' ? `#${clue.value}` : clue.value;
            const direction = clue.direction === 1 ? 'higher' : clue.direction === -1 ? 'lower' : null;
            return <td key={key} className={`${clue.status}${numeric ? ' numeric-clue' : ''}`}>
              <span className="sr-only">{labels[clue.status]}{direction ? `, target ${direction}` : ''}: </span>
              <span className="clue-content">
                <span className="clue-mark" aria-hidden="true">{marks[clue.status]}</span>
                <span>{value}</span>
                {direction && <span className="clue-arrow" aria-hidden="true">{direction === 'higher' ? '↑' : '↓'}</span>}
              </span>
            </td>;
          })}
        </tr>)}</tbody>
        {guesses.length === 0 && <tfoot><tr><td colSpan={fields.length} className="history-empty">
          <span>Submit your first guess above to reveal match clues.</span>
        </td></tr></tfoot>}
      </table>
    </div>
  </section>;
}

export function Result({round, label, clues, restart, back}) {
  const [copyState, setCopyState] = useState('');
  const [manual, setManual] = useState(false);
  const title = useRef(null);
  const target = byId.get(round.answerId);
  const profileUrl = completedSpotlight(round, byId)?.profile.learnMore?.url;
  const status = phase(round);
  const share = shareResult(label, status, clues);
  useEffect(() => {title.current.focus();}, []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(share);
      setCopyState('Results copied.');
      setManual(false);
    } catch {
      setCopyState('Select and copy the result below.');
      setManual(true);
    }
  }
  const won = status === 'won';
  const munich = won && /bayern/i.test(target.club);
  return <section id="result" className={`result-card ${won ? 'result-win' : 'result-loss'}${munich ? ' munich-result' : ''}`}
    aria-labelledby="result-title">
    <div className="result-art">
      <PlayerPhoto player={target} size="portrait"/>
      <span className="result-shirt" aria-hidden="true">#{target.shirtNumber}</span>
    </div>
    <div className="result-copy">
      <h2 id="result-title" ref={title} tabIndex={-1}>{won ? 'Player identified' : 'Full time'}</h2>
      <p className="revealed-name">{target.name}</p>
      <p id="result-detail">{target.club} <span>·</span> {target.league}</p>
      <dl className="result-facts">
        <div><dt>Nation</dt><dd>{target.nationality}</dd></div>
        <div><dt>Position</dt><dd>{positionGroups[target.position]} ({target.position})</dd></div>
        <div><dt>Shirt</dt><dd>#{target.shirtNumber}</dd></div>
        <div><dt>Guesses</dt><dd>{round.guesses.length}/8</dd></div>
        <div><dt>Hint</dt><dd>{round.hint ? 'Used' : 'Unused'}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-2 mt-3">
        <button onClick={copy}>Copy results</button>
        {profileUrl && <a className="result-profile" href={profileUrl} target="_blank" rel="noopener noreferrer">Learn More ↗<span className="sr-only"> about {target.name} (opens in a new tab)</span></a>}
        <button id="again" onClick={restart || back}>{restart ? 'Play again' : 'Play Unlimited'}</button>
      </div>
      <p role="status">{copyState}</p>
      {manual && <textarea aria-label="Spoiler-free result" rows={5} readOnly value={share}
        onFocus={event => event.target.select()}/>}
    </div>
  </section>;
}

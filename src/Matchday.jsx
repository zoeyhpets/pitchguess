import {useEffect, useRef, useState} from 'react';
import PlayerPhoto from './PlayerPhoto.jsx';
import {byId} from './data/roster.js';
import {describeNumericClue, positionGroups} from './utils/comparison.js';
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

export function GiveUpAction({confirm}) {
  const dialog = useRef(null);
  return <>
    <button className="give-up-trigger" type="button" aria-haspopup="dialog"
      onClick={() => dialog.current.showModal()}>Give Up &amp; Reveal</button>
    <dialog ref={dialog} className="rules-dialog give-up-dialog" aria-labelledby="give-up-title"
      aria-describedby="give-up-description">
      <h3 id="give-up-title">Give up this round?</h3>
      <p id="give-up-description">Giving up reveals the mystery player and counts as a loss. You can’t undo this or continue this round.</p>
      <form method="dialog">
        <button>Keep playing</button>
        <button className="give-up-confirm" type="button" onClick={() => {
          dialog.current.close();
          confirm();
        }}>Give Up &amp; Reveal</button>
      </form>
    </dialog>
  </>;
}

const fields = ['Player', 'Nation', 'League', 'Club', 'Position', 'Age', 'Number'];
const marks = {exact: '✓', close: '≈', miss: '×'};
const labels = {exact: 'Exact', close: 'Close', miss: 'Different'};
const clueFields = ['nationality', 'league', 'club', 'position', 'age', 'shirtNumber'];

function ClueValue({field, clue}) {
  const direction = clue.direction === 1 ? 'higher' : clue.direction === -1 ? 'lower' : null;
  return <>
    <span className="sr-only">{labels[clue.status]}{direction ? ', target ' + direction : ''}: </span>
    <span className="clue-content">
      <span className="clue-mark" aria-hidden="true">{marks[clue.status]}</span>
      <span>{field === 'shirtNumber' ? '#' + clue.value : clue.value}</span>
      {direction && <span className="clue-arrow" aria-hidden="true">{direction === 'higher' ? '↑' : '↓'}</span>}
    </span>
  </>;
}

export function LatestGuess({player, clues}) {
  return <section className="latest-guess" aria-labelledby="latest-guess-title" aria-live="polite" aria-atomic="true">
    <h3 id="latest-guess-title"><small>Latest guess</small> {player.name}</h3>
    <dl>{clueFields.map((field, index) => <div key={field} className={clues[field].status}>
      <dt>{fields[index + 1]}</dt>
      <dd><ClueValue field={field} clue={clues[field]}/></dd>
    </div>)}</dl>
    <ul>{['age', 'shirtNumber'].map(field => {
      const interpretation = describeNumericClue(field, clues[field]);
      return interpretation && <li key={field}>{interpretation}</li>;
    })}</ul>
  </section>;
}

export function GuessGrid({guesses, clues, ongoing, candidateCount, showDeduction, toggleDeduction}) {
  const rules = useRef(null);
  const tableWrap = useRef(null);
  const [scroll, setScroll] = useState({overflow: false, more: false});
  useEffect(() => {
    const wrap = tableWrap.current;
    const measure = () => {
      const overflow = wrap.scrollWidth > wrap.clientWidth + 1;
      setScroll({overflow, more: overflow && wrap.scrollLeft + wrap.clientWidth < wrap.scrollWidth - 1});
    };
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    observer.observe(wrap.firstElementChild);
    wrap.addEventListener('scroll', measure, {passive: true});
    return () => {
      observer.disconnect();
      wrap.removeEventListener('scroll', measure);
    };
  }, []);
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
          <li>For <strong>age and shirt number</strong>, yellow means a difference of one or two. Arrows point toward the mystery player's value, even when the clue is gray.</li>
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
    {scroll.overflow && <p id="guess-scroll-hint">Swipe left to see all six clues.
      {scroll.more && <span aria-hidden="true">→</span>}
    </p>}
    <div ref={tableWrap} className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable guess log"
      aria-describedby={scroll.overflow ? 'guess-scroll-hint' : undefined}>
      <table className="guess-grid" aria-describedby="legend">
        <thead><tr>{fields.map(field => <th key={field} scope="col">{field}</th>)}</tr></thead>
        <tbody>{guesses.map((id, index) => <tr key={id}>
          <th scope="row"><span className="guess-player">
            <PlayerPhoto player={byId.get(id)}/>
            <span>{byId.get(id).name}</span>
          </span></th>
          {clueFields.map(field => <td key={field}
            className={clues[index][field].status + (field === 'age' || field === 'shirtNumber' ? ' numeric-clue' : '')}>
            <ClueValue field={field} clue={clues[index][field]}/>
          </td>)}
        </tr>)}</tbody>
        {guesses.length === 0 && <tfoot><tr><td colSpan={fields.length} className="history-empty">
          <span>{ongoing ? 'Submit your first guess above to reveal match clues.' : 'No guesses submitted.'}</span>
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
      <h2 id="result-title" ref={title} tabIndex={-1}>{won ? 'Player identified' : status === 'surrendered' ? 'Round surrendered' : 'Full time'}</h2>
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

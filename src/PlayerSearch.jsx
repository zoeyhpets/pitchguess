import {useEffect, useRef, useState} from 'react';
import PlayerPhoto from './PlayerPhoto.jsx';
import {exactPlayerId, playerMatches} from './utils/game.js';

export default function PlayerSearch({players, guessed, concealedPortraits, disabled, submit}) {
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState('');
  const input = useRef(null);
  const options = playerMatches(players, query, guessed);
  const expanded = open && options.length > 0 && !disabled;
  const search = useRef(null);
  useEffect(() => {
    if (!expanded) return;
    function dismissOutside(event) {
      if (!search.current?.contains(event.target)) {
        setOpen(false);
        setActive(-1);
      }
    }
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('focusin', dismissOutside);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside, true);
      document.removeEventListener('focusin', dismissOutside);
    };
  }, [expanded]);

  function choose(player) {
    input.current.focus({preventScroll: true});
    setQuery(player.name);
    setSelection(player.id);
    setOpen(false);
    setActive(-1);
    setMessage('');
  }
  function keys(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key) && options.length) {
      event.preventDefault();
      setOpen(true);
      const next = event.key === 'ArrowDown' ? (active + 1) % options.length :
        active <= 0 ? options.length - 1 : active - 1;
      setActive(next);
      requestAnimationFrame(() => document.getElementById('option-' + next)?.scrollIntoView({block: 'nearest'}));
    } else if (event.key === 'Enter' && (event.repeat || (expanded && active >= 0))) {
      event.preventDefault();
      if (!event.repeat) choose(options[active]);
    }
  }
  function send(event) {
    event.preventDefault();
    if (disabled) return;
    const id = selection ?? exactPlayerId(players, query);
    if (!id || !submit(id)) {
      setMessage('Select an available player from the suggestions.');
      return;
    }
    setQuery('');
    setSelection(null);
    setOpen(false);
    setActive(-1);
    setMessage('');
    input.current.focus();
  }
  return <form onSubmit={send} id="guess-form">
    <div className="guess-panel-heading">
      <label htmlFor="guess">Player name</label>
      <p id="search-guide">Choose a player from the suggestions, then submit your guess.</p>
    </div>
    <div className="controls">
      <div className="search" ref={search}>
        <input ref={input} id="guess" role="combobox" aria-autocomplete="list"
          aria-expanded={expanded} aria-controls="suggestions" aria-describedby="search-guide search-message"
          aria-activedescendant={expanded && active >= 0 ? 'option-' + active : undefined}
          autoComplete="off" spellCheck={false} placeholder="Type a name or alias"
          disabled={disabled} value={query} onKeyDown={keys}
          onFocus={() => {if (!selection) setOpen(true);}}
          onChange={event => {
            setQuery(event.target.value);
            setOpen(true);
            setSelection(null);
            setActive(-1);
            setMessage('');
          }}/>
        <ul id="suggestions" role="listbox" aria-label="Matching players" hidden={!expanded}>
          {expanded && options.map((player, index) =>
            <li role="presentation" key={player.id}><button type="button" tabIndex={-1} role="option" aria-selected={active === index} id={'option-' + index}
              onMouseDown={event => event.preventDefault()} onClick={() => choose(player)}>
              <PlayerPhoto player={player} concealed={concealedPortraits.has(player.id)}/>
              <span><strong>{player.name}</strong> · {player.club} · {player.league}</span>
            </button></li>)}
        </ul>
      </div>
      <button type="submit" disabled={disabled}>Submit guess</button>
    </div>
    <p id="search-message" role="status">{message ||
      (open && query.trim() && !options.length ? 'No available player matches that name.' : '')}</p>
  </form>;
}

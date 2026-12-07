import {useId, useState} from 'react';
import PlayerPhoto from './PlayerPhoto.jsx';
import {byId} from './data/roster.js';
import {positionGroups} from './utils/comparison.js';
import {completedSpotlight} from './utils/spotlight.js';

export default function PlayerSpotlight({round}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const contentId = useId();
  const spotlight = completedSpotlight(round, byId);
  if (!spotlight) return null;

  const {player, profile} = spotlight;
  const name = profile.fullName ?? player.name;
  const facts = [
    ['Nationality', player.nationality],
    ['Club', player.club],
    ['League', player.league],
    ['Position', positionGroups[player.position] ? `${positionGroups[player.position]} (${player.position})` : player.position],
    ['Shirt number', `#${player.shirtNumber}`],
  ];

  return <section className="player-spotlight matchday-panel" aria-labelledby={titleId}>
    <div className="spotlight-header">
      <h2 id={titleId}>Player Spotlight</h2>
      <button type="button" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(value => !value)}>
        Discover This Player <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
    </div>
    <div id={contentId} hidden={!open}>
      {open && <div className="spotlight-layout">
        <div className="spotlight-portrait"><PlayerPhoto player={player} size="portrait"/></div>
        <div className="spotlight-copy">
          <h3>{name}</h3>
          <dl className="spotlight-facts">
            {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          {profile.biography && <p className="spotlight-bio">{profile.biography}</p>}
          {!!profile.milestones?.length && <div className="spotlight-detail">
            <h4>Career milestones</h4>
            <ul>{profile.milestones.map(milestone => <li key={milestone}>{milestone}</li>)}</ul>
          </div>}
          {profile.playingStyle && <div className="spotlight-detail">
            <h4>Playing style</h4>
            <p>{profile.playingStyle}</p>
          </div>}
          <a className="spotlight-link" href={profile.learnMore.url} target="_blank" rel="noopener noreferrer">
            Learn More <span aria-hidden="true">↗</span>
            <span className="sr-only"> about {name} on {profile.learnMore.publisher} (opens in a new tab)</span>
          </a>
          {!!profile.sources?.length && <details className="spotlight-sources">
            <summary>Sources</summary>
            <ul>{profile.sources.map(source => <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">{source.publisher}</a>
              {' · '}<time dateTime={source.retrievedOn}>{source.retrievedOn}</time>
            </li>)}</ul>
          </details>}
        </div>
      </div>}
    </div>
  </section>;
}

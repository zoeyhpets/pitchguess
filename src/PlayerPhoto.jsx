import {useState} from 'react';
import silhouette from './assets/footballer.svg';

function Photo({src, size, name}) {
  const [failed, setFailed] = useState(false);
  const fallback = !src || failed;

  return <img
    className={`player-photo player-photo--${size}${fallback ? ' player-photo--fallback' : ''}`}
    src={fallback ? silhouette : src}
    alt={size === 'portrait' ? (fallback ? `Silhouette placeholder for ${name}` : `Portrait of ${name}`) : ''}
    loading={size === 'portrait' ? 'eager' : 'lazy'}
    decoding="async"
    referrerPolicy="no-referrer"
    onError={fallback ? undefined : () => setFailed(true)}
  />;
}

export default function PlayerPhoto({player, size = 'thumbnail', concealed = false}) {
  const url = concealed ? undefined : player.photoUrl?.trim();
  const src = url && (url.startsWith('https://') ? url : `${import.meta.env.BASE_URL}${url}`);
  return <Photo key={src} src={src} size={size} name={player.name}/>;
}

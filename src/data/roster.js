import rosterUrl from './players.json?url';

export const byId = new Map();

export async function loadRoster() {
  const response = await fetch(rosterUrl);
  if (!response.ok) throw new Error('Roster request failed');
  const players = await response.json();
  for (const player of players) byId.set(player.id, player);
  return players;
}

export const leagueNames = ['Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'Ligue 1'];

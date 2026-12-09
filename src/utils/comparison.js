export const positionGroups = {
  GK: 'Goalkeeper',
  DF: 'Defender', CB: 'Defender', LB: 'Defender', RB: 'Defender', LWB: 'Defender', RWB: 'Defender',
  MF: 'Midfielder', CDM: 'Midfielder', CM: 'Midfielder', CAM: 'Midfielder', LM: 'Midfielder', RM: 'Midfielder',
  FW: 'Forward', LW: 'Forward', RW: 'Forward', ST: 'Forward', CF: 'Forward'
};

const closeDistance = 2;

export function describeNumericClue(field, {value, status, direction}) {
  const shirt = field === 'shirtNumber';
  const label = shirt ? 'Target shirt number' : 'Target age';
  if (status === 'exact') return label + ': ' + value;
  const minimum = 1;
  const maximum = shirt ? 99 : Infinity;
  const near = status === 'close' ? 1 : closeDistance + 1;
  const far = status === 'close' ? closeDistance : Infinity;
  const low = Math.max(minimum, value + (direction > 0 ? near : -far));
  const high = Math.min(maximum, value + (direction > 0 ? far : -near));
  if (low > high) return null;
  const range = low === high ? low :
    status === 'miss' ? direction > 0 ? low + ' or higher' : high + ' or lower' :
      low + '–' + high;
  return label + ': ' + range;
}

export function ageOn(dateOfBirth, referenceDate) {
  const years = Number(referenceDate.slice(0, 4)) - Number(dateOfBirth.slice(0, 4));
  return years - Number(referenceDate.slice(5) < dateOfBirth.slice(5));
}

export function comparePlayers(guess, target, referenceDate) {
  const exact = (value, answer) => ({ value, status: value === answer ? 'exact' : 'miss' });
  function numeric(value, answer) {
    const delta = answer - value;
    return {
      value,
      status: delta === 0 ? 'exact' : Math.abs(delta) <= closeDistance ? 'close' : 'miss',
      direction: Math.sign(delta)
    };
  }

  const position = exact(guess.position, target.position);
  if (position.status === 'miss' &&
      positionGroups[guess.position] === positionGroups[target.position]) {
    position.status = 'close';
  }

  const nationality = exact(guess.nationality, target.nationality);
  if (nationality.status === 'miss' && guess.continent && guess.continent === target.continent) nationality.status = 'close';

  return {
    nationality,
    league: exact(guess.league, target.league),
    club: exact(guess.club, target.club),
    position,
    age: numeric(ageOn(guess.dateOfBirth, referenceDate), ageOn(target.dateOfBirth, referenceDate)),
    shirtNumber: numeric(guess.shirtNumber, target.shirtNumber)
  };
}

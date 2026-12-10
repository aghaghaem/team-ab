// How many «مسابقهٔ کلاسی» matches each team has won. The count stays on the
// device and grows by one every time that team wins a match.

const KEY = 'team-ab:wins:1';

/// The wins of every team by its id; a team that never won has no entry.
export function loadWins() {
  let saved = null;
  try {
    saved = JSON.parse(window.localStorage.getItem(KEY) || 'null');
  } catch (error) {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return {};

  const wins = {};
  for (const id of Object.keys(saved)) {
    const value = saved[id];
    if (typeof value === 'number' && Number.isFinite(value)) {
      wins[id] = Math.max(0, Math.floor(value));
    }
  }
  return wins;
}

/// One more win for a team, and the whole count comes back.
export function addWin(id) {
  const wins = loadWins();
  wins[id] = (wins[id] || 0) + 1;

  try {
    window.localStorage.setItem(KEY, JSON.stringify(wins));
  } catch (error) {
    // No storage: the win is only shown on this device's screens until it closes.
  }
  return wins;
}

export function clearWins() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (error) {
    // Nothing saved to remove.
  }
}

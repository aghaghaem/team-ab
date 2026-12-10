// The names the teacher gives the three class teams. They stay on the device,
// so every match uses them, and a fresh start brings the old names back.

const KEY = 'team-ab:teams:1';
const MAX_LENGTH = 18;

/// The names typed on this device, by team id; a team not named has no entry.
export function loadNames() {
  let saved = null;
  try {
    saved = JSON.parse(window.localStorage.getItem(KEY) || 'null');
  } catch (error) {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return {};

  const names = {};
  for (const id of Object.keys(saved)) {
    const value = saved[id];
    if (typeof value === 'string' && value.trim()) {
      names[id] = value.trim().slice(0, MAX_LENGTH);
    }
  }
  return names;
}

/// Keeps the names the teacher wrote; an empty one is dropped, so that team
/// goes back to its own name.
export function saveNames(names) {
  const kept = {};
  for (const id of Object.keys(names || {})) {
    const value = String(names[id] || '').trim().slice(0, MAX_LENGTH);
    if (value) kept[id] = value;
  }

  try {
    window.localStorage.setItem(KEY, JSON.stringify(kept));
  } catch (error) {
    // No storage: the names last for this session only.
  }
  return kept;
}

export function clearNames() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (error) {
    // Nothing saved to remove.
  }
}

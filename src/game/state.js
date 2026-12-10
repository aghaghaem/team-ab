// Saved progress: the drops earned, the neighborhoods solved and the team.
// Everything lives in the device's own storage, so a game closes and picks up
// where it stopped.

import { STAGES } from './stages.js';
import { resetWeek } from './challenge.js';
import { clearMatch } from './match.js';
import { clearWins } from './wins.js';
import { clearNames } from './names.js';

const KEY = 'team-ab:progress:1';

export function emptyProgress() {
  return { drops: 0, done: [], team: ['mirab'], perfect: [] };
}

export function loadProgress() {
  const base = emptyProgress();
  let saved = null;
  try {
    saved = JSON.parse(window.localStorage.getItem(KEY) || 'null');
  } catch (error) {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return base;

  const drops =
    typeof saved.drops === 'number' && Number.isFinite(saved.drops)
      ? Math.max(0, Math.floor(saved.drops))
      : 0;

  const done = Array.isArray(saved.done)
    ? STAGES.filter((stage) => saved.done.includes(stage.id)).map((stage) => stage.id)
    : [];

  const team = Array.isArray(saved.team) ? saved.team.filter((id) => typeof id === 'string') : [];
  if (!team.includes('mirab')) team.unshift('mirab');

  // Only neighborhoods that are solved can carry the no-mistake badge.
  const perfect = Array.isArray(saved.perfect)
    ? STAGES.filter(
        (stage) => saved.perfect.includes(stage.id) && done.includes(stage.id)
      ).map((stage) => stage.id)
    : [];

  return { drops, done, team, perfect };
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(progress));
  } catch (error) {
    // No storage (private browsing): the game still plays, it just cannot save.
  }
}

export function resetProgress() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (error) {
    // Nothing saved to remove.
  }
  // A game from the start also starts the week again, so the badge of a full
  // week is gone with everything else — and so are the last class match, the
  // wins of its teams and the names the teacher gave them.
  resetWeek();
  clearMatch();
  clearWins();
  clearNames();
  return emptyProgress();
}

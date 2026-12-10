// Every «مسابقهٔ کلاسی» the class played, how it ended and how each team
// finished it. They stay on the device, so the class table can list them, and a
// fresh start clears them again.

import { todayKey } from './challenge.js';

const KEY = 'team-ab:match:1';
const LIMIT = 20;

function cleanTeams(list) {
  if (!Array.isArray(list)) return [];

  return list
    .filter((team) => team && typeof team.name === 'string')
    .map((team) => ({
      name: team.name,
      drops:
        typeof team.drops === 'number' && Number.isFinite(team.drops)
          ? Math.max(0, Math.floor(team.drops))
          : 0
    }));
}

/// Every match played on this device, the oldest first.
export function loadMatches() {
  let saved = null;
  try {
    saved = JSON.parse(window.localStorage.getItem(KEY) || 'null');
  } catch (error) {
    saved = null;
  }
  if (!saved) return [];

  // A game from before kept the last match alone, as a single record.
  const list = Array.isArray(saved) ? saved : [saved];

  return list
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;

      const teams = cleanTeams(entry.teams);
      if (teams.length < 2) return null;

      return {
        date: typeof entry.date === 'string' ? entry.date : '',
        winner: typeof entry.winner === 'string' ? entry.winner : '',
        teams
      };
    })
    .filter((entry) => entry !== null);
}

/// The last match played, or null when the class has not played yet.
export function loadMatch() {
  const matches = loadMatches();
  return matches.length > 0 ? matches[matches.length - 1] : null;
}

/// The team that won the last three matches of the list in a row, as its place
/// among the teams of a match, or -1 when no team has such a run. A match keeps
/// the names of its own day, so the winner is read by place, not by name.
export function streakPlace(matches) {
  const list = Array.isArray(matches) ? matches : [];

  if (list.length < 3) return -1;

  const places = list
    .slice(-3)
    .map((match) => match.teams.findIndex((team) => team.name === match.winner));

  if (places.some((place) => place < 0)) return -1;
  return places.every((place) => place === places[0]) ? places[0] : -1;
}

export function saveMatch(result) {
  const matches = loadMatches();

  matches.push({
    date: todayKey(),
    winner: result && typeof result.winner === 'string' ? result.winner : '',
    teams: cleanTeams(result ? result.teams : null)
  });

  try {
    window.localStorage.setItem(KEY, JSON.stringify(matches.slice(-LIMIT)));
  } catch (error) {
    // No storage: the result is told on the end card only.
  }
}

export function clearMatch() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (error) {
    // Nothing saved to remove.
  }
}

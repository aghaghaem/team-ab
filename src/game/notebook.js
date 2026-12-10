// «دفتر آب من»: the small notebook where the child writes one water habit
// they changed at home. The notes stay on the device, with their own date.

import { todayKey } from './challenge.js';

const KEY = 'team-ab:notes:1';

export function loadNotes() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(saved)) return [];

    return saved
      .filter((note) => note && typeof note.text === 'string' && note.text.trim().length > 0)
      .map((note) => ({
        text: note.text.trim(),
        date: typeof note.date === 'string' ? note.date : ''
      }));
  } catch (error) {
    return [];
  }
}

export function addNote(text) {
  const trimmed = String(text || '').trim().slice(0, 120);
  if (!trimmed) return loadNotes();

  const notes = [{ text: trimmed, date: todayKey() }, ...loadNotes()].slice(0, 20);

  try {
    window.localStorage.setItem(KEY, JSON.stringify(notes));
  } catch (error) {
    // No storage: the note is shown for this session only.
  }

  return notes;
}

/// Takes one note away for good, once the child has said yes.
export function removeNote(index) {
  const notes = loadNotes();
  if (index < 0 || index >= notes.length) return notes;
  notes.splice(index, 1);

  try {
    window.localStorage.setItem(KEY, JSON.stringify(notes));
  } catch (error) {
    // No storage: the note is gone from the list on this screen.
  }

  return notes;
}

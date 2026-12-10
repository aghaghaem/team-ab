// The daily challenge: one short task a day, the same all day long, and only
// once a day. The week screen reads the same list, one habit per day.

const KEY = 'team-ab:challenge:1';
const WEEK_KEY = 'team-ab:habits:1';

export const CHALLENGES = [
  {
    icon: 'house',
    short: 'برای آبکشی شیر را باز کن، برای کف زدن ببند.',
    question: 'وقتی ظرف‌ها را کف می‌زنیم، شیر آب را چه کار کنیم؟',
    options: [
      { text: 'ببندیم و برای آبکشی باز کنیم', correct: true },
      { text: 'باز بگذاریم تا راحت باشد', correct: false },
      { text: 'شیر را بیشتر باز کنیم', correct: false }
    ],
    hint: 'آبِ باز، بی‌خودی هدر می‌رود؛ برای آبکشی دوباره بازش می‌کنیم.'
  },
  {
    icon: 'shower-head',
    short: 'دوش را کوتاه بگیر.',
    question: 'دوش گرفتن درست کدام است؟',
    options: [
      { text: 'دوش کوتاه و به‌موقع', correct: true },
      { text: 'دوش طولانی و گرم', correct: false }
    ],
    hint: 'هر دقیقهٔ کمتر دوش، آب کمتری مصرف می‌کند.'
  },
  {
    icon: 'droplet',
    short: 'شیر چکه‌کننده را تعمیر کن.',
    question: 'شیر آب چکه می‌کند. چه کار کنیم؟',
    options: [
      { text: 'به بزرگ‌ترها خبر بدهیم تا تعمیر شود', correct: true },
      { text: 'کاری نکنیم؛ خودش درست می‌شود', correct: false },
      { text: 'زیرش ظرف بگذاریم و برویم', correct: false }
    ],
    hint: 'یک چکهٔ کوچک هم در روز، آب زیادی هدر می‌دهد.'
  },
  {
    icon: 'droplet',
    short: 'موقع مسواک، شیر را ببند.',
    question: 'موقع مسواک زدن، شیر آب را چه کار کنیم؟',
    options: [
      { text: 'ببندیم و با لیوان آبکشی کنیم', correct: true },
      { text: 'باز بگذاریم تا سریع‌تر شود', correct: false }
    ],
    hint: 'مسواک با شیر باز، چند لیتر آب می‌برد.'
  },
  {
    icon: 'house',
    short: 'حیاط و ماشین را با سطل بشور.',
    question: 'برای شستن حیاط و ماشین چه کار کنیم؟',
    options: [
      { text: 'با سطل و اسفنج', correct: true },
      { text: 'با شیلنگ و آب زیاد', correct: false }
    ],
    hint: 'شیلنگ آب زیادی مصرف می‌کند؛ سطل کافی است.'
  },
  {
    icon: 'flower-2',
    short: 'بعد از باران باغچه را آب نده.',
    question: 'باغچه بعد از باران چه کار کنیم؟',
    options: [
      { text: 'آبیاری را عقب بیندازیم', correct: true },
      { text: 'همان‌طور آب بدهیم', correct: false }
    ],
    hint: 'خاکی که باران خورده، آب لازم ندارد.'
  },
  {
    icon: 'school',
    short: 'در مدرسه شیر را کم باز کن.',
    question: 'در مدرسه برای شستن دست‌ها چه کار کنیم؟',
    options: [
      { text: 'شیر را کم باز کنیم', correct: true },
      { text: 'شیر را تا آخر باز کنیم', correct: false }
    ],
    hint: 'شیرِ کم‌باز برای شستن دست کافی است.'
  },
  {
    icon: 'flower-2',
    short: 'آب لیوان را به گلدان بده.',
    question: 'آب لیوان را کجا بریزیم؟',
    options: [
      { text: 'به گلدان بدهیم', correct: true },
      { text: 'داخل سینک بریزیم', correct: false }
    ],
    hint: 'آبِ لیوان به کار گلدان می‌آید.'
  }
];

/// The day as YYYY-MM-DD in the reader's own time zone.
export function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/// The task of a given day: the same all day long, a different one tomorrow.
export function challengeForDate(key) {
  const parts = key.split('-').map(Number);
  const days = Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
  return CHALLENGES[((days % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length];
}

export function todayChallenge() {
  return challengeForDate(todayKey());
}

export function isChallengeDone() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || 'null');
    return Boolean(saved && saved.date === todayKey() && saved.done);
  } catch (error) {
    return false;
  }
}

export function markChallengeDone() {
  const today = todayKey();

  try {
    window.localStorage.setItem(KEY, JSON.stringify({ date: today, done: true }));
  } catch (error) {
    // No storage: the challenge still plays, it just cannot remember the day.
  }

  // The week keeps its own record of the days that were done.
  const week = readWeek() || { start: today, done: [] };
  if (typeof week.start !== 'string') week.start = today;
  if (!Array.isArray(week.done)) week.done = [];
  if (!week.done.includes(today)) week.done.push(today);

  try {
    window.localStorage.setItem(WEEK_KEY, JSON.stringify(week));
  } catch (error) {
    // Same here: the week screen still opens, without the ticks.
  }
}

/// The seven days of the week, starting on the day of the first habit.
export function weekDays() {
  const saved = readWeek();
  const start =
    saved && typeof saved.start === 'string' && saved.start.length === 10
      ? saved.start
      : todayKey();
  const doneList = saved && Array.isArray(saved.done) ? saved.done : [];
  const today = todayKey();
  const days = [];

  for (let index = 0; index < 7; index++) {
    const date = addDays(start, index);
    const challenge = challengeForDate(date);

    days.push({
      index,
      date,
      habit: challenge.short,
      done: doneList.includes(date),
      today: date === today,
      ahead: date > today
    });
  }

  return days;
}

function readWeek() {
  try {
    return JSON.parse(window.localStorage.getItem(WEEK_KEY) || 'null');
  } catch (error) {
    return null;
  }
}

/// A fresh start: the week begins today, with no day ticked and no badge.
export function resetWeek() {
  try {
    window.localStorage.removeItem(WEEK_KEY);
  } catch (error) {
    // Nothing saved to remove.
  }
}

function addDays(key, count) {
  const parts = key.split('-').map(Number);
  const stamp = Date.UTC(parts[0], parts[1] - 1, parts[2]) + count * 86400000;
  const date = new Date(stamp);
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${date.getUTCFullYear()}-${month}-${day}`;
}

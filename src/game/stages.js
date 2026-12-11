// The neighborhoods of the game and the water team, in story order.
// A stage's stage is unlocked when every stage before it is done.

export const TEAM = {
  mirab: {
    id: 'mirab',
    name: 'میرآب',
    about: 'یا ببینیم آب کجا هدر می‌رود، گاهی فقط یک عادت کوچک را عوض می‌کنیم.',
    texture: 'char-mirab',
    color: 0x35b6d8
  },
  ghatreban: {
    id: 'ghatreban',
    name: 'قطره‌بان',
    about: 'اگه مصرف آب بالا بره، بهت خبر می‌دم و راه ساده‌تر شدنش را پیدا می‌کنم.',
    texture: 'char-ghatreban',
    color: 0x2f6fd0
  },
  abyar: {
    id: 'abyar',
    name: 'آب‌یار',
    about: 'شیر چکه می‌کنه یا جایی نشتی داره؟ آچارم آماده‌ست، بریم سراغش!',
    texture: 'char-abyar',
    color: 0x3f9a5a
  },
  abpari: {
    id: 'abpari',
    name: 'آب‌پری',
    about: 'ساعت شنی حاضرِه! بیا آزمایشش کنیم چطور می‌شه کمتر آب مصرف کرد.',
    texture: 'char-abpari',
    color: 0xa87fd6
  },
  abino: {
    id: 'abino',
    name: 'آبینو',
    about: 'من عاشق سؤال پرسیدنم! بیا با بازی رازهاش آب رو کشف کنیم.',
    texture: 'char-abino',
    color: 0x2fa8a0
  }
};

export const STAGES = [
  {
    id: 'home',
    name: 'خانهٔ محله',
    icon: 'house',
    color: 0x35b6d8,
    keeper: 'mirab',
    task: 'شیر آب را موقع کف‌زدن ظرف‌ها ببند'
  },
  {
    id: 'school',
    name: 'مدرسه',
    icon: 'school',
    color: 0x2f8fd6,
    keeper: 'ghatreban',
    task: 'شیر چکه‌کننده را با مصرف‌سنج پیدا کن'
  },
  {
    id: 'yard',
    name: 'حیاط محله',
    icon: 'wrench',
    color: 0x3f9a5a,
    keeper: 'abyar',
    task: 'نشتی لوله را با ابزار درست تعمیر کن'
  },
  {
    id: 'abpari',
    name: 'خانهٔ آب‌پری',
    icon: 'shower-head',
    color: 0xa87fd6,
    keeper: 'abpari',
    task: 'زمان دوش گرفتن را با ساعت شنی کوتاه کن'
  },
  {
    id: 'garden',
    name: 'باغچهٔ محله',
    icon: 'flower-2',
    color: 0x4fa35c,
    keeper: 'abino',
    task: 'فقط گلدانِ تشنه را آب بده'
  },
  {
    id: 'bazaar',
    name: 'بازار مشهد',
    icon: 'store',
    color: 0x2f9d8f,
    keeper: 'mirab',
    task: 'چکهٔ فوارهٔ بازار را پیدا و تعمیر کن'
  }
];

export const FINALE = {
  id: 'fest',
  name: 'جشن محله',
  icon: 'party-popper'
};

export const DROPS_PER_TASK = 10;
export const TASKS_PER_STAGE = 3;
export const STAGE_GOAL = DROPS_PER_TASK * TASKS_PER_STAGE;

/// A stage opens once every earlier stage is done; the first is always open.
export function isUnlocked(progress, index) {
  if (index <= 0) return true;
  return STAGES.slice(0, index).every((stage) => progress.done.includes(stage.id));
}

/// The neighborhood the player should play next.
export function firstOpenStage(progress) {
  const index = STAGES.findIndex((stage) => !progress.done.includes(stage.id));
  return index === -1 ? STAGES.length - 1 : index;
}

export function stageById(id) {
  return STAGES.find((stage) => stage.id === id) ?? null;
}

/// The golden team: every neighborhood solved without a single wrong tap.
export function isGoldenTeam(progress) {
  return STAGES.every((stage) => progress.perfect.includes(stage.id));
}

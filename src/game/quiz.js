// A second list of short questions for «مسابقهٔ کلاسی», kept apart from the
// day's challenge: the match draws its rounds from both lists, so two matches
// in a row never ask the same questions.

export const QUIZ_QUESTIONS = [
  {
    icon: 'shower-head',
    question: 'برای اینکه دوش آب کمتری ببرد، چه کار کنیم؟',
    options: [
      { text: 'دوش را کوتاه کنیم و به‌موقع ببندیم', correct: true },
      { text: 'آب را داغ‌تر کنیم', correct: false },
      { text: 'دوش را باز بگذاریم تا گرم شود', correct: false }
    ],
    hint: 'هر دقیقهٔ کمتر دوش، چند لیتر آب کمتری مصرف می‌کند.'
  },
  {
    icon: 'droplet',
    question: 'آب باران را کجا جمع کنیم؟',
    options: [
      { text: 'در بشکه یا سطل، برای آبیاری باغچه', correct: true },
      { text: 'بگذاریم در پیاده‌رو برود', correct: false },
      { text: 'به فاضلاب بریزیم', correct: false }
    ],
    hint: 'آب باران برای باغچه و گلدان خوب است.'
  },
  {
    icon: 'house',
    question: 'هنگام شستن دست‌ها چه کار کنیم؟',
    options: [
      { text: 'شیر را کم باز کنیم و بعد ببندیم', correct: true },
      { text: 'شیر را تا آخر باز کنیم', correct: false },
      { text: 'شیر را باز بگذاریم تا خشک شود', correct: false }
    ],
    hint: 'شیرِ کم‌باز برای شستن دست کافی است.'
  },
  {
    icon: 'school',
    question: 'در مدرسه شیر آبخوری چکه می‌کند؛ چه کار کنیم؟',
    options: [
      { text: 'به معلم یا سرایدار خبر بدهیم', correct: true },
      { text: 'چیزی نگوییم تا خودش درست شود', correct: false },
      { text: 'شیر را بازتر کنیم تا چکه نماند', correct: false }
    ],
    hint: 'یک چکهٔ کوچک هم در روز آب زیادی هدر می‌دهد.'
  },
  {
    icon: 'flower-2',
    question: 'برای آبیاری گلدان‌های خانه چه کار کنیم؟',
    options: [
      { text: 'اول خاک را نگاه کنیم؛ اگر خیس است آب ندهیم', correct: true },
      { text: 'هر روز به همهٔ گلدان‌ها آب بدهیم', correct: false },
      { text: 'آن‌قدر آب بریزیم که از زیرش بیرون بزند', correct: false }
    ],
    hint: 'خاکی که هنوز خیس است آب لازم ندارد.'
  },
  {
    icon: 'wrench',
    question: 'لولهٔ حیاط نشتی دارد؛ درست‌ترین کار چیست؟',
    options: [
      { text: 'شیر اصلی را ببندیم و لوله تعمیر شود', correct: true },
      { text: 'دور لوله کیسه بگذاریم و برویم', correct: false },
      { text: 'آب را بیشتر باز کنیم تا نشتی پیدا شود', correct: false }
    ],
    hint: 'نشتی را باید تعمیر کرد؛ آب در زمین هدر می‌رود.'
  },
  {
    icon: 'droplet',
    question: 'برای شستن سبزی‌ها چه کار کنیم؟',
    options: [
      { text: 'در تشت بشوییم و آب آخر را به گلدان بدهیم', correct: true },
      { text: 'زیر شیر روان بشوییم و شیر را باز بگذاریم', correct: false },
      { text: 'آب را داغ کنیم تا زودتر تمیز شود', correct: false }
    ],
    hint: 'آبِ تشت هم برای گلدان به کار می‌آید.'
  },
  {
    icon: 'star',
    question: 'کدام عادت آب را کمتر هدر می‌دهد؟',
    options: [
      { text: 'بستن شیر پیش از ترک آشپزخانه', correct: true },
      { text: 'باز گذاشتن شیر هنگام مسواک', correct: false },
      { text: 'شستن حیاط با شیلنگ و آب زیاد', correct: false }
    ],
    hint: 'عادت‌های کوچک خانه، آب زیادی نگه می‌دارند.'
  }
];

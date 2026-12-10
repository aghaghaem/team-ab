// A stored day (YYYY-MM-DD, the day as the device writes it) in the Persian
// calendar, like «۷ مهر». The class table and the teacher's card show it.

const MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند'
];

const DAYS_IN_MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

function persianDigits(value) {
  return String(value).replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

/// The day and the month of the Persian year, or null for a day that is not a
/// stored date.
function persianDay(gy, gm, gd) {
  if (gm < 1 || gm > 12 || gd < 1 || gd > 31) return null;

  // The well known day number of the Persian calendar, counted from the
  // Gregorian date by whole Persian years.
  const short = gy <= 1600 ? gy - 621 : gy - 1600;
  const march = gm > 2 ? short + 1 : short;

  let days =
    365 * short +
    Math.floor((march + 3) / 4) -
    Math.floor((march + 99) / 100) +
    Math.floor((march + 399) / 400) -
    80 +
    gd +
    DAYS_IN_MONTH[gm - 1];

  days %= 12053;
  days %= 1461;

  if (days > 365) days = (days - 1) % 365;

  const month = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const day = 1 + (days < 186 ? days % 31 : (days - 186) % 30);

  return { month, day };
}

/// «۷ مهر» for a stored day, and an empty text when there is no date.
export function persianDate(key) {
  const parts = String(key || '')
    .split('-')
    .map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return '';

  const day = persianDay(parts[0], parts[1], parts[2]);
  if (!day) return '';

  return `${persianDigits(day.day)} ${MONTHS[day.month - 1]}`;
}

/// «مهر» for a stored day: the Persian month alone, without its day, and an
/// empty text when there is no date.
export function persianMonth(key) {
  const parts = String(key || '')
    .split('-')
    .map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return '';

  const day = persianDay(parts[0], parts[1], parts[2]);
  if (!day) return '';

  return MONTHS[day.month - 1];
}

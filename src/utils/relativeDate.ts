const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const BLOG_TIME_ZONE = 'Asia/Seoul';

function parseDateOnly(date: string): [number, number, number] | null {
  const matched = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!matched) return null;

  const year = Number(matched[1]);
  const month = Number(matched[2]);
  const day = Number(matched[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return [year, month, day];
}

function getDateOnlyInBlogTimeZone(date: Date): [number, number, number] | null {
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BLOG_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));

  return [Number(values.year), Number(values.month), Number(values.day)];
}

export function isDateWithinPastDays(date: string, now: Date, maximumDays: number): boolean {
  const target = parseDateOnly(date);
  const current = getDateOnlyInBlogTimeZone(now);
  if (!target || !current || maximumDays < 0) return false;

  const targetDay = Date.UTC(target[0], target[1] - 1, target[2]);
  const currentDay = Date.UTC(current[0], current[1] - 1, current[2]);
  const elapsedDays = (currentDay - targetDay) / DAY_IN_MILLISECONDS;

  return elapsedDays >= 0 && elapsedDays <= maximumDays;
}

export function formatRelativeDate(date: string, now: Date): string | null {
  const parsed = parseDateOnly(date);
  if (!parsed || Number.isNaN(now.getTime())) return null;

  const [year, month, day] = parsed;
  const targetDay = Date.UTC(year, month - 1, day);
  const currentDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const elapsedDays = Math.round((currentDay - targetDay) / DAY_IN_MILLISECONDS);

  if (elapsedDays < 0) return null;
  if (elapsedDays === 0) return '오늘';
  if (elapsedDays === 1) return '어제';
  return `${elapsedDays}일 전`;
}

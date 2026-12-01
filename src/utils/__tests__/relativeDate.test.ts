import { describe, expect, it } from 'vitest';
import { formatRelativeDate, isDateWithinPastDays } from '~/utils/relativeDate';

describe('formatRelativeDate', () => {
  const now = new Date(2026, 10, 22, 15, 30);

  it('오늘과 어제를 자연어로 표시한다', () => {
    expect(formatRelativeDate('2026-11-22', now)).toBe('오늘');
    expect(formatRelativeDate('2026-11-21', now)).toBe('어제');
  });

  it('이틀 이상 지난 날짜는 일수로 표시한다', () => {
    expect(formatRelativeDate('2026-11-10', now)).toBe('12일 전');
  });

  it('미래 또는 잘못된 날짜는 표시하지 않는다', () => {
    expect(formatRelativeDate('2026-11-23', now)).toBeNull();
    expect(formatRelativeDate('2026-02-30', now)).toBeNull();
    expect(formatRelativeDate('not-a-date', now)).toBeNull();
  });
});

describe('isDateWithinPastDays', () => {
  it('한국 날짜가 바뀐 직후에도 오늘 글로 판단한다', () => {
    const koreaEarlyMorning = new Date('2026-12-01T16:00:00.000Z');

    expect(isDateWithinPastDays('2026-12-02', koreaEarlyMorning, 7)).toBe(true);
  });

  it('7일 이내 날짜만 최근 날짜로 판단한다', () => {
    const koreaDecemberNinth = new Date('2026-12-09T03:00:00.000Z');

    expect(isDateWithinPastDays('2026-12-02', koreaDecemberNinth, 7)).toBe(true);
    expect(isDateWithinPastDays('2026-12-01', koreaDecemberNinth, 7)).toBe(false);
  });

  it('미래와 잘못된 날짜는 최근 날짜로 판단하지 않는다', () => {
    const now = new Date('2026-12-01T16:00:00.000Z');

    expect(isDateWithinPastDays('2026-12-03', now, 7)).toBe(false);
    expect(isDateWithinPastDays('2026-02-30', now, 7)).toBe(false);
  });
});

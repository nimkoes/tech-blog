import { describe, expect, it } from 'vitest';
import { getInterestKeywords } from '../interestKeywords';
import type { PostMeta } from '~/types/content';

const post = (date: string, tags: string[]): PostMeta => ({
  fileName: date, regDate: date, lastModifiedDate: date,
  title: '', description: '', tags, status: 'published', readingTime: 1,
});

describe('getInterestKeywords', () => {
  it('counts a topic once per post and breaks frequency ties by recency', () => {
    const result = getInterestKeywords([
      post('2026-11-01', ['Java', 'Java']),
      post('2026-12-01', ['AI', 'Java']),
      post('2026-12-02', ['AI']),
    ]);
    expect(result.map(({ tag, count }) => ({ tag, count }))).toEqual([
      { tag: 'AI', count: 2 }, { tag: 'Java', count: 2 },
    ]);
  });

  it('uses Korean ordering for tied Korean and English topics', () => {
    const result = getInterestKeywords([
      post('2026-12-01', ['live study', '시리즈']),
    ]);
    expect(result.map(({ tag }) => tag)).toEqual(['시리즈', 'live study']);
  });

  it('uses publication order, limits the sample and caps the ranking', () => {
    const result = getInterestKeywords([
      { ...post('2020-01-01', ['old']), lastModifiedDate: '2030-01-01' },
      post('2026-12-02', ['AI', 'LLM']),
      post('2026-12-01', ['AI']),
    ], 2, 1);
    expect(result).toEqual([{ tag: 'AI', count: 2, latest: '2026-12-02' }]);
    expect(getInterestKeywords([])).toEqual([]);
  });
});

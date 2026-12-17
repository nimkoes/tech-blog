import type { PostMeta } from '~/types/content';

// Keep server and browser ordering identical regardless of their default locale.
const rankingCollator = new Intl.Collator('ko');

export function getInterestKeywords(posts: PostMeta[], sampleSize = 20, limit = 5) {
  const recentPosts = [...posts]
    .sort((a, b) => rankingCollator.compare(b.regDate, a.regDate) || rankingCollator.compare(a.fileName, b.fileName))
    .slice(0, sampleSize);
  const counts = new Map<string, { tag: string; count: number; latest: string }>();

  for (const post of recentPosts) {
    for (const tag of new Set(post.tags)) {
      const entry = counts.get(tag);
      counts.set(tag, {
        tag,
        count: (entry?.count ?? 0) + 1,
        latest: entry?.latest ?? post.regDate,
      });
    }
  }

  return [...counts.values()]
    .sort((a, b) => b.count - a.count || rankingCollator.compare(b.latest, a.latest) || rankingCollator.compare(a.tag, b.tag))
    .slice(0, limit);
}

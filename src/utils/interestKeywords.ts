import type { PostMeta } from '~/types/content';

export function getInterestKeywords(posts: PostMeta[], sampleSize = 20, limit = 5) {
  const recentPosts = [...posts]
    .sort((a, b) => b.regDate.localeCompare(a.regDate) || a.fileName.localeCompare(b.fileName))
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
    .sort((a, b) => b.count - a.count || b.latest.localeCompare(a.latest) || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

import { getCollection, type CollectionEntry } from 'astro:content';

export type Thought = CollectionEntry<'thoughts'>;

export function thoughtSlug(thought: Thought): string {
  return thought.id.split('/').at(-1) ?? thought.id;
}

export function thoughtUrl(thought: Thought): string {
  return '/thoughts/' + encodeURIComponent(thoughtSlug(thought)) + '/';
}

export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getVisibleThoughts(): Promise<Thought[]> {
  const all = await getCollection('thoughts');
  const visible = import.meta.env.PROD ? all.filter((post) => !post.data.draft) : all;
  const slugs = new Set<string>();

  for (const post of visible) {
    const slug = thoughtSlug(post);
    if (slugs.has(slug)) {
      throw new Error('Duplicate thought filename: ' + slug);
    }
    slugs.add(slug);
  }

  return visible.sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id),
  );
}

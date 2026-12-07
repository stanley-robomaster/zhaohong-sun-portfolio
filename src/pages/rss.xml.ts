import type { APIRoute } from 'astro';
import rss from '@astrojs/rss';
import { getVisibleThoughts, thoughtUrl } from '../lib/thoughts';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getVisibleThoughts();
  return rss({
    title: 'Zhaohong Sun — Thoughts',
    description: 'Notes from the space between a question and an answer.',
    site: site ?? 'https://sunzhaohong.com',
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description ?? '',
      pubDate: post.data.date,
      link: thoughtUrl(post),
    })),
    customData: '<language>zh-CN</language>',
  });
};

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const thoughts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/thoughts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      date: z.coerce.date(),
      description: z.string().optional(),
      lang: z.enum(['zh', 'en']).default('zh'),
      tags: z.array(z.string()).optional(),
      draft: z.boolean().default(false),
      cover: image().optional(),
    }),
});

export const collections = { thoughts };

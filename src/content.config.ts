import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// The CMS writes empty optional fields as ''; treat those as not set.
const blankToUndefined = (value: unknown) => (value === '' || value === null ? undefined : value);

const thoughts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/thoughts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      date: z.coerce.date(),
      description: z.preprocess(blankToUndefined, z.string().optional()),
      lang: z.enum(['zh', 'en']).default('zh'),
      tags: z.array(z.string()).optional(),
      draft: z.boolean().default(false),
      cover: z.preprocess(blankToUndefined, image().optional()),
    }),
});

export const collections = { thoughts };

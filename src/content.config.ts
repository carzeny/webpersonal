import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const entrySchema = z.object({
  title: z.string(),
  link: z.string(),
  description: z.string(),
});

export const collections = {
  projects: defineCollection({
    loader: glob({ base: './src/content/projects', pattern: '**/*.mdx' }),
    schema: entrySchema.extend({
      date: z.string(),
      images: z.array(z.string()),
      detail: z.string(),
    }),
  }),
  poemas: defineCollection({
    loader: glob({ base: './src/content/poemas', pattern: '**/*.mdx' }),
    schema: entrySchema,
  }),
};

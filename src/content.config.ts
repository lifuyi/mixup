import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const sentence = z.object({
  zh: z.string(),
  py: z.string(),
  en: z.string(),
  note: z.string().optional(),
});

const pairs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pairs' }),
  schema: z.object({
    // Short label, e.g. "再 vs 又"
    title: z.string(),
    // <title> tag and H1, written for search
    seoTitle: z.string(),
    description: z.string().max(170),
    words: z.array(z.object({ hanzi: z.string(), pinyin: z.string(), gloss: z.string() })).min(2),
    category: z.enum(['particles', 'verbs', 'questions', 'look-alike', 'sound-alike']),
    hsk: z.number().int().min(1).max(9),
    quickAnswer: z.string(),
    glance: z.object({
      headers: z.array(z.string()),
      rows: z.array(z.array(z.string())),
    }),
    examples: z.array(sentence).min(4),
    mistakes: z
      .array(
        z.object({
          wrong: z.string(),
          right: z.string(),
          py: z.string(),
          en: z.string(),
          why: z.string(),
        }),
      )
      .min(2),
    quiz: z
      .array(
        z.object({
          q: z.string(),
          en: z.string(),
          options: z.array(z.string()).min(2),
          answer: z.number().int().min(0),
          explain: z.string(),
        }),
      )
      .min(4),
    related: z.array(z.string()).default([]),
    published: z.coerce.date(),
    reviewed: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { pairs };

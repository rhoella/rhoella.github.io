import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { glob } from 'astro/loaders'

/*
 * The dated blog collection the NewsML-G2 spoke reads (spoke.yaml →
 * scripts/emit-newsml.mjs): one `YYYY-MM-DD-<slug>.md` per post, the
 * filename date authoritative in both the feed and the /blog/<date>-<slug>
 * canonical — so no frontmatter date is asked for and the two can never
 * disagree.
 */
const blog = defineCollection({
  loader: glob({ pattern: ['*.md'], base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    author: z.string().optional(),
    categories: z.array(z.string()).optional(),
  }),
})

/*
 * The spec documents rendered under /specs/<slug>/: synced copies of the
 * normative contracts the rhoella gem ships under docs/ (the gem is the
 * source of truth; the metadata — titles, word counts, issue links —
 * lives in src/lib/specs.ts).
 */
const specs = defineCollection({
  loader: glob({ pattern: ['*.md'], base: './src/content/specs' }),
})

export const collections = { blog, specs }

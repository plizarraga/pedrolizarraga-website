import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** `YYYY` or `YYYY-MM`, like the dates in `src/data/cv.ts`. Quote it in YAML so `2026` stays a string. */
const partialDate = z.string().regex(/^\d{4}(-\d{2})?$/);
const link = z.object({ label: z.string(), url: z.url() });

/**
 * Case studies, one Markdown file each, published at `/work/<file name>`. Like `src/data/cv.ts`, every fact
 * comes from the CV Master or from answers the user gave in an interview and confirmed. Never add a number the
 * user has not confirmed, and never name a client the user keeps private.
 *
 * The body is plain Markdown: `##` sections with paragraphs, `-` bullets, and `1.` steps.
 */
const caseStudies = defineCollection({
  loader: glob({ base: './src/content/case-studies', pattern: '*.md' }),
  schema: z.object({
    /** Position in the home page list and in `/llms.txt`. */
    order: z.number().int().positive(),
    title: z.string(),
    /** One sentence, used as the meta description, in the home page list, and in `/llms.txt`. */
    summary: z.string(),
    role: z.string(),
    organization: z.string(),
    start: partialDate,
    /** `null` means ongoing; omit it to show the start date alone. */
    end: partialDate.nullable().optional(),
    /** Qualifier shown after the dates, such as "in development". */
    status: z.string().optional(),
    /** Short line under the title, such as "Client not named". */
    note: z.string().optional(),
    /** Public source code, when the repository is public. */
    repository: link.optional(),
    /** Public site of the product, when it has one. */
    productSite: link.optional(),
    stack: z.array(z.string()).min(1),
  }),
});

/**
 * The Spanish words of a case study, in a file with the same name as the English one. `getCaseStudies('es')` takes
 * every other field from the English file, so a date or a technology is written once.
 */
const caseStudiesEs = defineCollection({
  loader: glob({ base: './src/content/case-studies/es', pattern: '*.md' }),
  schema: z.strictObject({
    title: z.string(),
    summary: z.string(),
    /** Only when it reads differently in Spanish: job titles and company names do not. */
    role: z.string().optional(),
    organization: z.string().optional(),
    status: z.string().optional(),
    note: z.string().optional(),
  }),
});

/** `YYYY-MM-DD`. Quote it in YAML so it stays a string. */
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * Blog posts, one Markdown file each, published at `/blog/<file name>`. A post is the owner's own technical writing.
 * Facts and numbers about a project come from that project's repository (ADRs, commits, issues, measurements) and
 * the post says where. Never name a client the user keeps private, and never publish client data or real conversations.
 *
 * The body is plain Markdown: `##` sections, paragraphs, lists, tables, and fenced code blocks.
 */
const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    /** One or two sentences, used as the meta description, in the blog list, and in `/llms.txt`. At most 160 characters. */
    summary: z.string().max(160),
    published: day,
    /** Date of the last change that matters to a reader. */
    updated: day.optional(),
    /** Slug of the case study this post is about, linked from both pages. */
    caseStudy: z.string().optional(),
    /** Short technology or topic names, used as JSON-LD keywords. */
    tags: z.array(z.string()).min(1),
  }),
});

/**
 * The Spanish translation of a post, in a file with the same name as the English one, published at `/es/blog/<file
 * name>`. `getPosts('es')` takes the dates and the case study from the English post.
 */
const postsEs = defineCollection({
  loader: glob({ base: './src/content/posts/es', pattern: '*.md' }),
  schema: z.strictObject({
    title: z.string(),
    summary: z.string().max(160),
    tags: z.array(z.string()).min(1),
  }),
});

export const collections = { caseStudies, caseStudiesEs, posts, postsEs };

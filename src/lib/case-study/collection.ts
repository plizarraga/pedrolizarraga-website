import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

import { termIn } from '@/lib/cv/localized';
import type { Lang } from '@/lib/i18n/languages';

export type CaseStudy = CollectionEntry<'caseStudies'>;

/**
 * Every case study, in the order the site lists them (`order` in the frontmatter). In Spanish, each one is its file in
 * `case-studies/es/` with the facts (dates, order, stack, links) of the English file of the same name.
 */
export async function getCaseStudies(lang: Lang = 'en'): Promise<CaseStudy[]> {
  const sources = await getCollection('caseStudies');
  const studies = lang === 'es' ? await Promise.all(sources.map(translated)) : sources;
  return studies.sort((a, b) => a.data.order - b.data.order);
}

async function translated(source: CaseStudy): Promise<CaseStudy> {
  const translation = await getEntry('caseStudiesEs', source.id);
  if (!translation) throw new Error(`No Spanish case study at src/content/case-studies/es/${source.id}.md`);
  if (!translation.body?.trim()) throw new Error(`src/content/case-studies/es/${source.id}.md has no body`);
  for (const field of ['status', 'note'] as const) {
    if (source.data[field] && !translation.data[field]) throw new Error(`${source.id} has a \`${field}\` in English and none in Spanish`);
  }
  const stack = source.data.stack.map((item) => termIn(item, 'es'));
  return { ...translation, collection: 'caseStudies', data: { ...source.data, stack, ...translation.data } };
}

/** The case study with this slug. Throws, so a `caseStudySlug` in `cv.ts` with no matching file fails the build. */
export async function getCaseStudy(slug: string, lang: Lang = 'en'): Promise<CaseStudy> {
  const study = (await getCaseStudies(lang)).find(({ id }) => id === slug);
  if (!study) throw new Error(`No case study with the slug "${slug}" in src/content/case-studies/`);
  return study;
}

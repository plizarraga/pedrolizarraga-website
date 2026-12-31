import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

import type { Lang } from '@/lib/i18n/languages';

export type CaseStudy = CollectionEntry<'caseStudies'>;

/**
 * Every case study, in the order the site lists them (`order` in the frontmatter). In Spanish, each one is its file in
 * `case-studies/es/` with the facts (dates, order, stack, links) of the English file of the same name. Its body is
 * empty until the full translation is written.
 */
export async function getCaseStudies(lang: Lang = 'en'): Promise<CaseStudy[]> {
  const sources = await getCollection('caseStudies');
  const studies = lang === 'es' ? await Promise.all(sources.map(translated)) : sources;
  return studies.sort((a, b) => a.data.order - b.data.order);
}

async function translated(source: CaseStudy): Promise<CaseStudy> {
  const translation = await getEntry('caseStudiesEs', source.id);
  if (!translation) throw new Error(`No Spanish case study at src/content/case-studies/es/${source.id}.md`);
  if (source.data.status && !translation.data.status) throw new Error(`${source.id} has a \`status\` in English and none in Spanish`);
  return { ...translation, collection: 'caseStudies', data: { ...source.data, ...translation.data } };
}

/** The case study with this slug. Throws, so a `caseStudySlug` in `cv.ts` with no matching file fails the build. */
export async function getCaseStudy(slug: string, lang: Lang = 'en'): Promise<CaseStudy> {
  const study = (await getCaseStudies(lang)).find(({ id }) => id === slug);
  if (!study) throw new Error(`No case study with the slug "${slug}" in src/content/case-studies/`);
  return study;
}

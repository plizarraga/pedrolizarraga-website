import type { CaseStudy } from '@/lib/case-study/collection';
import { text } from '@/data/text';
import { caseStudyPath } from '@/lib/case-study/paths';
import { techNames } from '@/lib/case-study/stack';
import { personSchema } from '@/lib/cv/structured-data';
import type { Lang } from '@/lib/i18n/languages';
import type { JsonLd } from '@/lib/json-ld';
import { lastModified } from '@/lib/last-updated';
import { absoluteUrl } from '@/lib/site';

/** `Article` for a case study, written by Pedro. */
export function caseStudySchema(study: CaseStudy, lang: Lang = 'en'): JsonLd {
  const { data } = study;
  const url = absoluteUrl(caseStudyPath(study.id, lang));

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: `${data.title}: ${text[lang].caseStudyPage.kind}`,
    description: data.summary,
    url,
    mainEntityOfPage: url,
    dateModified: lastModified,
    inLanguage: lang,
    keywords: techNames(data.stack),
    author: personSchema(lang),
  };
}

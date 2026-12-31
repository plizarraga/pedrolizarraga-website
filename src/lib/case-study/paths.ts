import { localePath, type Lang } from '@/lib/i18n/languages';

/** Site-relative path of a case study page. */
export function caseStudyPath(slug: string, lang: Lang = 'en'): string {
  return localePath(`/work/${slug}`, lang);
}

/** Site-relative path of the Markdown copy of a case study. */
export function caseStudyMarkdownPath(slug: string, lang: Lang = 'en'): string {
  return `${caseStudyPath(slug, lang)}.md`;
}

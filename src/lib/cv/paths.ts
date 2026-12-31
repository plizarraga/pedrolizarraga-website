import { localePath, type Lang } from '@/lib/i18n/languages';

/** English path of the CV page. */
export const EXPERIENCE_PATH = '/experience';

/** Site-relative path of the Markdown copy of the CV. */
export function experienceMarkdownPath(lang: Lang = 'en'): string {
  return `${localePath(EXPERIENCE_PATH, lang)}.md`;
}

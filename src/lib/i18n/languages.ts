/** The site's languages. English is the default: its pages keep their paths, and each Spanish page adds `/es` in front. */
export type Lang = 'en' | 'es';

export const DEFAULT_LANG: Lang = 'en';

/** Each language in its own words, for the link that leads to it. */
export const LANGUAGE_NAMES: Record<Lang, string> = { en: 'English', es: 'Español' };

export function otherLang(lang: Lang): Lang {
  return lang === 'en' ? 'es' : 'en';
}

/** Site-relative path of a page in one language, from its English path: `/blog` → `/es/blog`, `/` → `/es`. */
export function localePath(path: string, lang: Lang): string {
  if (lang === DEFAULT_LANG) return path;
  return path === '/' ? `/${lang}` : `/${lang}${path}`;
}

import { localePath, type Lang } from '@/lib/i18n/languages';

/** English path of the blog index. */
export const BLOG_PATH = '/blog';

/** Site-relative path of a blog post. */
export function postPath(slug: string, lang: Lang = 'en'): string {
  return localePath(`${BLOG_PATH}/${slug}`, lang);
}

/** Site-relative path of the Markdown copy of a blog post. */
export function postMarkdownPath(slug: string, lang: Lang = 'en'): string {
  return `${postPath(slug, lang)}.md`;
}

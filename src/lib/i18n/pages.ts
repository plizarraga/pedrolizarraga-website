import { existsSync } from 'node:fs';
import { srcDir } from 'astro:config/server';
import { getCaseStudies } from '@/lib/case-study/collection';
import { DEFAULT_LANG, localePath, type Lang } from '@/lib/i18n/languages';
import { getPosts } from '@/lib/post/collection';

/** Whether `src/pages/` has a file for this route, such as `/es/blog` or `/es/blog/[slug]`. */
function hasRoute(route: string): boolean {
  return ['.astro', '/index.astro'].some((suffix) => existsSync(new URL(`pages${route}${suffix}`, srcDir)));
}

/**
 * Whether a page exists in a language, from its English path. It reads the files themselves, so adding a Spanish page
 * or translation is all it takes for every link, language link and `hreflang` to find it.
 */
export async function hasPage(path: string, lang: Lang): Promise<boolean> {
  if (lang === DEFAULT_LANG) return true;
  const [, section, slug] = path.split('/');
  if (!slug) return hasRoute(localePath(path, lang));
  if (!hasRoute(localePath(`/${section}/[slug]`, lang))) return false;
  if (section === 'blog') return (await getPosts(lang)).some((post) => post.id === slug);
  // A case study with only its frontmatter is listed on the home page, but has no page yet.
  if (section === 'work') return (await getCaseStudies(lang)).some((study) => study.id === slug && study.body?.trim());
  return false;
}

/** The language a link from a `lang` page leads to: the same one when that page exists, English until it does. */
export async function linkLang(path: string, lang: Lang): Promise<Lang> {
  return (await hasPage(path, lang)) ? lang : DEFAULT_LANG;
}

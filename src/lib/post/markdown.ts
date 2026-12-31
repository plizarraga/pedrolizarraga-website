import { profile } from '@/data/cv';
import { caseStudyPath } from '@/lib/case-study/paths';
import { text } from '@/data/text';
import { formatDay } from '@/lib/dates';
import { localePath, type Lang } from '@/lib/i18n/languages';
import { linkLang } from '@/lib/i18n/pages';
import type { Post } from '@/lib/post/collection';
import { BLOG_PATH, postPath } from '@/lib/post/paths';
import { absoluteUrl } from '@/lib/site';

/** A Markdown image, `![alt](src)`. */
const IMAGE = /!\[([^\]]*)\]\([^)]*\)/g;

/**
 * The body with each image replaced by its alt text: a diagram's source path means nothing outside the site, and the
 * alt text says what the diagram shows. Lines inside code blocks stay as they are.
 */
function imagesAsText(body: string, label: string): string {
  let inCode = false;
  return body
    .split('\n')
    .map((line) => {
      if (line.startsWith('```')) inCode = !inCode;
      return inCode ? line : line.replace(IMAGE, (_, alt: string) => `${label}: ${alt}`);
    })
    .join('\n');
}

/** A blog post as Markdown, served at `/blog/<slug>.md` for LLMs and agents: a header from the frontmatter, then the file's body. */
export async function postMarkdown(post: Post, lang: Lang = 'en'): Promise<string> {
  const { data } = post;
  const t = text[lang].post;
  /** The same rule as `LocalLink`: the Spanish page, or the English one, said so, while there is no translation. */
  const link = async (label: string, path: string) => {
    const target = await linkLang(path, lang);
    return `${label}${target === lang ? '' : ` (${text[lang].inEnglish})`}: ${absoluteUrl(localePath(path, target))}`;
  };
  const updated = data.updated ? ` · ${t.updated} ${formatDay(data.updated, lang)}` : '';
  const lines = [
    `# ${data.title}`,
    '',
    `${t.by} ${profile.name} · ${formatDay(data.published, lang)}${updated}`,
    '',
    `${t.htmlVersion}: ${absoluteUrl(postPath(post.id, lang))} · ${await link(t.allPosts, BLOG_PATH)}`,
    '',
    data.summary,
    '',
    ...(data.caseStudy ? [await link(t.caseStudy, caseStudyPath(data.caseStudy)), ''] : []),
    imagesAsText((post.body ?? '').trim(), t.diagram),
    '',
  ];

  return lines.join('\n');
}

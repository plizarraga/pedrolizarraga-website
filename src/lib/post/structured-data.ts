import { personSchema } from '@/lib/cv/structured-data';
import { localePath, type Lang } from '@/lib/i18n/languages';
import type { JsonLd } from '@/lib/json-ld';
import { publicationDateTime, type ListedPost, type Post } from '@/lib/post/collection';
import { BLOG_PATH, postPath } from '@/lib/post/paths';
import { absoluteUrl } from '@/lib/site';

/** `BlogPosting` for a blog post, written by Pedro. */
export function postSchema(post: Post, lang: Lang = 'en'): JsonLd {
  const { data } = post;
  const url = absoluteUrl(postPath(post.id, lang));

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: data.title,
    description: data.summary,
    url,
    mainEntityOfPage: url,
    datePublished: publicationDateTime(data.published),
    dateModified: publicationDateTime(data.updated ?? data.published),
    inLanguage: lang,
    keywords: data.tags,
    author: personSchema(lang),
  };
}

/** `Blog` for the blog index, listing every post. A post not in the page's language says which one it is in. */
export function blogSchema(posts: ListedPost[], name: string, lang: Lang = 'en'): JsonLd {
  const url = absoluteUrl(localePath(BLOG_PATH, lang));

  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    url,
    mainEntityOfPage: url,
    name,
    inLanguage: lang,
    author: personSchema(lang),
    blogPost: posts.map(({ post, lang: postLang }) => ({
      '@type': 'BlogPosting',
      headline: post.data.title,
      url: absoluteUrl(postPath(post.id, postLang)),
      ...(postLang !== lang && { inLanguage: postLang }),
      datePublished: publicationDateTime(post.data.published),
    })),
  };
}

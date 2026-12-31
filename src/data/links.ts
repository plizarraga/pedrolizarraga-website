/**
 * The Links page (`/links` and `/es/links`, GLOSSARY.md): every link it shows, ordered by professional relevance. Work first, then
 * contact, then social, with YouTube last. The handles of X, Instagram, and YouTube are not in the CV Master; they
 * live only here and stay out of `llms.txt` and the JSON-LD `sameAs`.
 */
import { profile } from '@/data/cv';
import { text } from '@/data/text';
import { localePath, type Lang } from '@/lib/i18n/languages';

export type LinkIconName = 'site' | 'linkedin' | 'github' | 'blog' | 'mail' | 'x' | 'instagram' | 'youtube';

export interface LinkItem {
  label: string;
  /** Short line under the label: a handle, or what the link leads to. */
  detail: string;
  href: string;
  icon: LinkIconName;
  /** The owner's own profile on another site, linked with `rel="me"`. */
  me?: boolean;
}

/** Where a recruiter or a client judges the owner's work, most relevant first. */
export function workLinks(lang: Lang): LinkItem[] {
  const { website, websiteDetail, blogDetail } = text[lang].linksPage;
  return [
    { label: website, detail: websiteDetail, href: localePath('/', lang), icon: 'site' },
    { label: profile.linkedin.label, detail: 'pedro-lizarraga-brambila', href: profile.linkedin.url, icon: 'linkedin', me: true },
    { label: profile.github.label, detail: 'plizarraga', href: profile.github.url, icon: 'github', me: true },
    { label: text[lang].nav.blog, detail: blogDetail, href: localePath('/blog', lang), icon: 'blog' },
  ];
}

/** Social profiles, least professional last: YouTube closes the page. */
export const socialLinks: LinkItem[] = [
  { label: 'X', detail: '@plizarragamx', href: 'https://x.com/plizarragamx', icon: 'x', me: true },
  { label: 'Instagram', detail: '@pedro.lizarraga.mx', href: 'https://www.instagram.com/pedro.lizarraga.mx', icon: 'instagram', me: true },
  { label: 'YouTube', detail: '@pedro.lizarraga', href: 'https://www.youtube.com/@pedro.lizarraga', icon: 'youtube', me: true },
];

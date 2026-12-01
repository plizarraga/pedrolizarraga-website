/**
 * The Links page (`/links`, GLOSSARY.md): every link it shows, ordered by professional relevance. Work first, then
 * contact, then social, with YouTube last. The handles of X, Instagram, and YouTube are not in the CV Master; they
 * live only here and stay out of `llms.txt` and the JSON-LD `sameAs`.
 */
import { profile } from '@/data/cv';
import { CV_PDF_PATH } from '@/lib/site';

export type LinkIconName = 'site' | 'linkedin' | 'github' | 'blog' | 'mail' | 'cv' | 'x' | 'instagram' | 'youtube';

export interface LinkItem {
  label: string;
  /** Short line under the label: a handle, or what the link leads to. */
  detail: string;
  href: string;
  icon: LinkIconName;
  /** The owner's own profile on another site, linked with `rel="me"`. */
  me?: boolean;
}

/** Title, meta description, and the opening sentence, which names the owner and what he does (README "Content rules"). */
export const linksPage = {
  title: `Links · ${profile.name}`,
  description: `${profile.name}, ${profile.jobTitle}: website, LinkedIn, GitHub, blog, email, CV, and social profiles.`,
  intro: `I'm ${profile.name}, a ${profile.jobTitle}. Start with my work, or email me.`,
};

/** Where a recruiter or a client judges the owner's work, most relevant first. */
export const workLinks: LinkItem[] = [
  { label: 'Website', detail: 'Experience, case studies, and CV', href: '/', icon: 'site' },
  { label: profile.linkedin.label, detail: 'pedro-lizarraga-brambila', href: profile.linkedin.url, icon: 'linkedin', me: true },
  { label: profile.github.label, detail: 'plizarraga', href: profile.github.url, icon: 'github', me: true },
  { label: 'Blog', detail: 'The decisions behind my projects', href: '/blog', icon: 'blog' },
];

export const emailLink: LinkItem = { label: 'Email me', detail: profile.email, href: `mailto:${profile.email}`, icon: 'mail' };

export const cvLink: LinkItem = { label: 'CV (PDF)', detail: 'Download', href: CV_PDF_PATH, icon: 'cv' };

/** Social profiles, least professional last: YouTube closes the page. */
export const socialLinks: LinkItem[] = [
  { label: 'X', detail: '@plizarragamx', href: 'https://x.com/plizarragamx', icon: 'x', me: true },
  { label: 'Instagram', detail: '@pedro.lizarraga.mx', href: 'https://www.instagram.com/pedro.lizarraga.mx', icon: 'instagram', me: true },
  { label: 'YouTube', detail: '@pedro.lizarraga', href: 'https://www.youtube.com/@pedro.lizarraga', icon: 'youtube', me: true },
];

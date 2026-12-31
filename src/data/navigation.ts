import type { text } from '@/data/text';

export interface NavLink {
  /** English path of the page; `LocalLink` finds it in the reader's language. */
  path: string;
  /** Its label in `text[lang].nav`. */
  key: keyof (typeof text)['en']['nav'];
}

/** Main navigation: in the site header on wide screens, in the home page hero on small screens, and in every footer. */
export const mainNav: NavLink[] = [
  { path: '/experience', key: 'experience' },
  { path: '/blog', key: 'blog' },
];

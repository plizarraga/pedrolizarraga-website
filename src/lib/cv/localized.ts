import * as en from '@/data/cv';
import * as es from '@/data/cv.es';
import type { Lang } from '@/lib/i18n/languages';

/** The About section: the summary up to its stack sentence, which opens with the name, and the stack it lists. */
const ABOUT: Record<Lang, RegExp> = {
  en: /^(.+?) I build web applications with (.+?), and I hold/,
  es: /^(.+?) Construyo aplicaciones web con (.+?), y tengo/,
};

/** The CV in one language: the facts of `cv.ts`, in the words of `cv.es.ts` on a Spanish page. */
export function cvIn(lang: Lang) {
  if (lang === 'en') return { profile: en.profile, summary: en.summary, roles: en.roles, knowsAbout: en.knowsAbout };
  return {
    profile: { ...en.profile, ...es.profile },
    summary: es.summary,
    roles: en.roles.map((role) => ({ ...role, ...es.roles[role.company] })),
    knowsAbout: en.knowsAbout.map((topic) => es.topics[topic] ?? topic),
  };
}

/** Read from the summary, never retyped. The build fails if the summary changes shape. */
export function aboutIn(lang: Lang): { intro: string; stack: string } {
  const [, intro, stack] = cvIn(lang).summary[0].match(ABOUT[lang]) ?? [];
  if (!intro || !stack) throw new Error(`The first paragraph of the summary (${lang}) no longer matches ${ABOUT[lang]}: update the About section.`);
  return { intro, stack };
}

import * as en from '@/data/cv';
import * as es from '@/data/cv.es';
import type { Lang } from '@/lib/i18n/languages';

/** The About section: the summary up to its stack sentence, which opens with the name, and the stack it lists. */
const ABOUT: Record<Lang, RegExp> = {
  en: /^(.+?) I build web applications with (.+?), and I hold/,
  es: /^(.+?) Construyo aplicaciones web con (.+?), y tengo/,
};

/** The CV data; the profile's words are plain strings, so either language fits. */
type Cv = Omit<typeof en, 'profile'> & { profile: Omit<typeof en.profile, keyof typeof es.profile> & typeof es.profile };

/** The Spanish words for one English key. Throws when there are none, so a page never mixes both languages. */
function translationOf<T>(words: Record<string, T>, key: string, list: string): T {
  if (!Object.hasOwn(words, key)) throw new Error(`src/data/cv.es.ts has no "${key}" in \`${list}\``);
  return words[key];
}

/** Every Spanish key names something in `cv.ts`, so a renamed or deleted entry leaves no translation behind. */
function assertNoOrphans(words: Record<string, unknown>, keys: string[], list: string): void {
  const orphan = Object.keys(words).find((key) => !keys.includes(key));
  if (orphan) throw new Error(`src/data/cv.es.ts has "${orphan}" in \`${list}\`, which is not in cv.ts`);
}

function assertSameCount(translated: string[], source: string[], what: string): void {
  if (translated.length !== source.length) {
    throw new Error(`src/data/cv.es.ts has ${translated.length} ${what}, cv.ts has ${source.length}`);
  }
}

function projectsInSpanish(projects: en.Project[], words: Record<string, es.ProjectWords>, list: string): en.Project[] {
  assertNoOrphans(words, projects.map(({ name }) => name), list);
  return projects.map((project) => {
    const translated = translationOf(words, project.name, list);
    assertSameCount(translated.bullets, project.bullets, `bullets in "${project.name}"`);
    if (project.status && !translated.status) throw new Error(`"${project.name}" has a \`status\` in cv.ts and none in cv.es.ts`);
    return { ...project, ...translated };
  });
}

function rolesInSpanish(): en.Role[] {
  assertNoOrphans(es.roles, en.roles.map(({ company }) => company), 'roles');
  return en.roles.map((role) => {
    const translated = translationOf(es.roles, role.company, 'roles');
    assertSameCount(translated.bullets, role.bullets, `bullets in "${role.company}"`);
    return { ...role, ...translated, projects: projectsInSpanish(role.projects, translated.projects, `roles["${role.company}"].projects`) };
  });
}

/** A skill, a topic or a stack entry in this language. A technology name reads the same in both. */
export function termIn(term: string, lang: Lang): string {
  return lang === 'es' ? (es.terms[term] ?? term) : term;
}

function cvInSpanish(): Cv {
  assertSameCount(es.summary, en.summary, 'paragraphs in `summary`');
  return {
    ...en,
    profile: { ...en.profile, ...es.profile },
    summary: es.summary,
    skills: en.skills.map(({ label, items }) => ({
      label: translationOf(es.skillLabels, label, 'skillLabels'),
      items: items.map((item) => termIn(item, 'es')),
    })),
    roles: rolesInSpanish(),
    selectedProjects: projectsInSpanish(en.selectedProjects, es.selectedProjects, 'selectedProjects'),
    education: { ...en.education, ...es.education },
    spokenLanguages: en.spokenLanguages.map((language) => translationOf(es.spokenLanguages, language, 'spokenLanguages')),
    knowsAbout: en.knowsAbout.map((topic) => termIn(topic, 'es')),
  };
}

/** The CV in one language: the facts of `cv.ts`, in the words of `cv.es.ts` on a Spanish page. */
export function cvIn(lang: Lang): Cv {
  return lang === 'en' ? en : cvInSpanish();
}

/** Read from the summary, never retyped. The build fails if the summary changes shape. */
export function aboutIn(lang: Lang): { intro: string; stack: string } {
  const [, intro, stack] = cvIn(lang).summary[0].match(ABOUT[lang]) ?? [];
  if (!intro || !stack) throw new Error(`The first paragraph of the summary (${lang}) no longer matches ${ABOUT[lang]}: update the About section.`);
  return { intro, stack };
}

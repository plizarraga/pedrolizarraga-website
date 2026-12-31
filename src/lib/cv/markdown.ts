import type { Project } from '@/data/cv';
import { text } from '@/data/text';
import { caseStudyMarkdownPath } from '@/lib/case-study/paths';
import { cvIn } from '@/lib/cv/localized';
import { EXPERIENCE_PATH } from '@/lib/cv/paths';
import { formatDateRange, formatPartialDate } from '@/lib/dates';
import { localePath, type Lang } from '@/lib/i18n/languages';
import { bulletList } from '@/lib/markdown';
import { CV_PDF_PATH, absoluteUrl } from '@/lib/site';

function projectBlock(project: Project, heading: string, lang: Lang): string[] {
  const name = project.url ? `[${project.name}](${project.url})` : project.name;
  const status = project.status ? ` (${project.status})` : '';

  return [
    `${heading} ${name}${status}`,
    '',
    formatDateRange(project.start, project.end, lang),
    '',
    ...bulletList(project.bullets),
    ...(project.environment ? ['', `Stack: ${project.environment.join(', ')}`] : []),
    ...(project.caseStudySlug
      ? ['', `${text[lang].post.caseStudy}: ${absoluteUrl(caseStudyMarkdownPath(project.caseStudySlug, lang))}`]
      : []),
    '',
  ];
}

/** The full CV as Markdown, served at `/experience.md` and `/es/experience.md` for LLMs and agents. */
export function experienceMarkdown(lang: Lang = 'en'): string {
  const { profile, summary, skills, roles, selectedProjects, certifications, education, spokenLanguages } = cvIn(lang);
  const t = text[lang].experiencePage;
  /** The PDF is only in English; a Spanish copy says so. */
  const pdf = lang === 'en' ? 'PDF' : `PDF (${text[lang].inEnglish})`;
  const lines = [
    `# ${profile.name}: ${text[lang].nav.experience}`,
    '',
    `${profile.headline} · ${profile.location} · ${profile.workMode}`,
    '',
    `${t.email}: ${profile.email} · LinkedIn: ${profile.linkedin.url} · GitHub: ${profile.github.url}`,
    '',
    `${text[lang].post.htmlVersion}: ${absoluteUrl(localePath(EXPERIENCE_PATH, lang))} · ${pdf}: ${absoluteUrl(CV_PDF_PATH)}`,
    '',
    `## ${t.summary}`,
    '',
    ...summary.flatMap((paragraph) => [paragraph, '']),
    `## ${t.skills}`,
    '',
    ...skills.map((group) => `- **${group.label}:** ${group.items.join(', ')}`),
    '',
    `## ${text[lang].nav.experience}`,
    '',
    ...roles.flatMap((role) => [
      `### ${role.title} · ${role.company}`,
      '',
      `${formatDateRange(role.start, role.end, lang)} · ${role.location}`,
      '',
      ...role.projects.flatMap((project) => projectBlock(project, '####', lang)),
      ...(role.bullets.length > 0 ? [...bulletList(role.bullets), ''] : []),
      ...(role.environment ? [`Stack: ${role.environment.join(', ')}`, ''] : []),
      ...(role.caseStudySlug
        ? [`${text[lang].post.caseStudy}: ${absoluteUrl(caseStudyMarkdownPath(role.caseStudySlug, lang))}`, '']
        : []),
    ]),
    `## ${t.projects}`,
    '',
    ...selectedProjects.flatMap((project) => projectBlock(project, '###', lang)),
    `## ${t.certifications}`,
    '',
    ...bulletList(
      certifications.map((c) => `${c.name} · ${c.issuer}${c.date ? ` · ${formatPartialDate(c.date, lang)}` : ''}`),
    ),
    '',
    `## ${t.education}`,
    '',
    `${education.degree} · ${education.institution} · ${education.location} · ${education.start}–${education.end}`,
    '',
    `## ${t.languages}`,
    '',
    spokenLanguages.join(', '),
    '',
  ];

  return lines.join('\n');
}

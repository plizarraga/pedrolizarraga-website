import { profile } from '@/data/cv';
import { text } from '@/data/text';
import type { CaseStudy } from '@/lib/case-study/collection';
import { caseStudyPath } from '@/lib/case-study/paths';
import { formatDateRange } from '@/lib/dates';
import { experienceMarkdownPath } from '@/lib/cv/paths';
import type { Lang } from '@/lib/i18n/languages';
import { absoluteUrl } from '@/lib/site';

/** A case study as Markdown, served at `/work/<slug>.md` for LLMs and agents: a header from the frontmatter, then the file's body. */
export function caseStudyMarkdown(study: CaseStudy, lang: Lang = 'en'): string {
  const t = text[lang].caseStudyPage;
  const { by, htmlVersion } = text[lang].post;
  const { data } = study;
  const status = data.status ? ` (${data.status})` : '';
  const lines = [
    `# ${data.title}: ${t.kind}`,
    '',
    `${data.role}, ${data.organization} · ${formatDateRange(data.start, data.end, lang)}${status}${data.note ? ` · ${data.note}` : ''}`,
    '',
    `${by} ${profile.name} · ${htmlVersion}: ${absoluteUrl(caseStudyPath(study.id, lang))} · ${t.allExperience}: ${absoluteUrl(experienceMarkdownPath(lang))}`,
    '',
    data.summary,
    '',
    ...(data.repository ? [`${t.sourceCode}: ${data.repository.url}`, ''] : []),
    ...(data.productSite ? [`${t.productSite}: ${data.productSite.url}`, ''] : []),
    (study.body ?? '').trim(),
    '',
    '## Stack',
    '',
    data.stack.join(', '),
    '',
  ];

  return lines.join('\n');
}

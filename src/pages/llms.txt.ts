import type { APIRoute } from 'astro';
import { profile } from '@/data/cv';
import { text } from '@/data/text';
import { getCaseStudies } from '@/lib/case-study/collection';
import { caseStudyMarkdownPath } from '@/lib/case-study/paths';
import { getPosts } from '@/lib/post/collection';
import { postMarkdownPath } from '@/lib/post/paths';
import { experienceMarkdownPath } from '@/lib/cv/paths';
import { localePath } from '@/lib/i18n/languages';
import { CV_PDF_PATH, absoluteUrl } from '@/lib/site';

/** The `/llms.txt` index, following the llmstxt.org proposal. */
async function llmsTxt(): Promise<string> {
  const caseStudies = await getCaseStudies();
  const posts = await getPosts();
  const spanish = { caseStudies: await getCaseStudies('es'), posts: await getPosts('es') };
  return [
    `# ${profile.name}`,
    '',
    `> ${profile.thirdPersonBio}`,
    '',
    `Contact: ${profile.email}`,
    '',
    '## Pages',
    '',
    `- [Experience](${absoluteUrl(experienceMarkdownPath())}): full CV in Markdown, with skills, roles, projects, certifications, and education`,
    `- [CV (PDF)](${absoluteUrl(CV_PDF_PATH)}): the same CV as a two-page PDF`,
    '',
    '## Case studies',
    '',
    ...caseStudies.map(
      (study) => `- [${study.data.title}](${absoluteUrl(caseStudyMarkdownPath(study.id))}): ${study.data.summary}`,
    ),
    '',
    '## Blog',
    '',
    ...posts.map((post) => `- [${post.data.title}](${absoluteUrl(postMarkdownPath(post.id))}): ${post.data.summary}`),
    '',
    '## Spanish version',
    '',
    `The site is also in Spanish, starting at ${absoluteUrl(localePath('/', 'es'))}. Its pages in Markdown:`,
    '',
    `- [${text.es.nav.experience}](${absoluteUrl(experienceMarkdownPath('es'))}): ${text.es.experiencePage.description}`,
    ...spanish.caseStudies.map(
      (study) => `- [${study.data.title}](${absoluteUrl(caseStudyMarkdownPath(study.id, 'es'))}): ${study.data.summary}`,
    ),
    ...spanish.posts.map((post) => `- [${post.data.title}](${absoluteUrl(postMarkdownPath(post.id, 'es'))}): ${post.data.summary}`),
    '',
    '## Profiles',
    '',
    `- [LinkedIn](${profile.linkedin.url})`,
    `- [GitHub](${profile.github.url})`,
    '',
  ].join('\n');
}

export const GET: APIRoute = async () => new Response(await llmsTxt());

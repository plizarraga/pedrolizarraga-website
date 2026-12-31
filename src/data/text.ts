/**
 * The words of the site's interface in each language: labels, buttons and headings. The CV lives in `cv.ts` and
 * `cv.es.ts`, and the posts and case studies in `src/content/`.
 */
import { profile } from '@/data/cv';
import type { Lang } from '@/lib/i18n/languages';

const en = {
  /** Said next to a link whose page is only in English. Never shown on an English page. */
  inEnglish: 'in English',
  skipToContent: 'Skip to content',
  mainNav: 'Main',
  home: 'Home',
  contact: 'Contact',
  nav: { experience: 'Experience', blog: 'Blog' },
  emailMe: 'Email me',
  cvPdf: 'CV (PDF)',
  ogImageAlt: `Photo of ${profile.name} beside the name and Headline: ${profile.headline}`,
  footer: {
    title: 'Get in touch',
    nav: 'Footer',
    site: 'Site',
    profiles: 'Profiles',
    lastUpdated: 'Last updated',
    noCookies: 'No cookies',
  },
  homePage: {
    description:
      'Senior Full-Stack Software Engineer with 15+ years across healthcare (Epic FHIR), B2B commerce, electronic invoicing, and AI agents. TypeScript, Node.js.',
    photoAlt: `Photo of ${profile.name}`,
    links: 'Pages and profiles',
    about: 'About',
    stack: 'Stack',
    certified: 'Certified',
    selectedWork: 'Selected work',
    recentExperience: 'Recent experience',
    fullExperience: 'Full experience, skills, and projects',
  },
  present: 'Present',
  readCaseStudy: (title: string) => `Read the ${title} case study`,
  post: {
    updated: 'Updated',
    caseStudy: 'Case study',
    contents: 'Contents',
    allPosts: 'All posts',
    by: 'By',
    htmlVersion: 'HTML version',
    diagram: 'Diagram',
  },
  experiencePage: {
    title: `Experience · ${profile.name}, Senior Software Engineer`,
    description: `Full CV of ${profile.name}, Senior Software Engineer: roles at Publicis Sapient, Fender, and docDigitales, plus skills, projects, certifications, and education.`,
    summary: 'Summary',
    skills: 'Skills',
    roles: 'Professional experience',
    projects: 'Selected projects',
    certifications: 'Certifications',
    education: 'Education',
    languages: 'Languages',
    email: 'Email',
  },
  caseStudyPage: {
    /** After the title in the page title, the Markdown copy and the JSON-LD. */
    kind: 'case study',
    posts: 'Posts about this project',
    sourceCode: 'Source code',
    productSite: 'Product site',
    allExperience: 'All experience',
  },
  blogPage: {
    description: `Technical writing by ${profile.name}, Senior Software Engineer: how I design, test, and ship software, starting with a WhatsApp AI agent.`,
    lede: `I'm ${profile.name}, a Senior Software Engineer. Here I write about the decisions behind what I build: what I chose, what it cost, and what I got wrong.`,
  },
  linksPage: {
    title: `Links · ${profile.name}`,
    description: `${profile.name}, ${profile.jobTitle}: website, LinkedIn, GitHub, blog, email, and social profiles.`,
    /** Names the owner and what he does (README "Content rules"). */
    intro: `I'm ${profile.name}, a ${profile.jobTitle}. Start with my work, or email me.`,
    latestPost: 'Latest post',
    website: 'Website',
    websiteDetail: 'Experience and case studies',
    blogDetail: 'The decisions behind my projects',
    social: 'Social',
  },
};

const es: typeof en = {
  inEnglish: 'en inglés',
  skipToContent: 'Saltar al contenido',
  mainNav: 'Principal',
  home: 'Inicio',
  contact: 'Contacto',
  nav: { experience: 'Experiencia', blog: 'Blog' },
  emailMe: 'Escríbeme',
  cvPdf: 'CV en inglés',
  ogImageAlt: `Foto de ${profile.name} junto a su nombre y su titular: ${profile.headline}`,
  footer: {
    title: 'Contacto',
    nav: 'Pie de página',
    site: 'Sitio',
    profiles: 'Perfiles',
    lastUpdated: 'Actualizado el',
    noCookies: 'Sin cookies',
  },
  homePage: {
    description:
      'Ingeniero de software senior full-stack con más de 15 años en salud (Epic FHIR), comercio B2B, facturación electrónica y agentes de IA. TypeScript y Node.js.',
    photoAlt: `Foto de ${profile.name}`,
    links: 'Páginas y perfiles',
    about: 'Sobre mí',
    stack: 'Stack',
    certified: 'Certificación',
    selectedWork: 'Proyectos destacados',
    recentExperience: 'Experiencia reciente',
    fullExperience: 'Experiencia completa, habilidades y proyectos',
  },
  present: 'actualidad',
  readCaseStudy: (title) => `Lee el caso de estudio: ${title}`,
  post: {
    updated: 'Actualizado el',
    caseStudy: 'Caso de estudio',
    contents: 'Contenido',
    allPosts: 'Todos los artículos',
    by: 'Por',
    htmlVersion: 'Versión HTML',
    diagram: 'Diagrama',
  },
  experiencePage: {
    title: `Experiencia · ${profile.name}, ingeniero de software`,
    description: `CV completo de ${profile.name}, ingeniero de software senior: Publicis Sapient, Fender y docDigitales, más habilidades, proyectos, certificaciones y estudios.`,
    summary: 'Resumen',
    skills: 'Habilidades',
    roles: 'Experiencia profesional',
    projects: 'Proyectos seleccionados',
    certifications: 'Certificaciones',
    education: 'Estudios',
    languages: 'Idiomas',
    email: 'Correo',
  },
  caseStudyPage: {
    kind: 'caso de estudio',
    posts: 'Artículos sobre este proyecto',
    sourceCode: 'Código fuente',
    productSite: 'Sitio del producto',
    allExperience: 'Experiencia completa',
  },
  blogPage: {
    description: `Artículos técnicos de ${profile.name}, ingeniero de software senior: cómo diseño, pruebo y publico software, empezando por un agente de IA para WhatsApp.`,
    lede: `Soy ${profile.name}, ingeniero de software senior. Aquí escribo sobre las decisiones detrás de lo que construyo: qué elegí, qué costó y en qué me equivoqué.`,
  },
  linksPage: {
    title: `Enlaces · ${profile.name}`,
    description: `${profile.name}, ingeniero de software senior: sitio web, LinkedIn, GitHub, blog, correo y redes sociales.`,
    intro: `Soy ${profile.name}, ingeniero de software senior. Empieza por mi trabajo o escríbeme.`,
    latestPost: 'Artículo más reciente',
    website: 'Sitio web',
    websiteDetail: 'Experiencia y casos de estudio',
    blogDetail: 'Las decisiones detrás de mis proyectos',
    social: 'Redes sociales',
  },
};

export const text: Record<Lang, typeof en> = { en, es };

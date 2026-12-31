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
};

export const text: Record<Lang, typeof en> = { en, es };

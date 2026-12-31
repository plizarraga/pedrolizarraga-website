/**
 * The Spanish words of the CV in `cv.ts`. Only what reads differently in Spanish is here; names, dates, links,
 * technologies and the Headline come from `cv.ts`, so each fact is written once. Same rule as there: add nothing the
 * CV Master does not state, and when it changes, update both files.
 */
import type { Role } from '@/data/cv';

export const profile = {
  location: 'Mexicali, Baja California, México',
  workMode: 'Trabajo remoto',
  shortBio:
    'Ingeniero de software full-stack senior con más de 15 años construyendo aplicaciones web con TypeScript, Node.js, React, Angular y GraphQL.',
};

export const summary: string[] = [
  'Soy Pedro Lizárraga, ingeniero de software senior con más de 15 años de experiencia. Ayudo a empresas a resolver problemas de su operación con tecnología, y lo he hecho en salud, comercio electrónico, finanzas, transporte y gobierno. Construyo aplicaciones web con TypeScript, Node.js, React, Angular y GraphQL, y tengo la certificación Apollo Graph Developer – Associate.',
];

/** By `company` in `cv.ts`. Job titles stay in English, as in the CV and on LinkedIn. */
export const roles: Record<string, Partial<Role>> = {
  Independent: { company: 'Independiente' },
};

/** By topic in `knowsAbout`; a technology name has no entry. */
export const topics: Record<string, string> = {
  'B2B commerce': 'Comercio B2B',
  'Electronic invoicing': 'Facturación electrónica',
  'AI agents': 'Agentes de IA',
};

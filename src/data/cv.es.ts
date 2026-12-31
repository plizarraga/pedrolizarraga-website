/**
 * The Spanish words of the CV in `cv.ts`. Only what reads differently in Spanish is here; names, dates, links,
 * technologies and the Headline come from `cv.ts`, so each fact is written once. Same rule as there: add nothing the
 * CV Master does not state, and when it changes, update both files. `cvIn('es')` puts the two together, and fails the
 * build when a translation is missing here or has no match in `cv.ts`.
 */

export interface ProjectWords {
  /** Only when it reads differently in Spanish. */
  name?: string;
  status?: string;
  /** One per bullet in `cv.ts`, in the same order. */
  bullets: string[];
}

export interface RoleWords {
  /** Only when it reads differently in Spanish. */
  company?: string;
  location: string;
  /** One per bullet in `cv.ts`, in the same order. */
  bullets: string[];
  /** By `name` in `cv.ts`. */
  projects: Record<string, ProjectWords>;
}

export const profile = {
  location: 'Mexicali, Baja California, México',
  workMode: 'Trabajo remoto',
  shortBio:
    'Ingeniero de software full-stack senior con más de 15 años construyendo aplicaciones web con TypeScript, Node.js, React, Angular y GraphQL.',
};

export const summary: string[] = [
  'Soy Pedro Lizárraga, ingeniero de software senior con más de 15 años de experiencia. Ayudo a empresas a resolver problemas de su operación con tecnología, y lo he hecho en salud, comercio electrónico, finanzas, transporte y gobierno. Construyo aplicaciones web con TypeScript, Node.js, React, Angular y GraphQL, y tengo la certificación Apollo Graph Developer – Associate.',
  'También construyo agentes de IA con el Vercel AI SDK como freelancer, hago code reviews y soy mentor de otros ingenieros en equipos Agile multidisciplinarios.',
];

/** By `label` in `cv.ts`. */
export const skillLabels: Record<string, string> = {
  'Languages & Frameworks': 'Lenguajes y frameworks',
  'APIs & Architecture': 'APIs y arquitectura',
  Databases: 'Bases de datos',
  Cloud: 'Nube',
  'AI Engineering': 'Ingeniería de IA',
  'AI-Assisted Development': 'Desarrollo asistido por IA',
  'Testing & Delivery': 'Pruebas y entrega',
  Healthcare: 'Salud',
};

/** By `company` in `cv.ts`. Job titles stay in English, as in the CV and on LinkedIn. */
export const roles: Record<string, RoleWords> = {
  Independent: {
    company: 'Independiente',
    location: 'Remoto, Mexicali, Baja California, México',
    bullets: [],
    projects: {
      'AI Appointment Agent for a Dental Clinic': {
        name: 'Agente de IA para agendar citas en una clínica dental',
        status: 'en producción',
        bullets: [
          'Construí un agente de IA que responde preguntas de los pacientes y agenda, mueve y cancela citas de una clínica dental por WhatsApp, con un panel donde el personal de la clínica toma las conversaciones que el agente no puede resolver; está en producción desde diciembre de 2026.',
          'Implementé tool calling (el modelo pide acciones y el código las ejecuta) y salidas estructuradas con el Vercel AI SDK, con proveedores de modelos configurables (OpenAI, Anthropic, Google, OpenRouter) y un catálogo cerrado de herramientas; el código hace cumplir la identidad, las políticas y los filtros de salida (precios inventados, fechas equivocadas), y lo validan evals automáticos.',
          'Construí el webhook de la WhatsApp Cloud API con verificación de firma y descarte de mensajes duplicados, un Durable Object por conversación para mantener los mensajes en orden, y la sincronización en los dos sentidos con Google Calendar por medio de una cuenta de servicio, donde una sincronización que falla deja la cita pendiente para reintentarla; una tarea programada manda los avisos de las citas.',
          'Construí el backend con Cloudflare Workers, Durable Objects, D1, Drizzle y Hono, y el panel del personal con React, con pruebas en Vitest y un pipeline de CI en GitHub Actions.',
          'Diseñé la solución como una plantilla reutilizable, con un despliegue por cliente, para adaptarla a otros giros de negocio.',
        ],
      },
    },
  },
  'Publicis Sapient': {
    location: 'Remoto, Mexicali, Baja California, México',
    bullets: [],
    projects: {
      'Healthcare Platform': {
        name: 'Plataforma de salud',
        bullets: [
          'Construí servicios de GraphQL y Node.js en TypeScript para una app de salud web y móvil para pacientes (búsqueda de médicos, citas, resultados de laboratorio, notificaciones, dependientes), y fui responsable del subgrafo de búsqueda y detalle de médicos, de las notificaciones del sistema y de la caché en un grafo de Apollo Federation.',
          'Integré las APIs de Epic FHIR (Practitioner, Patient, Appointment, DiagnosticReport, Observation, además de estudios de laboratorio y medicamentos): convertí sus respuestas en modelos de dominio normalizados y uní los datos de Epic con otros subgrafos.',
          'Diseñé modelos de PostgreSQL para las notificaciones, las preferencias y una caché de los datos de médicos de Epic que evita llamadas innecesarias a Epic, además de los esquemas de GraphQL y los patrones de los resolvers.',
          'Reforcé la calidad de las entregas con pruebas en Jest y Vitest y trabajando de cerca con los equipos de frontend, móvil, QA, producto e ingeniería.',
          'Hice code reviews y fui mentor de los ingenieros que se incorporaban a los proyectos, desde sus primeros días.',
          'Ayudé al equipo móvil de React Native a migrar de GitHub Actions a Bitrise los pipelines de build y despliegue de Android y iOS.',
        ],
      },
      'Document Search API': {
        name: 'API de búsqueda de documentos',
        bullets: [
          'Construí una API REST con NestJS para buscar en documentos privados de la empresa, con la búsqueda semántica de Azure AI Search y Azure Blob Storage.',
        ],
      },
      'AngularJS Migration': {
        name: 'Migración de AngularJS',
        bullets: ['Migré una aplicación de AngularJS (Angular 1) a Angular 2+.'],
      },
      'HR Reporting Tool': {
        name: 'Herramienta de reportes de recursos humanos',
        bullets: ['Construí una herramienta de reportes de recursos humanos con React y Vite.'],
      },
    },
  },
  'Fender Musical Instruments Corporation': {
    location: 'Remoto, Ensenada, Baja California, México',
    bullets: [
      'Construí partes clave de la plataforma de comercio B2B de Fender para sus distribuidores: búsqueda de productos, catálogo, carrito, pedidos y seguimiento de pedidos.',
      'Diseñé estructuras escalables para la aplicación en Angular y mejoré la navegación y el comportamiento responsivo en los recorridos principales.',
      'Conecté el frontend por medio de servicios serverless de Node.js en AWS Lambda.',
      'Trabajé con producto, backend y QA en equipos Agile para planear, implementar, probar y publicar funciones para los clientes.',
      'Hice code reviews y fui mentor de los ingenieros del equipo, también de los que recién llegaban.',
    ],
    projects: {},
  },
  docDigitales: {
    location: 'Mexicali, Baja California, México',
    bullets: [
      'Migré una plataforma de facturación electrónica hecha en WebDev a un SaaS en Ruby on Rails, módulo por módulo (facturación, control de costos, nómina, clientes y proveedores), con redirecciones en paralelo hasta que se apagó la aplicación anterior.',
      'Desarrollé funciones full-stack con Ruby on Rails, JavaScript, Bootstrap y MySQL, cuidando a la vez la facilidad de uso y que los procesos del negocio fueran confiables.',
    ],
    projects: {},
  },
  'Secretaría de Seguridad Pública': {
    location: 'Mexicali, Baja California, México',
    bullets: [
      'Lideré el desarrollo de SAFyS, una aplicación web para administrar y dar seguimiento a los fondos y subsidios de seguridad pública.',
      'Automaticé la contabilidad y los reportes mensuales con C#, ASP.NET/.NET, JavaScript, SQL Server y Oracle.',
    ],
    projects: {},
  },
  'Grupo GM Transport': {
    location: 'Mexicali, Baja California, México',
    bullets: ['Desarrollé sistemas administrativos en C# y ASP.NET para las operaciones de transporte y los procesos internos.'],
    projects: {},
  },
  'Seres Soluciones en Software': {
    location: 'Mexicali, Baja California, México',
    bullets: ['Desarrollé aplicaciones de negocio cliente-servidor con WinDev, WebDev, MySQL y HyperFile Classic.'],
    projects: {},
  },
};

/** By `name` in `cv.ts`. */
export const selectedProjects: Record<string, ProjectWords> = {
  'starter-template-nestjs': {
    bullets: [
      'Creé un starter de NestJS 12 listo para producción, con Better Auth, sesiones guardadas en PostgreSQL, control de acceso por roles (RBAC), administración de usuarios, Prisma, Pino y Vitest con Testcontainers, para empezar proyectos de backend con las mismas buenas prácticas.',
    ],
  },
  'finance-tracker': {
    bullets: [
      'Construí una app de finanzas personales pensada primero para el teléfono, con Next.js (App Router), Prisma, PostgreSQL, Better Auth y pruebas automáticas con Vitest y Playwright.',
    ],
  },
  'RAG Chat over PDFs': {
    name: 'Chat con RAG sobre archivos PDF',
    status: 'MVP personal',
    bullets: [
      'Construí un MVP que responde preguntas sobre los PDF que subes, con NestJS, PostgreSQL, los embeddings y chat completions de OpenAI, y ChromaDB.',
    ],
  },
};

export const education = {
  degree: 'Ingeniería en Sistemas Computacionales',
  location: 'Mexicali, México',
};

/** By language in `spokenLanguages`. */
export const spokenLanguages: Record<string, string> = {
  Spanish: 'Español',
  'English (B2+)': 'Inglés (B2+)',
};

/** A skill, a topic in `knowsAbout` or an entry of a case study's stack, by its English words. A technology name has no entry. */
export const terms: Record<string, string> = {
  'system design': 'diseño de sistemas',
  'software architecture': 'arquitectura de software',
  'design patterns': 'patrones de diseño',
  'LLM applications': 'aplicaciones con LLM',
  'workflow automation': 'automatización de procesos',
  'healthcare data transformation, mapping, and normalization': 'transformación, mapeo y normalización de datos de salud',
  'B2B commerce': 'Comercio B2B',
  'Electronic invoicing': 'Facturación electrónica',
  'AI agents': 'Agentes de IA',
  'OpenAI, Anthropic, Google, and OpenRouter models, by configuration': 'modelos de OpenAI, Anthropic, Google y OpenRouter, según la configuración',
};

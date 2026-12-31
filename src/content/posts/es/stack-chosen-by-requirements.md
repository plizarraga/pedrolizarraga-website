---
title: Cuatro requisitos eligieron mi stack, no la moda
summary: Por qué mi agente de WhatsApp corre en Cloudflare Workers, Durable Objects y D1, no en Next.js, Supabase y un VPS, y qué me costó esa decisión.
tags:
  - Agentes de IA
  - Cloudflare Workers
  - Durable Objects
  - Cloudflare D1
  - Arquitectura de software
---

Hice un agente de WhatsApp que responde preguntas y agenda citas para una clínica dental, y está en producción desde el 4 de diciembre de 2026. Varias personas me han preguntado por qué corre en Cloudflare y no con el stack que usa la mayoría de los bots de WhatsApp: Next.js, Supabase, un VPS, un proveedor intermediario para WhatsApp y Chatwoot como bandeja de entrada. La respuesta corta es que escribí lo que el agente tiene que garantizar, y cada pieza tuvo que ganarse su lugar frente a esa lista. Aquí te cuento los cuatro requisitos, la pieza que eligió cada uno, lo que costó y cuándo elegiría el otro stack.

El repositorio es privado porque tiene los datos de la clínica, así que los hechos salen de sus registros de decisiones, de las corridas de los evals (las pruebas automáticas del agente) y de mis notas de la semana anterior a que existiera. El gasto mensual sale del panel de OpenRouter.

## Lo que probé primero

Antes de escribir la primera línea de este repositorio, probé lo que otros ya habían hecho:

- **Un bot ya hecho.** Configuré uno para la clínica, con Google Calendar conectado por medio de Composio. Descarté Cal.com porque pide el correo del paciente, y la clínica solo registra un nombre. En las primeras pruebas, el modelo creaba el evento en el calendario en el mismo turno en que mandaba el resumen de la cita, antes de que el paciente dijera que sí. Terminé escribiendo mis propias herramientas para agendar, con una verificación de que el paciente confirmó, encima del producto de alguien más.
- **Un CRM de código abierto.** Leí el código de vocero-crm, un CRM para WhatsApp hecho con Next.js y Postgres.
- **Mi primer agente propio**, en Telegram, hecho con Cloudflare Workers y D1, y con su propio adaptador de calendario. Tres días después empecé la versión de WhatsApp, que es este repositorio.

Dos días después de eso, antes de reescribir el agente como un producto para cualquier negocio pequeño, audité tres proyectos de código abierto con licencia MIT: vocero-crm con el agente que lo acompaña, nea-agent, escrito en FastAPI, y wacrm, un CRM hecho sobre Supabase. Resolvían partes del problema. También traían mucho que yo no iba a usar, como embudos de ventas, envíos masivos y flujos visuales, y su IA podía responder o llamar herramientas con total libertad, así que los precios y la disponibilidad dependían del prompt. Tomé patrones de ellos en lugar de hacer un fork de alguno.

Cada opción resolvía algo bien, y cada opción me hacía depender de alguien más: un proveedor, un intermediario de pago o el diseño de otro proyecto.

## Los cuatro requisitos

El agente tiene que garantizar cuatro cosas:

1. **Una conversación a la vez**, en orden y sin duplicados. WhatsApp puede entregar el mismo mensaje más de una vez.
2. **Reservas que nunca se pisan**, aunque dos pacientes pidan el mismo horario.
3. **Un costo casi nulo** para un negocio pequeño.
4. **Ningún intermediario** entre mi código y las plataformas oficiales.

## La pieza que eligió cada requisito

| Pieza | Lo habitual | Lo que elegí | Por qué |
| --- | --- | --- | --- |
| Servidor | Un VPS | Cloudflare Workers y Hono | Sin servidor que mantener |
| Mensajes | Colas y bloqueos | Durable Objects | Un turno a la vez, en orden y sin duplicados |
| Datos | Supabase | D1 y Drizzle | La misma plataforma que el Worker, una base de datos por cliente |
| WhatsApp | Un proveedor intermediario | WhatsApp Cloud API | Directo con Meta |
| Bandeja | Chatwoot | Un panel propio | Solo lo que la clínica necesita |
| Frontend del panel | Next.js | React, Vite y shadcn/ui | Un panel administrativo no necesita SEO |
| Reservas | Cal.com o Calendly | Un motor propio en D1 | Las citas no viven en el sistema de otro |
| Calendario | Composio | API de Google Calendar | Sin intermediario de pago para pocas llamadas |
| Modelos | Un proveedor, directo | OpenRouter, con los modelos en la configuración | Un modelo por tarea, y se cambia sin tocar el código |

Así viaja un mensaje por esas piezas:

![El mensaje de WhatsApp de un paciente pasa por la WhatsApp Cloud API de Meta y entra a Cloudflare. Ahí lo reciben Workers y Hono, un Durable Object corre un turno a la vez en cada conversación, el agente hecho con el Vercel AI SDK llama a sus modelos por medio de OpenRouter, y D1 guarda las citas y las sincroniza con Google Calendar. El personal de la clínica trabaja desde un panel que sirve el mismo Worker. Solo Meta, OpenRouter y Google Calendar quedan fuera de Cloudflare.](@/assets/post/stack-chosen-by-requirements/message-flow.es.svg)

Algunas necesitan más que una fila de la tabla.

**Durable Objects.** Cada conversación tiene su propio Durable Object: un actor de un solo hilo, con su propio almacenamiento. Agrupa los mensajes que llegan seguidos, descarta los que traen un id de WhatsApp que ya vio y corre un turno a la vez. En un VPS, la misma garantía pide Redis, una cola y bloqueos que yo tendría que escribir y operar.

**D1.** Cada reserva se vuelve a revisar al confirmar y se escribe de forma atómica (se guarda completa o no se guarda), respetando la capacidad de cada recurso. Postgres lo haría igual de bien, así que no elegí D1 por las escrituras atómicas. Lo elegí porque vive junto al Worker, y cada cliente tiene su propia base de datos, además de su propio Worker y su número de WhatsApp. Google Calendar se sincroniza por su API con las credenciales de la clínica: los eventos externos entran como horario ocupado, y las citas salen después de que D1 las guardó.

**OpenRouter.** Uso un modelo por tarea: `google/gemini-3.1-flash-lite` clasifica la conducta y detecta si piden hablar con una persona, y `openai/gpt-4.1-mini` lleva la conversación. Con un solo proveedor quedaba amarrado a sus modelos. OpenRouter es el único intermediario que acepté, y por eso lo dejé reemplazable: el código lee de la configuración qué proveedor y qué modelos usar, así que pasar directo a Anthropic, OpenAI o Google es cambiar una variable y su API key, no el código.

```ts
/** Modelos por defecto de cada proveedor, si la configuración no los define. */
const DEFAULTS = {
  // anthropic, openai y google tienen los suyos
  openrouter: {
    fast: "google/gemini-3.1-flash-lite",
    main: "openai/gpt-4.1-mini",
  },
};

/** Crea los modelos del turno según la configuración del despliegue. */
function createModels(env: Env): ModelSet {
  const provider = env.MODEL_PROVIDER as ModelProvider;
  // Una rama por proveedor; cada una devuelve modelId => LanguageModel.
  const model = buildFactory(provider, env);
  return {
    fast: model(env.MODEL_FAST || DEFAULTS[provider].fast),
    main: model(env.MODEL_MAIN || DEFAULTS[provider].main),
  };
}
```

**El panel.** El personal de la clínica necesita una bandeja para tomar conversaciones, un calendario, usuarios con roles y los ajustes del agente. Chatwoot trae mucho más que eso. El panel está hecho con React, Vite y shadcn/ui, lo sirve como archivos estáticos el mismo Worker, y usa Better Auth para las sesiones y los roles. Next.js agregaría renderizado en el servidor, algo que un panel detrás de un login no necesita.

## Lo que costó

- **D1 es SQLite, no Postgres.** No tiene pgvector, y los reportes pesados sobre todo el historial le costarían trabajo. Hoy ninguna de las dos cosas importa para una sola clínica.
- **Quedo atado a Cloudflare.** Durable Objects, D1 y las alarmas no tienen un reemplazo directo en otro lado. El acceso a los datos está detrás de una interfaz, así que agregar Postgres después no obligaría a reescribir todo, pero salir de Cloudflare sí.
- **Reinventé la rueda.** Cada pieza es trabajo mío, y la bandeja tardará en igualar a un producto maduro: todavía no tiene notas internas ni respuestas rápidas.

Ese fue el costo que decidí pagar. A cambio, soy dueño de cada decisión y de cada línea de código.

## ¿Funciona?

Tomé estos números en noviembre, antes de salir a producción, así que vienen de los evals y del desarrollo, no de pacientes reales:

| Medición | Valor |
| --- | --- |
| Corridas de los evals de citas con el estado final correcto | 318 de 320 |
| Llamadas al modelo por conversación de eval | 3.5 |
| Costo por conversación de eval (US$) | cerca de 0.002 |
| Tokens de entrada servidos desde la caché (%) | 87 |
| Gasto en OpenRouter en un mes (US$) | 65.95 |
| Solicitudes a OpenRouter en un mes | 119,000 |

Los evals son 320 corridas sobre 38 escenarios de citas con guion, con `openai/gpt-4.1-mini`, contra un agente de referencia que se salta el clasificador y mantiene el calendario en memoria. La medición de referencia anterior logró 316 de 320, así que leo el 318 como estable, no como una mejora. El costo por conversación usa los precios de lista de GPT-4.1 mini. El gasto mensual mezcla desarrollo, evals y staging (el entorno de pruebas) en una sola API key, así que no es el costo de un cliente.

## Cuándo elegiría el stack clásico

No tengo un stack fijo. Las otras herramientas son buenas, y cada una resuelve algo muy bien:

- Un sitio que necesita SEO: Next.js.
- Una idea que quieres validar en dos semanas: Supabase y Chatwoot pueden ser lo correcto.
- Un CRM para varios clientes con muchos datos relacionales, búsqueda vectorial o procesamiento pesado: Postgres en un servidor.
- Si quieres arrancar rápido o no eres muy técnico, son muy recomendables: no tienes que reinventar la rueda.

Lo que sí repetiría es el método: escribe qué tiene que garantizar tu sistema y quédate con lo que lo cumple con menos piezas y menos dependencias.

---
title: Ingeniería de software con agentes, no vibe coding
summary: 'Cómo trabajo yo solo en un agente de WhatsApp, con agentes de código: una entrevista antes del spec, TDD, dos jueces de revisión y evals con estadística.'
tags:
  - Agentes de IA
  - Claude Code
  - TDD
  - Code review
  - Evals de LLM
---

Construí un agente de WhatsApp que responde preguntas y agenda citas para una clínica dental, en producción desde el 4 de diciembre de 2026. Trabajo en él yo solo, con Claude Code y OpenCode, y con un método en el que nada depende de que el modelo se acuerde. Este artículo trata de ese método, desde la idea hasta el pull request.

En cinco semanas, del primer commit el 24 de octubre al 28 de noviembre: 646 commits, 384 pull requests fusionados, 266 issues cerrados y 9 releases. Todo pasó por el mismo flujo de trabajo.

El repositorio es privado porque tiene los datos de la clínica, así que los conteos salen de su historial de git y de GitHub, y los ejemplos están descritos, sin enlace.

## Esto no es vibe coding

Vibe coding es pedirle algo al modelo, aceptar lo que salga y seguir adelante mientras parezca funcionar. Está bien para un prototipo de fin de semana. No está bien para un sistema que agenda citas de pacientes reales y por el que un cliente pagó.

Lo que hago es ingeniería de software con agentes de código. Las prácticas son las de siempre: diseño, especificación, pruebas, revisión, control de versiones y releases. Los agentes trabajan dentro de ellas. Escriben casi todo el código, pero yo decido qué se construye, cómo se valida y cuándo está terminado.

| | Vibe coding | Ingeniería con agentes |
| --- | --- | --- |
| Antes de programar | Un prompt | Un grill (una entrevista a fondo), un spec y tickets con sus bloqueos |
| Decisiones | El modelo las toma sobre la marcha | Escritas en ADRs y en el glosario antes que el código |
| Cómo sé que funciona | «Lo probé y funcionó» | Pruebas, evals con estadística y el CI en verde |
| Reglas | En el prompt o en mi cabeza | En pruebas de arquitectura y hooks que fallan |
| Contexto | El chat, que se pierde | `AGENTS.md`, issues, ADRs y una memoria persistente |
| Varios agentes | Se pisan entre ellos | Un worktree (una copia de trabajo aparte) por ticket y una rama de integración |
| Un cambio | Directo a producción | Rama, pull request revisado, CI, staging y un release |
| Cuando algo falla | Otro prompt hasta que pase | Una prueba que lo reproduce; al tercer arreglo, un spec y un grill |

Mi trabajo pasó de escribir código a diseñar el sistema en el que los agentes lo escriben: definir el problema, escribir las reglas y revisar la evidencia. Los agentes ponen la velocidad. La ingeniería pone la confiabilidad.

## El método: primero el grill, después el código

Ningún cambio que no sea trivial empieza con código. Empieza con una entrevista y termina en issues de GitHub que cualquier agente puede tomar.

- **Grill** (`/grill-me` o `/grill-with-docs`). Claude me entrevista por rondas sobre un árbol de decisiones. Cada ronda trae todas las preguntas abiertas, numeradas, con la respuesta que recomienda. Los subagentes buscan los hechos en el código, así que yo solo decido. Con `/grill-with-docs`, cada decisión se escribe en el glosario o en un ADR en el momento en que se toma.
- **Spec** (`/to-spec`). La conversación se convierte en un issue: problema, solución, historias de usuario, decisiones de implementación y de pruebas, y qué queda fuera del alcance.
- **Tickets** (`/to-tickets`). El spec se divide en rebanadas verticales: cada una atraviesa el sistema de punta a punta. Cada ticket es un sub-issue con el bloqueo nativo de GitHub, así que el orden sale del grafo y no de mi memoria.

Por ejemplo, un grill sobre cómo reconoce el agente el nombre de una sucursal de la clínica terminó en un spec y tres tickets listos para un agente.

No hay un archivo de backlog ni otra herramienta. Cada fase es un milestone de GitHub, y su descripción tiene los criterios de salida. Un ticket queda libre cuando se cierran los que lo bloquean, y los tickets libres y sin asignar son la frontera de donde los agentes toman trabajo. La etiqueta `ready-for-agent` significa que un ticket está tan bien especificado que un agente puede hacerlo sin mí.

**¿Qué es un ADR?** Un Architecture Decision Record (registro de decisión de arquitectura) es un documento corto que guarda una decisión de diseño, el contexto en que se tomó, las opciones que se descartaron y sus consecuencias. El código dice qué hace el sistema; el ADR dice por qué. Sin él, el siguiente agente (o yo, un mes después) ve algo raro, lo «arregla» y rompe una decisión que costó trabajo tomar. No toda decisión merece uno: tiene que ser difícil de revertir, sorprendente sin contexto y resultado de ceder algo a cambio de otra cosa. Cuando una decisión cambia, un ADR nuevo enmienda el anterior en lugar de reescribirlo.

Un ejemplo: el ADR 0020, «Lo que se dice de la agenda lo escribe el código», salió de contar errores. De 41 errores al agendar, 21 eran texto del modelo que el código vigilaba con heurísticas. La decisión: cuando una herramienta ofrece horarios, servicios, sucursales o citas, el paciente recibe solo el mensaje que arma el código, y el texto del modelo no se envía.

Una regla más: el tercer arreglo a la misma función no es un parche. Se convierte en un spec y pasa por un grill.

Las skills de este flujo vienen de [mattpocock/skills](https://github.com/mattpocock/skills). Lo que las adapta a mi repositorio es `AGENTS.md` y una carpeta `docs/agents/`.

## Implementar: un ticket, una rama, un pull request

Lo que uso por defecto es `/implement`. En cada ticket sigue los mismos pasos:

1. Trae el ticket de GitHub y saca su rama de `origin/develop`, en un worktree si la carpeta de trabajo tiene cambios de otra sesión.
2. Lee `CODING_STANDARDS.md` antes de escribir código, para que la revisión no tenga nada que enseñarle.
3. Escribe primero las pruebas que fallan, con una skill de `tdd`. Los criterios de aceptación del ticket dicen dónde va cada prueba, y el código de producción empieza cuando esas pruebas están en rojo.
4. Mientras trabaja, corre la revisión de tipos, las pruebas que toca y las reglas de arquitectura; todas las pruebas juntas corren una vez, al final. Si cambió una pantalla, la mira en el navegador antes del commit.
5. Hace el commit nombrando cada archivo, nunca con `git add -A`, porque puede haber cambios de otra sesión.
6. Corre `/code-review` contra la rama base y aplica lo que encuentra.
7. Abre el pull request y espera al CI. No está terminado hasta que todo está en verde.

**Por qué escribir primero la prueba importa más con agentes.** El desarrollo guiado por pruebas (TDD) consiste en escribir la prueba antes que el código: primero una prueba que falla porque el código todavía no hace lo que se pidió, después el código mínimo para que pase, una prueba a la vez.

- Una prueba en rojo demuestra que el agente entendió el requisito. Si no puede escribir una prueba que falle, no sabe qué construir.
- Verla fallar demuestra que la prueba sirve. Una prueba escrita después del código tiende a copiar lo que el código ya hace, y siempre pasa.
- «Terminado» deja de ser una opinión. El agente no decide cuándo terminó: la prueba pasa o no pasa.

La skill también prohíbe probar detalles internos, las aserciones que recalculan el resultado igual que el código y escribir todas las pruebas antes de cualquier código. A diferencia del TDD clásico (rojo, verde, refactor), refactorizar no es parte del ciclo: lo pide la revisión.

Para specs pequeños, de dos o tres tickets, `/implement-spec` construye el spec completo en una rama de integración. Arranca un subagente implementador por ticket, cada uno en su propio worktree y su propia rama, avanza por la frontera y fusiona cada ticket terminado en la rama de integración. Con specs más grandes voy ticket por ticket, para que cada pull request siga siendo lo bastante pequeño para revisarlo. Tres cosas evitan que varios agentes choquen:

- `pnpm worktree:new` saca cada worktree de `origin/develop`, copia los secretos locales que git no sigue e instala las dependencias.
- El implementador lee el ticket completo, pero del spec solo las decisiones y el alcance: cerca de 5,000 caracteres en lugar de 18,000. Corre solo sus propias pruebas y nunca hace push; lo hace quien integra.
- Un bloqueo por máquina hace que las corridas completas de pruebas vayan una a la vez. Tres al mismo tiempo corrían unas 20 veces más lento y llegaban al límite de tiempo.

## Code review con dos jueces

`/code-review` compara la rama con su punto de partida y arranca dos subagentes al mismo tiempo, cada uno con su propio contexto:

- **El juez de estándares** revisa el diff contra `CODING_STANDARDS.md` y los documentos del repositorio, además de 12 code smells (señales de código mal diseñado) del capítulo 3 de *Refactoring*, de Martin Fowler, como nombres que no dicen nada, código duplicado o generalidad especulativa. Cuando el repositorio dice otra cosa, gana el repositorio. Los smells siempre son cuestión de criterio, nunca una violación segura, y se salta lo que Biome y TypeScript ya revisan. Verifica cada hallazgo leyendo el código, y pone aparte lo que no pudo verificar.
- **El juez del spec** lee el issue y reporta tres cosas: qué se pidió y falta, qué se hizo sin que nadie lo pidiera y qué parece hecho pero está mal. Cada hallazgo cita la línea del spec.

Los dos reportes nunca se mezclan ni se reordenan. Un cambio puede cumplir todos los estándares e implementar otra cosa, o hacer justo lo que se pidió y romper las convenciones: si se mezclan, un eje esconde al otro.

El implementador le entrega al revisor la evidencia que ya juntó (pruebas, evals, capturas de pantalla), para que no la vuelva a pedir. También separa lo que decidí yo en el chat de lo que eligió por su cuenta, para que el revisor juzgue esas elecciones en lugar de darlas por buenas.

## Cómo sé que funciona

Cuando los agentes escriben el código, la revisión humana no alcanza. Cada regla importante es una prueba que falla. Hay 163 archivos de pruebas, en capas, de la más barata a la más cara:

- **Pruebas unitarias.** En el Worker, el motor, los guards y las herramientas corren contra un modelo simulado, en segundos y sin costo. En el panel, Testing Library prueba cada pantalla por lo que el usuario ve y toca.
- **Integración con una D1 real.** 27 archivos arrancan una base de datos D1 local, en memoria, con todas las migraciones reales. Las rutas del panel, el webhook y las reservas se prueban contra una base de datos real, no contra un mock.
- **De punta a punta.** El Worker real corre en local, en workerd, con Durable Objects, alarmas y D1. Solo Anthropic y la API de WhatsApp están simuladas, con un servidor HTTP local. Corre en tiempo real, y la espera para agrupar mensajes es de verdad, así que corre por separado.
- **Reglas de arquitectura que corren en segundos.** El panel importa solo el contrato compartido. El código de la plantilla no importa datos del cliente. No hay ningún reloj fuera de `ctx.now`. Los documentos citan solo scripts, rutas y enlaces que existen. Hasta el estilo de las pruebas es una regla: títulos con la forma «Cuando X, entonces Y», máximo 3 aserciones y ningún ciclo.
- **Evals contra el modelo real.** Un cambio de prompt, de herramienta o de modelo solo cuenta como bueno después de dos corridas de 8 repeticiones en verde. Cuando un caso falla, lo corro al mismo tiempo contra `develop` en otro worktree: es una regresión solo si `develop` pasa.
- **Estadística, no intuición.** Los evals de citas son 440 corridas que cuestan cerca de US$1 y tardan 7 minutos. Se comparan con una medición de referencia versionada por medio de la prueba exacta de Fisher, y fallan cuando p < 0.05.

Nada del flujo depende de que alguien se acuerde. Las reglas viven en hooks, scripts y workflows:

- `main` es producción y `develop` es staging (el entorno de pruebas). Cada cambio es una rama que sale de `develop` y un pull request fusionado con squash, con Conventional Commits en cada commit y en cada título. Cada merge a `main` es un release con su tag de SemVer y su entrada en el changelog.
- El hook de pre-commit da formato con Biome. El de pre-push corre todos los pasos del CI y se niega a hacer push si hay cambios sin commit, así que nunca prueba algo distinto de lo que sube.
- El CI corre en cada pull request, en GitHub Actions: lint y formato con Biome, revisión de tipos del Worker y del panel, una revisión de que el esquema y las migraciones coincidan, el build del panel con su límite de tamaño y las pruebas. El Worker se prueba dos veces, con el módulo de citas activado y desactivado.
- Un workflow cierra el ticket cuando su pull request se fusiona en `develop`, y cierra el spec cuando se cierra su último ticket.
- Los despliegues no son automáticos. `pnpm release:staging` aplica las migraciones y después despliega. Se niega si hay migraciones pendientes, si hay cambios sin commit, si la rama no es `develop` o si el CI del commit no está en verde, y al final revisa que `/health` reporte el commit desplegado. Producción pide lo mismo, en su propia rama, además de un aviso de privacidad real.
- Una prueba rápida en staging: una skill corre como subagente con Claude in Chrome, le escribe al número de staging desde WhatsApp Web y revisa que la conversación llegue, en orden, a la bandeja del panel. El guion sale del release, con un mensaje por cambio, y el reporte es una tabla de pasa o falla.

## Retros: cada error mejora el entorno

Después de una sesión corro `/retro`. El agente relee la sesión y propone cambios a su propio entorno, no al código, ordenados por gravedad. La pregunta no es «¿qué salió mal?», sino «¿qué habría evitado que el siguiente agente cometiera este error?». Llevo 47 retros en este proyecto.

Busca en estos lugares:

- **Navegación.** Si al agente le costó encontrar algo, falta una referencia en el documento correcto.
- **Revisiones automáticas.** Si una regla de lint, un tipo o una prueba habría detectado el error, el arreglo es esa revisión. Un error mecánico, como un import prohibido o un archivo fuera de su lugar, se convierte en una prueba, no en una regla escrita.
- **Estándares para el revisor.** Lo que de verdad es cuestión de criterio va a `CODING_STANDARDS.md`, que lee el revisor.
- **Un `AGENTS.md` delgado.** Entra al contexto de todos los agentes, así que solo tiene referencias; lo demás se va a los estándares o a los documentos.
- **Todo lo demás:** herramientas caras, instrucciones que no cambian nada e información que le faltaba al agente.

El razonamiento de fondo: el implementador carga más contexto, porque explora, escribe y depura, y el revisor menos, porque solo recibe un diff. Por eso es el revisor quien hace cumplir los estándares.

Dos retros reales:

- Importar un componente de otra feature del panel pasaba sin aviso. La retro lo convirtió en una prueba de arquitectura que ahora falla con `users -> auth/AuthForm`.
- La proporción de corridas buenas de un eval en `develop` cambiaba entre tandas, de 14 de 24 a 143 de 160, así que la regla pasó a ser correr `develop` al mismo tiempo. Y un script que espera al CI se cortaba a los 600 segundos, así que ahora corre en segundo plano. Las dos reglas quedaron en los documentos que leen los agentes.

## Con qué me quedo

- **Los agentes no reemplazan a la ingeniería, la aceleran.** Sin specs, pruebas y revisión, más velocidad solo produce más deuda.
- **Decide antes de programar.** El agente implementa decisiones; si no las tomaste en el grill, las inventa.
- **Escribe todo donde el agente lo va a encontrar:** issues, ADRs, `AGENTS.md` y una memoria persistente. Lo que vive solo en tu cabeza se pierde en la siguiente sesión.
- **Trabaja en paralelo, pero con aislamiento:** un worktree por ticket, una rama de integración y un bloqueo para las pruebas pesadas.
- **Convierte cada regla en una prueba o un hook.** Una regla en un documento se puede ignorar; una prueba en rojo, no.
- **Mide el modelo con estadística.** Las repeticiones y una medición de referencia distinguen una regresión de la mala suerte.

Este artículo deja fuera cómo manejo los secretos, la estructura de carpetas, la memoria entre sesiones y mis herramientas. Si quieres que profundice en alguno de esos temas, o en el grill, los worktrees o los evals, escríbeme por correo o búscame en LinkedIn.

---
title: De máquina de estados a agente de IA con reglas en código
summary: 'Cambié un bot de citas de WhatsApp: de máquina de estados a agente con herramientas protegidas por código. Qué costó en latencia y tokens, y qué falló.'
tags:
  - Agentes de IA
  - Vercel AI SDK
  - TypeScript
  - Cloudflare Workers
  - Evals de LLM
---

Construí un agente de WhatsApp para una clínica dental. Responde preguntas sobre la clínica y agenda, mueve y cancela citas. La primera versión era una máquina de estados en la que el modelo nunca tocaba una herramienta. Dos días después la reemplacé por un agente que llama herramientas en un ciclo. Este artículo cuenta por qué, qué significa en el código que las herramientas estén protegidas, cuánto costó en latencia y tokens, y los errores que cometí en el camino.

El repositorio es privado porque tiene los datos de la clínica, así que el código de abajo está adaptado del original, y los números salen de los registros de decisiones y de las mediciones del proyecto.

## Versión 1: el código decide, el modelo solo lee

La guía de Anthropic "Building effective agents" distingue los *workflows*, donde el código dirige al modelo, de los *agentes*, donde el modelo dirige su propio proceso, y recomienda empezar con lo más simple que funcione. Para un bot que agenda citas reales, elegí un workflow:

- El modelo solo clasificaba y extraía datos, con salida estructurada y un esquema cerrado. Nunca recibía herramientas, SQL ni acceso a los datos.
- El código decidía el siguiente estado y ejecutaba cada acción, solo después de que el contacto confirmaba, con una escritura atómica (se guarda completa o no se guarda).
- Todo acceso a los datos se filtraba por el número de teléfono que venía en el webhook firmado.

Lo que ganaba y lo que perdía estaba claro cuando lo escribí:

| | Agente con herramientas | Máquina de estados |
| --- | --- | --- |
| Quién elige el siguiente paso | El modelo | El código |
| Pruebas | Difíciles, no deterministas | Casos fijos y reproducibles |
| Superficie de ataque | Una prompt injection puede activar herramientas | El modelo no ejecuta nada |
| Llamadas al modelo por turno | Varias | Una o dos |

Era predecible y barata: una o dos llamadas al modelo por turno, y ninguna herramienta al alcance de una prompt injection (un mensaje escrito para que el modelo se salte sus instrucciones).

## Por qué dejó de servir

Cada situación nueva en una conversación pedía código nuevo. Los primeros estados eran los esperados (agendar, cancelar), y pronto hubo estados para despedirse, para dejar un proceso a la mitad y para las urgencias. Solo agendar ya tenía sus propios casos raros: opciones pendientes de un mensaje anterior, elegir una sucursal, un contacto que contesta "la más barata" en lugar de escoger de la lista. Cada arreglo era otra rama en el código.

Al mismo tiempo cambió el producto. Dejó de ser un bot para una clínica dental y se volvió un agente de atención a clientes para cualquier negocio pequeño, con un panel donde el personal atiende lo que el agente no puede resolver. Adaptar una máquina de estados a otro negocio es escribir estados nuevos. Yo quería que un negocio nuevo fuera sobre todo datos: servicios, horarios, conocimiento y tono.

## Tres opciones

| Opción | Quién decide | Resultado |
| --- | --- | --- |
| Máquina de estados | El código | Predecible y barata; rígida cuando la conversación mezcla temas |
| Agente con herramientas libres | El modelo | Natural, pero las reglas viven en el prompt, y una prompt injection puede provocar acciones reales |
| Agente con herramientas protegidas | El modelo conduce, el código hace cumplir las reglas | Natural, y las acciones reales siguen bajo el control del código |

Elegí la tercera. El modelo lleva la conversación y escoge acciones de un catálogo cerrado de herramientas. Todo lo que tiene un efecto o un riesgo lo controla el código.

## Qué significa "protegidas" en el código

**La identidad nunca viene del modelo.** Cada herramienta recibe un contexto que el código arma a partir del webhook firmado. Los esquemas de entrada son estrictos, así que un argumento no declarado, como `identity`, hace que se rechace la llamada.

```ts
/**
 * Lo que el código le entrega a cada herramienta.
 * Nunca viene de los argumentos del modelo.
 */
interface ToolContext {
  /** El contacto; lo pone el código desde el webhook firmado. */
  identity: string;
  /**
   * El id de este turno. Las ofertas lo guardan, para que la
   * confirmación tenga que llegar en un turno posterior.
   */
  turn: string;
  now: Date;
  signal: AbortSignal;
  requestHandoff(reason?: string, message?: string): void;
}

/**
 * Lo que debe declarar una herramienta con efecto:
 * qué oferta valida y cómo se confirma.
 */
interface ToolEffect {
  validates: string;
  confirmedBy: string;
}
```

**Las acciones solo operan sobre lo que el código ofreció.** Una herramienta para agendar solo puede tomar un horario de la oferta vigente en esa conversación, y solo después de que el contacto lo confirmó en un mensaje posterior. El código revisa las dos cosas, y la escritura es atómica. El catálogo se niega a arrancar si una herramienta con efecto no dice qué valida:

```ts
const { effect } = tool;
if (effect && !(effect.validates.trim() && effect.confirmedBy.trim())) {
  throw new Error(
    `Herramienta "${name}": declara qué valida y cómo se confirma`,
  );
}
```

**Las políticas corren antes que el modelo.** El límite de mensajes, la conducta, el paso a una persona, la pausa de una conversación y el apagado general se deciden en el código, sin preguntarle al modelo.

**Los filtros corren después del modelo.** Una respuesta se bloquea si dice un precio que no está en los datos del negocio, repite palabra por palabra un mensaje anterior, muestra notas internas o filtra el prompt.

**Cada turno tiene límites:** 5 pasos del ciclo de herramientas, 12,000 tokens y 30 segundos.

El ciclo, los filtros de salida, la primera medición y el retiro de la máquina de estados entraron el mismo día. La máquina de estados había durado dos días.

## Lo que costó

Medí tres configuraciones con los mismos 6 mensajes (18 turnos), por medio de OpenRouter, con `google/gemini-3.1-flash-lite` como clasificador rápido y `openai/gpt-4.1-mini` como modelo principal. "Solo el ciclo" es un agente de referencia sin clasificador; "motor completo" es el real, con el clasificador y las políticas antes del ciclo.

| Por turno | Máquina de estados | Solo el ciclo | Motor completo |
| --- | --- | --- | --- |
| Latencia p50 (ms) | 2,187 | 2,139 | 2,844 |
| Latencia p95 (ms) | 2,975 | 3,165 | 6,096 |
| Llamadas al modelo | 1.8 | 1.8 | 2.8 |
| Tokens de entrada | 3,225 | 1,109 | 2,137 |
| Tokens de salida | 81 | 60 | 91 |

En p50 (la mitad de los turnos tarda eso o menos), el motor completo tardó 1.3 veces lo que la máquina de estados, y usó cerca de dos tercios de sus tokens de entrada. Con solo 18 turnos, el p95 se mueve mucho entre una corrida y otra, así que lo leo como una advertencia, no como un hecho.

Casi toda la latencia extra venía de un solo lugar. El clasificador que corre antes del ciclo tardaba 1,102 ms, cerca del 39% de la latencia p50 y el 43% de los tokens de entrada. Cuando el modelo ya lleva la conversación, el clasificador deja de dirigirla: solo detecta agresiones, amenazas y a quien pide hablar con una persona. Aun así lo dejé:

- Reemplazarlo por palabras clave sería más rápido, pero se pierde la detección de agresiones y amenazas.
- Correrlo en paralelo con el ciclo ahorra ese tiempo, pero el ciclo podría actuar antes de que el código sepa cómo se está portando el contacto, y eso rompe la regla de que las políticas van primero.

Un segundo más por turno casi no se nota en WhatsApp. Si empieza a importar en producción, lo siguiente que probaría es correr los dos en paralelo, con las herramientas que tienen efecto esperando la respuesta del clasificador.

Los números caducan con cada cambio de modelo, así que se vuelven a medir al final de cada fase.

## En qué me equivoqué

**Un límite de tokens que cortaba los turnos a la mitad.** El primer límite era de 6,000 tokens por turno. Cada llamada al modelo vuelve a mandar el prompt completo, cerca de 2,000 tokens de entrada con las herramientas de citas, así que en 6,000 tokens cabían unos 3 de los 5 pasos permitidos. Mover una cita necesita más: buscar las citas del contacto, ofrecer horarios nuevos, moverla. El cambio se guardaba en la base de datos, y luego el turno se quedaba sin tokens antes de responder, así que el contacto recibía un mensaje genérico de respaldo. Entre el 85% y el 90% de esos tokens de entrada venían de la caché del proveedor, pero el límite los contaba completos.

El eval (la prueba automática) de mover una cita pasó 0 de 8 corridas. Cambiar a `anthropic/claude-haiku-5.5` también dio 0 de 8, así que no era el modelo. Subir el límite a 12,000 dio 1 de 8. Reescribir el prompt dio 3 y 4 de 8. Una herramienta aparte para ofrecer horarios nuevos, que exige el id de la cita que se va a mover, dio 7 y 6 de 8. Una pista dentro del resultado de la herramienta no ayudó, y la quité.

**Un filtro que bloqueaba un verbo normal.** El filtro contra la fuga del prompt bloqueaba cualquier respuesta que tuviera el nombre de una herramienta como palabra. Una herramienta se llamaba `reservar`, que también es un verbo de todos los días. Cada respuesta que preguntaba "¿quieres reservar el horario de las 10:00?" se bloqueaba, y el contacto recibía el mensaje de respaldo a la mitad de su cita. Los evals lo detectaron: dos casos de citas pasaron 7 de 10 y 9 de 10 corridas, y todas las fallas eran de ese filtro. Ahora el filtro solo revisa nombres compuestos con guion bajo, como `consultar_disponibilidad`.

**Agendar por medio del modelo era frágil.** El motor de citas funcionaba de punta a punta en staging (el entorno de pruebas), pero la conversación a su alrededor no. Tres bugs distintos venían del mismo lugar. El historial que recibe el modelo es texto plano, así que los ids de los horarios ofrecidos no llegan al siguiente turno, y el modelo tiene que escoger la herramienta correcta, conservar la oferta y no volver a consultarla. Cada arreglo agregaba una regla al prompt o más estado, y el siguiente caso volvía a fallar.

Así que tomé otra decisión: sacar del modelo la tarea de agendar. Cada horario se vuelve una fila en un mensaje de lista de WhatsApp, y al tocarla el código agenda la cita, sin llamar al modelo. El modelo conserva la conversación y solo puede consultar información y pedirle al código que mande una oferta. Esa decisión está registrada y planeada; todavía no está construida.

**Actualización:** agendar con toques ya está construido, y el agente está en producción desde el 4 de diciembre de 2026.

## Lo que volvería a hacer

Volvería a empezar con la máquina de estados. Fue barata de construir, me enseñó exactamente dónde estorbaba la rigidez, y sus filtros, su política de conducta y su cola por conversación pasaron a la versión nueva casi sin cambios.

La lección no es que los agentes les ganan a las máquinas de estados. El modelo es bueno para entender mensajes revueltos que mezclan temas. El código es mejor para todo lo que escribe en la base de datos. Hoy el agente lleva la conversación, y los pasos con efectos reales están regresando a código determinista.

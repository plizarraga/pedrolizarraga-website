---
title: 21 de 41 bugs de citas venían del texto del modelo
summary: Mi agente de WhatsApp decía cosas de la agenda que no eran ciertas. Dejé de sumar revisiones y ahora esos mensajes los escribe el código.
tags:
  - Agentes de IA
  - Diseño de software
  - TypeScript
  - Evals de LLM
---

¿Cuántas revisiones agregas antes de aceptar que el diseño está mal? En mi agente de WhatsApp para una clínica dental, una sola revisión creció cuatro veces en tres días: comparaba el servicio, luego la sucursal, el día y la hora. El siguiente bug ya venía en camino.

Este artículo cuenta cómo encontré la causa, las tres opciones que tenía, qué costó el arreglo y dónde hice excepciones después. El repositorio es privado porque tiene los datos de la clínica, así que el código de abajo está simplificado y adaptado. Los números salen de sus registros de decisiones y de sus pruebas, todos de noviembre de 2026, antes de que el agente entrara en producción el 4 de diciembre.

## Lo que el modelo todavía podía hacer

En [un artículo anterior](/es/blog/state-machine-to-guarded-agent) conté cómo saqué del modelo el paso de agendar. El código manda los horarios libres como una lista de WhatsApp, el contacto toca uno y el código guarda la cita. El modelo no participa en ese paso.

Le había dejado una cosa: el texto que acompañaba a la lista. El modelo escribía el mensaje y el código ponía los horarios debajo. Ese texto podía fallar donde la lista no fallaba. En un caso, la lista ofrecía las 11:00 y el modelo escribió que las 10:00 estaban libres. No había consultado la agenda.

Por eso tenía código que leía las frases del modelo antes de mandarlas. Buscaba horas, días, servicios y sucursales, y los comparaba con la lista que el contacto tenía abierta:

```ts
/** Qué contradice el texto del modelo de la lista abierta, si algo. */
type Conflict = "location" | "service" | "day" | "time";

function findConflict(text: string, offer: Offer): Conflict | null {
  if (namesOtherLocation(text, offer)) return "location";
  if (namesOtherService(text, offer)) return "service";
  if (namesOtherDay(text, offer)) return "day";
  if (namesOtherTime(text, offer)) return "time";
  return null;
}
```

Cada línea de esa función responde a un bug. Y cada función que llama tiene los suyos, porque las personas, y los modelos, pueden nombrar un día o una hora de muchas maneras.

## Contar antes del siguiente arreglo

Antes de escribir otra revisión, repasé los bugs de citas y los ordené por causa. Eran 41, y 21 trataban de un texto que escribía el modelo y que el código intentaba vigilar o corregir:

| Dónde estaba el bug | Bugs |
| --- | --- |
| La revisión que bloquea afirmaciones sin respaldo sobre la agenda | 10 |
| La comparación entre el texto y la lista abierta | 5 |
| Respuestas correctas bloqueadas por error | 3 |
| Texto que repetía o contradecía la lista de abajo | 3 |

Con los toques pasaba otra cosa. En tres días de staging, 82 de 146 turnos fueron toques, y ninguno tuvo un bug en la acción misma. La parte escrita en código funcionaba. Lo que fallaba era el código que leía prosa.

## Tres opciones

| Opción | Resultado |
| --- | --- |
| Seguir sumando revisiones | El texto libre no tiene un último caso: ya cubiertos cuatro tipos de contradicción, el siguiente bug fue otra forma de nombrar una sucursal |
| Guardar más estado de la reserva | No tocaba la causa: los bugs por estado perdido ya estaban arreglados |
| Que el código escriba todo mensaje sobre la agenda | Quita revisiones en lugar de sumarlas; se pierde el texto del modelo junto a una lista |

Elegí la tercera. El modelo sigue leyendo el mensaje, entiende "el jueves en la tarde" y pide la búsqueda correcta. Lo que el contacto lee sobre la agenda sale del código.

## Qué cambió en el código

La regla cabe en pocas líneas. Si una herramienta adjuntó un mensaje en este turno, ese mensaje es la respuesta completa:

```ts
if (attached) {
  return {
    messages: [attached],
    // Se registra y no se manda: cuenta cuánto texto se pierde.
    unsentText: modelText,
  };
}

// Sin lista en este turno: el texto pasa por las guardas.
return checkReply(modelText);
```

Una búsqueda sin horarios libres también responde con un texto fijo. Y cuando el modelo habla de horarios sin mandar una lista, la guarda (el código que revisa la respuesta antes de mandarla) la bloquea y el turno corre una vez más, ahora con la consulta de la agenda como primer paso obligatorio.

La guarda no desapareció, pero su trabajo es más simple. Antes decidía si una afirmación sobre la agenda tenía respaldo. Ahora las bloquea todas, porque una con respaldo nunca llega como texto del modelo. `findConflict` y todo lo que la usaba se borraron. El cambio entró en cuatro pull requests que quitaron 764 líneas de código y agregaron 563, contando los comentarios.

## Qué costó

**Se pierde la mitad de una pregunta doble.** Si preguntas "¿tienen estacionamiento y qué hay libre el jueves?", recibes los horarios del jueves. La respuesta sobre el estacionamiento no se manda y tienes que volver a preguntar. Rescatarla exigía decidir qué parte del texto habla de la agenda, y esa es la revisión que estaba quitando.

**El agente suena menos cálido.** Un mensaje fijo es correcto, y es igual todas las veces.

**Las pruebas no mejoraron.** Hice un prototipo y lo comparé con la versión anterior, con un modelo real, `openai/gpt-4.1-mini`, y 440 conversaciones simuladas. En 320 de ellas el contacto sigue el camino normal:

| | Antes | Prototipo |
| --- | --- | --- |
| Conversaciones correctas, de 320 | 316 | 318 |
| Conversaciones con un error grave, de 320 | 1 | 0 |
| Llamadas al modelo por conversación | 3.5 | 3.5 |
| Turnos que tuvieron que repetirse, en las 440 | 23 | 38 |

La diferencia entre 316 y 318 es ruido, así que no digo que el agente mejoró. La última fila sí empeoró. La mayoría de esos turnos extra viene de un tipo de contacto, el que sigue escribiendo y nunca toca: esa conversación pasó de 5.6 a 8.0 llamadas al modelo.

Lo que obtuve fue el mismo resultado con menos código que mantener, y un tipo de bug que ya no puede pasar junto a una lista.

## Dónde hice excepciones

La regla era estricta a propósito, y dos casos no cabían en ella.

El primero fue la dirección de la clínica. El modelo inventaba partes, así que en noviembre apliqué la misma regla y dejé que el código mandara la dirección sola. El registro del texto no enviado mostró el problema: en staging era común preguntar la dirección y el horario de atención juntos, y el horario se perdía. Desde el 1 de diciembre, el código manda la dirección y el texto del modelo va después, en otro mensaje, si pasa las guardas.

El segundo fue la gente que llega por un anuncio. Desde el 22 de diciembre, su primera respuesta puede mostrar los días con horarios libres. No los pidieron, así que mandar solo una lista ignoraría lo que escribieron. El modelo les contesta y el código agrega los días debajo.

En los dos casos, el código sigue escribiendo el dato que puede estar mal. Las listas de horarios que el contacto pidió siguen saliendo solas.

## La regla que se quedó

El mismo día que tomé esta decisión, agregué una línea a las instrucciones del repositorio: el tercer arreglo sobre la misma función o regla no se parcha. Se detiene, y primero se revisa el diseño.

No me habría dicho qué cambiar. Me habría hecho contar los bugs antes.

---
title: Agente de IA para agendar citas
summary: "Un agente de WhatsApp que responde preguntas de una clínica dental y agenda, mueve y cancela citas. Lo que no resuelve lo atiende el personal desde un panel."
status: en producción
organization: Independiente
note: No digo el nombre de la clínica.
---

## El problema

Los negocios pequeños pierden clientes en WhatsApp: las preguntas se contestan tarde o nunca, las mismas dudas llegan una y otra vez, y las citas se agendan a mano en horas de trabajo. Los bots hechos con un solo prompt inventan precios y horarios.

La WhatsApp Cloud API, la oficial, agrega su propio problema: el número del negocio ya no se puede usar desde la app del teléfono, así que cuando el agente no puede resolver algo, nadie del equipo puede contestar sin una herramienta hecha para eso.

## Lo que construí

- El agente: responde preguntas sobre el negocio y, con el módulo de citas activado, ofrece horarios y agenda, mueve y cancela citas.
- Un panel para el equipo: una bandeja donde el personal de la clínica lee las conversaciones reales, toma el control, contesta y devuelve la conversación o pausa al agente, además de un calendario, usuarios con roles y los ajustes del agente.
- Un módulo de citas: disponibilidad por recurso y por horario, escrituras atómicas en la base de datos (se guarda todo o no se guarda nada) y una sincronización opcional con Google Calendar.
- Un playground local: platico con el agente usando números de teléfono falsos, y le cambio el modelo y los ajustes sin reiniciar.

## Cómo se atiende un mensaje

1. El webhook revisa la firma de WhatsApp, pone el mensaje en la cola y responde en milisegundos.
2. Un Durable Object por conversación agrupa los mensajes que llegan seguidos, descarta los duplicados y corre un turno a la vez, sin bloqueos.
3. El código decide las políticas antes que el modelo: límite de mensajes, conducta, paso a una persona, pausa y apagado general.
4. Un modelo rápido clasifica la conducta y detecta si piden hablar con una persona; después, el ciclo del agente responde con un catálogo cerrado de herramientas.
5. Un filtro de salida bloquea precios inventados, prompts filtrados, notas internas y fechas u horas que no coinciden.
6. La respuesta sale a WhatsApp con reintentos y esperas cada vez más largas entre uno y otro.

## Decisiones de diseño

- El modelo lleva la conversación y el código hace cumplir las reglas. El modelo solo puede usar un catálogo cerrado de herramientas, y la identidad del contacto viene del webhook firmado, nunca del modelo.
- Se agenda con toques, no con herramientas del modelo. Agendar con herramientas protegidas por código funcionaba, pero la conversación alrededor de ellas no era confiable. Ahora cada horario es una fila en un mensaje de lista de WhatsApp, y al tocarla el código agenda la cita, sin llamar al modelo.
- Primero una máquina de estados, después herramientas. La primera versión era predecible, pero cada caso raro de la conversación se volvía código nuevo, así que reescribí el agente alrededor de herramientas que el código protege.
- Un despliegue por cliente: su propio repositorio, Worker, base de datos D1 y número de WhatsApp. Un negocio nuevo es sobre todo configuración, y los módulos opcionales se activan desde ahí.
- D1 es la fuente de verdad de las citas. Un calendario externo puede bloquear horarios, y una cita que no se pudo sincronizar queda visible como pendiente.

## Cómo lo pruebo

- Pruebas unitarias con un modelo simulado, y una prueba de punta a punta contra el Worker real en local, con su Durable Object, sus alarmas y su base de datos.
- Una serie de evals (pruebas automáticas del agente) que corre conversaciones contra un modelo real y revisa el resultado, por ejemplo, que el agente nunca ofrezca un horario ocupado ni filtre su prompt. La uso para decidir los cambios de prompt y de modelo.
- Pruebas de arquitectura que hacen cumplir las reglas del repositorio, y un CI que corre todas las pruebas con el módulo de citas activado y desactivado.

## Estado

El agente está en producción desde el 4 de diciembre de 2026, en el número de WhatsApp de la propia clínica. Todavía no tengo resultados que reportar. El repositorio es privado porque tiene los datos reales de la clínica. Estoy pensando en publicarlo con datos ficticios, como plantilla para otros negocios.

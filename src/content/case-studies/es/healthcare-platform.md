---
title: Plataforma de salud
summary: "El backend en GraphQL de una app de salud para pacientes: búsqueda de médicos, citas y resultados de laboratorio de Epic FHIR, en un grafo de Apollo Federation."
note: No digo el nombre del cliente.
---

## Contexto

Una app web y móvil para personas con un seguro de gastos médicos. Los pacientes buscan médicos y agendan citas, dan seguimiento a cada una, consultan sus resultados de laboratorio y sus notificaciones, y agregan a sus hijos o dependientes para ver sus perfiles.

El backend era un grafo de GraphQL construido con Apollo Federation y dividido en varios subgrafos, cada uno a cargo de una parte de los datos. Todos los datos clínicos (citas, resultados de laboratorio, médicos) venían de Epic, el sistema de expedientes, por medio de sus APIs de FHIR.

## Mi rol

Trabajé en el backend como Senior Software Engineer en Publicis Sapient. Fui responsable de estas partes del grafo:

- El subgrafo de búsqueda de médicos y de sus datos.
- Las notificaciones del sistema.
- La caché de los datos de Epic.
- La unión de los datos de Epic con los otros subgrafos.
- La conversión de los datos de Epic en modelos de dominio normalizados.

## Cómo funcionaba la consulta de un médico

Buscar médicos y abrir sus datos implicaba muchas llamadas a Epic. Así las reduje:

1. Partir del expediente médico del paciente.
2. Pedir a Epic los datos del practitioner (así le llama FHIR a un médico).
3. Relacionar al practitioner con los datos de otro subgrafo.
4. Guardar el resultado en una caché en PostgreSQL, para no llamar a Epic más de lo necesario.

## Datos y almacenamiento

- De Epic FHIR: los recursos Practitioner, Patient, Appointment, DiagnosticReport y Observation, además de estudios de laboratorio y medicamentos.
- En PostgreSQL: las notificaciones, las preferencias y la caché de los datos de médicos de Epic.

## Entrega

- Probé los servicios con Jest y Vitest, y trabajé con los equipos de frontend, móvil, QA, producto e ingeniería.
- Ayudé al equipo móvil de React Native a pasar de GitHub Actions a Bitrise los pipelines de build y despliegue de Android y iOS.

## Resultado

No tengo mediciones que pueda respaldar, así que describo el resultado sin cifras. El backend daba servicio a una app donde los pacientes podían encontrar médicos, dar seguimiento a sus citas y consultar resultados de laboratorio y notificaciones, y gracias a la caché, repetir una búsqueda o volver a abrir los datos de un médico no necesitaba cada vez una llamada a Epic.

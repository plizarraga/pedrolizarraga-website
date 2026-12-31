---
title: Plataforma de comercio B2B para distribuidores
summary: "La plataforma B2B de Fender para sus distribuidores, donde construí partes clave en Angular: búsqueda de productos, catálogo, carrito, pedidos y seguimiento."
---

## Contexto

Los distribuidores de Fender usaban una plataforma de comercio entre empresas (B2B) para encontrar productos, recorrer el catálogo, llenar un carrito, hacer pedidos y darles seguimiento después.

Trabajé en esta única plataforma todo el tiempo que estuve en Fender, de octubre de 2016 a mayo de 2022.

## Mi rol

Fui Senior Frontend Developer. Mi trabajo principal era el frontend en Angular. También trabajé en partes de los endpoints que usaba, que eran servicios serverless de Node.js en AWS Lambda.

- Trabajé con producto, backend y QA en equipos Agile para planear, implementar, probar y publicar funciones para los distribuidores.
- Hice code reviews y fui mentor de los ingenieros del equipo, también de los que recién llegaban.

## Lo que construí

- Partes clave de la plataforma: búsqueda de productos, catálogo, carrito, pedidos y seguimiento de pedidos.
- Mejoras a la navegación y al comportamiento responsivo en los recorridos principales.
- La conexión entre esas pantallas y los servicios serverless de Node.js en AWS Lambda.

## Cómo estructuré la aplicación en Angular

Diseñé la aplicación para que el código relacionado quedara junto y el código compartido fuera poco. Estas eran las reglas:

- Primero el área del negocio, después el tipo técnico. El código se agrupaba según el área del negocio a la que pertenecía, y cada pantalla tenía su propia carpeta, en lugar de carpetas globales como components o services.
- Tres áreas en el primer nivel. La carpeta core tenía la infraestructura de toda la aplicación, la carpeta features tenía una carpeta por área del negocio, y la carpeta shared tenía solo código que servía en varias áreas y no dependía de ninguna.
- Carpetas por responsabilidad solo cuando hacían falta. Una carpeta ui tenía los componentes de presentación, una carpeta data-access tenía los servicios de API y el estado, y una carpeta utils tenía funciones auxiliares puras. No creaba carpetas vacías por adelantado.
- El código vivía en el espacio más pequeño que abarcaba a todos los que lo usaban. Subía al área que las contenía, y después a la carpeta shared, solo cuando de verdad se reutilizaba. Las pantallas del mismo nivel nunca dependían una de otra.

## Resultado

No tengo mediciones que pueda respaldar, así que describo el resultado sin cifras. Los distribuidores podían encontrar productos, llenar un carrito, hacer pedidos y darles seguimiento en una sola plataforma, y los recorridos principales tenían mejor navegación y mejor comportamiento responsivo.

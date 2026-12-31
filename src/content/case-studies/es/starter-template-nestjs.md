---
title: Starter de NestJS con Better Auth y Prisma
summary: "Un starter de NestJS 12 listo para producción, con Better Auth, acceso por roles, PostgreSQL y pruebas con bases de datos reales: un punto de partida seguro."
role: Autor
organization: código abierto (licencia MIT)
---

## El problema

Cada proyecto nuevo de backend pasa sus primeras semanas rehaciendo lo mismo: identidad, autorización, validación, logs y persistencia. Hice este starter para que el trabajo propio del negocio empiece desde una base segura y documentada.

## Qué incluye

- Registro, inicio y cierre de sesión con correo y contraseña, con Better Auth y sesiones en cookies HTTP-only que duran siete días de inactividad y se renuevan como máximo una vez al día.
- Dos roles, USER y ADMIN. El registro público solo crea un USER. Los administradores pueden listar, buscar, ordenar, leer y actualizar usuarios; no se puede quitar al último administrador, y un administrador no puede quitarse su propio rol.
- Un comando idempotente (se puede correr varias veces con el mismo resultado) que crea o promueve al primer administrador.
- PostgreSQL con Prisma para la identidad, las sesiones, los contadores de límite de solicitudes y los datos de la aplicación.
- Validación de solicitudes, un id por solicitud, logs estructurados con Pino que ocultan los datos sensibles, documentación con Swagger fuera de producción, endpoints para saber si el servicio está vivo y listo, y un apagado ordenado.

## Decisiones de diseño

- Todas las rutas están protegidas por defecto. Una ruta se abre con @Public() o limita el acceso con @Roles(), y un módulo nuevo no necesita importar nada de autenticación. Una cadena global de guards corre en un orden fijo: límite de solicitudes, sesión, roles, origen.
- El core nunca depende de las features. Nada dentro de las carpetas core o shared puede importar de una feature, un script lo revisa y el CI corre esa revisión por separado. Una feature que tiene que entrar en el recorrido de la solicitud implementa un puerto HttpExtension.
- Un monolito modular con capas claras: los controllers traducen la entrada HTTP, los services tienen las reglas de autorización y los repositories tienen el acceso a la base de datos.
- Sesiones con cookies para una app de navegador, explicadas en un registro de decisión. El navegador guarda la credencial, así que no hay token que almacenar ni rotación de refresh tokens que construir. El costo es que un cliente móvil nativo necesita un esquema con bearer token, y el registro dice cuál es el único lugar donde se conecta.
- Dos capas de límite de solicitudes, porque dos routers atienden la API. El throttler cubre en memoria las rutas del starter, y Better Auth guarda en PostgreSQL los contadores de inicio de sesión y registro, así que los límites contra ataques de fuerza bruta valen en todas las réplicas. El README dice claramente que el primer límite es por proceso y muestra dónde conectar un almacenamiento compartido.
- Una mala combinación de ajustes de despliegue falla al arrancar, en lugar de emitir una cookie que el navegador rechazaría. Las migraciones nunca corren cuando arranca la API.
- Las actualizaciones de dependencias son una decisión registrada. NestJS 12 corre sobre CommonJS, y TypeScript y Prisma se quedaron atrás a propósito, porque las herramientas de lint todavía no soportaban TypeScript 7 y Prisma 8 todavía era un release candidate.

## Cómo lo pruebo

- Pruebas unitarias, pruebas de integración contra PostgreSQL y pruebas HTTP de punta a punta, todas con Vitest. Las de integración y las de punta a punta levantan contenedores aislados de PostgreSQL con Testcontainers.
- El CI corre el lint, la revisión de que el core no dependa de las features, la revisión de tipos, los tres grupos de pruebas y el build. También revisa que el cliente generado de Prisma esté en el repositorio y al día, y después levanta los servicios de Docker Compose desde un estado limpio y espera a que el servicio diga que está listo.

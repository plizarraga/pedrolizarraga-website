---
title: Migración a Rails de un SaaS de facturación electrónica
summary: "La migración a Ruby on Rails, módulo por módulo, del sistema de facturación que docDigitales tenía en WebDev, con redirecciones hasta apagar la app anterior."
---

## Contexto

docDigitales es un SaaS de facturación electrónica. La empresa ya tenía en producción una versión anterior del producto, hecha con WebDev de PC SOFT.

El producto cubría facturación, control de costos, nómina, clientes y proveedores. El trabajo era pasar todo eso a Ruby on Rails, un módulo a la vez.

## Mi rol

Fui Senior Full-Stack Developer de agosto de 2014 a octubre de 2016. Empecé desde cero la nueva aplicación en Ruby on Rails y trabajé full-stack en todos sus módulos, hasta que la migración estuvo en producción.

## Cómo funcionó la migración

Pasamos el producto poco a poco, para que la aplicación anterior siguiera funcionando mientras crecía la nueva:

1. Rehacer un módulo a la vez en Ruby on Rails.
2. Correr el módulo nuevo en paralelo con la aplicación anterior.
3. Redirigir a los usuarios de ese módulo a su nueva dirección en Ruby on Rails.
4. Repetir hasta migrar todos los módulos, y entonces apagar la aplicación anterior.

## Lo que mejoró en el camino

- Rendimiento: mejoras importantes frente a la aplicación anterior.
- Una base de datos normalizada, con una estructura nueva.
- Índices para acelerar las búsquedas.
- Caché en todos los listados.

## Resultado

No tengo mediciones que pueda respaldar, así que describo el resultado sin cifras. Todos los módulos pasaron a Ruby on Rails, los usuarios se redirigieron a las direcciones nuevas en el camino, y la aplicación anterior se apagó.

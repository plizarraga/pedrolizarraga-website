---
title: 'PWA o app nativa: por qué no publiqué nada en la App Store'
summary: Por qué el panel de mi agente de WhatsApp llega al teléfono del equipo médico como PWA y no como app nativa, qué me cobró iOS y cómo abre desde el disco.
tags:
  - Progressive Web Apps
  - Service workers
  - React
  - Vite
  - iOS
---

Construí un agente de WhatsApp que responde preguntas y agenda citas para una clínica dental, en producción desde el 4 de diciembre de 2026. Su panel es donde el equipo de la clínica lee y contesta las conversaciones: recepción casi siempre desde una computadora, y el personal médico desde un teléfono. Para el teléfono tuve que elegir entre una app en las tiendas y una PWA (una página web que se instala como app), y elegí la PWA. Este artículo cuenta por qué, qué me costó en iOS y qué hice para que se sienta como una app sin guardar datos de pacientes en el teléfono.

El repositorio es privado porque tiene los datos de la clínica, así que los hechos salen de sus registros de decisiones y sus documentos, y los tamaños salen de un build de producción del panel del 7 de noviembre.

## Por qué el equipo necesita el panel en un teléfono

El agente usa la WhatsApp Cloud API, la oficial de Meta, sin coexistencia. La coexistencia, en la que el mismo número sigue funcionando en la app WhatsApp Business, exige ser Meta Tech Provider, y yo no lo soy. Así que cuando el número de la clínica pasó a la Cloud API, dejó de funcionar en la app WhatsApp Business y el panel la reemplazó: ahora es el único lugar donde una persona puede contestarle a un paciente.

Recepción trabaja desde una computadora la mayor parte del día. La versión para teléfono es sobre todo para el personal médico, que revisa las conversaciones y el calendario a cualquier hora. Quería que ese teléfono tuviera la mejor experiencia que yo pudiera construir.

## Tres opciones

| Opción | Qué da | Qué cuesta |
| --- | --- | --- |
| Apps nativas para iOS y Android, en Swift y Kotlin | La experiencia más pulida | Dos apps más que mantener, y cada versión espera la revisión de Apple y de Google |
| Una app multiplataforma, en React Native o Flutter | Un solo código para las dos tiendas | Sigue siendo un segundo código junto al panel web, y cada versión también espera la revisión de Apple y de Google |
| Una PWA | El mismo panel de React y Vite, instalado en la pantalla de inicio | Los límites de la web y las reglas de iOS |

## Por qué ganó la PWA

- **El panel no necesita nada nativo.** Contesta mensajes y mueve citas. Lo que sigue siendo solo nativo, o está a medias en la web, son cosas como Bluetooth, NFC, HealthKit, los widgets de la pantalla de inicio y el trabajo en segundo plano: Safari no tiene Web Bluetooth, Web NFC solo existe en Chrome para Android y HealthKit es solo para apps nativas. El panel no usa ninguna.
- **Lo usan pocas personas, y ninguna lo va a buscar en una tienda.** Aparecer en una tienda ayuda a que los desconocidos encuentren una app. Esta no tiene desconocidos.
- **Un solo código.** El panel es React y Vite, y lo sirve como archivos estáticos el mismo Cloudflare Worker que corre el agente. La computadora de recepción y el teléfono del personal médico corren el mismo build.
- **Las versiones no esperan a nadie.** Un arreglo sale con el siguiente despliegue, sin revisión de Apple ni de Google.

## Lo que costó

### Los avisos con el panel cerrado llegaron después

Cuando publiqué este artículo por primera vez, los avisos solo funcionaban con el panel abierto: un bip y una notificación del navegador con el nombre del contacto, nunca con el texto del mensaje. Con el panel cerrado, no llegaba nada.

Eso cambió el 8 de diciembre de 2026. Ahora el Worker manda un aviso por Web Push a cada dispositivo donde alguien activó los avisos, incluso con el teléfono bloqueado. En iOS viene con una condición más: Web Push llega a una app web solo después de agregarla a la pantalla de inicio, algo que iOS permite desde la versión 16.4. Lo probé en iPhones reales con la PWA instalada.

Tiene un costo de privacidad. El nombre del contacto ahora sale de mi servidor por los servicios de push de Apple, Google y Mozilla. Viaja cifrado, así que no pueden leerlo, pero sí saben cuándo le llega un aviso a un dispositivo.

### iOS se defiende

**El manifest se lee una sola vez.** Sin `display: standalone` en el manifest, iOS abre el icono de la pantalla de inicio como una página de Safari, con todo y barra de direcciones. Y iOS lee el manifest solo cuando se agrega el icono: después de cualquier cambio, hay que borrar el icono y volver a agregarlo.

**iOS 26 desenfocó la parte de arriba del panel.** Desde iOS 26, el borde superior de una app web de la pantalla de inicio se ve desenfocado, a menos que ahí haya un elemento `fixed` o `sticky` con fondo, casi tan ancho como la pantalla y de más de 10 px de alto. La regla vive en WebKit, en `LocalFrameView::fixedContainerEdges`. Con un elemento así, iOS pinta su color debajo de la barra de estado en lugar del desenfoque.

Los valores que reporta iOS no son los obvios. En un iPhone 13 Pro, el viewport empezaba debajo de la barra de estado (`innerHeight` de 797 de 844), y `env(safe-area-inset-top)` era 0 incluso con `viewport-fit=cover`, que sí le daba sus 34 px a la barra de pestañas de abajo. El arreglo: en teléfonos, una franja fija arriba, de 12 px más esa área segura, pintada del color de la pantalla que tiene debajo.

**Solo un iPhone real dice la verdad.** Chromium, que toma mis capturas automáticas, no emula `env(safe-area-inset-*)` ni ese desenfoque, y no reproduce todo lo que iOS hace con un service worker. Cada cambio a las áreas seguras o al service worker se prueba en staging (el entorno de pruebas), en un iPhone real con la PWA instalada, antes de llegar a producción.

## Que se sienta como una app

Una app instalada abre de inmediato. Una página web se descarga cada vez que arranca en frío: el único bundle del panel (el archivo con todo su JavaScript) pesaba cerca de 1.1 MB, y en un teléfono con mala señal, tocar el icono de la pantalla de inicio parecía abrir una pantalla en blanco. Lo trabajé en dos pasos.

### Una primera descarga más pequeña

El calendario, hecho con FullCalendar, y el playground local salieron del primer bundle. Cada uno carga con `React.lazy` detrás de un skeleton con su propia forma, y el playground ni siquiera llega a producción. La fuente Roboto se quedó solo con su subconjunto latino, que cubre todo el español.

Medido en el build de producción del 7 de noviembre, sin comprimir, con el tamaño en gzip entre paréntesis:

| Archivo | Antes (KB) | Después (KB) |
| --- | --- | --- |
| Primer bundle (`index-*.js`) | 1067 (322 en gzip) | 731 (229 en gzip) |
| Calendario | Dentro del primer bundle | 338 (95 en gzip), al abrirlo |
| Primer CSS | 112 | 89, más 19 del calendario al abrirlo |
| Fuentes | 9 archivos, cerca de 231 | 1 archivo (latino), 43 |

Mi meta era 400 KB sin comprimir, y no llegué. Lo que queda es el piso del panel, no una pantalla pesada: del código fuente en el bundle, `react-dom` es el 27 % y `react-router` el 16 %. Llegar a 400 KB implicaría cambiar el router o la librería que maneja los datos del servidor, y no vale la pena. En gzip, que es lo que cruza la red, son 229 KB. Una prueba de arquitectura evita que vuelva a crecer: falla cuando los primeros scripts pasan de un límite fijado apenas arriba del tamaño de hoy.

Me salté la medición inicial con Lighthouse y el iPhone, así que tengo tamaños para mostrar, no tiempos de arranque en frío.

### Un service worker para la interfaz, nunca para los datos

Lo que más pesa en un arranque en frío es descargar el bundle cada vez, y por más que lo recorte, esa descarga no desaparece. Con un service worker (un script que el navegador guarda y que puede responder sin red), sí. Está hecho con `vite-plugin-pwa` y guarda por adelantado solo la interfaz: el JavaScript y el CSS de cada chunk, `index.html`, los iconos, el manifest y la fuente latina. El panel abre desde el disco.

La API del panel devuelve conversaciones de pacientes: nombres, teléfonos y mensajes. Nada de eso se guarda en caché. Esta es la primera configuración:

```ts
import type { VitePWAOptions } from "vite-plugin-pwa";

/** El service worker del panel: guarda la interfaz, nunca la API. */
export const pwaOptions: Partial<VitePWAOptions> = {
  // Una versión nueva muestra un aviso y espera al usuario: recargar
  // por su cuenta perdería una respuesta a medio escribir.
  registerType: "prompt",
  // Un componente de React registra el worker; no se inyecta nada.
  injectRegister: false,
  // El manifest ya vive en public/: iOS lo lee al instalar.
  manifest: false,
  workbox: {
    globPatterns: ["**/*.{js,css,html,png,woff2,webmanifest}"],
    navigateFallback: "index.html",
    // Estas rutas son del Worker, no del panel.
    navigateFallbackDenylist: [
      /^\/api(\/|$)/,
      /^\/webhook(\/|$)/,
      /^\/health(\/|$)/,
    ],
    // Sin reglas en ejecución: ninguna respuesta de la API llega al disco.
    runtimeCaching: [],
    cleanupOutdatedCaches: true,
  },
};
```

Para recibir Web Push, después cambié el service worker generado por uno propio (`injectManifest`). La regla no cambió: guarda el marco del panel y nunca una respuesta de la API.

El registro de la decisión enumera lo que descarté:

| Opción | Por qué la descarté |
| --- | --- |
| Guardar la caché de React Query en el local storage del navegador o en IndexedDB | La bandeja aparecería de inmediato con la última lista, pero las conversaciones de los pacientes se quedarían en un teléfono que se puede compartir o perder, incluso después de cerrar sesión |
| `stale-while-revalidate` para la API en el service worker | El mismo riesgo de privacidad, y además ignora los roles: una respuesta guardada para un rol podría llegarle a otra sesión en el mismo navegador |
| Un panel completo sin conexión, con una cola de respuestas | Una respuesta en cola podría salir después de que se cerró la ventana de atención de WhatsApp, o después de que el agente retomó la conversación. Solo el servidor puede decidir si una respuesta puede salir |
| Sin service worker, solo un bundle más pequeño | Ayuda, y de todos modos lo hice, pero cada arranque en frío sigue descargando el bundle |
| Actualizaciones automáticas (`autoUpdate`) | Siempre al día, pero recarga sin avisar a media conversación |

De esa elección salen dos cosas:

- **Sin conexión se ve el marco, no los datos.** Sin red, el panel abre su marco y un aviso de «Sin conexión». No hay conversaciones para leer ni una cola de respuestas. Ese es el precio de no guardar nada sensible.
- **Una prueba cuida la regla.** Una prueba de arquitectura falla si la configuración recibe una regla de caché en ejecución, o si una ruta de la API aparece en la lista de archivos guardados del `sw.js` ya construido.

### Cómo llega una versión nueva

Una página web está al día en cada carga. Una PWA instalada no: abre desde el disco y casi nunca se recarga. Por eso el Worker sirve `sw.js` con `max-age=0, must-revalidate`, lo que hace que el navegador busque un service worker nuevo cada vez que se abre el panel, y el panel vuelve a revisar cuando regresa a primer plano y cada hora.

Cuando despliego una versión nueva, el panel la encuentra en una de esas revisiones y muestra un aviso de «Nueva versión disponible» con dos botones:

- **Actualizar** activa el service worker nuevo y recarga el panel con la versión nueva.
- **Más tarde** cierra el aviso, y el panel sigue funcionando con la versión que tiene. La nueva entra la próxima vez que la app se cierre por completo y se abra, sin preguntar: ese es el ciclo normal de un service worker.

Una versión nueva nunca recarga el panel por su cuenta, a propósito. Una recarga automática mantiene a todos en la última versión, pero podría borrar la respuesta que alguien estaba escribiendo a media conversación.

Esa elección le pasa un costo al servidor. Un panel instalado puede quedarse un tiempo en una versión vieja, hasta que alguien toque «Actualizar» o vuelva a abrir la app, así que un cambio a la API del panel sigue siendo compatible con la versión anterior durante un release, o el panel viejo falla con un error visible. Y con dos pestañas abiertas en una computadora, actualizar una deja a la otra con el JavaScript viejo: un chunk que pida después, como el calendario, puede ya no existir. Eso pasa con cualquier despliegue, con o sin service worker. En ese caso el panel sí se recarga solo, una vez, porque sin ese archivo la pantalla tampoco abriría.

## Cuándo haría una app nativa

- Tus usuarios son el público en general, y te buscan en una tienda.
- Necesitas hardware al que la web no llega: Bluetooth, NFC, HealthKit.
- Los avisos con la app cerrada son el producto, no una comodidad.

Para una herramienta interna que usan pocas personas, volvería a empezar con una PWA bien optimizada. Si tomaste la decisión contraria en tu último proyecto, me gustaría saber qué requisito la decidió: escríbeme por correo o búscame en LinkedIn.

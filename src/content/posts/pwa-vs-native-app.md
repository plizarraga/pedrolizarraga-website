---
title: 'PWA vs native app: why I shipped nothing to the App Store'
summary: Why my WhatsApp agent's panel reaches the doctor's phone as a PWA, not a native app, what iOS charged for it, and how it opens from disk.
published: '2026-11-30'
updated: '2026-12-31'
caseStudy: ai-appointment-agent
tags:
  - Progressive Web Apps
  - Service workers
  - React
  - Vite
  - iOS
---

I built a WhatsApp agent that answers questions and books appointments for a dental clinic, in production since December 4, 2026. Its panel is where the clinic's team reads and answers the conversations: reception mostly from a computer, and the doctor from a phone. For the phone I had to choose between an app in the stores and a PWA, and I chose the PWA. This post covers why, what it cost on iOS, and what I did so it feels like an app without keeping patient data on the phone.

The repository is private because it holds the clinic's data, so the facts come from its decision records and docs, and the sizes come from a production build of the panel on November 7.

## Why the team needs the panel on a phone

The agent uses Meta's official WhatsApp Cloud API without coexistence. Coexistence, where the same number keeps working in the WhatsApp Business app, requires being a Meta Tech Provider, and I am not one. So when the clinic's number moved to the Cloud API, it stopped working in the WhatsApp Business app, and the panel replaced it: it is now the only place where a person can answer a patient.

Reception works from a computer most of the day. The phone version is mainly for the doctor, who checks conversations and the calendar at any hour. I wanted that phone to get the best experience I could build.

## Three options

| Option | What it gives | What it costs |
| --- | --- | --- |
| Native apps for iOS and Android, in Swift and Kotlin | The most polished experience | Two more apps to maintain, and every release waits for Apple's and Google's review |
| A cross-platform app, in React Native or Flutter | One codebase for both stores | Still a second codebase next to the web panel, and every release still waits for Apple's and Google's review |
| A PWA | The same React and Vite panel, installed on the home screen | The limits of the web, and the rules of iOS |

## Why the PWA won

- **The panel needs nothing native.** It answers messages and moves appointments. What stays native-only, or only half there on the web, is things like Bluetooth, NFC, HealthKit, home screen widgets, and work in the background: Safari has no Web Bluetooth, Web NFC only exists in Chrome for Android, and HealthKit is only for native apps. The panel uses none of them.
- **A few people use it, and none of them will look for it in a store.** A store listing helps strangers find an app. This one has no strangers.
- **One codebase.** The panel is React and Vite, served as static files by the same Cloudflare Worker that runs the agent. The reception computer and the doctor's phone run the same build.
- **Releases wait for nobody.** A fix goes out with the next deploy, without a review from Apple or Google.

## What it cost

### Notices with the panel closed took a second round

When I first published this post, the notices only worked with the panel open: a beep and a browser notification with the contact's name, never the message text. With the panel closed, nothing arrived.

That changed on December 8, 2026. The Worker now sends a Web Push notice to each device where someone turned the notices on, even with the phone locked. On iOS it comes with one more condition: Web Push reaches a web app only after it is added to the home screen, which iOS supports since version 16.4. I tested it on real iPhones with the PWA installed.

It has a privacy cost. The contact's name now leaves my server through the push services of Apple, Google, and Mozilla. It travels encrypted, so they can't read it, but they do know when a notice reaches a device.

### iOS fights back

**The manifest is read once.** Without `display: standalone` in the manifest, iOS opens the home screen icon as a Safari page, address bar included. And iOS reads the manifest only when the icon is added: after any change, the icon has to be deleted and added again.

**iOS 26 blurred the top of the panel.** From iOS 26, the top edge of a home screen web app is blurred unless a `fixed` or `sticky` element with a background sits there, almost as wide as the screen and more than 10 px tall. The rule lives in WebKit, in `LocalFrameView::fixedContainerEdges`. With such an element, iOS paints its color under the status bar instead of the blur.

The values iOS reports are not the obvious ones. On an iPhone 13 Pro, the viewport started below the status bar (`innerHeight` 797 of 844), and `env(safe-area-inset-top)` was 0 even with `viewport-fit=cover`, which did give the bottom tab bar its 34 px. The fix: on phones, a fixed strip at the top, 12 px plus that safe area, painted the color of the screen under it.

**Only a real iPhone tells the truth.** Chromium, which takes my automated screenshots, emulates neither `env(safe-area-inset-*)` nor that blur, and it does not reproduce everything iOS does with a service worker. Every change to the safe areas or the service worker is tested in staging, on a real iPhone with the PWA installed, before it reaches production.

## Making it feel like an app

An installed app opens at once. A web page downloads itself on every cold start: the panel's single bundle was about 1.1 MB, and on a phone with a bad signal, tapping the home screen icon looked like a blank screen. I worked on that in two steps.

### A smaller first download

The calendar, built on FullCalendar, and the local playground left the first bundle. Each loads with `React.lazy` behind a skeleton with its own shape, and the playground does not ship to production at all. The Roboto font kept only its Latin subset, which covers all of Spanish.

Measured on the production build of November 7, uncompressed, with gzip in parentheses:

| File | Before (KB) | After (KB) |
| --- | --- | --- |
| First bundle (`index-*.js`) | 1067 (322 gzip) | 731 (229 gzip) |
| Calendar | Inside the first bundle | 338 (95 gzip), when opened |
| First CSS | 112 | 89, plus 19 for the calendar when opened |
| Fonts | 9 files, about 231 | 1 file (Latin), 43 |

My target was 400 KB uncompressed, and I did not reach it. What is left is the floor of the panel, not a heavy screen: of the source in the bundle, `react-dom` is 27 % and `react-router` 16 %. Reaching 400 KB would mean changing the router or the server-state library, and that is not worth it. In gzip, which is what crosses the network, it is 229 KB. An architecture test keeps it from growing back: it fails when the first scripts pass a budget set just above today's size.

I skipped the baseline with Lighthouse and the iPhone, so I have sizes to show, not cold-start times.

### A service worker for the shell, never for the data

What weighs most on a cold start is downloading the bundle every time, and no amount of trimming removes that download. A service worker does. It is built with `vite-plugin-pwa` and precaches only the shell: the JavaScript and CSS of every chunk, `index.html`, the icons, the manifest, and the Latin font. The panel opens from disk.

The panel's API returns patients' conversations: names, phone numbers, and messages. None of it is cached. This is the first configuration, translated:

```ts
import type { VitePWAOptions } from "vite-plugin-pwa";

/** The panel's service worker: precache the shell, never the API. */
export const pwaOptions: Partial<VitePWAOptions> = {
  // A new version shows a toast and waits for the user: a reload
  // on its own would lose a half-written reply.
  registerType: "prompt",
  // A React component registers the worker; nothing is injected.
  injectRegister: false,
  // The manifest already lives in public/: iOS reads it on install.
  manifest: false,
  workbox: {
    globPatterns: ["**/*.{js,css,html,png,woff2,webmanifest}"],
    navigateFallback: "index.html",
    // These routes belong to the Worker, not to the panel.
    navigateFallbackDenylist: [
      /^\/api(\/|$)/,
      /^\/webhook(\/|$)/,
      /^\/health(\/|$)/,
    ],
    // No runtime rules: no API response ever reaches the disk.
    runtimeCaching: [],
    cleanupOutdatedCaches: true,
  },
};
```

To receive Web Push, I later replaced the generated service worker with one of my own (`injectManifest`). The rule did not change: it precaches the shell and never stores an API response.

The decision record lists what I ruled out:

| Option | Why I ruled it out |
| --- | --- |
| Persist React Query's cache in the browser's local storage or IndexedDB | The inbox would appear at once with the last list, but patients' conversations would stay on a phone that can be shared or lost, even after logging out |
| `stale-while-revalidate` for the API in the service worker | The same privacy risk, and it ignores roles: a response cached for one role could be served to another session in the same browser |
| A full offline panel with a queue of replies | A queued reply could go out after WhatsApp's customer service window closed, or after the agent took the conversation back. Only the server can decide whether a reply can go out |
| No service worker, only a smaller bundle | It helps, and I did it anyway, but every cold start still downloads the bundle |
| Automatic updates (`autoUpdate`) | Always up to date, but it reloads without warning in the middle of a conversation |

Two things follow from that choice:

- **Offline shows the frame, not the data.** Without a network, the panel opens its frame and a "No connection" notice. There are no conversations to read offline and no queue of replies. That is the price of storing nothing sensitive.
- **A test guards the rule.** An architecture test fails if the configuration gets a runtime caching rule, or if an API route shows up in the precache of the built `sw.js`.

### How a new version arrives

A web page is up to date on every load. An installed PWA is not: it opens from disk, and it rarely reloads. So the Worker serves `sw.js` with `max-age=0, must-revalidate`, which makes the browser look for a new service worker every time the panel opens, and the panel checks again when it comes back to the foreground and every hour.

When I deploy a new version, the panel finds it on one of those checks and shows a "New version available" notice with two buttons:

- **Update** activates the new service worker and reloads the panel with the new version.
- **Later** closes the notice, and the panel keeps working on the version it has. The new one takes over the next time the app is fully closed and opened, without asking: that is the normal cycle of a service worker.

A new version never reloads the panel on its own, on purpose. An automatic reload keeps everyone on the latest version, but it could wipe out the reply someone was typing in the middle of a conversation.

That choice moves a cost to the server. An installed panel can stay on an old version for a while, until someone taps "Update" or reopens the app, so a change to the panel's API stays backward compatible for one release, or the old panel fails with a visible error. And with two tabs open on a computer, updating one leaves the other on the old JavaScript: a lazy chunk it asks for later, such as the calendar, may no longer exist. That happens with any deploy, with or without a service worker. In that case the panel does reload by itself, once, because without that file the screen would not open anyway.

## When I would build a native app

- Your users are the general public, and they look for you in a store.
- You need hardware the web does not reach: Bluetooth, NFC, HealthKit.
- Notices with the app closed are the product, not a convenience.

For an internal tool used by a few people, I would start with a well-optimized PWA again. If you made the opposite call on your last project, I would like to know which requirement decided it: email me or find me on LinkedIn.

// Checks the built site in `dist/` for the things that silently break search and LLM discovery.
// Run after `astro build`: `node scripts/check-dist.mjs [distDir]`. Exits 1 when any check fails.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dist = resolve(root, process.argv[2] ?? 'dist');

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 160;
const MAX_KEYWORD = 30;
/** Bitter and Atkinson Hyperlegible Next, upright: the two files every page needs (src/layouts/BaseLayout.astro). */
const PRELOADED_FONTS = 2;
/** Google's structured data reports flag a date without a time and offset ("2026-11-11") as invalid. */
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const DATE_KEYS = ['datePublished', 'dateModified'];
/** The Spanish site lives under this path; every other page is in English (src/lib/i18n/languages.ts). */
const SPANISH_ROOT = '/es';
/** What a link from a Spanish page says when it leads to a page that is only in English. */
const ENGLISH_ONLY_NOTE = 'en inglés';
/** The pages that stay in English on purpose (README "Two languages"). Every other page needs its Spanish version. */
const ENGLISH_ONLY = ['/404', '/blog/state-machine-to-guarded-agent'];

const failures = [];
const fail = (where, message) => failures.push(`${where}: ${message}`);

const read = (path) => readFileSync(path, 'utf8');
const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });

if (!existsSync(dist)) {
  console.error(`check-dist: ${dist} does not exist. Run \`astro build\` first.`);
  process.exit(1);
}

// `site` in astro.config.mjs is the single source of the production URL (src/lib/site.ts reads it).
const site = read(join(root, 'astro.config.mjs')).match(/site:\s*'([^']+)'/)?.[1];
if (!site) {
  console.error('check-dist: no `site` found in astro.config.mjs.');
  process.exit(1);
}

const all = files(dist).map((path) => '/' + relative(dist, path));
const exists = new Set(all);
const pages = all.filter((path) => path.endsWith('.html'));
const routeOf = (page) => page.replace(/\.html$/, '').replace(/\/index$/, '') || '/';

const decode = (text) => text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const meta = (html, key) =>
  html.match(new RegExp(`<meta[^>]+(?:name|property)="${key}"[^>]+content="([^"]*)"`))?.[1] ??
  html.match(new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:name|property)="${key}"`))?.[1];

/** Every value under `key` anywhere in a JSON-LD tree, including inside `@graph`. */
const valuesOf = (node, key) =>
  Array.isArray(node)
    ? node.flatMap((item) => valuesOf(item, key))
    : node && typeof node === 'object'
      ? Object.entries(node).flatMap(([k, v]) => (k === key ? [v] : valuesOf(v, key)))
      : [];

const isSpanish = (route) => route === SPANISH_ROOT || route.startsWith(`${SPANISH_ROOT}/`);
const englishRoute = (route) => (isSpanish(route) ? route.slice(SPANISH_ROOT.length) || '/' : route);
const spanishRoute = (route) => (isSpanish(route) ? route : route === '/' ? SPANISH_ROOT : `${SPANISH_ROOT}${route}`);
const routes = new Set(pages.map(routeOf));
const textOf = (html) => decode(html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
const attribute = (attrs, name) => attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];

// The Headline is worded identically wherever Pedro's identity appears, in both languages (GLOSSARY.md). Its source is
// `profile.headline` in src/data/cv.ts, which src/components/identity/Headline.astro renders on each home page as
// `<p class="headline …">`, with each side of "|" in its own span: read its text without the tags.
const headlineOf = (html) => textOf(html.match(/<p class="headline(?:\s[^"]*)?"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
const headline = exists.has('/index.html') ? headlineOf(read(join(dist, 'index.html'))) : '';
if (!headline) fail('/index.html', 'no <p class="headline"> to read the Headline from');
for (const page of pages.filter((page) => ['/', SPANISH_ROOT].includes(routeOf(page)))) {
  const html = read(join(dist, page));
  if (headlineOf(html) !== headline) fail(page, `the Headline reads "${headlineOf(html)}", expected "${headline}"`);
  if (!decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').includes(headline)) {
    fail(page, `<title> does not contain the Headline verbatim: "${headline}"`);
  }
}

/**
 * The language of a page and its pair in the other one: `<html lang>`, `hreflang` alternates that name the same three
 * URLs on both pages, the visible language link in the header and the footer (once on the Links page, which has
 * neither), and, on a Spanish page, links that go to the Spanish version when there is one and say so when there is not.
 */
function checkLanguage(where, route, html) {
  const lang = isSpanish(route) ? 'es' : 'en';
  const htmlLang = html.match(/<html[^>]+lang="([^"]*)"/)?.[1];
  if (htmlLang !== lang) fail(where, `<html lang> is "${htmlLang}", expected "${lang}"`);

  const english = englishRoute(route);
  const spanish = spanishRoute(route);
  if (lang === 'es' && !routes.has(english)) fail(where, `is a translation of ${english}, which does not exist`);
  const paired = routes.has(english) && routes.has(spanish);
  if (lang === 'en' && !paired && !ENGLISH_ONLY.includes(route)) fail(where, `has no Spanish version at ${spanish}`);
  if (paired && ENGLISH_ONLY.includes(english)) fail(where, `${english} is listed in ENGLISH_ONLY and has a Spanish version`);

  const alternates = [...html.matchAll(/<link([^>]+hreflang=[^>]*)>/g)].map(([, a]) => `${attribute(a, 'hreflang')} ${attribute(a, 'href')}`);
  const url = (path) => new URL(path, site).href;
  const expected = paired ? [`en ${url(english)}`, `es ${url(spanish)}`, `x-default ${url(english)}`] : [];
  if (alternates.sort().join() !== expected.join()) {
    fail(where, `hreflang alternates are [${alternates.join(', ')}], expected [${expected.join(', ')}]`);
  }

  const other = lang === 'es' ? 'en' : 'es';
  const links = [...html.matchAll(/<a\s([^>]*)>([\s\S]*?)<\/a>/g)].map(([, attrs, inner]) => ({ attrs, text: textOf(inner) }));
  const isLanguageLink = ({ attrs }) => attribute(attrs, 'lang') === other && attribute(attrs, 'hreflang') === other;
  const targets = links.filter(isLanguageLink).map(({ attrs }) => attribute(attrs, 'href'));
  const target = lang === 'es' ? english : spanish;
  const wanted = !paired ? 0 : html.includes('<footer class="site-footer"') ? 2 : 1;
  if (targets.length !== wanted || targets.some((href) => href !== target)) {
    fail(where, `language links are [${targets.join(', ')}], expected ${wanted ? `${wanted} to ${target}` : 'none'}`);
  }

  if (lang === 'en') return;
  for (const link of links.filter((link) => !isLanguageLink(link))) {
    const href = (attribute(link.attrs, 'href') ?? '').split(/[#?]/)[0];
    if (href.endsWith('.pdf') && !link.text.includes(ENGLISH_ONLY_NOTE)) fail(where, `links to ${href} without saying "${ENGLISH_ONLY_NOTE}": "${link.text}"`);
    if (href.endsWith('.md') && !isSpanish(href)) fail(where, `links to the English Markdown copy ${href}`);
    if (!routes.has(href) || isSpanish(href)) continue;
    if (routes.has(spanishRoute(href))) fail(where, `links to ${href}, which has a Spanish version`);
    else if (!link.text.includes(ENGLISH_ONLY_NOTE)) fail(where, `links to the English page ${href} without saying "${ENGLISH_ONLY_NOTE}": "${link.text}"`);
  }
}

/**
 * What a translation must keep from its English source, read from the Markdown copies: the sections, in order and at the
 * same heading level, and what each one holds. Each section starts at its heading, the first one at the page title.
 */
function sectionsOf(markdown) {
  const sections = [];
  let inCode = false;
  for (const line of markdown.split('\n')) {
    const heading = !inCode && line.match(/^(#+) (.+)/);
    if (heading) {
      sections.push({ title: heading[2], level: heading[1].length, holds: { bullets: 0, steps: 0, 'code blocks': 0, 'table rows': 0, paragraphs: 0 } });
      continue;
    }
    const { holds } = sections.at(-1) ?? { holds: {} };
    if (line.startsWith('```')) {
      if (!inCode) holds['code blocks'] += 1;
      inCode = !inCode;
    } else if (inCode || !line.trim()) continue;
    else if (/^\s*- /.test(line)) holds.bullets += 1;
    else if (/^\s*\d+\. /.test(line)) holds.steps += 1;
    else if (line.startsWith('|')) holds['table rows'] += 1;
    else holds.paragraphs += 1;
  }
  return sections;
}

/** Every figure with how often it appears ("318" → 2). Digits that belong to a name, such as "D1", are not figures. */
function figureCounts(markdown) {
  const counts = new Map();
  for (const [figure] of markdown.matchAll(/(?<![\p{L}\d.,])\d+(?:[.,]\d+)*/gu)) counts.set(figure, (counts.get(figure) ?? 0) + 1);
  return counts;
}

/** A translation is complete: the same sections as its English source, each with as much in it, and the same figures. */
function checkTranslation(copy, source) {
  const [translated, english] = [copy, source].map((path) => read(join(dist, path)));
  const [sections, expected] = [sectionsOf(translated), sectionsOf(english)];
  const outline = (list) => list.map(({ level }) => level).join();
  if (outline(sections) !== outline(expected)) {
    fail(copy, `has ${sections.length} headings of levels ${outline(sections)}, its English source ${expected.length} of levels ${outline(expected)}`);
  } else {
    for (const [index, { title, holds }] of expected.entries()) {
      for (const [name, count] of Object.entries(holds)) {
        const found = sections[index].holds[name];
        if (found !== count) fail(copy, `"${sections[index].title}" has ${found} ${name}, "${title}" in English has ${count}`);
      }
    }
  }
  const [figures, expectedFigures] = [figureCounts(translated), figureCounts(english)];
  for (const figure of new Set([...figures.keys(), ...expectedFigures.keys()])) {
    const [count, wanted] = [figures.get(figure) ?? 0, expectedFigures.get(figure) ?? 0];
    if (count !== wanted) fail(copy, `has the figure ${figure} ${count} time(s), its English source ${wanted}`);
  }
}

/** Every `url()` in the CSS points at a file in dist, never at another host such as Google Fonts. */
function checkCssUrls(where, css) {
  for (const [, url] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    if (!url.startsWith('data:') && !exists.has(url.split(/[#?]/)[0])) fail(where, `CSS loads a file that is not in dist: ${url}`);
  }
  if (/@import/.test(css)) fail(where, 'CSS has an @import');
}

for (const page of pages) {
  const html = read(join(dist, page));
  const where = page;
  const route = routeOf(page);
  const isNotFound = page === '/404.html';

  checkLanguage(where, route, html);

  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) fail(where, `expected one <h1>, found ${h1Count}`);

  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (!title) fail(where, 'missing <title>');
  else if (title.length > MAX_TITLE) fail(where, `title is ${title.length} characters, over ${MAX_TITLE}: "${title}"`);

  const description = decode(meta(html, 'description') ?? '');
  if (!description) fail(where, 'missing meta description');
  else if (description.length > MAX_DESCRIPTION) fail(where, `description is ${description.length} characters, over ${MAX_DESCRIPTION}`);

  const canonical = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/)?.[1];
  if (isNotFound) {
    if (canonical) fail(where, 'the 404 page must not have a canonical');
    if (meta(html, 'robots') !== 'noindex') fail(where, 'the 404 page must be noindex');
  } else {
    if (canonical !== new URL(route, site).href) fail(where, `canonical is ${canonical}, expected ${new URL(route, site).href}`);
    if (meta(html, 'robots')?.includes('noindex')) fail(where, 'indexable page is marked noindex');
  }

  const ogImage = meta(html, 'og:image');
  if (!ogImage) fail(where, 'missing og:image');
  else if (!ogImage.startsWith(site)) fail(where, `og:image is not on ${site}: ${ogImage}`);
  else if (!exists.has(new URL(ogImage).pathname)) fail(where, `og:image file is missing from dist: ${ogImage}`);
  if (headline && !decode(meta(html, 'og:image:alt') ?? '').includes(headline)) fail(where, `og:image:alt does not contain the Headline verbatim: "${headline}"`);

  for (const [, raw] of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(raw);
      for (const keyword of data.keywords ?? []) {
        if (keyword.length > MAX_KEYWORD || keyword.includes(',')) fail(where, `JSON-LD keyword is a sentence, not a keyword: "${keyword}"`);
      }
      for (const key of DATE_KEYS) {
        for (const value of valuesOf(data, key)) {
          if (typeof value !== 'string' || !ISO_DATETIME.test(value)) fail(where, `JSON-LD ${key} needs a date, time, and offset: ${JSON.stringify(value)}`);
        }
      }
    } catch (error) {
      fail(where, `JSON-LD does not parse: ${error.message}`);
    }
  }

  // The footer says "No cookies". The only script the site ships is inline JSON-LD; Cloudflare Web
  // Analytics (cookieless) is injected at the edge, so it never appears in dist.
  for (const [, attrs] of html.matchAll(/<script([^>]*)>/g)) {
    if (!/type="application\/ld\+json"/.test(attrs) || /\bsrc=/.test(attrs)) fail(where, `unexpected <script>, breaks the "No cookies" footer: <script${attrs}>`);
  }
  if (/document\.cookie|localStorage|sessionStorage/.test(html)) fail(where, 'the HTML touches cookies or web storage, breaks the "No cookies" footer');

  // A source comment in a component leaks into the page of every route that uses it.
  if (html.includes('<!--')) fail(where, 'the HTML contains a comment');

  for (const [, href] of html.matchAll(/<a[^>]+href="(\/[^"]*)"/g)) {
    const path = href.split(/[#?]/)[0];
    if (path === '/' || exists.has(path) || exists.has(`${path}.html`)) continue;
    fail(where, `broken internal link: ${href}`);
  }

  // Same-page links, such as a post's table of contents, must land on an element with that id.
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));
  for (const [, id] of html.matchAll(/<a[^>]+href="#([^"]+)"/g)) {
    if (!ids.has(decodeURIComponent(id))) fail(where, `same-page link has no target: #${id}`);
  }

  // Head resources (icons, Markdown alternate) the page points at.
  for (const [, href] of html.matchAll(/<link[^>]+href="(\/[^"]*)"/g)) {
    if (!exists.has(href.split(/[#?]/)[0])) fail(where, `<link> points at a file missing from dist: ${href}`);
  }

  // Fonts are self-hosted: only the two files every page needs are preloaded, and each file a page can load is in dist.
  const fontPreloads = (html.match(/<link[^>]+as="font"[^>]*>/g) ?? []).length;
  if (fontPreloads !== PRELOADED_FONTS) fail(where, `expected ${PRELOADED_FONTS} preloaded fonts, found ${fontPreloads}`);
  checkCssUrls(where, [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => css).join('\n'));
}
for (const sheet of all.filter((path) => path.endsWith('.css'))) checkCssUrls(sheet, read(join(dist, sheet)));

// Browsers, feed readers and link previews request these at the root even when no page links them.
for (const icon of ['/favicon.ico', '/apple-touch-icon.png']) {
  if (!exists.has(icon)) fail(icon, 'missing from dist (run `pnpm icons`)');
}

// Every indexable page is in the sitemap, and nothing else is.
const sitemapPath = '/sitemap-0.xml';
if (!exists.has(sitemapPath)) {
  fail(sitemapPath, 'missing from dist');
} else {
  const listed = new Set([...read(join(dist, sitemapPath)).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  const expected = new Set(pages.filter((page) => page !== '/404.html').map((page) => new URL(routeOf(page), site).href));
  for (const url of expected) if (!listed.has(url)) fail(sitemapPath, `missing page ${url}`);
  for (const url of listed) if (!expected.has(url)) fail(sitemapPath, `lists ${url}, which is not a page`);
}

// Every Markdown copy points at its HTML page as canonical (see "Configuration" in the README).
const headers = exists.has('/_headers') ? read(join(dist, '_headers')) : '';
for (const copy of all.filter((path) => path.endsWith('.md'))) {
  const html = copy.replace(/\.md$/, '');
  const rule = headers.split(/\n(?=\S)/).find((block) => block.startsWith(copy + '\n'));
  if (!exists.has(`${html}.html`)) fail(copy, `has no HTML page at ${html}`);
  if (isSpanish(html) && exists.has(englishRoute(copy))) checkTranslation(copy, englishRoute(copy));
  if (!isSpanish(html) && routes.has(spanishRoute(html)) && !exists.has(spanishRoute(copy))) fail(copy, `has no Spanish copy at ${spanishRoute(copy)}`);
  if (!rule?.includes(`Link: <${new URL(html, site).href}>; rel="canonical"`)) fail('_headers', `no canonical Link rule for ${copy}`);
}

// llms.txt only links to files the site serves, and lists every Markdown copy, in both languages.
if (exists.has('/llms.txt')) {
  const index = read(join(dist, 'llms.txt'));
  for (const copy of all.filter((path) => path.endsWith('.md'))) {
    if (!index.includes(`](${new URL(copy, site).href})`)) fail('llms.txt', `does not list ${copy}`);
  }
  for (const [, url] of index.matchAll(/\]\((https?:\/\/[^)]+)\)/g)) {
    if (!url.startsWith(site)) continue;
    const path = new URL(url).pathname;
    if (!exists.has(path) && !exists.has(`${path}.html`)) fail('llms.txt', `links to ${url}, which is not in dist`);
  }
}

if (failures.length > 0) {
  console.error(`check-dist: ${failures.length} problem${failures.length === 1 ? '' : 's'} in ${dist}\n`);
  for (const message of failures) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`check-dist: ${pages.length} pages OK`);

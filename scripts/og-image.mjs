// Renders public/og-v6.png, the 1200×630 image shown when a page is shared and as the search result thumbnail.
// Run with `pnpm og-image` after changing the name, Headline, photo, fonts, or site colors, and bump the version in the
// file name (here and in src/lib/site.ts) so search engines and social sites fetch the new image instead of a cached one.
// og-photo.jpg is the LinkedIn profile photo cropped to head and shoulders, at twice the panel size.
// The page is drawn in Chromium with the site's own font files, so the image looks the same on every computer.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { launchChromium } from './lib/serve-dist.mjs';

const output = fileURLToPath(new URL('../public/og-v6.png', import.meta.url));
const dataUrl = (path, type) => `data:${type};base64,${readFileSync(new URL(path, import.meta.url)).toString('base64')}`;
const fontFace = (family, file, weights) =>
  `@font-face { font-family: '${family}'; src: url(${dataUrl(`../src/assets/fonts/${file}`, 'font/woff2')}) format('woff2'); font-weight: ${weights}; }`;

/** Width of the photo panel on the right edge. The text sits large on the left so it stays legible as a thumbnail. */
const PANEL = 440;

const html = `<!doctype html>
<meta charset="utf-8">
<style>
  ${fontFace('Bitter', 'bitter/bitter-latin-wght-normal.woff2', '100 900')}
  ${fontFace('Atkinson Hyperlegible Next', 'atkinson-hyperlegible-next/atkinson-hyperlegible-next-latin-wght-normal.woff2', '200 800')}
  ${fontFace('JetBrains Mono', 'jetbrains-mono/jetbrains-mono-latin-wght-normal.woff2', '100 800')}
  body { margin: 0; width: 1200px; height: 630px; background: #f9fbfb; color: #0f1e26; }
  .text { position: absolute; left: 80px; top: 0; height: 630px; display: flex; flex-direction: column; justify-content: center; }
  .name { font: 800 116px/1.04 'Bitter'; letter-spacing: -0.012em; width: max-content; }
  /* The brand's ruler, as long as the name above it. */
  .ruler { position: relative; height: 12px; margin: 30px 0 34px; border: 4px solid #0a6c74; border-top: 0; }
  .ruler::after { content: ''; position: absolute; left: calc(50% - 2px); bottom: 0; width: 4px; height: 5px; background: #0a6c74; }
  .headline { font: 600 35px/1.2 'Atkinson Hyperlegible Next'; }
  .site { margin-top: 44px; font: 600 30px/1.2 'JetBrains Mono'; letter-spacing: -0.02em; color: #0a6c74; }
  img { position: absolute; right: 0; top: 0; width: ${PANEL}px; height: 630px; object-fit: cover; object-position: top; }
</style>
<div class="text">
  <div class="name">Pedro<br>Lizárraga<div class="ruler"></div></div>
  <div class="headline">Senior Software Engineer | Full-Stack</div>
  <div class="site">pedrolizarraga.com</div>
</div>
<img src="${dataUrl('og-photo.jpg', 'image/jpeg')}" alt="">`;

const browser = await launchChromium('og-image');
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(async () => {
  await Promise.all([...document.fonts].map((font) => font.load()));
  await Promise.all([...document.images].map((image) => image.decode()));
});
const png = await page.screenshot();
await browser.close();

await sharp(png).png({ palette: true, quality: 90 }).toFile(output);
console.log(`Wrote ${output}`);

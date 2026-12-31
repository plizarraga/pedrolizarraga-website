// @ts-check
import { defineConfig, envField, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';

export default defineConfig({
  site: 'https://pedrolizarraga.com',
  // Pages build to `experience.html` and are served at `/experience`, without a trailing slash.
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
  // Self-hosted fonts (Latin subset, SIL Open Font License next to each file): Astro writes them to `_astro/fonts/` with
  // hashed names. `<Font />` in BaseLayout.astro declares them, and global.css says where each one goes. Bitter and
  // Atkinson Hyperlegible Next also get a local fallback with their metrics, so the swap barely moves the page.
  // JetBrains Mono needs none: the system monospace fonts are as wide as it is, and they draw the arrows it lacks.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Bitter',
      cssVariable: '--font-title',
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [{ src: ['./src/assets/fonts/bitter/bitter-latin-wght-normal.woff2'], weight: '100 900', style: 'normal' }],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Atkinson Hyperlegible Next',
      cssVariable: '--font-text',
      fallbacks: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/atkinson-hyperlegible-next/atkinson-hyperlegible-next-latin-wght-normal.woff2'],
            weight: '200 800',
            style: 'normal',
          },
          {
            src: ['./src/assets/fonts/atkinson-hyperlegible-next/atkinson-hyperlegible-next-latin-wght-italic.woff2'],
            weight: '200 800',
            style: 'italic',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'JetBrains Mono',
      cssVariable: '--font-mono',
      fallbacks: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      optimizedFallbacks: false,
      options: {
        variants: [
          { src: ['./src/assets/fonts/jetbrains-mono/jetbrains-mono-latin-wght-normal.woff2'], weight: '100 800', style: 'normal' },
        ],
      },
    },
  ],
  env: {
    schema: {
      // Set by `pnpm run deploy`: leave Scheduled posts (published after today) out of the production build.
      HIDE_SCHEDULED: envField.boolean({ context: 'server', access: 'public', default: false }),
    },
  },
  markdown: {
    // Keep straight quotes and hyphens exactly as written in the case studies.
    processor: satteri({ features: { smartPunctuation: false } }),
    // Shiki with a light and a dark theme, switched by `prefers-color-scheme` like the rest of the site (see `.post pre`
    // in global.css). `defaultColor: false` emits only CSS variables, so the block keeps the site's background. The
    // themes are picked for contrast on that background: comments in `github-dark` and `github-light-default` fail it.
    syntaxHighlight: 'shiki',
    shikiConfig: {
      themes: { light: 'github-light-high-contrast', dark: 'github-dark-default' },
      defaultColor: false,
    },
  },
});

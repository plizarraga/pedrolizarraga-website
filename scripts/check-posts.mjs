// Checks the Markdown source of every post in src/content/posts, translations in es/ included, against README "Post format": rules the built HTML
// can no longer show, such as a code block without a language or a diagram without dark-mode colors. Exits 1 on any failure.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';

/** Longest line inside a code block, so it fits a desktop page without scrolling. */
const MAX_CODE_LINE = 80;
/** Largest diagram file, so a post stays light. */
const MAX_IMAGE_BYTES = 20_000;
/** A Markdown image, `![alt](src)`. */
const IMAGE = /!\[([^\]]*)\]\(([^)]*)\)/g;

const root = new URL('../', import.meta.url).pathname;
const dir = join(root, 'src/content/posts');
const failures = [];

/** A post image is an SVG diagram in the post's own folder, with alt text and its own dark-mode colors. */
function checkImage(where, slug, alt, src) {
  const prefix = `@/assets/post/${slug}/`;
  if (!alt.trim()) failures.push(`${where}: an image needs alt text that states what the diagram shows`);
  if (!src.startsWith(prefix) || !src.endsWith('.svg')) {
    failures.push(`${where}: a post image is an SVG diagram referenced as ${prefix}<name>.svg`);
    return;
  }
  const file = join(root, 'src', src.slice('@/'.length));
  if (!existsSync(file)) {
    failures.push(`${where}: ${src} does not exist`);
    return;
  }
  const bytes = statSync(file).size;
  if (bytes > MAX_IMAGE_BYTES) failures.push(`${where}: ${src} is ${bytes} bytes, over ${MAX_IMAGE_BYTES}`);
  if (!readFileSync(file, 'utf8').includes('prefers-color-scheme: dark')) {
    failures.push(`${where}: ${src} needs its own dark colors, in an @media (prefers-color-scheme: dark) rule`);
  }
}

for (const file of readdirSync(dir, { recursive: true }).filter((name) => name.endsWith('.md'))) {
  const slug = basename(file, '.md');
  const lines = readFileSync(join(dir, file), 'utf8').split('\n');
  let inCode = false;

  lines.forEach((line, index) => {
    const where = `src/content/posts/${file}:${index + 1}`;
    const fence = line.match(/^```(\S*)/);
    if (fence) {
      if (!inCode && !fence[1]) failures.push(`${where}: code block needs a language, such as \`\`\`ts, or \`\`\`text for output`);
      inCode = !inCode;
      return;
    }
    if (inCode) {
      if (line.length > MAX_CODE_LINE) failures.push(`${where}: code line is ${line.length} characters, over ${MAX_CODE_LINE}`);
      return;
    }
    if (/^# /.test(line)) failures.push(`${where}: a post has no \`#\` heading; the title comes from the frontmatter`);
    if (/<img\b/i.test(line)) failures.push(`${where}: use Markdown image syntax, \`![alt](src)\`, not <img>`);
    for (const [, alt, src] of line.matchAll(IMAGE)) checkImage(where, slug, alt, src);
  });

  if (inCode) failures.push(`src/content/posts/${file}: a code block is never closed`);
}

if (failures.length) {
  console.error(`check-posts: ${failures.length} problem(s)\n\n${failures.map((failure) => `  - ${failure}`).join('\n')}`);
  process.exit(1);
}
console.log('check-posts: every post OK');

// Builds everything on soheab.com/liquid-glass-navbar, the start page, the builder and the docs, from the navbar in this repository.
// `npm run build:site` builds the navbar first and writes site/dist. To try it elsewhere: `OUT=some/dir node site/build.mjs`.
import * as esbuild from 'esbuild';
import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { readApi } from './api-reference.mjs';
import { color, escape } from './src/docs/highlight.mjs';

const packageRoot = path.resolve(import.meta.dirname, '..');
const navbar = JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8'));
const api = await readApi(packageRoot);

// `OUT=some/dir node build.mjs` builds a preview there and leaves the live dist/ alone.
const preview = process.env.OUT && path.resolve(process.env.OUT);
process.chdir(import.meta.dirname);

const out = preview ?? 'dist.next';
const assets = path.join(out, 'assets');
await rm(out, { recursive: true, force: true });
await mkdir(assets, { recursive: true });

// Each page: its script entry, its HTML template, and where the HTML goes.
const pages = [
  { entry: 'src/start/start.ts', template: 'src/start/index.html', html: 'index.html' },
  { entry: 'src/app.ts', template: 'src/index.html', html: 'builder/index.html' },
  { entry: 'src/docs/docs.ts', template: 'src/docs/index.html', html: 'docs/index.html' },
  // No script of its own: only the docs' stylesheet.
  { entry: 'src/docs/docs.ts', template: 'src/docs/changelog-page.html', html: 'docs/changelog/index.html' },
];

const result = await esbuild.build({
  absWorkingDir: import.meta.dirname,
  entryPoints: [...new Set(pages.map((page) => page.entry))],
  bundle: true,
  splitting: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  outdir: assets,
  loader: { '.jpg': 'file', '.webp': 'file', '.woff2': 'file' },
  entryNames: '[name]-[hash]',
  chunkNames: '[name]-[hash]',
  metafile: true,
  logLevel: 'warning',
});
/** The chunks a script imports, and the chunks those import, so the browser fetches them all at once. */
function importsOf(file, found = new Set()) {
  for (const { path: chunk, kind } of result.metafile.outputs[file].imports) {
    if (kind !== 'import-statement' || found.has(chunk)) continue;
    found.add(chunk);
    importsOf(chunk, found);
  }
  return found;
}
/** The released versions in CHANGELOG.md. It only uses headings, lists, paragraphs, code, bold and links. */
function changelogHtml(markdown) {
  const inline = (text) => escape(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  const releases = markdown.split(/^## /m).slice(1).filter((part) => /^\[\d/.test(part)).map((part, index) => {
    const [, version, date] = part.match(/^\[([\d.]+)\] - (\S+)/);
    const body = part.slice(part.indexOf('\n')).trim().split(/\n\s*\n/).map((block) => {
      if (block.startsWith('### ')) return `<h3>${inline(block.slice(4))}</h3>`;
      if (block.startsWith('- ')) return `<ul>${block.split(/\n(?=- )/).map((item) => `<li>${inline(item.slice(2).replace(/\n\s*/g, ' '))}</li>`).join('')}</ul>`;
      return `<p>${inline(block)}</p>`;
    }).join('');
    const day = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));
    return `<details id="release-v${version}"${index ? '' : ' open'}><summary><strong>v${version}</strong> <time datetime="${date}">${day}</time></summary><div class="dd-release-notes">${body}</div></details>`;
  });
  return `<section id="changelog"><h1>Changelog</h1><div class="dd-changelog">${releases.join('')}</div></section>`;
}
const changelog = changelogHtml(await readFile(path.join(packageRoot, 'CHANGELOG.md'), 'utf8'));
const variables = await api.variables();
const exported = await api.exports();
const unescape = (html) => html.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&');
let attributes = 0;
/** Fills in the docs' own marks: folded reference, code and tables. */
const fill = (html) => html
  .replace(/\{\{api (.+?)\}\}/g, (_, text) => api.section(text))
  .replace('{{rest}}', () => api.rest())
  .replace(/\{\{attribute (.+?) :: (.+?)\}\}/g, (_, names, about) => {
    if (!names.startsWith('--')) attributes += names.split(', ').length;
    return `<div class="member"><dt class="names">${names.split(', ').map((name) => `<code>${escape(name)}</code>`).join(' ')}</dt><dd>${about}</dd></div>`;
  })
  .replace('{{ATTRIBUTE_COUNT}}', () => `${attributes} attributes`)
  .replace('{{VARIABLE_COUNT}}', `${variables.length} variables`)
  .replace('{{VARIABLES}}', variables.map((name) => `<code>${name}</code>`).join(' '))
  .replace('{{TYPE_COUNT}}', `${exported.count} names`)
  .replace('{{TYPES}}', () => exported.html)
  .replace(/<pre data-lang="(\w+)">([\s\S]*?)<\/pre>/g, (_, language, text) =>
    `<div class="code"><pre tabindex="0"><code>${color(unescape(text).replaceAll('{{NAVBAR_VERSION}}', navbar.version).trim(), language)}</code></pre><button type="button" class="copy">Copy</button></div>`);
for (const page of pages) {
  const [js, info] = Object.entries(result.metafile.outputs).find(([, output]) => output.entryPoint === page.entry);
  const target = path.join(out, page.html);
  const from = path.dirname(target);
  await mkdir(from, { recursive: true });
  const preload = [...importsOf(js)].map((chunk) => `<link rel="modulepreload" href="${path.relative(from, chunk)}">\n`).join('');
  const html = fill(await readFile(page.template, 'utf8'))
    .replace('{{APP_JS}}', path.relative(from, js))
    .replace('{{APP_CSS}}', path.relative(from, info.cssBundle))
    .replace('{{PRELOAD}}', preload)
    // As a function: release notes may contain `$&` and the like, which a replacement string would expand.
    .replace('{{CHANGELOG}}', () => changelog)
    .replaceAll('{{NAVBAR_VERSION}}', navbar.version);
  await writeFile(target, html);
}

for (const name of ['icon.svg', 'icon-180.png', 'icon-512.png', 'social.jpg']) await copyFile(`src/brand/${name}`, path.join(out, name));
await copyFile('src/docs/theme-bootstrap.js', path.join(out, 'docs/theme-bootstrap.js'));
// The settings page of the earlier docs.
await mkdir(path.join(out, 'docs/settings'), { recursive: true });
await writeFile(path.join(out, 'docs/settings/index.html'), '<!doctype html><meta charset="utf-8"><title>Moved</title><meta http-equiv="refresh" content="0; url=../"><a href="../">To the docs</a>');
await writeFile(path.join(out, 'docs/llms.txt'), (await readFile('src/docs/llms.txt', 'utf8')).replaceAll('{{NAVBAR_VERSION}}', navbar.version));

if (!preview) {
  // Swap the finished build in so the live site never serves a partial one.
  await rm('dist.old', { recursive: true, force: true });
  await rename('dist', 'dist.old').catch(() => {});
  await rename(out, 'dist');
  await rm('dist.old', { recursive: true, force: true });
}

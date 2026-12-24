import * as esbuild from 'esbuild';
import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderApiReference } from './scripts/api-reference.mjs';

const packageRoot = path.dirname(path.dirname(fileURLToPath(import.meta.resolve('@soheab-com/liquid-glass-navbar'))));
const navbar = JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8'));
const release = JSON.parse(await readFile('src/docs/release.json', 'utf8'));
if (release.version !== navbar.version) throw new Error('Docs release metadata must match the installed navbar version.');
const api = await renderApiReference(packageRoot);

// `OUT=some/dir node build.mjs` builds a preview there and leaves the live dist/ alone.
const preview = process.env.OUT;
const out = preview ?? 'dist.next';
const assets = path.join(out, 'assets');
await rm(out, { recursive: true, force: true });
await mkdir(assets, { recursive: true });

// Each page: its script entry, its HTML template, and where the HTML goes.
const pages = [
  { entry: 'src/app.ts', template: 'src/index.html', html: 'index.html' },
  { entry: 'src/docs/docs.ts', template: 'src/docs/index.html', html: 'docs/index.html' },
  { entry: 'src/docs/settings.ts', template: 'src/docs/settings/index.html', html: 'docs/settings/index.html' },
];

// `import source from './x.ts?raw'` gives a file's text: the docs show each example's real source.
const raw = {
  name: 'raw',
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, (args) => ({ path: path.resolve(args.resolveDir, args.path.slice(0, -4)), namespace: 'raw' }));
    build.onLoad({ filter: /.*/, namespace: 'raw' }, async (args) => ({ contents: await readFile(args.path, 'utf8'), loader: 'text' }));
  },
};

const result = await esbuild.build({
  plugins: [raw],
  entryPoints: pages.map((page) => page.entry),
  bundle: true,
  splitting: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  outdir: assets,
  loader: { '.jpg': 'file', '.webp': 'file' },
  entryNames: '[name]-[hash]',
  chunkNames: '[name]-[hash]',
  metafile: true,
  logLevel: 'warning',
});
// Pages that share a stylesheet share one file, so going from the docs to their settings doesn't download it twice.
const styles = new Map();
async function stylesheet(file) {
  const css = await readFile(file, 'utf8');
  const existing = styles.get(css);
  if (existing && existing !== file) await rm(file);
  else styles.set(css, file);
  return existing ?? file;
}
/** The chunks a script imports, and the chunks those import, so the browser fetches them all at once. */
function importsOf(file, found = new Set()) {
  for (const { path: chunk, kind } of result.metafile.outputs[file].imports) {
    if (kind !== 'import-statement' || found.has(chunk)) continue;
    found.add(chunk);
    importsOf(chunk, found);
  }
  return found;
}
const changelog = await readFile('src/docs/changelog.html', 'utf8');
for (const page of pages) {
  const [js, info] = Object.entries(result.metafile.outputs).find(([, output]) => output.entryPoint === page.entry);
  const target = path.join(out, page.html);
  const from = path.dirname(target);
  await mkdir(from, { recursive: true });
  const css = await stylesheet(info.cssBundle);
  const preload = [...importsOf(js)].map((chunk) => `<link rel="modulepreload" href="${path.relative(from, chunk)}">\n`).join('');
  const html = (await readFile(page.template, 'utf8'))
    .replace('{{APP_JS}}', path.relative(from, js))
    .replace('{{APP_CSS}}', path.relative(from, css))
    .replace('{{PRELOAD}}', preload)
    // As a function: release notes may contain `$&` and the like, which a replacement string would expand.
    .replace('{{CHANGELOG}}', () => changelog.trimEnd())
    .replace('{{PACKAGE_API}}', () => api)
    .replaceAll('{{NAVBAR_VERSION}}', navbar.version)
    .replace('{{NAVBAR_PUBLISHED}}', release.publishedAt);
  await writeFile(target, html);
}

await copyFile('src/docs/theme-bootstrap.js', path.join(out, 'docs/theme-bootstrap.js'));
await writeFile(path.join(out, 'docs/llms.txt'), (await readFile('src/docs/llms.txt', 'utf8')).replaceAll('{{NAVBAR_VERSION}}', navbar.version));

if (!preview) {
  // Swap the finished build in so the live site never serves a partial one.
  await rm('dist.old', { recursive: true, force: true });
  await rename('dist', 'dist.old').catch(() => {});
  await rename(out, 'dist');
  await rm('dist.old', { recursive: true, force: true });
}

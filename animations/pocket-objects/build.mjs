import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';

// Each demo keeps its own document and styles. The gallery and the bare loader
// share the same Three.js chunk, and the artwork can be cached independently.
const publicPath = '/pocket-objects';
const outdir = 'public' + publicPath;
const pages = {
  index: 'pocket-objects/src/main.js',
  sheep: 'pocket-objects/src/loader.js',
};
const { metafile } = await build({
  entryPoints: pages,
  outdir,
  publicPath,
  entryNames: '[name]-[hash]',
  bundle: true,
  format: 'esm',
  splitting: true,
  minify: true,
  metafile: true,
  legalComments: 'inline',
  target: ['safari16', 'chrome110', 'firefox115'],
  loader: { '.webp': 'file', '.woff2': 'file', '.glsl': 'text' },
});

const packages = ['three', '@fontsource-variable/inter', '@fontsource/lobster'];
const licenses = await Promise.all(
  packages.map(async (name) => {
    const text = await readFile(`node_modules/${name}/LICENSE`, 'utf8');
    return `${name}\n\n${text}`;
  })
);
await writeFile(`${outdir}/licenses.txt`, licenses.join('\n\n'));

for (const [page, entry] of Object.entries(pages)) {
  const [js, { cssBundle }] = Object.entries(metafile.outputs).find(
    ([, file]) => file.entryPoint === entry
  );
  const template = await readFile(`pocket-objects/src/${page}.html`, 'utf8');
  const html = template
    .replace(
      '<style>/* css */</style>',
      `<link rel="stylesheet" href="${publicPath}/${basename(cssBundle)}">
<link rel="license" href="${publicPath}/licenses.txt">`
    )
    .replace(
      '<script>/* app */</script>',
      `<script type="module" src="${publicPath}/${basename(js)}"></script>`
    );
  await writeFile(`${outdir}/${page}.html`, html);
}

import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { demos, studies } from './catalog.mjs';
import { renderHead } from './metadata.mjs';

// Each demo keeps its own document and styles. The gallery and the bare loader
// share the same Three.js chunk, and the artwork can be cached independently.
const publicPath = '/pocket-objects';
const outdir = 'public' + publicPath;
const pages = {
  index: 'pocket-objects/src/main.js',
  studies: 'pocket-objects/src/studies.js',
  sheep: 'pocket-objects/src/loader.js',
};
const variants = {
  index: demos,
  studies,
  sheep: [],
};
const defaults = {
  index: demos.find(({ slug }) => slug === 'instant-camera'),
  studies: studies[0],
  sheep: demos.find(({ field }) => field === 'flock'),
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
  loader: { '.webp': 'file', '.woff2': 'file', '.glsl': 'text', '.svg': 'text' },
});

const packages = [
  'react',
  'react-dom',
  'scheduler',
  'three',
  '@fontsource-variable/inter',
  '@fontsource/lobster',
  '@fontsource-variable/instrument-sans',
];
const licenses = await Promise.all(
  packages.map(async (name) => {
    const text = await readFile(`node_modules/${name}/LICENSE`, 'utf8');
    return `${name}\n\n${text}`;
  }),
);
// The SVG package declares MIT but omits the license file from the npm tarball.
licenses.push(
  '@lobehub/icons-static-svg\n\n' + (await readFile('pocket-objects/lobe-icons.LICENSE', 'utf8')),
);
await writeFile(`${outdir}/licenses.txt`, licenses.join('\n\n'));

for (const [page, entry] of Object.entries(pages)) {
  const [js, { cssBundle }] = Object.entries(metafile.outputs).find(
    ([, file]) => file.entryPoint === entry,
  );
  const template = await readFile(`pocket-objects/src/${page}.html`, 'utf8');
  const html = template
    .replace(
      '<style>/* css */</style>',
      `<link rel="stylesheet" href="${publicPath}/${basename(cssBundle)}">
<link rel="license" href="${publicPath}/licenses.txt">`,
    )
    .replace(
      '<script>/* app */</script>',
      `<script type="module" src="${publicPath}/${basename(js)}"></script>`,
    );
  // Keep one JS/CSS bundle per player, but give each share URL its own head
  // before any JavaScript runs. Direct player links open their default scene.
  const writePage = (file, scene) =>
    writeFile(`${outdir}/${file}.html`, html.replace('<!-- metadata -->', renderHead(scene)));
  await writePage(page, defaults[page]);
  await Promise.all(variants[page].map((scene) => writePage(scene.slug, scene)));
}

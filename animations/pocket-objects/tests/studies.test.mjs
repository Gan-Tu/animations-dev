import assert from 'node:assert/strict';
import test from 'node:test';
import { access } from 'node:fs/promises';
import nextConfig from '../../next.config.mjs';
import { demos, studies, galleryRows } from '../catalog.mjs';
import { renderHead } from '../metadata.mjs';
import {
  advanceSpring,
  bookTarget,
  cueAt,
  cues,
  layout,
  passTarget,
  sequence,
  sequenceDuration,
  spring,
} from '../src/studies/motion.mjs';

// Direct links and the 1–7 shortcuts should keep identifying the same scenes.
const shortcuts = [
  'swinging-passes',
  'isometric-path',
  'bookshelf',
  'floating-cards',
  'unboxing',
  'assembly',
  'network',
];

test('Study shortcuts are stable and gallery entries have distinct public URLs', () => {
  assert.deepEqual(
    studies.map(({ slug }) => slug),
    shortcuts,
  );
  const slugs = new Set();
  for (const { slug, name, tab } of [...demos, ...studies]) {
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(!slugs.has(slug), 'Duplicate route /' + slug);
    slugs.add(slug);
    assert.ok(name.trim() && tab.trim(), 'Missing label for /' + slug);
  }
});

test('Each player URL serves its own title, canonical link and preview without JavaScript', async () => {
  const routes = await nextConfig.rewrites();
  for (const scene of [...demos, ...studies]) {
    const { slug, name } = scene;
    const matches = routes.filter(({ source }) => source === '/' + slug);
    assert.deepEqual(
      matches.map(({ destination }) => destination),
      ['/pocket-objects/' + slug + '.html'],
    );
    const head = renderHead(scene);
    const url = 'https://animation.gan.dev/' + slug;
    const image = 'https://animation.gan.dev/share/' + slug + '.jpg';
    assert.ok(head.includes(`<title>${name} · Animations</title>`));
    assert.ok(head.includes(`rel="canonical" href="${url}"`));
    assert.ok(head.includes(`property="og:url" content="${url}"`));
    assert.ok(head.includes(`property="og:title" content="${name}"`));
    assert.ok(head.includes(`property="og:image" content="${image}"`));
    assert.ok(head.includes(`name="twitter:image" content="${image}"`));
    assert.match(head, /property="og:description" content="[^"]{20,}"/);
    await access(new URL('../../public/share/' + slug + '.jpg', import.meta.url));
  }
});

test('Play all visits every study in shortcut order and returns to the passes', () => {
  const played = sequence.map(([index]) => studies[index].slug);
  assert.deepEqual(played, [...shortcuts, shortcuts[0]]);
  let elapsed = 0;
  for (const [, seconds] of sequence) {
    assert.ok(Number.isFinite(seconds) && seconds > 0);
    elapsed += seconds;
  }
  assert.equal(sequenceDuration, elapsed);
  assert.ok(sequenceDuration > 25);
  assert.ok(sequence[0][1] * 1000 > cues.at(-1)[0], 'Finish the opening sweep before the cut');
});

test('The opening sweeps right and back, focuses the first badge, then restores the row', () => {
  assert.deepEqual(cueAt(0), [0, 0]);
  assert.equal(cueAt(900)[1], 8);
  assert.equal(cueAt(1400)[1], 7);
  assert.equal(cueAt(2300)[1], 1);
  assert.deepEqual(cueAt(3400), [3000, 0, true]);
  assert.deepEqual(cueAt(5250), [4990, 0]);
  for (let i = cues.length - 1; i > 0; i--) {
    const [ms] = cues[i];
    assert.deepEqual(cueAt(ms), cues[i]);
    assert.deepEqual(cueAt(ms - 1), cues[i - 1]);
  }
});

test('Spring motion stays stable and carries momentum through a sudden reversal', () => {
  const values = [];
  for (const fps of [30, 60, 120, 240]) {
    const state = spring(50, 70, 13);
    state.to = 100;
    for (let frame = 0; frame < fps / 10; frame++) advanceSpring(state, 1 / fps);
    assert.ok(state.v > 50 && state.v < 100 && state.s > 0);
    state.to = 10;
    const prev = state.v;
    advanceSpring(state, 1 / 240);
    assert.ok(state.v > prev);
    values.push(state.v);
    for (let i = 0; i < fps * 3; i++) advanceSpring(state, 1 / fps);
    assert.ok(Math.abs(state.v - 10) < 0.01);
    state.to = 130;
    advanceSpring(state, 0, true);
    assert.equal(state.v, 130);
    assert.equal(state.s, 0);
  }
  assert.ok(Math.max(...values) - Math.min(...values) < 0.1);
});

for (const [w, h] of [
  [320, 568],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1416, 894],
  [1920, 1080],
  [2560, 1080],
  [820, 390],
]) {
  test(`Pass and booklet layout stays in frame at ${w}×${h}`, () => {
    const grid = layout(w, h);
    for (let selected = 0; selected < 9; selected++) {
      for (const focus of [false, true]) {
        const item = passTarget(grid, selected, selected, focus);
        assert.ok(item.x - 125 * item.scale > 0 && item.x + 125 * item.scale < grid.w);
        const bottom = grid.eyelet + 332 * item.scale;
        const count = grid.mobile ? 4 : focus ? 6 : 8;
        for (let k = 0; k < count; k++) {
          const book = bookTarget(grid, k, item.x, focus);
          assert.ok(book.x - 46 * book.scale > 0 && book.x + 46 * book.scale < grid.w);
          assert.ok(book.y - 63 * book.scale > bottom - 3, 'Books must clear the badge');
          assert.ok(book.y + 63 * book.scale < grid.h * 0.84);
        }
        assert.ok(bookTarget(grid, count, item.x, focus).y > grid.h);
      }
    }
  });
}

test('Both pickers and the gallery lead with the objects and switches, then studies and loaders', async () => {
  const rows = galleryRows.flatMap(([, entries]) => entries);
  assert.deepEqual(
    rows.slice(0, 9).map(({ slug }) => slug),
    [
      'tea-timer',
      'pill-organizer',
      'instant-camera',
      'lucky-claw',
      'paper-toss',
      'gull-island',
      'workout',
      'solar-switch',
      'matchstick',
    ],
  );
  assert.deepEqual(new Set(rows.slice(9, 16)), new Set(studies));
  assert.deepEqual(new Set(rows.slice(16)), new Set(demos.slice(9)));
  assert.equal(rows.length, new Set(rows).size);
  for (const { slug } of rows) {
    await access(new URL('../../public/previews/' + slug + '.jpg', import.meta.url));
  }
});

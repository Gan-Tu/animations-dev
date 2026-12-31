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

test('Every demo has one gallery entry, route and share preview', async () => {
  const entries = galleryRows.flatMap(([, row]) => row);
  const routes = await nextConfig.rewrites();
  assert.deepEqual(new Set(entries), new Set([...demos, ...studies]));
  assert.equal(new Set(entries.map((s) => s.slug)).size, entries.length);
  for (const scene of entries) {
    const { slug, name, tab } = scene;
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(name.trim() && tab.trim(), slug);
    const matches = routes.filter((route) => route.source === '/' + slug);
    assert.deepEqual(
      matches.map((r) => r.destination),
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
    for (const dir of ['previews', 'share']) {
      await access(new URL(`../../public/${dir}/${slug}.jpg`, import.meta.url));
    }
  }
});

test('Study shortcuts and replay follow the same sequence', () => {
  assert.deepEqual(
    studies.map((s) => s.slug),
    shortcuts,
  );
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

test('The opening changes badges at each cue, even when seeking backwards', () => {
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

test('Passes and books fit phone, tablet, desktop and landscape viewports', () => {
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
    const grid = layout(w, h);
    const size = w + '×' + h;
    for (let selected = 0; selected < 9; selected++) {
      for (const focus of [false, true]) {
        const item = passTarget(grid, selected, selected, focus);
        assert.ok(item.x - 125 * item.scale > 0 && item.x + 125 * item.scale < grid.w, size);
        const bottom = grid.eyelet + 332 * item.scale;
        const count = grid.mobile ? 4 : focus ? 6 : 8;
        for (let k = 0; k < count; k++) {
          const book = bookTarget(grid, k, item.x, focus);
          assert.ok(book.x - 46 * book.scale > 0 && book.x + 46 * book.scale < grid.w, size);
          assert.ok(book.y - 63 * book.scale > bottom - 3, size + ' books must clear the badge');
          assert.ok(book.y + 63 * book.scale < grid.h * 0.84, size);
        }
        assert.ok(bookTarget(grid, count, item.x, focus).y > grid.h, size);
      }
    }
  }
});

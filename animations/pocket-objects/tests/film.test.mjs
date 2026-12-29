import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frameFor, cropFor, compose, setZoom, printPose, filmPreview } from '../src/film.js';
test('panning and zooming never samples a neighboring scene', () => {
  for (const index of [0, 1, 2]) {
    const s = frameFor(index);
    for (let i = 0; i < 100; i++) {
      setZoom(s, 1.6 + Math.sin(i) * 1.22, 0.5 + 0.5 * Math.cos(i * 5), 0.5);
      compose(s, Math.sin(i * 1.31), Math.cos(i * 2.91));
      const r = cropFor(s);
      assert.ok(r.x >= 4.99 && r.y >= 4.99 && r.x + r.w <= 719.01 && r.y + r.h <= 719.01);
    }
  }
});
test('the selected feature stays under a zoom gesture', () => {
  const s = frameFor(0),
    first = cropFor(s);
  setZoom(s, 2, 0.38, 0.67);
  const after = cropFor(s);
  assert.ok(Math.abs(first.x + 0.38 * first.w - after.x - 0.38 * after.w) < 0.01);
  assert.ok(Math.abs(first.y + 0.67 * first.h - after.y - 0.67 * after.h) < 0.01);
});
test('each exposure finishes before advancing, and shaking accelerates it', () => {
  for (let i = 0; i < 3; i++) {
    const t = filmPreview(i * 4 + 3.23);
    assert.equal(t.photo.index, i);
    assert.equal(printPose(t.exposure).develop, 1);
    assert.equal(filmPreview(i * 4 + 3.97).shot.index, (i + 1) % 3);
  }
  assert.ok(printPose(1.3, 0.4).develop > printPose(1.3).develop);
  assert.deepEqual(filmPreview(0), filmPreview(12));
});

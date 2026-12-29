import test from 'node:test';
import assert from 'node:assert/strict';
import { actorAt, manualActorAt, manualTime, manualPercent, percentAt, viewAt } from '../src/flock.js';

const flock = (time) => Array.from({ length: 6 }, (_, i) => actorAt(i, time));
test('The fence holds up the count until the second jump', () => {
  const checks = [
    [0, 17],
    [0.97, 33],
    [1.94, 67],
    [3.2, 99],
    [5.56, 99],
    [7.28, 99],
    [7.61, 100],
    [8.33, 100],
    [9.3, 0],
    [11.72, 17],
  ];
  for (const [t, pct] of checks) assert.equal(percentAt(t), pct, t + 's');
  assert.ok(actorAt(5, 3.84).pitch > 1.2, 'tips back onto its fleece');
  assert.ok(actorAt(5, 5.8).x > actorAt(5, 4.8).x, 'backs up');
  assert.ok(actorAt(5, 6.72).height > 50, 'clears the fence');
  const all = flock(7.85);
  assert.ok(all.every((s) => s.x > 55 && s.x < 464 && s.height < 1));
  assert.deepEqual(
    all.map((s) => s.x),
    [89, 151, 217, 285, 358, 432]
  );
  assert.ok(flock(9).every((s) => s.height > 50));
});
test('The camera and every body pose are seekable across the loop', () => {
  const at = (t) => ({ flock: flock(t), camera: viewAt(t), value: percentAt(t) });
  const frames = Array.from({ length: 1441 }, (_, i) => at(i / 120));
  assert.deepEqual(frames[0], frames.at(-1));
  for (let i = frames.length - 1; i >= 0; i--) {
    assert.deepEqual(frames[i], at(i / 120));
    const { flock: s, camera: c, value: n } = frames[i];
    assert.ok(n >= 0 && n <= 100 && c.zoom >= 0.89 && c.zoom < 1.44);
    assert.ok(s.every((body) => Object.values(body).every(Number.isFinite)));
  }
});
test('Manual taps add one sheep and end with an empty pasture', () => {
  for (let step = 1; step <= 8; step++) {
    const poses = Array.from({ length: 6 }, (_, i) => manualActorAt(i, step, 3.12)).filter(Boolean);
    assert.equal(poses.length, [0, 1, 2, 3, 4, 5, 6, 6, 0][step]);
    assert.equal(manualPercent(step, 3.12), [0, 17, 33, 50, 67, 99, 99, 100, 0][step]);
    assert.ok(manualTime(step, 3.12) < 12);
    if (step === 6) assert.ok(poses[5].x > 510);
    if (step === 7) assert.ok(poses[5].x < 465);
  }
});

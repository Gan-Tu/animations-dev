import assert from 'node:assert/strict';
import test from 'node:test';
import { actorAt, percentAt, viewAt } from '../src/flock.js';
import { sushiAt } from '../src/sushi-motion.js';
import { poseAt } from '../src/ufo-motion.js';

// Seeking from the end should reproduce exactly what forward playback drew.
test('Sheep, sushi and saucer timelines loop and scrub in either direction', () => {
  function frame(t) {
    const flock = Array.from({ length: 6 }, (_, i) => actorAt(i, t));
    return { flock, camera: viewAt(t), percent: percentAt(t), sushi: sushiAt(t), ufo: poseAt(t) };
  }
  const frames = Array.from({ length: 1441 }, (_, i) => frame(i / 120));
  assert.deepEqual(frames[0], frames.at(-1));
  for (let i = frames.length - 1; i >= 0; i--) {
    const t = i / 120;
    assert.deepEqual(frame(t), frames[i], 'Seeking to ' + t + 's');
    const { flock, camera, percent, sushi, ufo } = frames[i];
    for (const value of [percent, sushi.pct, ufo.percentage]) assert.ok(value >= 0 && value <= 100);
    assert.ok(camera.zoom >= 0.89 && camera.zoom < 1.44);
    assert.ok(Math.abs(sushi.x) <= 136);
    for (const sprite of [ufo.ship, ...ufo.cows]) assert.ok(sprite.size >= 0);
    for (const item of [sushi, ...flock, ufo.ship, ...ufo.cows])
      assert.ok(Object.values(item).every(Number.isFinite));
  }
});

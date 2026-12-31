import assert from 'node:assert/strict';
import test from 'node:test';
import { actorAt, percentAt, viewAt } from '../src/flock.js';
import { sushiAt } from '../src/sushi-motion.js';
import { poseAt } from '../src/ufo-motion.js';
import { birdsAt, loadingAt } from '../src/bird-motion.js';
import { dialStop, weatherAt } from '../src/weather-motion.js';

test('The sixth bird loads to 99% until the flock makes room, then the wire rebounds', () => {
  const waiting = birdsAt(4.8);
  const perched = birdsAt(6.8);
  assert.deepEqual(
    [0, 4.8, 5.9, 6.8, 9.75].map((t) => loadingAt(t)),
    [0, 99, 99, 100, 0],
  );
  assert.ok(waiting.birds[6].y > waiting.birds[5].y + 125);
  assert.ok(waiting.birds[5].x > perched.birds[5].x + 100);
  for (const bird of perched.birds) assert.equal(bird.y, perched.wire(bird.x));
  assert.ok(perched.wire(0) < waiting.wire(0));
  assert.equal(birdsAt(9.75).wire(0), birdsAt(0).wire(0));
});

test('The dial settles under the needle before the forecast changes and wraps back to Paris', () => {
  const stopped = weatherAt(1.43);
  assert.equal(stopped.reveal, 0);
  assert.equal(dialStop(stopped.current, stopped.position).y, 240);
  assert.deepEqual(
    [0, 2, 5, 8, 12].map((t) => weatherAt(t).current),
    [0, 2, 4, 1, 0],
  );
});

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

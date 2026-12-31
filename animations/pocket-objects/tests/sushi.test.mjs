import { field } from './field.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSushi } from '../src/sushi.js';
import { attempt, catchDelay, runner, sushiAt, sushiPlay } from '../src/sushi-motion.js';

test('The nigiri escapes two grabs before the final chopstick lift', () => {
  const plated = sushiAt(3.8);
  assert.ok(plated.pct < 99);
  assert.equal(plated.x, 0);
  for (const time of [4.95, 6.74]) {
    const s = sushiAt(time);
    assert.equal(s.pct, 99);
    assert.equal(s.pinch, 1);
    assert.ok(Math.abs(s.aim - s.x) > 90);
  }
  const caught = sushiAt(9.3);
  assert.equal(caught.pct, 100);
  assert.equal(caught.grip, 1);
  assert.equal(caught.lift, 1);
  assert.equal(caught.x, caught.aim);
});

test('Manual grabs check the moving target at contact, then stick to it', () => {
  const aim = runner(catchDelay);
  assert.equal(attempt(0, 0).win, false);
  assert.equal(attempt(0, aim).win, true);
  const miss = sushiPlay(1, 0, attempt(0, 0));
  assert.equal(miss.pct, 99);
  assert.equal(miss.x, runner(1));
  const hit = sushiPlay(1, aim, attempt(0, aim));
  assert.equal(hit.pct, 100);
  assert.equal(hit.x, aim);
  assert.equal(hit.aim, aim);
  assert.equal(hit.lift, 1);
});

test('Phone-width drags, reduced motion and keyboard activation can catch and reset', (t) => {
  const { scene: s, send, message } = field(t, createSushi);
  s.render(3.8);
  send('pointerdown', 162);
  send('pointermove', 332);
  send('pointerup', 362);
  s.update(1);
  assert.match(message(), /Caught it/);
  send('click');
  send('click');
  s.update(1);
  assert.match(message(), /Almost/);
  s.setReducedMotion(true);
  for (let i = 0; i < 5; i++) send('keydown', 0, 0, 'ArrowRight');
  send('click');
  assert.doesNotMatch(message(), /Caught it/);
  for (let i = 0; i < 5; i++) send('keydown', 0, 0, 'ArrowLeft');
  send('click');
  assert.match(message(), /Caught it/);
  s.stopManual();
  assert.equal(message(), '');
});

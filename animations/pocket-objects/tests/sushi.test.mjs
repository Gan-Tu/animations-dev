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

test('Seeking backwards and wrapping the sushi conveyor preserve the plate layout', () => {
  const samples = Array.from({ length: 1441 }, (_, i) => sushiAt(i / 120));
  assert.deepEqual(samples[0], samples.at(-1));
  for (let i = samples.length - 1; i >= 0; i--) {
    const state = samples[i];
    assert.deepEqual(state, sushiAt(i / 120));
    assert.ok(Object.values(state).every(Number.isFinite));
    assert.ok(state.pct >= 0 && state.pct <= 100);
    assert.ok(Math.abs(state.x) <= 136);
  }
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

// A hidden field still receives input while the WebGL scene stays unloaded.
test('Phone-width drags, reduced motion and keyboard activation can catch and reset', (t) => {
  const oldObserver = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    observe() {}
  };
  t.after(() => {
    if (oldObserver) globalThis.ResizeObserver = oldObserver;
    else delete globalThis.ResizeObserver;
  });
  const host = Object.assign(new EventTarget(), {
    clientWidth: 0,
    getBoundingClientRect: () => ({ left: 12, width: 282 }),
    setPointerCapture() {},
    setAttribute() {},
    getAttribute() {
      return 'Runaway Sushi';
    },
    querySelector() {
      return {};
    },
  });
  let message = '';
  const s = createSushi(host, {
    reduced: false,
    hint(text) {
      message = text;
    },
    requestManual() {
      s.startManual();
    },
  });
  const send = (event, x = 0, key = '') =>
    host.dispatchEvent(
      Object.assign(new Event(event), {
        isPrimary: true,
        clientX: 153 + x / 2,
        pointerId: 3,
        detail: 0,
        button: 0,
        key,
      })
    );
  s.render(3.8);
  send('pointerdown', -120);
  send('pointermove', 50);
  send('pointerup', 80);
  s.update(1);
  assert.match(message, /Caught it/);
  send('click');
  send('click');
  s.update(1);
  assert.match(message, /Almost/);
  s.setReducedMotion(true);
  for (let i = 0; i < 5; i++) send('keydown', 0, 'ArrowRight');
  send('click');
  assert.doesNotMatch(message, /Caught it/);
  for (let i = 0; i < 5; i++) send('keydown', 0, 'ArrowLeft');
  send('click');
  assert.match(message, /Caught it/);
  s.stopManual();
  assert.equal(message, '');
});

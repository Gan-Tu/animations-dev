import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preview, stateAt, teas } from '../src/timeline.js';

function finite(object) {
  if (typeof object === 'number') assert.ok(Number.isFinite(object));
  if (object && typeof object === 'object') Object.values(object).forEach(finite);
}

test('seeking back across both teas gives the identical pose', () => {
  const first = [];
  for (let i = 0; i <= 1440; i++) {
    const f = preview(i / 120);
    finite(f);
    assert.ok(f.seconds >= 0 && f.seconds <= teas[f.type].seconds);
    for (const n of [f.prop.turn, f.prop.squeeze, f.drain, f.ingredients, f.textOpacity])
      assert.ok(n >= 0 && n <= 1);
    first.push(f);
  }
  for (let i = 1440; i >= 0; i--) assert.deepEqual(preview(i / 120), first[i]);
});
test('the demo steeps, presents, tips, returns, then drains both drinks', () => {
  for (const [start, ingredient, tip] of [
    [0, 'lemon', 3.1],
    [6, 'milk', 9.7],
  ]) {
    assert.equal(preview(start + 0.51).seconds, ingredient === 'milk' ? 240 : 300);
    assert.equal(preview(start + 1.9).seconds, 0);
    const ready = preview(start + 2.21);
    assert.equal(ready.text, 'Ready');
    assert.equal(ready.prop.kind, ingredient);
    assert.equal(ready.prop.visible, true);
    assert.equal(ready.bag.behind, false);
    const mixing = preview(tip);
    assert.ok(mixing.bag.behind && mixing.pour > 0 && mixing.prop.turn > 0.95);
    const done = preview(start + 5.08);
    assert.equal(done.prop.turn, 0);
    assert.match(done.text, /Drink/);
    assert.ok(preview(start + 5.99).drain > 0.96);
  }
});
test('manual mode waits indefinitely and respects the pour point', () => {
  const idle = stateAt();
  assert.equal(idle.bag.size, 0);
  assert.equal(idle.ingredients, 1);
  for (const type of [0, 1, 2]) {
    const s = stateAt({ type, time: 345, clock: 345 });
    assert.equal(s.text, 'Ready');
    assert.equal(s.prop.visible, true);
    assert.ok(s.pour < 0 && s.drain === 0);
    const f = stateAt({ type, time: 346, clock: 346, action: 0.9, spout: [225, 406], spin: 1.1 });
    assert.ok(f.pour > 0 && f.bag.behind);
    assert.equal(f.prop.x, 225);
    assert.ok(Math.hypot(...f.origin) < 0.75);
    finite(f);
  }
});

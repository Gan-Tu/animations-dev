import assert from 'node:assert/strict';
import test from 'node:test';
import { across, aligned, dogAt, dogView, fits, hits, manualDog } from '../src/dog-motion.js';

test('Two impacts, a double take and a single successful trip indoors', () => {
  for (const t of hits) {
    const contact = dogAt(t),
      recoil = dogAt(t + 0.13),
      retry = dogAt(t + 0.52);
    assert.equal(contact.percent, 99);
    assert.ok(!fits(contact.angle));
    assert.ok(recoil.bump > 0.9 && retry.x < contact.x - 37);
  }
  const approach = dogAt(3.18).x - dogAt(3.08).x;
  assert.ok(dogAt(4.9).x - dogAt(4.8).x > approach * 1.6);
  assert.ok(dogAt(6.3).tilt > 0.23 && dogAt(6.3).turn === 1);
  assert.ok(fits(dogAt(8.5).angle));
  assert.equal(dogAt(9.23).percent, 99);
  assert.equal(dogAt(9.46).percent, 100);
  assert.ok(dogAt(11.94).big > dogAt(8.23).big);
  assert.deepEqual(dogAt(0), dogAt(12));
});

test('The camera and counter stay clear of the grass at every scrub position', () => {
  for (let i = 0; i <= 1440; i++) {
    const s = dogAt(i / 120);
    const view = dogView(s);
    assert.ok(Object.values({ ...s, ...view }).every(Number.isFinite));
    assert.ok(s.percent >= 0 && s.percent <= 100);
    assert.ok(view.ground + view.zoom * 21 + 22 < 302 + s.close * 43);
    if (s.leave > 0.03 && s.leave < 0.75) assert.ok(fits(s.angle));
  }
});

test('Short drags bonk, a full turn clears the doorway, and treats restore the stick', () => {
  assert.ok(!fits(across + 0.16));
  assert.ok(fits(aligned));
  assert.equal(manualDog(1, 'ready', 0, across).percent, 99);
  assert.ok(manualDog(1, 'bump', 0.45, across).bump > 0.9);
  assert.equal(manualDog(1, 'pass', 2.08, aligned).percent, 100);
  const sitting = manualDog(1, 'sit', 1, across),
    caught = manualDog(1, 'snack', 0.62, across);
  assert.equal(sitting.sit, 1);
  assert.equal(sitting.drop, 1);
  assert.ok(caught.snack > 0.95 && caught.delight > 0);
  const back = manualDog(1, 'snack', 1.5, across);
  assert.equal(back.drop, 0);
  assert.equal(back.sit, 0);
});

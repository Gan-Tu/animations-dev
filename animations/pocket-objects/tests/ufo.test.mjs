import test from 'node:test';
import assert from 'node:assert/strict';
import { poseAt, starts, stalls, target } from '../src/ufo-motion.js';

test('The last cow resists at 99% and reverses the tractor beam', () => {
  for (let j = 0; j < 3; ++j) {
    const pose = poseAt(starts[j] + 0.82);
    assert.ok(pose.beam > 0 && pose.cows[j].y < 230 && pose.ship.size === 1);
    assert.equal(poseAt(starts[j] + 1.4).percentage, (j + 1) * 25);
  }
  const tug = poseAt(7);
  assert.equal(tug.percentage, 99);
  assert.equal(tug.cows[3].y, 250);
  const turn = poseAt(8.6);
  assert.equal(turn.percentage, 99);
  assert.equal(turn.beam, 0);
  assert.equal(turn.reverse, 1);
  assert.ok(turn.ship.size < 1 && turn.ship.y > 155);
  assert.equal(poseAt(9.85).percentage, 100);
  assert.equal(poseAt(9.85).ship.size, 0);
});

test('Any remaining cow can be the hero and the pilot never aims at an empty spot', () => {
  for (let i = 0; i < 4; i++) {
    const order = [0, 1, 2, 3]
      .filter((id) => id !== i)
      .reverse()
      .concat(i);
    assert.equal(target(order, 3, stalls[order[0]]), i);
    const pose = poseAt(8.25, order);
    assert.equal(pose.id, i);
    assert.ok(pose.cows[i].hungry > 0);
    assert.equal(pose.cows.filter((cow) => cow.size > 0).length, 1);
  }
});

test('Seeking and wrapping the saucer loop is deterministic', () => {
  assert.deepEqual(poseAt(0), poseAt(12));
  const frames = Array.from({ length: 721 }, (_, i) => poseAt(i / 60));
  for (let i = frames.length - 1; i >= 0; --i) {
    const pose = frames[i];
    assert.deepEqual(pose, poseAt(i / 60));
    assert.ok(pose.percentage >= 0 && pose.percentage <= 100);
    for (const item of [pose.ship, ...pose.cows]) {
      assert.ok(item.size >= 0 && Object.values(item).every(Number.isFinite));
    }
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { demos } from '../catalog.mjs';
import { advance, drain, flip, newTable, rail, replay } from '../src/pinball-motion.js';

const released = [false, false];

test('The replay lights the bumpers, stretches both walls, drains and loops', () => {
  const duration = demos.find((scene) => scene.field === 'pinball').duration ?? 12;
  assert.deepEqual(replay(duration), replay(0));
  const hit = replay(0.2);
  assert.equal(hit.score, 100);
  assert.ok(hit.lights[0] > 0.5);
  for (const [side, at, after] of [[1, 1.5, 2.05], [-1, 8, 8.6]]) {
    const held = replay(at);
    assert.equal(held.stretch, 1);
    assert.ok(held.x * side > rail);
    assert.ok(held.score > held.baseScore && held.score < held.baseScore + 5000);
    const free = replay(after);
    assert.equal(free.score, held.baseScore + 5000);
    assert.equal(free.stretch, 0);
    assert.ok(free.vx * side < 0);
  }
  const sunk = replay(5.5);
  assert.equal(sunk.y, drain);
  assert.equal(sunk.size, 0);
  assert.equal(sunk.score, 0);
  assert.equal(replay(6).round, 1);
  assert.equal(replay(6).size, 1);
});

test('Scrubbing backwards restores the score, trails, flippers and ball momentum', () => {
  let state = newTable();
  for (const time of [0, 0.65, 8.18, 2.73, 11.5, 1.42, 11.99, 0.01]) {
    state = replay(time, state);
    assert.deepEqual(state, replay(time));
  }
});

test('A live tap can make the same bonus shot at every refresh rate', () => {
  for (const fps of [30, 60, 120, 240]) {
    const state = replay(0.56);
    flip(state, 0);
    for (let i = 0; i < fps; i++) advance(state, 1 / fps, released);
    assert.deepEqual(state, replay(1.56));
  }
  const missed = replay(0.56);
  advance(missed, 1, released);
  assert.equal(missed.stretch, 0);
  assert.ok(missed.score < 1000);
});

test('Taps complete a stroke and held flippers can be released independently', () => {
  const state = newTable();
  flip(state, 0);
  advance(state, 0.1, [false, true]);
  assert.deepEqual(state.lift, [1, 1]);
  advance(state, 0.2, [false, true]);
  assert.deepEqual(state.lift, [0, 1]);
  advance(state, 0.2, released);
  assert.deepEqual(state.lift, [0, 0]);
});

test('A ball held at either hinge rolls away when the flippers drop', () => {
  for (const inputs of [[true, false], [false, true], [true, true]]) {
    for (let round = 0; round < 6; round++) {
      const state = newTable();
      state.round = round;
      advance(state, 8, inputs);
      const before = state.round;
      advance(state, 10, released);
      assert.ok(state.round > before, 'Stuck after serve ' + round + ' with buttons ' + inputs);
    }
  }
});

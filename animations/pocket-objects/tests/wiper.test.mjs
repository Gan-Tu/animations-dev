import assert from 'node:assert/strict';
import test from 'node:test';
import { demos } from '../catalog.mjs';
import {
  activate, advance, bladeAngle, crossing, limit, sinceWipe, wiperAt,
} from '../src/wiper-motion.js';

function run(state, seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i++) advance(state, 1 / 60, false);
}

test('The demo runs two automatic sweeps and a single wipe before looping', () => {
  const { duration } = demos.find((demo) => demo.field === 'wiper');
  assert.deepEqual(wiperAt(duration), wiperAt(0));
  const sweeps = [2.2, 4.1, 7.1].map(wiperAt);
  assert.deepEqual(sweeps.map((s) => s.auto), [true, true, false]);
  for (const s of sweeps) assert.ok(bladeAngle(s.age) > 0.9 * limit);
  for (const t of [0, 3.2, 5.6, 8.2]) assert.equal(bladeAngle(wiperAt(t).age), -limit);
});

test('A drop clears when the blade reaches it in either direction', () => {
  const stroke = 2 * crossing(limit);
  for (const angle of [-limit / 2, 0, limit / 2]) {
    const out = crossing(angle);
    for (const age of [out, stroke - out]) {
      assert.ok(Math.abs(bladeAngle(age) - angle) < 1e-9);
      assert.ok(sinceWipe({ age: age - 0.01, previous: 2 }, out) > 0.1);
      assert.equal(sinceWipe({ age, previous: 2 }, out), 0);
    }
  }
});

test('Switching Auto off during a repeated sweep lets it finish and park', () => {
  const state = wiperAt(0);
  activate(state, true, false);
  run(state, 2.5);
  const tilted = bladeAngle(state.age);
  assert.ok(tilted > 0 && state.glow === 1);
  activate(state, true, false);
  assert.equal(bladeAngle(state.age), tilted);
  run(state, 2);
  assert.equal(state.glow, 0);
  assert.equal(bladeAngle(state.age), -limit);
});

test('Repeated taps in flight queue just one more wipe without interrupting the first', () => {
  const state = wiperAt(0);
  activate(state, false, false);
  run(state, 0.7);
  activate(state, false, false);
  activate(state, false, false);
  assert.ok(bladeAngle(state.age) > 0);
  run(state, 1.4);
  assert.ok(bladeAngle(state.age) > 0);
  run(state, 1.4);
  assert.equal(bladeAngle(state.age), -limit);
});

test('Reduced motion clears the glass and changes the light with the blade parked', () => {
  const state = wiperAt(0);
  activate(state, false, true);
  assert.equal(sinceWipe(state, crossing(-limit)), 0);
  activate(state, true, true);
  advance(state, 0.5, true);
  assert.equal(state.glow, 1);
  assert.equal(bladeAngle(state.age), -limit);
  assert.equal(state.t, 0);
});

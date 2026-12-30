import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseExercise,
  detail,
  finishSet,
  maxLift,
  newWorkout,
  pinAt,
  plateY,
  pull,
  rack,
  readout,
  snapWeight,
  workoutAt,
} from '../src/workout-motion.js';

test('The pin snaps to each 15 lb plate and stays within the stack', () => {
  for (let weight = 15; weight <= 180; weight += 15) {
    for (const error of [-12, 0, 12]) {
      assert.equal(snapWeight(pinAt(plateY(weight) + error)), weight);
    }
  }
  assert.equal(pinAt(10), 15);
  assert.equal(pinAt(880), 180);
});

test('Only a full pull and return earns a rep, even if the grip bounces', () => {
  const state = newWorkout();
  for (const lift of [0, 65, 2, 0, 81, 0, 106, 106, 79, 89, 14]) pull(state, lift);
  assert.equal(state.reps, 0);
  for (const lift of [7, 14, 0, -3]) pull(state, lift);
  assert.equal(readout(state), '90 × 1');
  assert.equal(state.lift, 0);
  pull(state, 300);
  assert.equal(state.lift, maxLift);
  pull(state, 0);
  assert.equal(state.reps, 2);
});

test('Set changes, rest and attachment choices stay local to the session', () => {
  const state = newWorkout();
  finishSet(state);
  assert.equal(state.sets.length, 0);
  assert.equal(detail(state), 'Last time 90 × 10');
  pull(state, 110);
  pull(state, 0);
  chooseExercise(state, 'rope', 120);
  assert.deepEqual(state.sets, [{ tool: 'rope', weight: 90, reps: 1 }]);
  assert.equal(detail(state), 'Rest 1:30');
  state.rest = 59.1;
  assert.equal(detail(state), 'Rest 1:00');
  pull(state, 106);
  pull(state, 0);
  assert.equal(detail(state), '30 lb more than last time');
  chooseExercise(state, 'handle', 60);
  assert.equal(readout(state), '60 lb');
  assert.equal(detail(state), 'Last time 60 × 10');
  assert.deepEqual(rack(state.tool), ['rope', 'bar']);
  chooseExercise(state, 'bar', 105);
  assert.equal(state.sets.length, 2);
  assert.equal(newWorkout().sets.length, 0);
});

test('The seekable 12 second workout shows three rope reps, two heavier reps and two pulldowns', () => {
  assert.deepEqual(workoutAt(12), workoutAt(0));
  const expected = [
    [0.6, '90 × 1'],
    [1.8, '90 × 2'],
    [2.6, '90 × 3'],
    [3.3, '120 lb'],
    [4.86, '120 × 1'],
    [5.9, '120 × 2'],
    [7, '120 lb'],
    [8, '60 lb'],
    [9.2, '60 × 1'],
    [10.25, '60 × 2'],
    [11.4, '90 lb'],
  ];
  for (const [time, value] of expected.reverse()) assert.equal(readout(workoutAt(time)), value);
  assert.equal(workoutAt(7.6).swap.to, 'handle');
  assert.equal(workoutAt(10.7).swap.to, 'rope');
  assert.deepEqual(workoutAt(9.4).sets, [
    { tool: 'rope', weight: 90, reps: 3 },
    { tool: 'rope', weight: 120, reps: 2 },
  ]);
  for (let frame = 0; frame < 720; frame++) {
    const pose = workoutAt(frame / 60);
    assert.ok(pose.lift >= 0 && pose.lift <= maxLift);
    assert.ok(pose.pin >= 15 && pose.pin <= 180);
    if (pose.swap) assert.equal(pose.lift, 0);
  }
});

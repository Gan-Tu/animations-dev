import test from 'node:test';
import assert from 'node:assert/strict';
import { sleepPose, holdAt, deletePose, facesAt } from '../src/faces-motion.js';

test('The face rolls ahead of the covers, closes each eye and peeks without waking', () => {
  const rolling = sleepPose(true, 0.19);
  assert.ok(rolling.x > 200 && rolling.cover < 0.5);
  assert.ok(sleepPose(true, 0.43).eyes[0] > sleepPose(true, 0.43).eyes[1]);
  assert.deepEqual(sleepPose(true, 1).eyes, [2, 2]);
  assert.deepEqual(sleepPose(true, 1, 1).eyes, [2, 1]);
  assert.deepEqual(sleepPose(false, 1).eyes, [0, 0]);
});

test('The hold can be canceled until the two-second threshold, then Undo restores the control', () => {
  const partial = deletePose(holdAt(1.4));
  assert.equal(partial.deleted, false);
  const returning = (age) => deletePose({ phase: 'relief', age, progress: partial.fill });
  assert.equal(returning(0).fill, partial.fill);
  assert.equal(returning(1).fill, 0);
  assert.equal(holdAt(1.999).phase, 'holding');
  assert.equal(holdAt(2).phase, 'deleted');
  assert.equal(deletePose(holdAt(2.3)).fill, 1);
  assert.equal(deletePose({ phase: 'undo', age: 0.5 }).fill, 0);
  assert.equal(facesAt(2).action.phase, 'relief');
  assert.equal(facesAt(5.6).action.phase, 'deleted');
  assert.equal(facesAt(6.2).action.phase, 'undo');
  assert.deepEqual(facesAt(0), facesAt(12));
});

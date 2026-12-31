import { field } from './field.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLaundry } from '../src/laundry.js';
import { washAt, turn, spinEnd, splatTime, clingTime, finishTime } from '../src/laundry-motion.js';

test('The door opens before launch and the washer stays at 99 until the sock clears', () => {
  assert.equal(washAt(0).percentage, 0);
  for (const t of [spinEnd, splatTime, clingTime, 10]) assert.equal(washAt(t).percentage, 99);
  assert.equal(washAt(splatTime).fly, 1);
  assert.equal(washAt(clingTime).fall, 0);
  assert.equal(washAt(finishTime).percentage, 100);
  assert.equal(washAt(finishTime).fall, 1);
  for (let t = 0; t < 12; t += 0.01) {
    const { fly, door, percentage } = washAt(t);
    if (fly > 0 && fly < 1) assert.ok(door >= 0.99);
    assert.ok(percentage >= 0 && percentage <= 100);
  }
  const last = washAt(12);
  assert.equal(last.door, 0);
  assert.equal(last.percentage, 0);
  assert.equal(last.replace, 1);
  assert.equal(last.drum % (2 * Math.PI), 0);
});

function settle(scene) {
  for (let i = 0; i < 300; i++) scene.update(1 / 60);
}

test('the drum turns either way at phone width, then a short tug keeps the sock stuck', (t) => {
  const { scene, send, message } = field(t, createLaundry);
  assert.ok(Math.abs(turn(3.1, -3.1) - (Math.PI * 2 - 6.2)) < 1e-6);
  for (const direction of [-1, 1]) {
    scene.startManual();
    send('pointerdown', 342, 267);
    for (let i = 1; i <= 48; i++) {
      const a = (i * Math.PI) / 12;
      send('pointermove', 262 + 80 * Math.cos(a), 267 + direction * 80 * Math.sin(a));
    }
    send('pointerup', 342, 267);
    settle(scene);
    assert.match(message(), /Drag the sock/);
    send('pointerdown', 300, 210);
    send('pointermove', 300, 238);
    send('pointerup', 300, 238);
    settle(scene);
    assert.match(message(), /Drag the sock/);
    send('pointerdown', 300, 210);
    send('pointermove', 410, 210);
    send('pointerup', 410, 210);
    settle(scene);
    assert.match(message(), /another load/);
  }
});

test('keyboard activation steps through the whole wash without motion', (t) => {
  const { scene, send, message } = field(t, createLaundry, true);
  scene.render(0);
  send('click');
  send('click');
  send('click');
  assert.match(message(), /Drag the sock/);
  send('click');
  assert.match(message(), /another load/);
  send('click');
  assert.match(message(), /drum/);
  scene.stopManual();
  assert.equal(message(), '');
});

test('grabbing the animated sock takes over the current load', (t) => {
  const { scene, send, message } = field(t, createLaundry);
  scene.render(8.7);
  send('pointerdown', 300, 204);
  assert.match(message(), /Drag the sock/);
  send('pointerup', 300, 204);
  settle(scene);
  assert.match(message(), /another load/);
});

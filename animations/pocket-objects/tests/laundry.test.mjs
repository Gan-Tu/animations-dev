import test from 'node:test';
import assert from 'node:assert/strict';
import { createLaundry } from '../src/laundry.js';
import { washAt, turn, spinEnd, splatTime, clingTime, finishTime } from '../src/laundry-motion.js';

test('washer holds at 99 through the launch until the sock clears the screen', () => {
  assert.equal(washAt(0).percentage, 0);
  for (const t of [spinEnd, splatTime, clingTime, 10]) assert.equal(washAt(t).percentage, 99);
  assert.equal(washAt(splatTime).fly, 1);
  assert.equal(washAt(clingTime).fall, 0);
  assert.equal(washAt(finishTime).percentage, 100);
  assert.equal(washAt(finishTime).fall, 1);
});

test('door is already open when the sock takes off, then closes cleanly for replay', () => {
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

test('drag across the angle seam never skips a spin', () => {
  assert.ok(Math.abs(turn(3.1, -3.1) - (Math.PI * 2 - 6.2)) < 1e-6);
});

// Run the real button handlers at phone width without allocating a WebGL
// context. A hidden host still processes inputs and updates its instructions.
function setup(t, reduced = false) {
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
    setAttribute() {},
    setPointerCapture() {},
    getBoundingClientRect() {
      return { left: 12, top: 86, width: 282, height: 212 };
    },
  });
  let message;
  const scene = createLaundry(host, {
    reduced,
    hint(value) {
      message = value;
    },
    requestManual() {
      scene.startManual();
    },
  });
  const send = (event, x, y) =>
    host.dispatchEvent(
      Object.assign(new Event(event), {
        pointerId: 1,
        isPrimary: true,
        button: 0,
        detail: 0,
        clientX: x / 2 + 12,
        clientY: y / 2 + 86,
      }),
    );
  return {
    scene,
    send,
    message: () => message,
    settle() {
      for (let i = 0; i < 300; i++) scene.update(1 / 60);
    },
  };
}

test('the drum turns either way at phone width, then a short tug keeps the sock stuck', (t) => {
  const { scene, send, message, settle } = setup(t);
  for (const direction of [-1, 1]) {
    scene.startManual();
    send('pointerdown', 342, 267);
    for (let i = 1; i <= 48; i++) {
      const a = (i * Math.PI) / 12;
      send('pointermove', 262 + 80 * Math.cos(a), 267 + direction * 80 * Math.sin(a));
    }
    send('pointerup', 342, 267);
    settle();
    assert.match(message(), /Drag the sock/);
    send('pointerdown', 300, 210);
    send('pointermove', 300, 238);
    send('pointerup', 300, 238);
    settle();
    assert.match(message(), /Drag the sock/);
    send('pointerdown', 300, 210);
    send('pointermove', 410, 210);
    send('pointerup', 410, 210);
    settle();
    assert.match(message(), /another load/);
  }
});

test('keyboard activation steps through the whole wash without motion', (t) => {
  const { scene, send, message } = setup(t, true);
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
  const { scene, send, message, settle } = setup(t);
  scene.render(8.7);
  send('pointerdown', 300, 204);
  assert.match(message(), /Drag the sock/);
  send('pointerup', 300, 204);
  settle();
  assert.match(message(), /another load/);
});

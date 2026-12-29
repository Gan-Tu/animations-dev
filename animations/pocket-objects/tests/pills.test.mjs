import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPills } from '../src/pills.js';

// Minimal recording surface for exercising the component without a browser.
// Real rendering, clipping, click targets and light falloff are checked in Chrome.
function surface() {
  const children = [],
    attributes = {},
    handlers = {};
  const context = new Proxy(
    { createLinearGradient: gradient, createRadialGradient: gradient },
    {
      get(target, key) {
        return target[key] || (() => {});
      },
    }
  );
  function gradient() {
    return { addColorStop() {} };
  }
  const el = {
    children,
    attributes,
    handlers,
    style: {
      setProperty(key, val) {
        this[key] = val;
      },
    },
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute(k, v) {
      attributes[k] = v;
    },
    removeAttribute(k) {
      delete attributes[k];
    },
    append(...els) {
      children.push(...els);
    },
    addEventListener(event, handler) {
      handlers[event] = handler;
    },
    getContext() {
      return context;
    },
  };
  context.canvas = el;
  return el;
}
test('all fourteen compartments empty, refill, then seek the film again', () => {
  globalThis.document = { createElement: () => surface() };
  globalThis.Path2D = class {};
  try {
    const root = surface();
    let hint;
    const scene = createPills(root, {
      reduced: false,
      hint: (s) => (hint = s),
      requestManual: () => scene.startManual(),
    });
    const app = root.children[0];
    const title = app.children.find((el) => el.className === 'rx-heading').children;
    const buttons = app.children.filter((el) => el.className === 'rx-hit');
    const lids = app.children.filter((el) => el.className === 'rx-axis');
    assert.equal(buttons.length, 14);
    assert.equal(lids.length, 14);
    const frames = [];
    for (let i = 0; i <= 720; i++) {
      scene.render(i / 60);
      const pose = lids.map((l) => l.style.transform);
      assert.ok(pose.every((t) => t && !/NaN|Infinity/.test(t)));
      frames.push(pose);
    }
    for (let i = 719; i >= 0; i -= 7) {
      scene.render(i / 60);
      assert.deepEqual(
        lids.map((l) => l.style.transform),
        frames[i]
      );
    }
    const tick = (n = 50) => {
      for (let i = 0; i < n; i++) scene.update(1 / 60);
    };
    const tap = (i) => buttons[i].handlers.click({ detail: 1 });
    tap(0);
    tick(13);
    assert.match(lids[0].style.transform, /rotateX/);
    tick();
    assert.equal(title[1].textContent, '2 to take tonight');
    tap(0);
    tick();
    assert.equal(title[1].textContent, '2 to take this morning');
    for (let i = 0; i < 14; i++) {
      tap(i);
      tick();
    }
    assert.equal(title[1].textContent, 'Done for the week');
    assert.match(hint, /refill the week/);
    tap(3);
    tick(110);
    assert.equal(title[0].textContent, 'Sunday');
    assert.ok(buttons.every((b) => b.attributes['aria-label'].startsWith('Empty ')));
    scene.setReducedMotion(true);
    tap(1);
    tick(2);
    assert.equal(lids[1].style.transform, 'none');
    scene.stopManual();
    scene.render(11.1);
    assert.equal(title[0].textContent, 'Saturday');
  } finally {
    delete globalThis.document;
    delete globalThis.Path2D;
  }
});

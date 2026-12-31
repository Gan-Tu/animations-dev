// Exercise the real input handlers at half scale. A hidden field skips WebGL.
export function field(t, create, reduced = false) {
  const old = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    observe() {}
  };
  t.after(() => {
    if (old) globalThis.ResizeObserver = old;
    else delete globalThis.ResizeObserver;
  });

  const box = { left: 12, top: 86, width: 282, height: 212 };
  const host = Object.assign(new EventTarget(), {
    clientWidth: 0,
    setAttribute() {},
    getAttribute() {
      return 'Test scene';
    },
    setPointerCapture() {},
    querySelector() {
      return {};
    },
    getBoundingClientRect: () => box,
  });
  let hint;
  const scene = create(host, {
    reduced,
    hint: (text) => {
      hint = text;
    },
    requestManual: () => scene.startManual(),
  });
  function send(type, x = 0, y = 0, key = '') {
    host.dispatchEvent(
      Object.assign(new Event(type), {
        isPrimary: true,
        pointerId: 1,
        button: 0,
        detail: 0,
        key,
        clientX: box.left + x / 2,
        clientY: box.top + y / 2,
      }),
    );
  }
  return { scene, send, message: () => hint };
}

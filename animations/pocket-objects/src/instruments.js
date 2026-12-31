// Let a gesture interrupt a running demo at the visible frame. The shared
// player also calls startManual on Reset, which restores a fresh example.
export function instrument(options, { demo, reset, draw, advance, hint }) {
  let state = demo(0),
    manual = false,
    takingOver = false,
    reduced = options.reduced;
  function paint() {
    draw(state, manual, reduced);
    if (manual) options.hint(typeof hint === 'function' ? hint(state) : hint);
  }
  function control() {
    if (!manual) {
      takingOver = true;
      options.requestManual();
      takingOver = false;
    }
    return state;
  }
  return {
    control,
    paint,
    get reduced() {
      return reduced;
    },
    get manual() {
      return manual;
    },
    render(t) {
      state = demo(t);
      paint();
    },
    startManual() {
      manual = true;
      if (!takingOver) state = reset();
      paint();
    },
    stopManual() {
      manual = false;
    },
    update(dt) {
      if (advance(state, dt, reduced) || !dt) paint();
    },
    setReducedMotion(value) {
      reduced = value;
      if (manual) paint();
    },
  };
}

// Canvas backing stores only change on resize, not while scrubbing.
export function drawing(canvas, w, h) {
  const c = canvas.getContext('2d');
  return () => {
    const scale = Math.min(3, Math.max(1.5, devicePixelRatio));
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (!width || !height) return null;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    c.setTransform(width / w, 0, 0, height / h, 0, 0);
    c.clearRect(0, 0, w, h);
    return c;
  };
}

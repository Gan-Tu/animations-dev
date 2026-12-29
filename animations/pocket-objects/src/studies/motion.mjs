// Coordinates use the plane through the origin, in vertical units of 1/980 screen.
export const clamp = (lo, value, hi) => Math.min(hi, Math.max(lo, value));
export const TAU = Math.PI * 2;
export const spring = (value, stiffness, damping) => ({
  v: value,
  s: 0,
  to: value,
  k: stiffness,
  c: damping,
});

export function advanceSpring(state, dt, snap = false) {
  if (snap) {
    state.v = state.to;
    state.s = 0;
  } else {
    // Carry velocity through reversals, even when a pass is only briefly selected.
    const steps = Math.max(1, Math.ceil(dt * 240));
    const h = dt / steps;
    for (let j = 0; j < steps; j++) {
      state.s += (state.k * (state.to - state.v) - state.c * state.s) * h;
      state.v += state.s * h;
    }
  }
  return state.v;
}

export function layout(width, height) {
  const mobile = width / height < 1.04;
  const scale = mobile ? Math.min(width / 430, height / 845) : Math.min(width / 1440, height / 980);
  const w = width / scale;
  const h = height / scale;
  const span = Math.min(w, 1960);
  return {
    mobile,
    scale,
    w,
    h,
    span,
    eyelet: h * (mobile ? 0.204 : 0.174),
    wire: h * 0.081,
    pitch: clamp(116, (span - 370) / 8.35, 200),
  };
}

export function passTarget(layout, index, current, focus) {
  const { w, h, pitch, mobile } = layout;
  const distance = index - current;
  const selected = distance === 0;
  if (focus) {
    return selected
      ? {
          x: mobile ? w / 2 : w * 0.236,
          scale: mobile ? Math.min(w / 315, h / 735) : Math.min(1.54, h / 692),
          yaw: -0.15,
          fade: 0,
          depth: 220,
        }
      : {
          x: w * 0.236 + distance * 170,
          scale: 0.68,
          yaw: 1,
          fade: 1,
          depth: -160,
        };
  }
  let x;
  if (mobile) {
    x = w / 2 + Math.sign(distance) * (173 + 72 * (Math.abs(distance) - 1));
  } else {
    // Reserve one extra gap on both sides of the selected pass, except at either end.
    const extra = 0.35 * pitch + 56;
    const gaps = (current > 0 ? 1 : 0) + (current < 8 ? 1 : 0);
    const before = (current > 0 && index >= current ? 1 : 0) + (index > current ? 1 : 0);
    x = w / 2 + (index - 4) * pitch + (before - gaps / 2) * extra;
  }
  const scale = mobile ? (selected ? 0.94 : 0.6) : (selected ? 1.08 : 0.8) * clamp(0.74, pitch / 182, 1);
  return { x, scale, yaw: selected ? -0.1 : -Math.sign(distance), fade: 0, depth: selected ? 90 : 0 };
}

export function bookTarget(layout, index, anchor, focus) {
  const { w, h, mobile, span } = layout;
  const count = mobile ? 4 : focus ? 6 : 8;
  const offset = index - (count - 1) / 2;
  const scale = mobile ? 0.81 : focus ? 0.75 : clamp(0.82, span / 1890, 1.04);
  const gap = mobile ? 97 : focus ? Math.min(w * 0.069, 116) : 140 * scale;
  const margin = gap * (count / 2 + 0.18);
  const x = mobile ? w / 2 : focus ? w * 0.236 : clamp(margin, anchor, w - margin);
  return {
    x: x + offset * gap,
    y:
      index >= count
        ? h + 220
        : focus
          ? h * (mobile ? 0.744 : 0.752)
          : h * (mobile ? 0.694 : 0.7) + offset * offset * 1.55,
    scale,
    tilt: focus ? 0 : -offset * 0.022,
  };
}

// Playback follows the first sweep and the click in the reference, then resets the row.
export const cues = [
  [0, 0],
  [540, 8],
  [1280, 7],
  [1510, 5],
  [1710, 4],
  [1870, 3],
  [2050, 2],
  [2240, 1],
  [2440, 0],
  [3000, 0, true],
  [4990, 0],
];
export function cueAt(ms) {
  return cues.findLast(([time]) => time <= ms);
}

// Lengths are in seconds. The last cut returns the passes to their resting layout.
export const sequence = [
  [0, 5.45],
  [1, 3.35],
  [2, 5.1],
  [3, 2.8],
  [4, 3.0],
  [5, 4.2],
  [6, 6.4],
  [0, 1.65],
];
export const sequenceDuration = sequence.reduce((sum, entry) => sum + entry[1], 0);

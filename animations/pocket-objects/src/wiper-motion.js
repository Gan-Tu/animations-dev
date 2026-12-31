import { clamp, mix, ramp } from './timeline.js';

export const period = 8.8;
const interval = 1.93;
export const stroke = 1.38;
export const limit = (82 * Math.PI) / 180;

// A crank drives the blade out and back. Its inverse gives the moment the
// rubber last passed a drop, even after seeking directly into a return stroke.
export function bladeAngle(age) {
  return -limit * Math.cos(2 * Math.PI * clamp(age / stroke));
}

export function crossing(angle) {
  return (Math.acos(-angle / limit) * stroke) / (2 * Math.PI);
}

export function sinceWipe({ age, previous }, out) {
  const back = stroke - out;
  if (age >= back) return age - back;
  if (age >= out) return age - out;
  return previous - back;
}

const press = (t, at) => ramp(t, at - 0.08, at) * (1 - ramp(t, at + 0.04, at + 0.19));

function pointer(t) {
  if (t < 2) {
    const p = ramp(t, 0.37, 1.11) - ramp(t, 1.52, 2);
    return { x: 258 - 58 * p, y: 224 - 40 * p, opacity: ramp(p, 0, 0.6) };
  }
  const p = ramp(t, 4.28, 4.86) - ramp(t, 6.46, 6.97);
  const left = ramp(t, 5.29, 6.15);
  return {
    x: mix(253 - 55 * p, 44 + 39 * p, left),
    y: 227 - 43 * p + Math.sin(Math.PI * left) * 21,
    opacity: ramp(p, 0, 0.58),
  };
}

export function wiperAt(time) {
  const t = time % period;
  const first = 1.52, second = first + interval, single = 6.38;
  // Include the preceding loop so rain refills continuously across the cut.
  const starts = [second - period, single - period, first, second, single];
  const index = starts.findLastIndex((start) => start <= t);
  return {
    t,
    age: t - starts[index],
    previous: t - starts[index - 1],
    auto: t >= 1.39 && t < 5.04,
    glow: ramp(t, 1.35, 1.58) - ramp(t, 5.01, 5.15),
    autoPress: press(t, 1.38) + press(t, 5.03),
    singlePress: press(t, 6.32),
    zoom: 1 + 0.075 * (ramp(t, 0, 2.62) - ramp(t, 4.03, 6.92)),
    hand: pointer(t),
  };
}

function begin(state, elapsed = 0) {
  state.previous = state.age;
  state.age = elapsed;
  state.queued = false;
}

export function activate(state, toggle, reduced) {
  if (toggle) {
    state.auto = !state.auto;
    state.autoPress = 1;
  } else {
    state.singlePress = 1;
  }
  if (reduced) {
    state.glow = Number(state.auto);
    state.age = stroke;
    state.autoPress = state.singlePress = 0;
  } else if (state.age >= stroke) {
    if (!toggle || state.auto) begin(state);
  } else if (!toggle) {
    // Queue at most one extra sweep so a second tap won't interrupt the first.
    state.queued = true;
  }
}

export function advance(state, dt, reduced) {
  if (reduced) {
    state.age = state.auto ? stroke : Math.max(stroke, state.age) + dt;
    state.glow = Number(state.auto);
    state.singlePress = state.autoPress = 0;
    state.queued = false;
    return;
  }
  state.t += dt;
  state.age += dt;
  state.previous += dt;
  state.singlePress = Math.max(0, state.singlePress - dt * 7);
  state.autoPress = Math.max(0, state.autoPress - dt * 7);
  state.glow = clamp(state.glow + (state.auto ? 7 : -7) * dt);
  const next = state.queued ? stroke : interval;
  // A takeover can land between the demo's green light and its first sweep.
  // Only carry over time from the current frame when starting a new stroke.
  if ((state.queued || state.auto) && state.age >= next) begin(state, Math.min(dt, state.age - next));
}

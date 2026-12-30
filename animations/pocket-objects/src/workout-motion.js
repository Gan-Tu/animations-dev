import { clamp, mix, ramp } from './timeline.js';

export const attachments = {
  rope: { name: 'Rope', exercise: 'Rope pushdown', initial: 90, previous: [10, 8] },
  handle: { name: 'Handle', exercise: 'One-arm pulldown', initial: 60, previous: [10, 9] },
  bar: { name: 'Bar', exercise: 'Straight-bar pushdown', initial: 105, previous: [10, 8] },
};
export const tools = Object.keys(attachments);
export const rack = (tool) => tools.filter((key) => key !== tool);
export const plateY = (weight) => 474 + (weight / 15 - 1) * 27.3;
export const pinAt = (y) => clamp(15 + ((y - 474) * 15) / 27.3, 15, 180);
export const snapWeight = (weight) => Math.round(weight / 15) * 15;
export const maxLift = 128;
export const readout = ({ weight, reps }) => (reps ? weight + ' × ' + reps : weight + ' lb');

export function newWorkout(tool = 'rope', weight = attachments[tool].initial) {
  return { tool, weight, reps: 0, sets: [], rest: 0, lift: 0, armed: false };
}

export function finishSet(state) {
  if (!state.reps) return;
  const { tool, weight, reps } = state;
  state.sets.push({ tool, weight, reps });
  state.reps = 0;
  state.rest = 90;
}

export function chooseExercise(state, tool, weight) {
  if (tool === state.tool && weight === state.weight) return;
  finishSet(state);
  if (tool !== state.tool) state.rest = 0;
  state.tool = tool;
  state.weight = weight;
  state.lift = 0;
  state.armed = false;
}

// Separate the top and bottom thresholds. A slight bounce at either end
// of a stroke must never count a second repetition.
export function pull(state, distance) {
  state.lift = clamp(distance, 0, maxLift);
  if (state.lift >= 82) state.armed = true;
  if (state.armed && state.lift <= 12) {
    state.armed = false;
    state.reps++;
    state.rest = 0;
  }
}

export function detail({ tool, weight, rest }) {
  if (rest > 0) {
    const seconds = Math.ceil(rest);
    return 'Rest ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  const { initial, previous } = attachments[tool];
  const diff = weight - initial;
  if (!diff) return 'Last time ' + initial + ' × ' + previous[0];
  return Math.abs(diff) + ' lb ' + (diff > 0 ? 'more' : 'less') + ' than last time';
}

// Each stroke specifies the pull, peak, return and distance. The initial
// 90 lb stroke crosses the loop boundary, so both ends use the same curve.
const strokes = [
  [0.35, 0.81, 1.35, 114],
  [1.35, 1.86, 2.39, 119],
  [3.35, 3.86, 4.4, 113],
  [4.42, 4.94, 5.5, 114],
  [8.06, 8.51, 8.98, 112],
  [8.99, 9.45, 9.92, 115],
  [11.36, 11.86, 12.35, 110],
];

export function workoutAt(t) {
  const time = t < 0.35 ? t + 12 : t;
  let lift = 0,
    touch = null,
    sway = 0;
  for (const [start, peak, end, distance] of strokes) {
    if (time < start || time > end) continue;
    const u = time < peak ? (time - start) / (peak - start) : (end - time) / (end - peak);
    lift = distance * Math.sin((u * Math.PI) / 2);
    touch = 'grip';
    sway = 2.4 * Math.sin((time - start) * 6.9);
  }

  const state = newWorkout();
  let pin = 90,
    swap = null,
    roll = null;
  // Rebuild the small set log from absolute time to support dragging the
  // timeline in either direction without mutating the manual workout.
  function event(at, change) {
    if (t < at) return;
    const from = readout(state);
    change();
    if (t - at < 0.24) roll = { from, progress: (t - at) / 0.24 };
  }
  const rep = () => {
    state.reps++;
    state.rest = 0;
  };
  event(0.25, rep);
  event(1.23, rep);
  event(2.27, rep);
  event(2.92, () => chooseExercise(state, 'rope', 120));
  if (state.rest) state.rest -= t - 2.92;
  event(4.27, rep);
  event(5.39, rep);
  event(6.5, () => finishSet(state));
  if (t >= 6.5) state.rest = 90 - (t - 6.5);
  if (t >= 2.52 && t < 3.32) touch = 'pin';
  pin += 30 * ramp(t, 2.85, 3.09);

  function exchange(at, from, tool, weight) {
    if (t >= at - 0.18 && t < at + 0.13) touch = 'rack';
    if (t < at) return;
    const progress = clamp((t - at) / 0.48);
    pin = mix(weight, attachments[tool].initial, ramp(progress, 0.13, 0.58));
    if (progress < 1) swap = { from, to: tool, progress };
    event(at + 0.1, () => chooseExercise(state, tool, attachments[tool].initial));
  }
  exchange(7.38, 'rope', 'handle', 120);
  event(8.86, rep);
  event(9.8, rep);
  exchange(10.47, 'handle', 'rope', 60);
  if (t >= 10.57) state.sets = [];
  return { ...state, lift, touch, sway, pin, swap, roll };
}

import { clamp, mix, ramp } from './timeline.js';

export const holdDuration = 2;

// The face rolls into bed just ahead of the blanket. Each eyelid settles
// independently, and the lower one peeks open when the pointer returns.
export function sleepPose(on, age, peek = 0) {
  const move = ramp(age, 0, 0.32);
  const settle = Math.sin(Math.PI * move);
  const breathe = Math.sin((age - 0.74) * 3.65) * ramp(age, 0.48, 0.97);
  const position = on ? move : 1 - move;
  const cover = on ? ramp(age, 0.095, 0.39) : 1 - ramp(age, 0.01, 0.23);
  const blink = [0, 1].map((i) =>
    on
      ? ramp(age, 0.04, 0.16) + ramp(age, 0.32 + i * 0.104, 0.44 + i * 0.104)
      : 2 - ramp(age, 0, 0.17) - ramp(age, 0.52 + i * 0.16, 0.63 + i * 0.16),
  );
  return {
    light: on ? 1 - ramp(age, 0.07, 0.27) : ramp(age, 0.12, 0.32),
    x: mix(145, 255, position) - (on ? 1 : -1) * 10 * Math.sin(move * Math.PI * 2) * settle,
    angle: (position * Math.PI) / 2 + (on ? -0.1 : 0.13) * Math.sin(3 * Math.PI * move) * settle,
    squash: 0.105 * settle,
    cover,
    breathe: on ? breathe : 0,
    eyes: [blink[0], blink[1] - peek * clamp(blink[1] - 1)],
  };
}

export const idle = { phase: 'idle', age: 0 };

export function holdAt(age) {
  return age >= holdDuration
    ? { phase: 'deleted', age: age - holdDuration }
    : { phase: 'holding', age };
}

export function deleteDemo(t) {
  for (const start of [0.66, 9.18]) {
    if (t >= start && t < start + 1.16) return { phase: 'holding', age: t - start };
    if (t >= start + 1.16 && t < start + 2.5)
      return { phase: 'relief', age: t - start - 1.16, progress: 0.58 };
  }
  if (t >= 3.37 && t < 5.99) return holdAt(t - 3.37);
  if (t >= 5.99 && t < 7.82) return { phase: 'undo', age: t - 5.99 };
  return idle;
}

export function deletePose({ phase, age, progress = 0 }) {
  const holding = phase === 'holding',
    undo = phase === 'undo',
    released = phase === 'relief';
  const deleted = phase === 'deleted';
  const duration = undo ? 0.38 : 0.28;
  const back = ramp(age, 0, duration);
  const start = undo ? 1 : progress;
  const fill = holding
    ? clamp(age / holdDuration)
    : deleted
      ? 1
      : start * (1 - ramp(age, 0, duration * 0.64));
  const travel = holding ? fill : start * (1 - back);
  const bounce = undo || released ? Math.sin(Math.PI * back) : 0;
  const recoil = undo || released ? Math.sin(age * 22) * Math.exp(-6 * age) : 0;
  const push = clamp((travel - 0.075) / 0.67);
  const fraction = clamp((travel - 0.73) / 0.28);
  const x = 104 + 191 * push + 47 * fraction + recoil * 15;
  return {
    x,
    fill,
    progress: travel,
    deleted,
    undo,
    holding,
    released,
    age,
    squeeze: fraction,
    rotation: holding ? 0.19 * Math.sin(age * 15) * ramp(fill, 0.1, 0.3) : recoil * 0.33,
    squash: 0.15 * bounce + 0.05 * Math.sin(19 * age) * (holding ? 1 : 0),
    press: holding ? ramp(age, 0, 0.1) : phase === 'idle' ? 0 : 1 - ramp(age, 0, 0.18),
  };
}

export function facesAt(t) {
  const local = t % 6;
  const on = local >= 0.88 && local < 3.75;
  const age = on ? local - 0.88 : local >= 3.75 ? local - 3.75 : 3;
  const peek = ramp(local, 2.91, 3.08) * (1 - ramp(local, 3.67, 3.75));
  return { on, age, peek, action: deleteDemo(t) };
}

import { clamp, mix, ease } from './flock.js';

// The door faces slightly toward the viewer. The back jamb is what the
// crosswise end of the branch strikes first. Dimensions are in pasture units.
export const kennel = { x: 459, angle: 0.7, opening: 43 };
export const across = 0.68;
export const aligned = 1.58;
export const hits = [3.28, 4.91];
const wave = (a, b, t) => Math.sin(Math.PI * clamp((t - a) / (b - a)));

export function fits(angle) {
  // At the far tip the stick has to clear the back of the opening, while
  // the near tip follows the dog's chin as he steps into the kennel.
  return 96 * Math.cos(angle) + 4 < kennel.opening * Math.cos(kennel.angle);
}

export function dogAt(time) {
  const t = time >= 10.6 ? time - 12 : time;
  const [first, second] = hits;
  const hit = t - (t < second ? first : second);
  const bump = wave(0, 0.26, hit);
  const leave = ease(7.78, 10.12, t);
  const enter = ease(-1.38, -0.55, t);
  const backed = ease(first, first + 0.57, t);
  const retry = clamp((t - 4.07) / (second - 4.07)) ** 2;
  const bounce = ease(second, second + 0.52, t);
  const look = ease(5.48, 6.03, t);
  const solve = ease(6.88, 7.65, t);
  const close = ease(2.67, 4.04, t) - ease(9.31, 10.56, t);
  const approach = t < 0 ? 0 : clamp(t / first);
  const x =
    103 +
    209 * approach -
    49 * backed +
    49 * retry -
    42 * bounce +
    340 * leave -
    149 * (1 - enter) -
    2 * bump;
  const run =
    1 -
    ease(first, first + 0.16, t) +
    wave(3.39, 3.95, t) * 0.66 +
    ease(4, 4.42, t) -
    ease(second, second + 0.16, t) +
    wave(5, 5.43, t) * 0.51 +
    ease(7.7, 8.25, t) -
    ease(9.84, 10.22, t);
  const big = 1 - ease(first, first + 0.34, t);
  const angle =
    across +
    (aligned - across) * look +
    0.097 * wave(6.14, 6.9, t) +
    0.062 * wave(3.42, 4.55, t) +
    0.036 * wave(-1, first, t) * Math.sin(6 * t);
  const percent = t < 0 ? 0 : t < first ? Math.floor(99 * approach) : t < 9.25 ? 99 : 100;
  return {
    t,
    x,
    run,
    angle,
    big,
    bump,
    hit,
    percent,
    close,
    phase: x * 0.121 + 0.61,
    alive: enter * (1 - ease(9.81, 10.23, t)),
    turn: look,
    tilt: 0.33 * wave(5.92, 6.76, t) - 0.13 * wave(6.74, 7.35, t),
    solve,
    sit: 0,
    drop: 0,
    snack: 0,
    delight: 0,
    leave,
    flash: wave(9.23, 10.31, t),
  };
}

export function dogView(state) {
  return {
    zoom: 1 + 0.388 * state.close,
    center: mix(282, 366 + 59 * state.leave, state.close),
    ground: 239 + state.close * 25,
  };
}

export function manualDog(t, mode, age, angle) {
  const s = dogAt(5.47);
  s.t = t;
  s.angle = angle;
  s.hit = -1;
  s.turn = clamp((angle - across) / (aligned - across));
  if (mode === 'sit' || mode === 'snack') {
    const feeding = mode === 'snack';
    s.sit = feeding ? 1 - ease(0.84, 1.4, age) : ease(0, 0.55, age);
    s.drop = feeding ? 1 - ease(1, 1.46, age) : clamp(age / 0.38);
    s.turn = Math.max(s.turn, s.sit);
    s.angle = mix(angle, aligned, s.sit);
    s.tilt = 0.21 * s.sit;
    if (feeding) {
      s.snack = clamp(age / 0.64);
      s.delight = wave(0.54, 1.32, age);
    }
  }
  if (mode === 'bump') {
    const strike = age - 0.34;
    s.x += 42 * (ease(0, 0.34, age) - ease(0.34, 0.78, age));
    s.phase = s.x * 0.121;
    s.run = wave(0, 0.67, age);
    s.hit = strike;
    s.bump = wave(0, 0.24, strike);
  }
  if (mode === 'pass') {
    const pass = dogAt(7.52 + Math.min(age, 2.87));
    pass.angle = mix(angle, aligned, ease(0, 0.32, age));
    return pass;
  }
  return s;
}

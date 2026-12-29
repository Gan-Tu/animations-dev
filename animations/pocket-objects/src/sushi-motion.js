const clamp = (x) => Math.min(1, Math.max(0, x));
function ease(t, a, b) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
function jump(t, a, b) {
  const k = clamp((t - a) / (b - a));
  return 4 * k * (1 - k);
}

// All positions are in the same units as the 564 × 424 viewBox.
// The conveyor serves one plate per loop, with the end plates passing
// behind the lip as they wrap around the drive wheels.
export function sushiAt(time) {
  const t = time % 12;
  const enter = ease(t, 0, 3.6);
  const leave = ease(t, 10.45, 11.9);
  const chase = ease(t, 3.9, 4.28) - ease(t, 9.8, 10.18);
  const duck1 = ease(t, 4.47, 4.95);
  const duck2 = ease(t, 6.17, 6.8);
  const duck3 = ease(t, 7.72, 8.4);
  const x = 136 * (enter - 1 - leave) - 115 * duck1 + 241 * duck2 - 126 * duck3;
  const first = ease(t, 4.36, 4.85) - ease(t, 5.06, 5.49);
  const second = ease(t, 6.1, 6.62) - ease(t, 6.76, 7.2);
  const third = ease(t, 8.23, 8.64) - ease(t, 8.75, 9.17);
  const lift = ease(t, 8.75, 9.17) - ease(t, 9.68, 10.03);
  const aim =
    -115 * (ease(t, 5.39, 6.03) - ease(t, 7.1, 7.68)) +
    126 * (ease(t, 7.1, 7.68) - ease(t, 7.96, 8.5));
  const hop = jump(t, 4.47, 4.96) + jump(t, 6.17, 6.8) + jump(t, 7.72, 8.4);
  const step = ease(t, 4.05, 4.45) - ease(t, 9.64, 9.99);
  const pinch =
    ease(t, 4.77, 4.95) - ease(t, 5.14, 5.55) + ease(t, 6.51, 6.71) - ease(t, 6.83, 7.19);
  const grip = ease(t, 8.51, 8.74) - ease(t, 10.03, 10.32);
  return {
    t,
    x,
    aim,
    chase,
    step,
    lift,
    hop,
    pinch,
    grip,
    tilt: 0.23 * (jump(t, 4.47, 4.96) - jump(t, 6.17, 6.8) + jump(t, 7.72, 8.4)),
    down: first + second + third + ease(t, 9.68, 10.03) - ease(t, 10.03, 10.46),
    belt: (enter - leave) * 136,
    pct: Math.round((8 + 91 * ease(t, 0, 4.4) + ease(t, 8.77, 9.09)) * (1 - leave) + 8 * leave),
  };
}

export const catchDelay = 0.32;
export const runner = (t) => 145 * Math.sin(t * 1.8);
export function attempt(time, aim, stationary = false) {
  const x = runner(time + (stationary ? 0 : catchDelay));
  return { time, x, win: Math.abs(aim - x) <= 48 };
}
export function sushiPlay(t, aim, shot = null) {
  const age = shot ? t - shot.time : -1;
  const caught = !!shot?.win && age >= catchDelay;
  const grip = caught ? ease(age, catchDelay, 0.47) : 0;
  const lift = caught ? ease(age, 0.47, 0.88) : 0;
  const x = caught ? shot.x : runner(t);
  const hop = shot && !shot.win && Math.abs(aim - shot.x) < 134 ? jump(age, 0.08, 0.56) : 0;
  return {
    t,
    x,
    chase: 1,
    step: 1,
    hop,
    grip,
    lift,
    belt: 136,
    aim: shot?.win ? aim + (shot.x - aim) * ease(age, 0, catchDelay) : aim,
    tilt: caught ? 0 : -0.1 * Math.cos(t * 1.8),
    pinch: !caught ? ease(age, 0.32, 0.46) - ease(age, 0.54, 0.9) : 0,
    down: ease(age, 0, 0.32) - ease(age, 0.47, 0.88),
    pct: lift > 0.72 ? 100 : 99,
  };
}

import { clamp, mix, ramp } from './timeline.js';

export function switchCue(match, time) {
  const t = match ? time % 6 : time;
  const start = match ? 0.68 : 1.42;
  const end = match ? 3.92 : 6.51;
  if (t < start) return { on: !match, age: 8 };
  return { on: match === t < end, age: t - (t < end ? start : end) };
}

export function solarPose(on, age) {
  const slide = on ? ramp(age, 0.28, 0.68) : 1 - ramp(age, 0.54, 1.04);
  const daylight = on ? ramp(age, 0.64, 1.11) : 1 - ramp(age, 0.08, 0.91);
  const collapse = on
    ? ramp(age, 0.16, 0.5) * (1 - ramp(age, 0.57, 0.79))
    : ramp(age, 0.04, 0.56) * (1 - ramp(age, 0.69, 1.14));
  const flash = on
    ? ramp(age, 0.13, 0.66) * (1 - ramp(age, 0.68, 1.34))
    : ramp(age, 0.07, 0.47) * (1 - ramp(age, 0.53, 0.79));
  const whirl = ramp(age, 0, 0.53) * (1 - ramp(age, 0.62, 1.48));
  return { slide, daylight, collapse, flash, spin: 5 * whirl };
}

export function matchPose(on, age) {
  const slide = on ? ramp(age, 0.025, 0.43) : 1 - ramp(age, 0.84, 1.01);
  const drop = on
    ? 6 * Math.sin(Math.PI * slide)
    : 660 * (ramp(age, 0.55, 0.91) - ramp(age, 0.94, 1.39));
  const angle =
    mix(-0.41, 0.193, slide) -
    (on
      ? 0.28 * ramp(age, 0.12, 0.35) * (1 - ramp(age, 0.35, 0.62))
      : 0.13 * Math.sin(clamp(age / 0.72) * Math.PI));
  const burn = on ? ramp(age, 0.32, 0.55) : 1 - ramp(age, 0, 0.12);
  const charred = on ? ramp(age, 0.3, 0.79) : 1 - ramp(age, 0.86, 0.96);
  const smoke = on ? 0 : ramp(age, 0, 0.23) * (1 - ramp(age, 0.76, 1.64));
  const spark = on ? ramp(age, 0.12, 0.32) * (1 - ramp(age, 0.49, 0.74)) : 1 - ramp(age, 0, 0.72);
  return { slide, angle, drop, burn, charred, smoke, spark };
}

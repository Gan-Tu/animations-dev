import { clamp, mix, ramp } from './timeline.js';

export const tasks = [
  'Call the dentist',
  'Return the shoes',
  'Water the ferns',
  'Walk the dog',
  'Pack the bags',
];
export const hold = 0.86;
export const next = 3.04;
export const finish = 3.86;
export const spots = [
  [-50, 44, 12],
  [44, 44, 22],
  [-4, 49, -56],
  [-27, 112, 6],
  [48, 115, -18],
];

// Start partway through the list to show the last three throws in the reel.
export function paperDemo(t) {
  const index = t < 3.05 ? 0 : t < 6.96 ? 1 : 2;
  const age = t - [0.11, 4.09, 7.92][index] + 0.56 * ramp(t, 10.35, 11.4);
  const enter = 1 - ramp(age, -0.96, -0.54);
  const loop = ramp(t, 11.28, 11.77);
  return {
    index: loop ? 0 : index,
    done: loop ? 2 : 2 + index,
    age: loop ? -1 : age,
    enter: loop ? 1 - loop : enter,
    x: [307, 315, 289][index],
    y: [649, 573, 601][index],
  };
}

export function flight({ done, age, x, y, enter }) {
  const fold = ramp(age, 0, hold);
  const thrown = clamp((age - 1.02) / 1.05);
  const arc = 4 * thrown * (1 - thrown);
  const bounce = clamp((age - 2.07) / 0.36);
  const landed = age >= 2.43;
  const count = done + Number(age >= 1.96);
  const tilt = done === 4 ? ramp(age, 2.46, 3.04) * (1 - ramp(age, 3.42, 3.85)) : 0;
  const [dx, dy, dz] = spots[done] || [0, 0, 0];
  const height = 676 - dy * Math.cos(0.311) + dz * Math.sin(0.311);
  const flightY = mix(440, y, fold);
  return {
    fold,
    thrown,
    landed,
    count,
    tilt,
    x: mix(mix(200, x, fold), 200 + dx, thrown),
    y:
      mix(flightY, height, thrown) -
      arc * Math.max(125, (flightY + height) * 0.5 - 325) -
      126 * bounce * (1 - bounce) -
      enter * 900,
    z: mix(420, dz, ramp(thrown, 0, 0.58)),
    scale: 1 + 0.25 * fold - 0.36 * ramp(thrown, 0, 0.58),
  };
}

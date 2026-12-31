import { mix, ramp } from './timeline.js';

// Clockwise order around the dial. Only the adjacent 13° reading is
// visible for the fifth stop in the film, so it has a sample city too.
export const forecasts = [
  ['Today', 'Paris', 'France', 'Sunny', 16, 20, 13, 'sun'],
  ['Sunday', 'Milan', 'Italy', 'Clear', 14, 19, 10, 'night'],
  ['Thursday', 'Lisbon', 'Portugal', 'Clear sky', 17, 22, 14, 'sun'],
  ['Saturday', 'Berlin', 'Germany', 'Sunny', 13, 18, 8, 'sun'],
  ['Friday', 'Oslo', 'Norway', 'Chilly', 12, 13, 3, 'snow'],
];
const stops = forecasts.length;
export const cycle = (n) => ((n % stops) + stops) % stops;
export const offset = (index, position) => cycle(index - position + stops / 2) - stops / 2;

export function dialStop(index, position) {
  const distance = offset(index, position);
  const angle = (distance * Math.PI) / 5;
  const d = Math.abs(distance);
  return {
    x: 240 + 147 * Math.cos(angle),
    y: 240 + 146 * Math.sin(angle),
    scale: 1 - 0.11 * d,
    opacity: (1 - 0.21 * d) * (1 - ramp(d, 2.01, 2.49)),
  };
}

// Move past the intermediate cities first. The caption follows when the
// last tick settles, with the degree mark pinned throughout the roll.
export function transition(from, to, previous, t, duration) {
  return {
    position: mix(from, to, ramp(t, 0, duration)),
    previous,
    current: cycle(to),
    reveal: ramp(t, duration + 0.02, duration + 0.39),
  };
}

export function weatherAt(t) {
  let from = 0;
  for (const [start, to, duration] of [
    [0.29, -3, 1.13],
    [3.3, -6, 1.1],
    [6.26, -9, 1.14],
    [9.44, -10, 0.98],
  ]) {
    if (t < start) break;
    if (t < start + duration + 0.4) return transition(from, to, cycle(from), t - start, duration);
    from = to;
  }
  return { position: from, previous: cycle(from), current: cycle(from), reveal: 1 };
}

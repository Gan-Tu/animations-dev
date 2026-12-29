// The manual pilot can pick the cows in any order. Only the last one bites back.
export const stalls = [119, 228, 336, 445];
export const sequence = [0, 1, 2, 3];
export const starts = [0, 1.9, 3.8, 5.7];
export const mix = (a, b, k) => a + (b - a) * k;
export const clamp = (x) => Math.min(1, Math.max(0, x));
export function smooth(a, b, t) {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
}
const { sin, PI } = Math;
const arc = (v) => sin(PI * clamp(v));

export function target(order, count, x) {
  const remaining = order.slice(count);
  return remaining.reduce((a, b) => (Math.abs(stalls[a] - x) <= Math.abs(stalls[b] - x) ? a : b));
}

// An absolute clock drives everything from the count to the direction of the light.
// Pass a second clock to keep the pilot and waiting animals breathing between taps.
export function poseAt(time, order = sequence, clock = time) {
  const t = time % 12;
  clock %= 12;
  const slot = t < 1.9 ? 0 : t < 3.8 ? 1 : t < 5.7 ? 2 : 3;
  const id = order[slot];
  const age = t - starts[slot];
  const last = slot === 3;
  const drift = last ? smooth(6.1, 7.29, t) : 0;
  const reverse = smooth(7.58, 7.86, t) - smooth(9.17, 9.48, t);
  const alarm = smooth(7.37, 7.7, t) - smooth(8.99, 9.2, t);
  const swallow = smooth(7.98, 9.35, t);
  const returnFlight = smooth(10.94, 11.84, t);
  const fly = last ? drift : smooth(1.33, 1.9, age);
  const move = (last ? 282 : stalls[order[slot + 1]]) - stalls[id];
  const tug = arc((t - 6.04) / 1.24);
  const beam = last
    ? smooth(5.71, 5.88, t) - smooth(7.06, 7.31, t)
    : smooth(0.02, 0.19, age) - smooth(1.12, 1.39, age);
  const cows = stalls.map((home, cow) => {
    const index = order.indexOf(cow);
    const d = t - starts[index];
    const hero = index === 3;
    const lift = hero ? 0 : smooth(0.29, 1.37, d);
    const restore = smooth(10.82 + 0.17 * index, 11.34 + 0.17 * index, t);
    const blink = (clock * 2.5 + cow * 2.3) % 6;
    const shiver = hero ? tug : arc((d - 0.06) / 0.38);
    const puff = hero ? smooth(9.18, 9.47, t) - smooth(9.52, 10.08, t) : 0;
    const kick = hero ? arc((t - 9.45) / 0.64) : 0;
    const appear = 1 - smooth(0.65, 1.37, d) + restore;
    const hungry = hero ? smooth(7.14, 7.51, t) - smooth(9.28, 9.46, t) : 0;
    const rejoin = smooth(10.65, 11.69, t);
    const shuffle = arc((t - 10.65) / 1.04);
    const x = hero ? mix(home, 282, drift * (1 - rejoin)) : home;
    return {
      x: x + 2.3 * sin(t * 42) * shiver + 7 * sin(d * 9) * arc(lift),
      y:
        250 -
        (hero
          ? 20 * kick + 15 * shuffle * Math.abs(sin(3 * PI * rejoin))
          : 100 * lift * (1 - restore) + 19 * arc(restore)),
      size: hero ? 1 + 0.27 * (drift - rejoin) + 0.2 * puff : appear + 0.17 * arc(restore),
      roll: hero
        ? -0.17 * Math.sign(move) * tug + 0.09 * sin(t * 21) * shuffle
        : 0.29 * sin(d * 7) * arc(lift) + PI * 1.55 * lift * lift * (1 - restore),
      float: arc(lift),
      awake: 1 - arc((blink - 2.1) / 0.34),
      lean: 0.06 * sin(PI * clock + cow * 2.2) + 0.18 * shiver,
      hungry,
      kick,
      puff,
      shiver,
      glow: id === cow ? beam : 0,
    };
  });
  const count = last
    ? 75 + 24 * smooth(5.9, 6.9, t) + smooth(9.29, 9.51, t)
    : slot * 25 + 25 * smooth(0.26, 1.33, age);
  return {
    id,
    cows,
    percentage: Math.round(count * (1 - smooth(10.68, 11.2, t))),
    beam,
    reverse,
    alarm,
    burp: clamp((t - 9.79) / 1.03),
    ship: {
      x:
        mix(stalls[id] + move * fly, stalls[order[0]], returnFlight) +
        alarm * (2 * sin(t * 57) + 15 * sin(t * 8) * arc(swallow)),
      y:
        133 +
        4 * sin(clock * PI) -
        11 * arc(fly) -
        9 * tug +
        93 * swallow -
        93 * returnFlight -
        60 * arc(returnFlight),
      size: 1 - swallow * swallow + returnFlight,
      roll:
        0.032 * sin(clock * PI * 1.5) +
        Math.sign(move) * 0.18 * arc(fly) +
        (0.1 * sin(t * 33) + swallow * swallow * 6) * alarm,
    },
  };
}

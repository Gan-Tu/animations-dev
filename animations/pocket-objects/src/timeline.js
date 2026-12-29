export const teas = [
  { name: 'Butterfly pea', seconds: 300 },
  { name: 'English breakfast', seconds: 240 },
  { name: 'Hibiscus', seconds: 300 },
];
export const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x));
export const mix = (a, b, x) => a + (b - a) * x;
const smooth = (x) => x * x * (3 - 2 * x);
export const ramp = (x, a, b) => smooth(clamp((x - a) / (b - a)));
const powOut = (t, p = 3) => 1 - Math.pow(1 - clamp(t), p);
const EMPTY = -1e3;
const stockTouch = (x, y, a) => ({ x, y, a });
function sachet(type, time, action, finish, clock, orbit) {
  const origin = 80 + 120 * type;
  const fall = ramp(time, 0.025, 0.55);
  const enter = ramp(time, -0.03, 0.22);
  const dip = ramp(time, 0.55, 0.77);
  const lift = ramp(action, -0.085, 0.28);
  const settle = ramp(action, 0.21, 0.63);
  const out = ramp(finish, 0, type === 1 ? 0.46 : 0.53);
  const drift = Math.sin(clock * 3.8);
  const depth = ramp(time, 0.42, 0.65) * (1 - ramp(time, 1.52, 1.99));
  const blue = type === 0;
  let x = mix(origin, 178, fall) + Math.sin(fall * Math.PI) * (blue ? 31 : 20);
  let y = mix(791 - 58 * enter, 434, fall);
  let angle = mix(-0.31, 0.78, enter) - 0.23 * fall;
  if (time > 0.55) {
    const a = ramp(time, 0.55, 1.89),
      wander = ramp(time, 0.57, 1.03);
    const theta = -2.72 + wander * 2.4 + 2.86 * a;
    x = mix(x, 184 + Math.cos(theta) * 57, dip);
    y = mix(y, 453 + Math.sin(theta) * 54, dip);
    if (!blue) {
      x = mix(x, 175 + 12 * Math.sin(3.4 * time), dip);
      y = mix(y, 426 + 5 * Math.sin(5 * time), dip);
    }
    const rest = ramp(time, 1.52, 2.06);
    x = mix(x, 154 + 4 * drift, rest);
    y = mix(y, 480 + 4 * Math.cos(clock * 3), rest);
    angle = mix(0.55 + Math.sin((time - 0.55) * 6.06) * 0.27, 0.046 * drift, rest);
  }
  x += orbit[0];
  y += orbit[1];
  x = mix(x, 45, lift) + settle * 61 - 210 * out;
  y = mix(y, 591, lift) - settle * 36 + out * 78;
  angle = mix(angle, -0.91, lift) - settle * 0.065 - 0.35 * out;
  const tagX =
    mix(Math.max(39, origin - 78), 45, fall) - 12 * ramp(time, 0.53, 1.8) + 24 * settle - 96 * out;
  const tagY = mix(883 - 74 * enter, 652, fall) + 52 * ramp(time, 0.67, 1.98) + 40 * settle + 76 * out;
  return {
    x,
    y,
    angle,
    tagX,
    tagY,
    tagAngle: mix(0.24 + Math.sin(time * 6) * 0.058, -0.21, settle),
    size:
      time === EMPTY
        ? 0
        : (0.76 + 0.34 * enter - 0.115 * dip + 0.078 * lift - 0.23 * settle) * (1 - out),
    wet: ramp(time, 0.45, 0.74),
    depth,
    alt:
      mix(9, 89, Math.sin(Math.PI * fall)) * (1 - settle) + Math.sin(lift * Math.PI) * 52 + 6 * settle,
    tilt:
      -0.45 * Math.sin(Math.PI * fall) +
      0.28 * Math.sin(time * 8.75) * depth -
      0.3 * Math.sin(lift * Math.PI),
    roll: 0.41 * Math.sin(Math.PI * fall) + 0.22 * Math.sin(time * 6.1) * depth,
    behind: action > 0.218,
  };
}
function timer(type, t) {
  const total = teas[type].seconds;
  const rise = powOut(t / 0.5, 2);
  const run = powOut((t - 0.61) / 1.22, 2.76);
  const seconds = total * rise * (1 - run);
  return seconds > 15 ? 5 * Math.round(seconds / 5) : Math.ceil(seconds);
}
export function preview(t) {
  const type = t >= 6 ? 1 : 0,
    time = t - type * 6;
  const action = time - (type === 0 ? 2.23 : 2.86);
  const finish = time - (type === 0 ? 5.28 : 5.53);
  const stirring = ramp(time, 3.88, 4.16) * (1 - ramp(time, 5.02, 5.25)) * (1 - type);
  const a = 6.1 * (time - 4.14);
  const touch = [0.265 * Math.cos(a), 0.265 * Math.sin(a)];
  const s = stateAt({
    type,
    time,
    action,
    finish,
    clock: time,
    spin: type ? 0.34 * ramp(time, 4.02, 5.63) : 4.67 * ramp(time, 3.8, 5.58),
    disturbance: stirring,
    focus: touch,
  });
  const hold = ramp(action, -0.16, 0.013) * (1 - ramp(action, type ? 1.64 : 1.13, type ? 1.78 : 1.29));
  if (time < 0.32) s.touch = stockTouch(80 + 120 * type, 760, 1 - ramp(time, 0.06, 0.27));
  else if (stirring > 0.001) s.touch = stockTouch(200 + 138 * touch[0], 444 + 138 * touch[1], stirring);
  else if (finish > -0.24)
    s.touch = stockTouch(200, 444, ramp(finish, -0.24, -0.071) * (1 - ramp(finish, 0.015, 0.16)));
  else s.touch = stockTouch(s.prop.x, s.prop.y + 22, hold);
  return s;
}
export function stateAt({
  type = 0,
  time = EMPTY,
  action = EMPTY,
  finish = EMPTY,
  clock = 0,
  spin = 0,
  disturbance = 0,
  focus = [0, 0],
  orbit = [0, 0],
  hover = null,
  spout = null,
  poured = false,
} = {}) {
  const milk = type === 1;
  const waiting = time === EMPTY;
  const drain = clamp(finish / (milk ? 0.47 : 0.72));
  const rise = ramp(time, 1.91, 2.24);
  const ingredients = 1 - ramp(time, 1.63, 1.995) + ramp(finish, 0.02, 0.32);
  const propEnter = rise * (1 - ramp(finish, -0.04, 0.2));
  const up = ramp(action, -0.02, 0.445);
  const down = ramp(action, milk ? 1.69 : 1.23, milk ? 2.165 : 1.677);
  const carried = up * (1 - down);
  const tip = ramp(action, 0.245, 0.607) * (1 - ramp(action, milk ? 1.445 : 1.16, milk ? 1.88 : 1.474));
  const squeeze = ramp(action, 0.52, 0.79) * (1 - ramp(action, 1.12, 1.29));
  const stream = action - (milk ? 0.625 : 0.566);
  const width = milk ? 99 : 116;
  const target = spout || (milk ? [280, 403] : [235, 388]);
  const px = hover ? hover[0] : mix(200, target[0], carried) + Math.sin(carried * Math.PI) * 11;
  const py = hover
    ? hover[1]
    : mix(908 - 150 * propEnter, target[1], carried) + squeeze * 13 * (milk ? 0 : 1);
  const base = spout || target;
  const origin = milk
    ? [(base[0] - 62 - 200) / 138, (base[1] + 50 - 444) / 138]
    : [(base[0] - 200) / 138, (base[1] + 61 - 444) / 138];
  const prop = {
    x: px,
    y: py,
    width,
    kind: milk ? 'milk' : 'lemon',
    turn: hover ? 0.55 * ramp(758 - hover[1], 0, 326) : tip,
    squeeze: milk ? 0 : squeeze,
    stream,
    carried: hover ? 1 : carried,
    visible: propEnter > 0.001,
    scale: (1 + 0.14 * carried) * (0.84 + 0.16 * propEnter),
  };
  return {
    type,
    clock,
    age: time - 0.426,
    waiting,
    drain,
    ingredients,
    prop,
    focus,
    spin,
    disturbance,
    origin,
    bag: sachet(
      type,
      time,
      poured ? 3 : hover ? 0.5 * ramp(758 - hover[1], 0, 256) : action,
      finish,
      clock,
      orbit
    ),
    pour: poured ? stream + 2.4 : stream,
    touch: null,
    seconds: waiting ? 0 : timer(type, time),
    text: waiting
      ? 'Choose a tea'
      : time < 1.882
        ? teas[type].name
        : action < (milk ? 1.815 : 1.44)
          ? 'Ready'
          : 'Drink it while it’s hot',
    textOpacity: waiting ? 1 : 1 - 0.63 * ramp(time, 1.738, 1.845) * (1 - ramp(time, 1.88, 2.05)),
  };
}

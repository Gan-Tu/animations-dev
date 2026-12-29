// The choreography uses coordinates on the pasture rather than screen pixels.
// Camera motion, bodies, shadows and the type below the grass can share a clock.
export const clamp = (x) => Math.min(1, Math.max(0, x));
export const mix = (a, b, k) => a + (b - a) * k;
const ramp = (a, b, t) => clamp((t - a) / (b - a));
export const ease = (a, b, t) => {
  const q = ramp(a, b, t);
  return q * q * (3 - 2 * q);
};
const arc = (q) => 4 * clamp(q) * (1 - clamp(q));
const { PI, sin, cos } = Math;
const slots = [94, 177, 260, 343, 426, 493];
const together = [89, 151, 217, 285, 358, 432];
const crossing = [-0.776, 0.476, 0.954, 1.435, 1.911, 3.23];
const scatterTimes = [8.62, 8.54, 8.435, 8.505, 8.6, 8.68];
const velocity = [
  [-217, -87],
  [-162, 192],
  [-49, -212],
  [120, 203],
  [77, -297],
  [213, -122],
];
const roll = [2.45, -2.74, 3.12, -3.22, -2.2, 2.5];

export function viewAt(t) {
  const closeup = ease(2.79, 3.75, t) - ease(6.34, 7.37, t);
  const pan = ease(5.04, 5.66, t) - ease(6.27, 6.82, t);
  const wide = ease(8.39, 9.18, t) - ease(9.82, 11.4, t);
  return {
    zoom: 1 + 0.435 * closeup - 0.108 * wide,
    center: 282 + 190 * closeup + 25 * pan,
    ground: 204 + 13 * closeup + wide * 2,
  };
}

export function percentAt(t) {
  if (t > 10.7) t -= 12;
  if (t < -0.78) return 0;
  if (t < 0.94) return Math.round(mix(17, 33, ease(0.77, 0.94, t)));
  if (t < 1.45) return Math.round(mix(33, 50, ease(1.37, 1.45, t)));
  if (t < 1.94) return Math.round(mix(50, 67, ease(1.86, 1.94, t)));
  if (t < 2.47) return Math.round(mix(67, 83, ease(2.37, 2.47, t)));
  if (t < 2.97) return Math.round(mix(83, 99, ramp(2.47, 2.995, t)));
  if (t < 7.4) return 99;
  return Math.round(100 * (1 - ease(8.5, 8.96, t)));
}

function incoming(id, dt, s) {
  const d = slots[id],
    distance = 492 - d;
  // Velocity is constant on approach. A short braking stretch settles the hooves.
  const speed = id === 4 ? 310 : 355;
  const brake = Math.min(0.24, (distance * 1.5) / speed);
  const coast = (distance - speed * brake * 0.5) / speed;
  const v = ramp(coast, coast + brake, dt);
  s.x = v === 1 ? d : 492 - speed * Math.min(dt, coast) - speed * brake * (v - v * v * 0.5);
  s.size = ease(-0.896, -0.59, dt);
  const q = (dt + 0.316) / 0.632;
  s.height = 47 * arc(q);
  s.run = (1 - v) * (1 - ease(0.0, 0.17, s.height / 47));
  s.pitch = 0.28 * (1 - 2 * q) * Math.pow(arc(q), 0.46);
  s.stretch = arc(q);
  const land = dt - 0.316;
  s.squeeze = land > 0 ? 0.125 * sin(land * 31) * Math.exp(-land * 13) : 0;
  s.walk = dt * 26 + id;
}

// A near miss, a seat on the ground, eye contact, a retreat and one more leap.
function straggler(t, s) {
  if (t < 3.24) {
    s.walk = t * 24;
    s.x = 501 + (3.24 - t) * 274;
    s.size = ease(2.1, 2.37, t);
    s.height = 43 * arc((t - 2.986) / 0.508);
    s.stretch = clamp(s.height / 40);
    s.pitch = 0.39 * ease(3, 3.24, t);
    s.run = 1 - s.stretch;
    return;
  }
  const back = ease(5.03, 5.74, t);
  const second = ramp(6.19, 7.34, t);
  const leap = ramp(6.31, 7.34, t);
  const failed = ramp(3.24, 3.807, t);
  s.x =
    501 +
    74 * (1 - (1 - failed) ** 2) -
    8 * ease(3.8, 4.22, t) +
    61 * back -
    196 * (second * (2 - second) * 0.3 + 0.7 * ease(0, 1, second));
  s.height = 43 * (1 - failed * failed) + 8 * arc((t - 3.807) / 0.255) + 58 * arc(leap);
  s.pitch =
    0.39 +
    0.985 * ease(3.24, 3.67, t) -
    1.375 * ease(3.814, 4.206, t) -
    0.17 * arc((t - 4.205) / 0.216) +
    0.35 * sin(leap * 2 * PI) -
    0.31 * arc((t - 7.07) / 0.27);
  s.turn = ease(4.22, 4.54, t) - ease(4.84, 5.05, t);
  s.nod = 0.42 * arc((t - 5.89) / 0.39);
  s.stretch = 1 - ease(3.8, 4.086, t) + arc(leap);
  s.run = arc((t - 5.025) / 0.732) + arc((t - 6.17) / 0.22);
  s.walk = t * 24;
  s.squeeze =
    0.125 * arc((t - 3.766) / 0.171) + 0.18 * arc((t - 6.068) / 0.24) + 0.175 * arc((t - 7.26) / 0.196);
}

function scatter(i, t, s) {
  const d = t - scatterTimes[i];
  if (d < 0) return;
  const [vx, vz] = velocity[i];
  const air = [0.888, 1.02, 0.982, 1.06, 1.135, 0.93][i];
  const drift = Math.min(d, air) + Math.max(0, d - air) * 1.21;
  const hop = clamp(d / air);
  s.x = together[i] + vx * drift;
  s.size = 1 - ease(1.42, 1.747, d);
  s.z += vz * drift;
  s.height = arc(hop) * [70, 101, 93, 128, 125, 88][i] + 20 * arc((d - air) / 0.392);
  s.roll = roll[i] * sin(PI * hop);
  s.spin = roll[i] * hop * 2 * (i % 2 ? -1 : 1);
  s.yaw =
    (vx > 0 ? PI : 0) * ease(0.061, air, d) +
    (vx > 0 ? -1 : 1) * Math.atan2(vz, Math.abs(vx)) * ease(0.1, air, d);
  s.stretch = sin(PI * hop);
  s.turn = 0;
  s.run = ease(air - 0.09, air + 0.07, d);
  s.walk = 25 * d;
  s.squeeze = 0.17 * arc((d - air + 0.032) / 0.164);
}

// A pure pose function is what makes scrubbing backwards and retakes possible.
export function actorAt(id, t) {
  if (t > 10.41) t -= 12;
  const s = {
    x: 0,
    z: 14 + 2 * sin(id * 8.3),
    height: 0,
    run: 0,
    pitch: 0,
    squeeze: 0,
    turn: 0,
    roll: 0,
    spin: 0,
    yaw: 0,
    nod: 0,
    stretch: 0,
    walk: 0,
  };
  const phase = t * 2.15 + id * 8.6;
  if (id < 5) {
    incoming(id, t - crossing[id], s);
    const shift = ease(6.9 - 0.016 * id, 7.37 - 0.017 * id, t);
    s.x += shift * (together[id] - slots[id]);
    s.run += sin(shift * PI) * 0.39;
    if (id === 4 || id === 3) {
      const delay = id === 3 ? 0.19 : 0;
      s.turn =
        0.96 * (ease(3.16 + delay, 3.57 + delay, t) - ease(4.48 + delay, 4.84 + delay, t)) +
        0.86 * (ease(5.63 + delay, 5.99 + delay, t) - ease(6.39 + delay, 6.81 + delay, t));
    }
  } else straggler(t, s);
  const look = ease(7.405 + id * 0.07, 7.731 + id * 0.068, t);
  s.turn = mix(s.turn, [0.11, 0.395, 0.25, 0.8, 0.39, 0.67][id], look);
  s.nod += 0.049 * cos(phase) + 0.053 * sin(s.walk) * s.run;
  s.squeeze += 0.006 * sin(phase) + 0.12 * arc((t - scatterTimes[id] + 0.235) / 0.235);
  s.height += Math.abs(sin(s.walk)) * 3.5 * s.run;
  scatter(id, t, s);
  return s;
}

export function manualActorAt(id, step, age) {
  if (step < 1 || (step < 6 && id >= step)) return null;
  const t = manualTime(step, age);
  if (step === 8 && t > 10.41) return null;
  if (step > 5) return actorAt(id, t);
  if (id === step - 1) return actorAt(id, Math.min(2.71, crossing[id] - 0.54 + age * 1.54));
  return actorAt(id, 2.71);
}
export function manualTime(step, age) {
  if (step === 6) return Math.min(6.04, 2.723 + age * 1.175);
  if (step === 7) return Math.min(8.26, 6.04 + age * 1.15);
  if (step === 8) return Math.min(10.696, 8.26 + age);
  return 0;
}
export function manualPercent(step, age) {
  if (step > 5) return percentAt(manualTime(step, age));
  const ladder = [0, 17, 33, 50, 67, 99];
  return Math.round(mix(ladder[Math.max(0, step - 1)], ladder[step], ease(0.23, 0.51, age)));
}

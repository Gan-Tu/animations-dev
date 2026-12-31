import { clamp, mix, ramp } from './timeline.js';

export const flockTiming = {
  land: [0.89, 1.46, 2.1, 2.72, 3.27, 3.87],
  room: 5.21,
  launch: 8.15,
};
const { sin, cos, PI } = Math;
const beat = PI * 2 * 4.65;
const span = 1010;
const takeoff = (i, launch) => launch + (6 - i) * 0.078;
const pulse = (t, center, width) => Math.exp(-(((t - center) / width) ** 2));
const heightFactors = [1.04, 0.98, 1, 0.99, 0.96, 1.01, 1.02];

export function loadingAt(t, timing = flockTiming) {
  if (t >= timing.launch + 1) return 0;
  if (t >= timing.room + 0.79) return 100;
  const count = timing.land.reduce((sum, at) => sum + clamp((t - at + 0.64) / 0.64), 0);
  return Math.round((99 * count) / 6);
}

function landing(age) {
  if (age < 0 || age > 0.48) return 0;
  return sin(30 * age) * Math.exp(-10 * age);
}

// Sum the deflection of a tensioned string under point loads. Each bird
// adds a bend beneath its feet and a short traveling wave at touchdown.
function cable(t, loads) {
  return (x) => {
    const u = clamp(0.5 + x / span);
    let sag = 10 * 4 * u * (1 - u);
    for (const { at, q, force, off } of loads) {
      sag += force * Math.min(u, q) * (1 - Math.max(u, q));
      const lag = Math.abs(q - u) * 0.33;
      sag += (9 * landing(t - at - lag) - 6 * landing(t - off - lag)) * sin(PI * u);
    }
    return -sag;
  };
}

export function birdsAt(t, timing = flockTiming) {
  const { land, room, launch } = timing;
  const impact = room + 0.79;
  const visit = (land[5] ?? Infinity) + 0.09;
  const hop = t - visit;
  const move = t - room;
  const contact = pulse(hop, 0.65, 0.074) + pulse(move, 0.12, 0.075);
  const loads = [];
  for (let i = 0; i < 7; i++) {
    const q0 = 0.5 + (-396 + i * 158.4) / span;
    const pack = ramp(move, 0.06 + (5 - i) * 0.058, 0.59 + (5 - i) * 0.046);
    const q = i === 6 ? 0.5 + 398 / span : mix(q0, 0.5 + (-399 + i * 132.7) / span, pack);
    const at = i === 6 ? impact : (land[i] ?? Infinity);
    const off = takeoff(i, launch);
    const force = (ramp(t - at, -0.018, 0.12) - ramp(t - off, -0.04, 0.09)) * 39;
    loads.push({ q, at, off, force, pack });
  }
  const wire = cable(t, loads);
  const birds = loads.map(({ q, at, off, pack }, i) => {
    const orange = i === 6;
    const age = t - at,
      away = t - off;
    if ((orange ? hop < 0 : age < -0.68) || away > 1.05) return null;
    const x0 = (q - 0.5) * span;
    const air = orange ? 1 - ramp(move, 0.41, 0.63) : 1 - ramp(age, -0.13, 0.04);
    const leaving = ramp(away, -0.04, 0.075);
    const spread = Math.max(air, leaving);
    const flight = orange ? 0 : clamp(-age / 0.68);
    const rise = Math.max(away, 0);
    const approach = clamp(1 - hop / 0.55);
    const wingTime = beat * (t + i * 0.26) + (orange ? 1 : 0);
    const waddle = sin(pack * PI);
    const bounce = landing(age);
    const shake = i === 5 ? contact : 0;
    const idle = sin(t * 3.9 + i * 2.11);
    const crouch = pulse(away, -0.038, 0.04);
    const landingBlink = pulse(age, 0.043, 0.052);
    const blink = pulse(t % (2.5 + i * 0.13), 0.51 + i * 0.32, 0.054);
    const squeeze = i === 5 ? waddle * 0.13 : 0;
    const lift = rise * (645 + rise * 500);
    const side = i < 3 ? -1 : 1;
    const roomGap = ramp(move, 0.01, 0.74);
    const lookUp = ramp(hop, 0.02, 0.43) * (1 - ramp(move, 0.21, 0.65));
    const returnLook = pulse(move, 1.54, 0.44);
    const bob = sin(wingTime - 0.65);
    let x = x0 + side * rise * (168 + Math.abs(i - 3) * 58);
    let altitude = lift;
    let feet = 0;

    if (orange) {
      // First miss: touch the neighbor's crown, flutter back up, then
      // shuffle sideways and squeeze into the gap the flock has opened.
      const hover = 188 - 52 * contact + 9 * bob + 7 * sin(hop * 6);
      x +=
        (300 * approach ** 2 + 32 * (1 - roomGap) + 12 * sin(hop * 9)) *
        (1 - ramp(move, 0.59, 0.79));
      const squeezeIn = mix(hover, 89, ramp(move, 0.03, 0.23)) - 22 * ramp(move, 0.23, 0.56);
      altitude += 279 * approach ** 2 + squeezeIn * (1 - ramp(move, 0.56, 0.79));
      feet = pulse(hop, 0.49, 0.18) + pulse(move, 0.02, 0.11);
    } else {
      x += flight * flight * (i === 5 ? 117 : 228) + 4 * waddle * sin(pack * PI * 3);
      altitude += flight * (160 + flight * 440) + 10 * bob * sin(flight * PI) + 8 * waddle;
    }
    const flap = spread * (0.71 + 0.12 * cos(wingTime));
    const turn = orange
      ? -0.58 + 0.11 * idle + 0.48 * ramp(move, 1.77, 2.2)
      : 0.16 * sin(2.55 * t + i * 3.6) +
        0.14 * sin(t * 4 + i) +
        0.18 * lookUp +
        (i === 5 ? 0.7 * returnLook : 0);
    const tilt = 0.057 * sin(3.1 * t + i * 1.83) + 0.08 * cos(t * 2.5 + i * 3.3);
    return {
      x,
      y: wire(x0) + altitude,
      slope: ((wire(x0 + 18) - wire(x0 - 18)) / 36) * (1 - spread),
      size: 1 - (orange ? 0.12 * approach : 0.28 * flight) - 0.27 * clamp(rise * 1.3),
      width: 1 - pack * 0.094 + 0.075 * bounce + 0.09 * shake + 0.1 * crouch + 0.018 * idle,
      height:
        heightFactors[i] - 0.16 * bounce - 0.17 * shake - squeeze - 0.15 * crouch - 0.019 * idle,
      yaw: mix(turn, side * 0.54, leaving) - (orange ? 0 : 0.42 * flight),
      pitch:
        0.025 * idle +
        0.18 * flight -
        0.15 * lookUp -
        (i === 5 ? 0.24 * lookUp : 0) +
        0.16 * shake -
        0.15 * leaving,
      tilt:
        tilt +
        0.12 * flight +
        (orange ? 0.19 * sin(roomGap * PI) : -0.115 * waddle) -
        side * 0.17 * leaving,
      blink: clamp(
        Math.max(
          landingBlink,
          blink,
          shake,
          orange ? contact : 0,
          i === 0 ? pulse(t, 2.66, 0.44) + pulse(t, 6.67, 0.62) : 0,
        ),
      ),
      tail: 0.16 * sin(t * 3.3 + i * 1.5) + 0.44 * flight - 0.43 * side * leaving,
      // Keep the outer wing tucked against the pole while squeezing in.
      spread,
      right: orange ? Math.max(leaving, air * (1 - ramp(move, 0.03, 0.24))) : spread,
      flap: sin(wingTime) * flap,
      feet,
      // Extra travel in tall viewports keeps entrances and exits offscreen.
      flight: (orange ? approach : flight) ** 3 + clamp(rise / 0.85) ** 2,
    };
  });
  return {
    birds,
    wire,
    percent: loadingAt(t, timing),
    opacity: 1 - ramp(t - launch, -0.03, 0.14) + ramp(t - launch, 1, 1.27),
  };
}

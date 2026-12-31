import { clamp, mix, ramp } from './timeline.js';

// The cabinet is 300 × 420, with the origin at the top center. Collision
// surfaces and drawings use the same coordinates, regardless of display size.
export const rail = 132, crown = 72, corner = 84, shoulder = 284;
export const pivot = 63, axle = 338, length = 46, drain = 380, radius = 14;
export const bumpers = [
  { x: -63, y: 165, r: 32 },
  { x: 48, y: 126, r: 24 },
  { x: 8, y: 230, r: 28 },
];
export const angle = (lift) => mix(0.43, -0.58, lift);
const hz = 240, dt = 1 / hz;
const slope = Math.atan2(axle - shoulder, rail - pivot);
const serves = [-272, 254, -340, 293, -230, 215];

export function newTable() {
  return {
    frame: 0, remainder: 0, round: 0, score: 0, x: 0, y: drain, vx: 0, vy: 0, size: 0,
    phase: 'serve', age: 0, stretch: 0, wall: 0, contact: 0, power: 0,
    lift: [0, 0], pulse: [0, 0], lights: [0, 0, 0], impact: [0, 0, 0], trail: [],
  };
}

// Even a tap shorter than a display frame completes one upward stroke.
export function flip(s, i) {
  s.pulse[i] = 0.105;
}

// Resolve penetration first, then reflect only incoming velocity. The
// relative speed at a moving flipper increases from the axle to its tip.
function bounce(s, nx, ny, depth, restitution, speed = 0) {
  if (depth <= 0) return 0;
  s.x += nx * depth;
  s.y += ny * depth;
  const approach = speed - (s.vx * nx + s.vy * ny);
  if (approach <= 0) return 0;
  s.vx += nx * approach * (1 + restitution);
  s.vy += ny * approach * (1 + restitution);
  return approach;
}

function paddle(s, i, rate) {
  const side = i ? 1 : -1;
  const a = angle(s.lift[i]);
  const ux = -side * Math.cos(a), uy = Math.sin(a);
  const dx = s.x - side * pivot, dy = s.y - axle;
  const distance = clamp(dx * ux + dy * uy, 0, length);
  const x = dx - distance * ux, y = dy - distance * uy;
  const d = Math.hypot(x, y);
  const depth = radius + mix(7.5, 5, distance / length) - d;
  if (depth <= 0 || !d) return;
  // At rolling speed the resting bat and return chute form one slope.
  // The exposed round pivot would otherwise trap a slow ball against the rail.
  if (distance === 0 && y < 0 && !s.lift[i] && Math.hypot(s.vx, s.vy) < 45) {
    bounce(s, -side * Math.sin(a), -Math.cos(a), depth, 0.35);
    return;
  }
  const speed = rate * distance * (angle(0) - angle(1));
  const hit = bounce(s, x / d, y / d, depth, 0.35, Math.max(0, speed));
  if (hit && speed > 0 && y < 0) {
    // A late hit near the tip sends the ball across the table.
    const aim = 0.12 + 0.79 * (distance / length) ** 2 + a * 0.24;
    const launch = clamp(380 + speed * 0.62 + hit * 0.12, 430, 800);
    s.vx = launch * Math.sin(aim) * -side;
    s.vy = -launch * Math.cos(aim);
    s.power = 0.64;
  }
}

function playfield(s) {
  const side = s.x < 0 ? -1 : 1;
  const x = Math.abs(s.x);
  if (s.y < crown + corner) {
    const dx = Math.max(0, x - (rail - corner)), dy = crown + corner - s.y;
    const d = Math.hypot(dx, dy);
    bounce(s, -side * dx / d, dy / d, d + radius - corner, 0.84);
  } else if (x > rail - radius) {
    if (side * s.vx > 275 && s.power > 0 && s.y < shoulder - 6) {
      s.phase = 'stretch';
      s.age = 0;
      s.contact = s.y;
      s.wall = side;
      s.x = side * (rail - radius);
      s.baseScore = s.score;
      return;
    }
    bounce(s, -side, 0, x + radius - rail, 0.82);
  }
  const nx = Math.sin(slope), ny = Math.cos(slope);
  bounce(s, -side * nx, -ny, (Math.abs(s.x) - rail) * nx + (s.y - shoulder) * ny + radius, 0.48);

  for (const [i, b] of bumpers.entries()) {
    const dx = s.x - b.x, dy = s.y - b.y, d = Math.hypot(dx, dy);
    const hit = bounce(s, dx / d, dy / d, radius + b.r - d, 0.86);
    if (!hit) continue;
    const kick = Math.max(70, 305 - hit * 0.86);
    s.vx += (dx / d) * kick;
    s.vy += (dy / d) * kick;
    if (s.lights[i] < 0.9) s.score += 100;
    s.lights[i] = 1;
    s.impact[i] = Math.atan2(dy, dx);
  }
}

function stretch(s) {
  // The membrane stores the shot, lights up under tension and releases
  // much faster than it stretched. The ball rides it all the way back.
  const pull = 1 - (1 - clamp(s.age / 0.32)) ** 3;
  const release = clamp((s.age - 1.12) / 0.085);
  s.stretch = pull * (1 - release * release);
  s.x = s.wall * (rail - radius + 54 * s.stretch);
  s.y = s.contact + clamp(s.vy * 0.028, -10, 10) * pull;
  s.score = s.baseScore + 100 * Math.floor(50 * clamp((s.age - 0.08) / 1.04));
  if (release === 1) {
    s.vx = -s.wall * 685;
    s.vy = (186 - s.y) * 2.25 - 74;
    s.phase = 'play';
    s.age = 0;
  }
}

function step(s, buttons) {
  s.frame++;
  s.age += dt;
  s.power = Math.max(0, s.power - dt);
  for (let i = 0; i < s.lights.length; i++) s.lights[i] = Math.max(0, s.lights[i] - dt * 2.7);
  for (let i = 0; i < 2; i++) {
    const prev = s.lift[i];
    s.lift[i] = clamp(prev + dt * (buttons[i] || s.pulse[i] > 0 ? 12 : -8));
    s.pulse[i] = Math.max(0, s.pulse[i] - dt);
    if (s.phase === 'play') paddle(s, i, (s.lift[i] - prev) * hz);
  }
  if (s.phase === 'drain') {
    const fall = ramp(s.age, 0, 0.13);
    s.x = s.fromX * (1 - fall);
    s.y = mix(s.fromY, drain, fall);
    s.size = 1 - ramp(s.age, 0.09, 0.38);
    s.score = 100 * Math.round((s.baseScore / 100) * (1 - ramp(s.age, 0.42, 0.88)));
    if (s.age >= 1.05) {
      s.round++;
      s.phase = 'serve';
      s.age = 0;
    }
  } else if (s.phase === 'serve') {
    s.size = ramp(s.age, 0, 0.22);
    if (s.age >= 0.22) {
      s.vx = serves[s.round % serves.length];
      s.vy = -635;
      s.phase = 'launch';
    }
  } else if (s.phase === 'stretch') {
    stretch(s);
  } else {
    s.vy += 560 * dt;
    const drag = Math.min(1 - 0.16 * dt, 820 / Math.hypot(s.vx, s.vy));
    s.vx *= drag;
    s.vy *= drag;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    // The serve jumps out of the cup and clears both flippers.
    if (s.phase === 'launch' && s.y < axle - 45) s.phase = 'play';
    if (s.phase === 'play') {
      playfield(s);
      if (s.y > axle + 20) {
        s.phase = 'drain';
        s.fromX = s.x;
        s.fromY = s.y;
        s.baseScore = s.score;
        s.age = 0;
      }
    }
  }
  if (s.frame % 3 === 0) {
    if (s.trail.length >= 12 || s.phase === 'drain') s.trail.shift();
    if (s.phase !== 'drain' && s.phase !== 'serve') s.trail.push({ x: s.x, y: s.y });
  }
}

export function advance(s, seconds, buttons) {
  s.remainder += seconds * hz;
  while (s.remainder >= 1) {
    step(s, buttons);
    s.remainder--;
  }
}

export function replay(time, s = newTable()) {
  // Cut into the opening serve with the ball already in flight. These are
  // just two button taps. Seeking or taking over uses the same contacts.
  const frame = (Math.round(time * hz) + 98) % (12 * hz);
  if (frame < s.frame) s = newTable();
  const idle = [false, false];
  while (s.frame < frame) {
    if (s.frame === 232) flip(s, 0);
    if (s.frame === 1801) flip(s, 1);
    step(s, idle);
  }
  return s;
}

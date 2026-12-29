import { surface, randomSequence } from './surface.js';
import { clamp, mix, ramp } from './timeline.js';
import { switchCue, solarPose, matchPose } from './switch-motion.js';
import solarShader from './solar.glsl';
import matchShader from './match.glsl';

const tau = Math.PI * 2;
const random = randomSequence(51);
const motes = Array.from({ length: 1200 }, () => ({
  angle: random() * tau,
  speed: random(),
  distance: random(),
  size: random() ** 3,
}));

// Draw the head and tail on the same orbit so seeking backwards also
// reconstructs the trails without a history buffer.
function stars(ctx, time, state, on, age, span) {
  const { daylight, slide, spin } = state;
  const dark = 1 - daylight;
  const burst = ramp(age, 0.38, 0.69) * (1 - ramp(age, 0.7, 1.66));
  const center = mix(-171, 171, slide);
  const count = 560 + 640 * dark;
  const pull = on ? 0.71 * burst : 0.47 * burst;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const m = motes[i];
    const far = i < 560;
    const orbit = far ? 58 + span * Math.sqrt(m.distance) : 64 + 500 * m.distance;
    const speed = ((0.16 + 0.34 * m.speed) * 260) / orbit;
    const r = orbit * (1 - pull);
    const a =
      m.angle + speed * (time + spin * 0.8) + spin * 0.37 + (on ? -1 : 1) * pull * orbit * 0.012;
    const x = center + Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (r < mix(49, 105, slide) || Math.abs(y) > span) continue;
    const trail = 0.35 + dark * (1 + speed * 4) + spin * m.speed * (on ? 16 : 7);
    const endAngle = a - trail / r;
    const endR = r + spin * m.size * (on ? 4 : -4);
    const bright = 0.35 + 0.65 * m.speed;
    ctx.globalAlpha = bright * (far ? 1 : dark) * (0.74 + 0.25 * Math.sin(m.angle + time * 2));
    ctx.lineWidth = (0.92 + m.size * 2.2) * (daylight * 0.5 + 0.7);
    ctx.strokeStyle =
      daylight > 0.55 ? '#bc7423' : m.size > 0.7 || spin > 2 ? '#fff1c4' : '#edb36a';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(center + Math.cos(endAngle) * endR, Math.sin(endAngle) * endR);
    ctx.stroke();
    if (m.size > 0.79) {
      if (daylight > 0.55) {
        ctx.fillStyle = '#fff2b4';
        ctx.fillRect(x - 1.8, y - 1.8, 2.2, 2.2);
      } else {
        ctx.drawImage(glow, x - 8, y - 8, 16, 16);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function fireflies(ctx, time, state, on, age) {
  const { burn, spark, slide } = state;
  if (!burn && !spark && (on || age > 1.3)) return;
  ctx.globalCompositeOperation = 'lighter';
  const x = mix(-155, 155, slide);
  const fly = on ? age - 0.23 : age;
  const flare = ramp(fly, 0, 0.08) * (1 - ramp(fly, 0.16, 1.14));
  for (let i = 0; i < 224; i++) {
    const m = motes[i];
    if (flare > 0) {
      const a = on && i % 2 ? m.angle : Math.PI + 1.5 * (m.distance - 0.28);
      const d = (1 - Math.exp(-3 * fly)) * (110 + 640 * m.speed);
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const px = x - 24 + d * dx,
        py = -5 + d * dy + 48 * fly * fly;
      const streak = (0.45 + m.size) * 68 * Math.exp(-fly * 6);
      ctx.globalAlpha = flare * (0.2 + 0.8 * m.distance) * clamp(1.25 - fly * m.speed * 3.3);
      ctx.strokeStyle = '#ffc264';
      ctx.lineWidth = 1 + 2 * m.size;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + dx * streak, py + dy * streak);
      ctx.stroke();
      ctx.drawImage(glow, px - 15, py - 15, 30, 30);
    }
    if (i > 127) continue;
    const old = (m.distance + time * (0.024 + m.speed * 0.051)) % 1;
    const distance = (64 + Math.pow(old, 0.7) * 760) * ramp(age, 0.3, 1.24);
    const radius = 7 + 44 * m.size;
    const px = x + Math.cos(m.angle) * distance,
      py = Math.sin(m.angle) * distance - old * 140 - 82;
    ctx.globalAlpha = burn * (0.71 + 0.28 * Math.sin(m.angle * 7 + time * 3.9)) * (1 - old * 0.49);
    ctx.drawImage(glow, px - radius, py - radius, radius * 2, radius * 2);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

const glow = document.createElement('canvas');
glow.width = glow.height = 96;
const g = glow.getContext('2d');
const glowGradient = g.createRadialGradient(48, 48, 0, 48, 48, 48);
for (const [radius, color] of [
  [0, '#ffffe4'],
  [0.085, '#ffedb6'],
  [0.145, '#ffac43a8'],
  [0.37, '#ff8b2942'],
  [1, '#f5711000'],
])
  glowGradient.addColorStop(radius, color);
g.fillStyle = glowGradient;
g.fillRect(0, 0, 96, 96);

export function createSwitch(host, options) {
  const match = host.id === 'match';
  const pose = match ? matchPose : solarPose;
  const draw = surface(host, match ? matchShader : solarShader, { ...pose(false, 0), scale: 1 });
  host.setAttribute('role', 'switch');
  host.setAttribute('aria-label', match ? 'Light match' : 'Sunlight');
  let manual = false,
    reduced = options.reduced,
    time = 0,
    pointer = null;
  let { on, age } = switchCue(match, 0);

  function paint() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const zoom = Math.min(w / (w < 640 ? 738 : 920), h / 690, 1.52);
    const state = pose(on, age);
    if (match && !on) state.drop *= Math.max(1, ((0.5 * h) / zoom + 135) / 660);
    const ctx = draw({ ...state, time }, zoom);
    ctx.translate(w / 2, h / 2);
    ctx.scale(zoom, zoom);
    if (match) fireflies(ctx, time, state, on, age);
    else {
      stars(ctx, time, state, on, age, Math.hypot((w / zoom) * 0.5 + 171, (h / zoom) * 0.5));
      const night = String(state.daylight < 0.74);
      if (document.body.dataset.night !== night) document.body.dataset.night = night;
    }
    const checked = match ? state.burn > 0.5 : state.slide > 0.5;
    if (host.getAttribute('aria-checked') !== String(checked))
      host.setAttribute('aria-checked', String(checked));
    if (manual)
      options.hint(
        match
          ? on
            ? 'Tap to blow it out'
            : 'Tap or strike to the right'
          : on
            ? 'Tap to collapse the sun'
            : 'Tap to bring back the sun',
      );
  }

  function toggle(direction) {
    const current = host.getAttribute('aria-checked') === 'true';
    const previousTime = time;
    if (!manual) options.requestManual();
    time = previousTime;
    on = direction ?? !current;
    age = reduced || current === on ? 8 : 0;
    paint();
  }
  host.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = { id: e.pointerId, x: e.clientX };
    host.setPointerCapture(e.pointerId);
  };
  host.onpointercancel = () => {
    pointer = null;
  };
  host.onpointerup = (e) => {
    if (e.pointerId !== pointer?.id) return;
    const distance = e.clientX - pointer.x;
    pointer = null;
    toggle(Math.abs(distance) > 22 ? distance > 0 : undefined);
  };
  host.onclick = (e) => {
    if (!e.detail) toggle();
  };
  host.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      toggle(e.key === 'ArrowRight');
    }
  };
  return {
    render(t) {
      time = t;
      ({ on, age } = switchCue(match, t));
      paint();
    },
    startManual() {
      manual = true;
      time = 0;
      on = !match;
      age = 8;
      paint();
    },
    update(dt) {
      if (reduced) age = 8;
      else {
        age += dt;
        time += dt;
      }
      if (!dt || (!reduced && (!match || on || age < 1.75))) paint();
    },
    stopManual() {
      manual = false;
    },
    setReducedMotion(value) {
      reduced = value;
      if (manual && reduced) {
        age = 8;
        paint();
      }
    },
  };
}

import * as T from 'three';
import { surface } from './surface.js';
import coastURL from './gull-island.webp';
import shader from './island.glsl';
import { clamp, mix } from './timeline.js';
import { morning, crossing, returnTrip, endTime, formatTime, tideAt, tideDemo } from './tide.js';

// The route follows the ridge of sand, in painting coordinates. Each point
// gives its centre and the local half-width of the beach.
const ridge = [
  [35, 538, 73],
  [65, 508, 63],
  [103, 475, 68],
  [120, 448, 63],
  [103, 405, 49],
  [100, 382, 45],
  [131, 351, 47],
  [178, 326, 39],
  [238, 301, 33],
  [304, 280, 27],
  [341, 257, 29],
  [347, 237, 26],
  [326, 218, 20],
  [275, 198, 16],
  [260, 184, 26],
  [268, 177, 29],
];

function point(t) {
  const progress = clamp(t) * (ridge.length - 1);
  const i = Math.min(Math.floor(progress), ridge.length - 2);
  return ridge[i].map((v, j) => mix(v, ridge[i + 1][j], progress - i));
}

function elevation() {
  const width = 400,
    height = 765;
  const bytes = new Uint8Array(width * height);
  for (let step = 0; step <= 400; step++) {
    const [x, y, r] = point(step / 400);
    for (let j = Math.floor(y - r); j <= y + r; j++) {
      for (let i = Math.max(Math.floor(x - r), 0); i <= x + r; i++) {
        const d = ((i - x) ** 2 + (j - y) ** 2) / (r * r);
        const k = (height - 1 - j) * width + i;
        bytes[k] = Math.max(bytes[k], 255 * (1 - d));
      }
    }
  }
  const map = new T.DataTexture(bytes, width, height, T.RedFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const curve = (minute) => [
  23 + (354 * (minute - morning)) / (endTime - morning),
  788 + 21 * Math.cos(((minute - crossing - 90) * 2 * Math.PI) / (returnTrip - crossing)),
];

function plot(ctx, minute) {
  ctx.strokeStyle = '#e1f0f5bc';
  ctx.lineCap = 'round';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  function arc(start, end, weight) {
    ctx.lineWidth = weight;
    ctx.beginPath();
    for (let m = start; m <= end; m += 2) ctx.lineTo(...curve(m));
    ctx.stroke();
  }
  arc(morning, endTime, 1.7);
  ctx.strokeStyle = '#fff';
  ctx.font = '500 13px Inter, sans-serif';
  for (const start of [crossing, returnTrip]) {
    arc(start, start + 180, 5);
    ctx.fillText(formatTime(start, false), curve(start)[0], 842);
    ctx.fillText(formatTime(start + 180, false), curve(start + 180)[0], 842);
  }
  const [x, y] = curve(minute);
  ctx.font = '560 17px Inter, sans-serif';
  ctx.fillText(formatTime(minute), clamp(x, 53, 347), y - 28);
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
}

function wildlife(ctx, time, state) {
  ctx.save();
  ctx.translate(0, 115);
  ctx.strokeStyle = '#dbc796';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(108 + 7 * state.high, 509);
  ctx.quadraticCurveTo(115, 524, 107, 535);
  ctx.stroke();
  ctx.fillStyle = '#61391f';
  ctx.fillRect(105, 526, 4, 18);
  ctx.fillStyle = '#efc591';
  ctx.fillRect(105, 526, 4, 2);
  ctx.save();
  ctx.translate(139 + 7 * state.high, 489 + 1.65 * Math.sin(time * 2.7));
  ctx.rotate(-0.58 + 0.14 * Math.sin(time * 1.3) * state.high);
  ctx.shadowColor = '#171310ab';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#ce2312';
  const hull = new Path2D('M-36 0Q-20 -16 34 -10L34 9Q-20 16 -36 0');
  ctx.fill(hull);
  ctx.shadowColor = 'transparent';
  ctx.translate(0, -6);
  const interior = ctx.createLinearGradient(0, -10, 0, 10);
  interior.addColorStop(0, '#581f14');
  interior.addColorStop(0.67, '#aa6942');
  interior.addColorStop(1, '#763720');
  ctx.fillStyle = interior;
  ctx.strokeStyle = '#fff5c8';
  ctx.lineWidth = 2;
  ctx.fill(hull);
  ctx.stroke(hull);
  ctx.fillStyle = '#eac290';
  for (const x of [-16, 1, 18]) ctx.fillRect(x, -8, 4, 17);
  ctx.fillStyle = '#fff0c9';
  ctx.fillRect(-19, -2, 45, 1.6);
  ctx.restore();
  if (state.walk !== null) {
    const [x, y] = point(0.028 + 0.932 * state.walk);
    ctx.save();
    ctx.translate(x, y);
    const s = 1.25 - 0.6 * state.walk;
    ctx.scale(s, s);
    if (state.dark > 0.4) {
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 33);
      glow.addColorStop(0, '#fffbdc');
      glow.addColorStop(1, '#ffb66800');
      ctx.fillStyle = glow;
      ctx.fillRect(-33, -33, 66, 66);
    }
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 6, side * 2);
      ctx.fillStyle = '#4b281f42';
      ctx.beginPath();
      ctx.ellipse(-7, 2, 10, 2.3, -0.32, 0, 7);
      ctx.fill();
      for (const foot of [-1, 1]) {
        ctx.fillStyle = '#49271f';
        ctx.fillRect(foot * 1.8 - 1, -7, 1.7, 7 + foot * Math.sin(time * 9 + side) * 2);
      }
      ctx.fillStyle = side < 0 ? '#fff4da' : '#1a4055';
      ctx.fillRect(-3.15, -15, 6.3, 10);
      ctx.fillStyle = side < 0 ? '#db9137' : '#37221a';
      ctx.beginPath();
      ctx.arc(0, -16, side < 0 ? 4.2 : 2.8, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.strokeStyle = '#fffffff0';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    const x = ((time * (23 + i * 4) + i * 176) % 490) - 42;
    const y = 217 + 113 * i + 30 * Math.sin(time * 0.72 + i * 3);
    const dy = -4 * Math.cos(4.5 * time + i);
    ctx.beginPath();
    ctx.moveTo(x - 8, y + dy);
    ctx.quadraticCurveTo(x - 3, y - 4, x, y);
    ctx.quadraticCurveTo(x + 3, y - 4, x + 8, y + dy);
    ctx.stroke();
  }
  ctx.restore();
}

export async function createIsland(host, options) {
  const coast = await new T.TextureLoader().loadAsync(coastURL);
  const draw = surface(host, shader, { coast, relief: elevation(), high: 0, dusk: 0, dark: 0 });
  const heading = document.createElement('h2');
  const subtitle = document.createElement('p');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = morning;
  slider.max = endTime;
  slider.setAttribute('aria-label', 'Time at Gull Island');
  host.append(heading, subtitle, slider);
  let time = 0,
    minute = morning,
    displayed,
    manual = false,
    reduced = options.reduced;
  function paint() {
    if (!host.clientWidth) return;
    const state = tideAt(minute);
    if (displayed !== minute) {
      displayed = minute;
      heading.textContent = state.heading;
      subtitle.textContent = state.subtitle;
      slider.value = minute;
      slider.setAttribute('aria-valuetext', formatTime(minute) + ', ' + state.heading);
    }
    const { high, dusk, dark } = state;
    const ctx = draw({ time, high, dusk, dark });
    wildlife(ctx, time, state);
    plot(ctx, minute);
  }
  slider.oninput = () => {
    const selected = +slider.value;
    if (!manual) options.requestManual();
    minute = selected;
    paint();
  };
  slider.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.stopPropagation();
  };
  return {
    render(t) {
      time = t;
      minute = tideDemo(t);
      paint();
    },
    startManual() {
      manual = true;
      minute = morning;
      time = 0;
      options.hint('Drag the tide curve to change the time');
      paint();
    },
    update(dt) {
      if (!reduced) time += dt;
      if (!reduced || !dt) paint();
    },
    stopManual() {
      manual = false;
    },
    setReducedMotion(value) {
      reduced = value;
    },
  };
}

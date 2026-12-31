import { instrument, drawing } from './instruments.js';
import { clamp, mix, ramp } from './timeline.js';

const names = [
  'Air quality',
  'Countdown',
  'Charging',
  'Radar',
  'Clock',
  'Chance of rain',
  'Compass',
  'Flight to Nice',
  'Market price',
];
const ink = '#19191c',
  gray = '#ececef',
  soft = '#dcdcdf',
  green = '#40cc6b',
  red = '#fa635c',
  orange = '#ff9826',
  blue = '#328ce9';
const pi = Math.PI,
  deg = pi / 180;
const start = 135,
  end = 405;
const point = (angle, r) => [Math.cos(angle * deg) * r, Math.sin(angle * deg) * r];
const air = ['#5bce87', '#d2d344', '#ffbc39', '#ff754e', '#ea568e', '#b060c6', '#686bd4'];
function dot(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 2 * pi);
  c.fill();
}
function line(c, x, y, u, v, width, color) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function arc(c, r, a, b, width, color) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(0, 0, r, a * deg, b * deg, a > b);
  c.stroke();
}
function gauge(c, amount, color, marker = true, origin = start) {
  arc(c, 98, start, end, 21.5, gray);
  const angle = origin + 270 * amount;
  arc(c, 98, origin, angle, 21.5, color);
  if (marker) {
    dot(c, ...point(angle, 98), 18, 'white');
    dot(c, ...point(angle, 98), 11.1, color);
  }
}
function label(c, text, size, x = 0, y = 0, color = ink) {
  c.font = '500 ' + size + 'px ui-rounded, "SF Pro Rounded", Inter, sans-serif';
  c.fillStyle = color;
  c.fillText(text, x, y + size * 0.345);
}
// Clip each column independently so a changing ones place leaves the tens still.
function roll(c, value, previous, size, y = -6) {
  const n = Math.floor(value),
    fraction = ramp(value - n, 0.16, 0.84);
  const from = String(n),
    to = String(n + 1);
  const region = size * 1.16;
  function draw(text, i = 0, dy = 0, alpha = 1) {
    const width = mix(from.length, to.length, fraction);
    c.globalAlpha = alpha;
    label(c, text, size, (i - (width - 1) / 2) * size * 0.555, y + dy);
  }
  c.save();
  c.beginPath();
  c.rect(-80, y - region / 2, 160, region);
  c.clip();
  for (let i = 0; i < Math.max(from.length, to.length); i++) {
    if (from[i] === to[i]) draw(from[i], i);
    else {
      const speed = clamp(Math.abs(value - previous) * 0.9);
      // A faint second impression gives the spinning reel a short motion trail.
      if (from[i] && fraction < 1) draw(from[i], i, -fraction * region, 1 - fraction);
      if (to[i] && fraction > 0) draw(to[i], i, (1 - fraction) * region, fraction);
      if (speed && fraction > 0 && fraction < 1) {
        const digit = from[i] || to[i];
        draw(digit, i, Math.sign(value - previous) * size * 0.08, 0.2 * speed);
      }
    }
  }
  c.restore();
}
function airQuality(c, t) {
  const color = c.createConicGradient(start * deg, 0, 0);
  air.forEach((hex, i) => color.addColorStop(i * 0.125, hex));
  const amount = 0.31 + 0.32 * ramp(t, 0, 2.4) - 0.47 * ramp(t, 2.5, 5.4) + 0.15 * ramp(t, 5.6, 8);
  gauge(c, 1, color, false);
  dot(c, ...point(start, 98), 10.75, air[0]);
  dot(c, ...point(start + 270 * amount, 98), 18, 'white');
  // Use an arc over the same conic gradient to match the color at the marker.
  arc(c, 98, start + 270 * amount, start + 270 * amount + 0.01, 22, color);
  for (let i = -2; i <= 2; i++) {
    for (let j = -2 + Math.abs(i) * 0.5; j <= 2 - Math.abs(i) * 0.5; j++) {
      const d = Math.hypot(i, j);
      c.globalAlpha = 0.7 + 0.3 * Math.cos(t * 5 - d * 1.4 + 1.6);
      dot(c, i * 15.5, -6 + j * 18, 6 - d * 0.9, ink);
    }
  }
  c.globalAlpha = 1;
  label(c, 'AQI', 46, 0, 74);
}
function countdown(c, t) {
  const remaining = (x) => 15 - Math.min(8, Math.floor(x / 0.8)) + 8 * ramp(x, 6.47, 7.51);
  const time = (x) => mix(remaining(Math.max(0, x - 0.21)), remaining(x), ramp(x % 0.8, 0, 0.21));
  const n = time(t);
  arc(c, 89, 0, 360, 8, '#e6e6e9');
  for (let i = 0; i < 60; i++) {
    const angle = -90 + i * 6;
    if (i % 5 === 0) line(c, ...point(angle, 78), ...point(angle, 89), 8, '#e6e6e9');
    dot(c, ...point(angle, 104), 4, i <= Math.round(n) ? orange : soft);
  }
  roll(c, n, time(t - 0.02), 84, -1);
}
function battery(c, t) {
  const value = (x) =>
    69 + 31 * (1 - (1 - ramp(x, 0.55, 3.6)) ** 2) * (1 - ramp(x, 4.95, 7.35)) ** 2;
  const n = value(t);
  gauge(c, n / 100, green, false);
  roll(c, n, value(t - 0.02), 84 - 15 * ramp(n, 97, 100));
  c.fillStyle = t > 0.62 && t < 4.9 ? green : ink;
  c.fill(
    new Path2D('M4 54Q8 50 7 57L4 72H13Q17 72 14 76L-4 100Q-8 103-7 97L-4 82H-13Q-17 82-14 78Z'),
  );
}
function radar(c, t) {
  const angle = 201 + t * 45;
  const haze = c.createRadialGradient(0, 0, 10, 0, 0, 142);
  haze.addColorStop(0, '#308ce82c');
  haze.addColorStop(1, '#308ce800');
  dot(c, 0, 0, 142, haze);
  for (let j = 0; j < 2; j++) {
    const phase = (t * 0.51 + j * 0.5 + 0.24) % 1;
    arc(c, 19 + phase * 69, 0, 360, 9, 'rgba(49,137,230,' + 0.41 * (1 - phase) + ')');
  }
  c.fillStyle = '#418def20';
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, 99, -pi / 2, 0);
  c.fill();
  for (let i = 1; i < 27; i++) {
    const a = i * 10;
    dot(c, ...point(a, 99), 5, soft);
    c.globalAlpha = Math.max(0, 1 - ((angle + 360 - a) % 360) / 63);
    dot(c, ...point(a, 99), 5, blue);
    c.globalAlpha = 1;
  }
  dot(c, 0, 0, 17.5, blue);
  arc(c, 99, -90, 0, 17, blue);
  c.rotate(angle * deg);
  dot(c, 99, 0, 8.7, ink);
  for (const y of [-20, 20]) line(c, 86, y, 112, y, 10, ink);
}
function clock(c, t) {
  dot(c, 0, 0, 108, '#f5f5f7');
  c.lineCap = 'butt';
  for (let i = 0; i < 60; i++)
    line(c, ...point(i * 6, 87), ...point(i * 6, 99), 4.3, i % 5 ? '#d1d1d5' : ink);
  c.lineCap = 'round';
  for (let i = 1; i <= 4; i++) label(c, i * 3, 40, ...point(i * 90 - 90, 69));
  const angle = t * 45 - 85;
  line(c, ...point(angle, -24), ...point(angle, 85), 2.6, ink);
  line(c, 0, 0, -43, -30, 8, orange);
  line(c, 0, 0, 64, -45, 6, orange);
  dot(c, 0, 0, 13, orange);
  dot(c, 0, 0, 7.5, 'white');
}
function rain(c, t) {
  const value = (x) =>
    36 + 38 * (1 - (1 - ramp(x, 1.55, 4.7)) ** 2) * (1 - ramp(x, 5.1, 7.25)) ** 2;
  const n = value(t);
  const color = c.createLinearGradient(0, -70, 0, 72);
  color.addColorStop(0, blue);
  color.addColorStop(1, '#61bdeb');
  gauge(c, n / 100, color);
  c.globalAlpha = (n - 36) * 0.008;
  for (let i = 0; i < 17; i++) {
    const y = ((i * 37 + t * 127) % 97) - 52;
    const x = ((i * 83) % 102) - 51 - y * 0.19;
    line(c, x, y, x - 1.7, y + 8, 2.2, blue);
  }
  c.globalAlpha = 1;
  roll(c, n, value(t - 0.02), 83);
  c.fillStyle = ink;
  c.fill(
    new Path2D(
      'M-25 81A25 26 0 0 1 25 81 Q21 76 17 81 Q13 76 9 81 Q5 76 0 81 Q-5 76-9 81 Q-13 76-17 81 Q-21 76-25 81',
    ),
  );
  c.beginPath();
  c.moveTo(0, 53);
  c.lineTo(0, 99);
  c.bezierCurveTo(0, 107, -12, 106, -12, 99);
  c.lineWidth = 4;
  c.strokeStyle = ink;
  c.stroke();
}
function compass(c, t) {
  const value = (x) =>
    318 + 30 * ramp(x, 0.27, 2.34) - 65 * ramp(x, 2.95, 4.9) + 35 * ramp(x, 5.5, 7.5);
  const n = value(t);
  c.save();
  c.rotate(-n * deg);
  for (let i = 0; i < 60; i++) {
    const a = i * 6 - 90;
    c.lineCap = i % 5 ? 'butt' : 'round';
    line(c, ...point(a, 97), ...point(a, 108), 4.2, i % 5 ? '#d1d1d4' : i % 15 ? '#aaaab0' : ink);
  }
  c.fillStyle = red;
  c.fill(new Path2D('M-9-97L-2-111Q0-114 2-111L9-97Q11-94 7-94H-7Q-11-94-9-97'));
  c.restore();
  line(c, 0, -105, 0, -89, 6.4, ink);
  roll(c, n, value(t - 0.02), 71);
  label(c, n < 292.5 ? 'O' : n < 337.5 ? 'NO' : 'N', 39, 0, 57);
}
function flight(c, t) {
  const value = (x) => 85 - 84 * clamp(x / 6) * (1 - ramp(x, 6.28, 7.76));
  const n = value(t),
    progress = (85 - n) / 84;
  for (let i = 0; i <= 27; i++)
    dot(c, ...point(start + i * 10, 99), 5.2, i < 27 * progress ? blue : soft);
  roll(c, n, value(t - 0.02), 84, -8);
  label(c, 'NCE', 46, 0, 74);
  c.rotate((135 + progress * 270) * deg);
  c.translate(99, 0);
  c.rotate(pi);
  c.fillStyle = ink;
  c.fill(
    new Path2D(
      'M-3-12Q0-21 3-12L4-6 14 2Q16 4 14 6L4 4 3 10 7 14V16L0 15 -7 16V14L-3 10-4 4-14 6Q-16 4-14 2L-4-6Z',
    ),
  );
}
function price(c, t) {
  const value = (x) =>
    187 + 6 * ramp(x, 0.11, 1.96) - 15 * ramp(x, 2.21, 4.74) + 9 * ramp(x, 5.21, 7.41);
  const n = value(t),
    color = n >= 184 ? green : red;
  gauge(c, (n - 184) / 31, color, true, 270);
  roll(c, n, value(t - 0.02), 71);
  label(c, '$', 47, 0, 76, color);
}

const gauges = [airQuality, countdown, battery, radar, clock, rain, compass, flight, price];
export function createWidgets(host, options) {
  host.innerHTML =
    '<canvas aria-hidden="true"></canvas><div>' +
    names.map((name) => '<button aria-label="' + name + '"></button>').join('') +
    '</div>';
  const context = drawing(host.firstElementChild, 960, 960);
  const buttons = [...host.querySelectorAll('button')];
  const demo = (t) => gauges.map(() => ({ t, playing: true }));
  const player = instrument(options, {
    demo,
    reset: () => demo(0),
    hint: 'Tap a dial to pause or play · Drag to scrub',
    advance(state, dt, reduced) {
      if (reduced) return false;
      state.forEach((s) => {
        if (s.playing) s.t = (s.t + dt) % 8;
      });
      return state.some((s) => s.playing);
    },
    draw(state, manual, reduced) {
      const c = context();
      if (!c) return;
      c.textAlign = 'center';
      c.lineCap = 'round';
      gauges.forEach((g, i) => {
        c.save();
        c.translate(197 + (i % 3) * 283, 204 + Math.floor(i / 3) * 276);
        g(c, state[i].t);
        c.restore();
        buttons[i].setAttribute('aria-pressed', !reduced && state[i].playing);
      });
    },
  });
  buttons.forEach((el, i) => {
    let down = null;
    el.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      const s = player.control()[i];
      down = { x: e.clientX, t: s.t, moving: s.playing };
      s.playing = false;
    };
    el.onpointermove = (e) => {
      if (!down) return;
      const delta = e.clientX - down.x;
      if (Math.abs(delta) > 3) down.scrub = true;
      if (!down.scrub) return;
      player.control()[i].t = (down.t + (((8 * delta) / el.offsetWidth) % 8) + 8) % 8;
      player.paint();
    };
    el.onlostpointercapture = () => {
      if (!down) return;
      const s = player.control()[i];
      if (!down.scrub) {
        if (player.reduced) s.t = (s.t + 1) % 8;
        else s.playing = !down.moving;
      }
      down = null;
      player.paint();
    };
    el.onclick = (e) => {
      if (e.detail) return;
      const s = player.control()[i];
      if (player.reduced) s.t = (s.t + 1) % 8;
      else s.playing = !s.playing;
      player.paint();
    };
    el.onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const s = player.control()[i];
      s.playing = false;
      s.t = (s.t + 8 + (e.key === 'ArrowLeft' ? -0.2 : 0.2)) % 8;
      player.paint();
    };
  });
  return player;
}

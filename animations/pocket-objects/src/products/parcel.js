import { product } from './stage.jsx';
import { layer, clamp, ramp, mix } from './art.js';
import { randomSequence } from '../random.js';

const labels = ['Packed', 'In transit', 'Nearby', 'Delivered'];
const ink = '#193333',
  blue = '#1b5dda';
const map = layer(620, 365, ({ c, box, oval, path, group }) => {
  const rand = randomSequence(726);
  box(0, 0, 620, 365, 0, '#e2ead7');
  group(300, 182, -0.23, 1, () => {
    for (let i = -5; i < 5; i++)
      for (let j = -4; j < 4; j++) {
        const x = i * 85,
          y = j * 69;
        const park = rand() > 0.79;
        box(x, y, 77, 61, 7, park ? '#b8d69e' : '#eee9d9', '#fff9e9', 7);
        if (park) {
          for (let k = 0; k < 6; k++) {
            const a = x + 12 + rand() * 52,
              b = y + 11 + rand() * 38;
            oval(a + 2, b + 4, 7, 6, '#4e8a5166');
            oval(a, b, 7, 7, '#85b374');
            oval(a - 2, b - 2, 5, 5, '#9cc584');
          }
        } else {
          for (let k = 0; k < 4; k++) {
            const a = x + 6 + 34 * (k % 2),
              b = y + 5 + 25 * Math.floor(k / 2);
            const w = 18 + rand() * 13,
              h = 12 + rand() * 7;
            box(a + 2, b + 4, w, h, 2, '#d4cdbf');
            box(a, b, w, h, 2, rand() > 0.18 ? '#fffcf5' : '#f7d9bc');
          }
        }
      }
  });
  const d = 'M165 -20C93 77 389 133 315 237S238 340 265 395';
  path(d, null, '#bad1a6', 77);
  path(d, null, '#99cee4', 62);
  path(d, null, '#8bc5da', 51);
  for (let i = 0; i < 40; i++) {
    const x = 245 + Math.sin(i * 3) * 8;
    path(`M${x} ${i * 11}l10 -2`, null, '#fff2', 1);
  }
  path('M266 176H401', null, '#a8ad9e', 40);
  path('M266 176H401', null, '#fffaf0', 34);
  path('M139 42L231 22 M240 293L351 309', null, '#fffaf0', 14);
});
function point(t) {
  const stops = [
    [0, 68, 277],
    [0.18, 165, 277],
    [0.34, 165, 176],
    [0.7, 430, 176],
    [0.86, 430, 80],
    [1, 551, 80],
  ];
  const i = stops.findIndex(([time]) => time >= t);
  if (i <= 0) return t <= 0 ? [68, 277] : [551, 80];
  const [a, x, y] = stops[i - 1],
    [b, u, v] = stops[i];
  return [mix(x, u, (t - a) / (b - a)), mix(y, v, (t - a) / (b - a))];
}
function smooth(t) {
  const [x, y] = point(t - 0.022),
    [u, v] = point(t + 0.022),
    [a, b] = point(t);
  return [(x + u + 2 * a) / 4, (y + v + 2 * b) / 4, Math.atan2(v - y, u - x)];
}
const initial = () => ({ p: 0, target: 0 });
function film(t) {
  const p =
    ramp(t, 0.6, 3.75) * 0.34 +
    0.36 * ramp(t, 4, 6.9) +
    0.3 * ramp(t, 7.1, 9.36) -
    ramp(t, 10.6, 12);
  return { p, target: p };
}
const distance = [0, 0.34, 0.7, 1];
const current = (p) => (p > 0.995 ? 3 : p >= 0.69 ? 2 : p > 0.015 ? 1 : 0);
export default product({
  width: 620,
  height: 498,
  initial,
  film,
  hint: 'Drag the route timeline or jump to a delivery stage',
  controls: [
    {
      label: 'Delivery progress',
      range: [0, 100],
      value: (s) => s.p * 100,
      valueText: (s) => labels[current(s.p)],
      box: [68, 374, 484, 55],
      change: (s, v) => (s.p = s.target = v / 100),
    },
    ...labels.map((label, i) => ({
      label,
      pressed: (s) => current(s.p) === i,
      box: [i * 154, 430, 154, 55],
      tap: (s) => (s.target = distance[i]),
    })),
  ],
  update(s, dt, reduced) {
    if (s.p === s.target) return false;
    s.p += clamp(s.target - s.p, -dt * 0.34, dt * 0.34);
    if (reduced) s.p = s.target;
    return true;
  },
  paint({ c, group, box, oval, path, shadow, linear, text }, s) {
    const p = s.p,
      arrived = ramp(p, 0.93, 1),
      [x, y, angle] = smooth(p);
    c.save();
    box(10, 5, 600, 354, 30, null);
    c.clip();
    c.drawImage(map(), 0, 0, 620, 365);
    function route(limit, col, w) {
      c.beginPath();
      c.moveTo(68, 277);
      for (let i = 0; i <= 150; i++) {
        const [x, y] = smooth((limit * i) / 150);
        c.lineTo(x, y);
      }
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke();
    }
    route(1, '#fff', 14);
    route(1, '#b1c4ed', 8);
    route(p, blue, 9);
    oval(68, 277, 10, 10, blue, 'white', 4);
    shadow('#14395844', 5, 4, () => box(514, 16, 70, 47, 17, arrived > 0.8 ? '#158356' : ink));
    path('M539 39l10 -9 10 9v12h-7v-7h-6v7h-7Z', 'white');
    path('M543 59l6 10 6-10Z', arrived > 0.8 ? '#158356' : ink);
    for (let i = 1; i <= 4; i++) {
      const [u, v] = smooth(p - i * 0.018);
      oval(u, v, 4 - i * 0.6, 4 - i * 0.6, '#ffffffde');
    }
    group(x, y, angle, 1, () => {
      shadow('#18334366', 10, 5, () => box(-27, -15, 56, 30, 7, '#673d17'));
      for (let i of [-18, 16]) for (let j of [-17, 11]) box(i, j, 10, 6, 2, '#273332');
      box(2, -15, 27, 30, 7, linear(0, -16, 0, 15, '#ffde67', '#ffb126', '#ec8f00'));
      box(11, -13, 12, 26, 5, '#294451');
      box(14, -10, 4, 20, 1, '#588397');
      box(
        -29,
        -17,
        36,
        34,
        4,
        linear(0, -17, 0, 17, '#fff675', '#ffbc24', '#ef9312'),
        '#c58209',
        1,
      );
      path('M-20 -5h13l-5 5h10l-15 10 5-7h-9Z', '#754517');
      for (let d of [-10, 7]) box(26, d, 3, 6, 1, '#fffdd1');
    });
    if (arrived) {
      group(530, 126 + (1 - arrived) * 35, 0, 0.85 + 0.15 * arrived, () => {
        c.globalAlpha = arrived;
        box(-62, -17, 124, 34, 17, '#127547');
        text('✓  Delivered', 0, 0, 15, 'white', 640);
      });
    }
    c.restore();
    box(68, 399, 484, 7, 4, '#bdcdb9');
    box(68, 399, 484 * p, 7, 4, blue);
    labels.forEach((l, i) => {
      const u = 68 + distance[i] * 484;
      oval(u, 402, 8, 8, p >= distance[i] ? blue : '#a1b399');
      text(l, 77 + 154 * i, 450, 18, current(p) === i ? blue : ink, current(p) === i ? 700 : 460);
    });
    shadow('#25416b40', 7, 3, () => oval(68 + p * 484, 402, 15, 15, 'white'));
    oval(68 + p * 484, 402, 8, 8, blue);
  },
});

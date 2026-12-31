import { product } from './stage.jsx';
import { layer, ramp, mix, clamp } from './art.js';
import { randomSequence } from '../random.js';

const cards = [
  ['Current', '0462', '#1c294d', '#477ac5', '#9acce9'],
  ['Horizon', '3819', '#ae3424', '#fb6949', '#ffde80'],
  ['Studio', '6208', '#123e39', '#248377', '#93e3cc'],
];
const art = cards.map(([name, last, a, b, d], i) =>
  layer(350, 215, ({ c, box, text, path, linear, oval }) => {
    box(0, 0, 350, 215, 20, linear(0, 0, 275, 235, a, b, a));
    c.clip();
    c.lineWidth = 1;
    for (let j = 0; j < 50; j++) {
      c.globalAlpha = 0.22 + j * 0.009;
      path(
        `M${60 + j * 3} 235 Q${100 + 5 * j} ${56 + i * 35} 255 ${105 + j * 1.8} T382 ${-35 + 4 * j}`,
        null,
        d,
        1.15,
      );
    }
    c.globalAlpha = 1;
    box(0, 0, 350, 215, 20, linear(0, 0, 230, 200, '#ffffff26', '#fff0', '#0001'), '#fff6', 2);
    text(name, 23, 29, 21, 'white', 680, 'left');
    text('••  ' + last, 326, 29, 15, 'white', 580, 'right');
    box(
      25,
      82,
      48,
      37,
      7,
      linear(25, 83, 73, 120, '#b49065', '#fff2c6', '#bf9550', '#fae1a0'),
      '#ffe5a9',
    );
    path('M25 94h48 M25 106h48 M38 83v36 M60 83v36', null, '#6d592b99', 1);
    box(39, 92, 20, 16, 4, '#ffecbb', '#6d592b99');
    for (let r = 0; r < 4; r++)
      path(
        `M${80 + r * 5} ${96 - r * 3} q${4 + r * 2} ${5 + r * 3} 0 ${10 + r * 6}`,
        null,
        'white',
        1.8,
      );
    text('GAN  TU', 24, 183, 15, 'white', 550, 'left', 'monospace');
    oval(292, 181, 17, 17, '#ffebe6c9');
    oval(312, 181, 17, 17, '#fff9');
  }),
);
const leather = layer(410, 188, ({ c, path, linear, box, oval }) => {
  const cut =
    'M5 7 Q105 4 163 29 Q205 45 247 29 Q305 4 405 7 L405 147 Q405 182 370 182 H40 Q5 182 5 147Z';
  path(cut, linear(5, 5, 52, 190, '#b2552a', '#a14a23', '#833318', '#69230e'), '#692910', 4);
  c.save();
  c.clip(new Path2D(cut));
  const random = randomSequence(40);
  for (let i = 0; i < 32000; i++) {
    c.fillStyle = random() > 0.45 ? '#3c140e24' : '#ffe1af21';
    c.fillRect(410 * random(), 188 * random(), random() * 2 + 0.4, 0.65);
  }
  path(cut, null, '#ffbf7755', 6);
  c.setLineDash([4, 5]);
  const seam =
    'M17 20 Q100 18 159 41 Q205 58 251 41 Q310 18 393 20 V144 Q393 170 367 170 H43 Q17 170 17 144Z';
  path(seam, null, '#41150599', 3);
  path(seam, null, '#f4ac72', 1.35);
  c.restore();
  box(
    310,
    71,
    99,
    66,
    [18, 0, 0, 18],
    linear(310, 71, 310, 138, '#bf6532', '#8d381d'),
    '#62260e',
    2,
  );
  oval(344, 104, 19, 19, linear(332, 87, 355, 122, '#ffe4a3', '#986124', '#ffd285'), '#571c0d', 3);
  oval(344, 104, 14, 14, linear(330, 87, 352, 126, '#945311', '#f9cf75', '#b67b35'), '#fff4ce88');
});
const initial = () => ({ f: [0, 0, 0], pick: -1, pay: 0, paid: false });
function film(t) {
  const f = [ramp(t, 3.7, 4.46) - ramp(t, 8.4, 9.22), ramp(t, 0.9, 1.66) - ramp(t, 2.5, 3.24), 0];
  const pay = ramp(t, 5, 6.05) - ramp(t, 7.74, 8.28);
  return { f, pick: f.findIndex((x) => x > 0.45), paid: pay > 0.5, pay };
}
const top = (s, i) =>
  mix(66 + 58 * i + Math.max(...s.f) * 198, 18, s.f[i]) - s.f[i] * 10 * Math.sin(s.pay * Math.PI);
function choose(i) {
  return (s) => {
    s.pick = s.pick === i ? -1 : i;
    s.paid = false;
  };
}
export default product({
  initial,
  film,
  hint: 'Choose a card · Tap to pay in this demo',
  controls: [
    ...cards.map(([n, last], i) => ({
      label: n + ' ending in ' + last,
      box: (s) =>
        s.pick >= 0 && s.pick !== i
          ? null
          : [105, top(s, i), 350, s.pick === i ? 208 : i === 2 ? 87 : 55],
      tap: choose(i),
      pressed: (s) => s.pick === i,
    })),
    {
      label: 'Choose a card',
      name: (s) =>
        s.pick < 0 ? 'Select a card' : s.paid ? 'Close receipt' : 'Simulate an $18.50 payment',
      box: [135, 464, 290, 64],
      tap: (s) => {
        if (s.pick < 0) s.pick = 2;
        else if (s.paid) {
          s.paid = false;
          s.pick = -1;
        } else s.paid = true;
      },
    },
  ],
  update(s, dt, reduced) {
    if (s.f.every((v, i) => v === Number(s.pick === i)) && s.pay === Number(s.paid)) return false;
    const k = reduced ? 1 : 1 - Math.exp(-10 * dt);
    s.f = s.f.map((v, i) => {
      const target = Number(i === s.pick);
      return Math.abs(v - target) < 0.001 ? target : mix(v, target, k);
    });
    s.pay = reduced ? Number(s.paid) : clamp(s.pay + dt * (s.paid ? 1.12 : -2.8));
    return true;
  },
  paint({ c, box, oval, path, text, group, shadow, linear }, s) {
    shadow('#52220a44', 30, 17, () => box(80, 211, 400, 236, 33, '#643119', '#472314', 3));
    box(86, 219, 388, 195, 26, '#431e10');
    c.save();
    c.beginPath();
    c.rect(0, 0, 560, 430);
    c.clip();
    for (const i of [0, 1, 2].sort((a, b) => s.f[a] - s.f[b])) {
      group(280, top(s, i) + 108, (i - 1) * 0.05 * (1 - s.f[i]), 1, () => {
        shadow('#16090370', 11, 5, () => c.drawImage(art[i](), -175, -108, 350, 215));
        if (s.f[i] > 0.8 && s.pay) {
          c.save();
          box(-175, -108, 350, 215, 20, null);
          c.clip();
          const x = -320 + s.pay * 680;
          box(-175, -108, 350, 215, 20, linear(x - 85, 30, x + 45, -30, '#fff0', '#fff6', '#fff0'));
          c.restore();
        }
      });
    }
    c.restore();
    const done = ramp(s.pay, 0.38, 0.88);
    if (done)
      group(280, 325 - done * 108, 0, 1, () => {
        shadow('#0004', 10, 1, () => box(-124, -83, 248, 164, 9, '#fffef8'));
        oval(0, -54, 14, 14, '#137757');
        path('M-6 -54l5 5 8-10', null, 'white', 2.5);
        text('Little Birch Café', 0, -21, 18, '#372e26', 610);
        text('$18.50', 0, 12, 31, '#262018', 680);
        text('DEMO RECEIPT', 0, 44, 13, '#846647', 600, 'center', 'monospace');
      });
    shadow('#230e0655', 9, -2, () => c.drawImage(leather(), 75, 266, 410, 188));
    const action =
      s.pick === -1 ? 'Choose a card' : s.paid ? (s.pay < 0.8 ? 'Paying…' : 'Done') : 'Pay $18.50';
    box(146, 471, 268, 54, 27, s.paid && s.pay > 0.8 ? '#18654f' : '#242323');
    text(action, 280, 498, 19, '#fff', 580);
  },
});

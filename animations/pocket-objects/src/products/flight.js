import { product } from './stage.jsx';
import { clamp, mix, ramp } from './art.js';
const routes = [
  ['SEA', 'Seattle', '08:25', '10:40', 129, '07A'],
  ['JFK', 'New York', '11:10', '19:35', 256, '16F'],
  ['HNL', 'Honolulu', '14:40', '17:15', 319, '22A'],
];
const initial = () => ({ index: 0, position: 0, ticket: 0, booked: false });
function film(t) {
  const position =
    ramp(t, 0.85, 1.45) + ramp(t, 2.14, 2.73) - ramp(t, 3.4, 4) - ramp(t, 10.65, 11.43);
  const ticket = ramp(t, 4.95, 6.32) - ramp(t, 9.3, 10.36);
  return { index: Math.round(position), position, ticket, booked: ticket > 0.5 };
}
export default product({
  initial,
  film,
  width: 620,
  height: 480,
  hint: (s) =>
    s.booked
      ? 'Your demo boarding pass · Tap to change'
      : 'Pick a destination and book a sample flight',
  controls: [
    ...routes.map(([code, city], i) => ({
      label: city + ' for $' + routes[i][4],
      box: (s) => (s.ticket > 0.02 ? null : [61 + 166 * i, 285, 166, 69]),
      tap: (s) => (s.index = i),
      pressed: (s) => s.index === i,
    })),
    {
      label: 'Book flight',
      box: [74, 373, 472, 63],
      name: (s) => (s.booked ? 'Change flight' : 'Book demo flight'),
      tap: (s) => (s.booked = !s.booked),
    },
  ],
  update(s, dt, reduced) {
    if (s.position === s.index && s.ticket === Number(s.booked)) return false;
    s.position = mix(
      s.position,
      s.index,
      reduced || Math.abs(s.index - s.position) < 0.001 ? 1 : 1 - Math.exp(-12 * dt),
    );
    s.ticket = reduced ? Number(s.booked) : clamp(s.ticket + dt * (s.booked ? 0.95 : -1.48));
    return true;
  },
  paint({ c, box, oval, path, group, shadow, text, linear }, s) {
    const ink = '#152638',
      blue = '#1957dc',
      p = s.ticket,
      b = ramp(p, 0.07, 0.8),
      k = Math.round(s.position),
      [code, city, dep, arr, price, seat] = routes[k];
    const flap = Math.abs(s.position - k) * 2;
    group(310, 211 + 9 * Math.sin(p * Math.PI), -0.04 * Math.sin(p * Math.PI), 1, () => {
      shadow('#1930552c', 26, 14, () => box(-257, -179, 514, 330, 24, '#fffef9'));
      c.save();
      box(-257, -179, 514, 330, 24, null);
      c.clip();
      box(-257, -179, 514, 59, 0, linear(-256, -175, 250, -145, '#144cc7', '#2474ea'));
      path('M-230 -156l19 -7 -5 8 5 12 -18 -5 9 -3Z', 'white');
      text('PACIFIC', -200, -149, 17, 'white', 760, 'left');
      text(
        p > 0.56 ? 'BOARDING PASS' : 'SAT   15  MAY',
        232,
        -149,
        16,
        'white',
        610,
        'right',
        'monospace',
      );
      text('SFO', -229, -66, 53, ink, 730, 'left');
      group(228, -66, 0, 1, () => {
        c.scale(1, Math.max(0.05, 1 - flap));
        text(code, 0, 0, 53, ink, 730, 'right');
      });
      text('San Francisco', -226, -23, 17, '#596976', 480, 'left');
      text(city, 225, -23, 17, '#596976', 480, 'right');
      c.setLineDash([3, 6]);
      path('M-91 -55Q0 -108 91 -55', null, '#8799aa', 2);
      c.setLineDash([]);
      const u = mix(0.5 + 0.15 * Math.sin(s.position * 3), 0.96, ramp(p, 0, 0.7));
      group(-91 + 182 * u, -55 - 106 * u * (1 - u), Math.atan((212 * u - 106) / 182), 1, () => {
        path(
          'M18 0Q18 -3 13 -3H6L-4 -16H-8L-4 -3H-12L-15 -7H-18L-16 0 -18 7H-15L-12 3H-4L-8 16H-4L6 3H13Q18 3 18 0',
          blue,
          '#fff',
          1.5,
        );
      });
      text(dep + '   →   ' + arr, -225, 21, 20, ink, 580, 'left');
      text('PC 0' + (61 + 9 * k), 225, 21, 18, ink, 550, 'right', 'monospace');
      for (const x of [-257, 257]) oval(x, 54, 13, 13, '#dde8ee');
      c.setLineDash([5, 6]);
      path('M-237 54H237', null, '#bdc5cd', 1.6);
      c.setLineDash([]);
      group(0, 103, 0, 1, () => {
        c.scale(1, Math.max(0.025, Math.abs(Math.cos(b * Math.PI))));
        if (b < 0.5) {
          box(-246 + s.position * 166, -29, 160, 58, 12, '#e3edff');
          routes.forEach(([d, , , , cost], i) =>
            text(
              d + '  $' + cost,
              166 * (i - 1),
              0,
              18,
              i === k ? blue : '#687789',
              i === k ? 700 : 490,
            ),
          );
        } else {
          text('GATE', -222, -17, 13, '#5d6e7d', 570, 'left');
          text('B12', -222, 10, 28, ink, 680, 'left');
          text('SEAT', -131, -17, 13, '#5d6e7d', 570, 'left');
          text(seat, -131, 10, 28, ink, 680, 'left');
          for (let i = 0; i < 79; i++) {
            const w = ((i * 7) % 5) * 0.66 + 1;
            box(-18 + i * 3.05, -25, w, 50, 0, ink);
          }
        }
        box(-257, -47, 514, 96, 0, 'rgba(24,55,91,' + 0.23 * Math.sin(b * Math.PI) + ')');
      });
      c.restore();
    });
    box(74, 374, 472, 60, 30, b > 0.54 ? ink : blue);
    text(p > 0.55 ? 'Change flight' : 'Book flight  ·  $' + price, 310, 404, 21, 'white', 600);
  },
});

import { product } from './stage.jsx';
import { clamp, mix, ramp } from './art.js';
const code = [2, 4, 1];
const initial = () => ({ digits: [0, 0, 0], goal: [0, 0, 0], open: 0, holding: -1 });
const mod = (n) => ((Math.round(n) % 10) + 10) % 10;
function film(t) {
  const digits = code.map(
    (n, i) =>
      n * (ramp(t, 0.6 + i * 1.38, 1.78 + i * 1.38) - ramp(t, 7.74 + i * 0.24, 8.7 + i * 0.24)),
  );
  return { digits, goal: digits, open: ramp(t, 4.73, 5.24) - ramp(t, 7.06, 7.65), holding: -1 };
}
function lock(s) {
  s.goal = [0, 0, 0];
}
const ready = (s) =>
  s.goal.every((g, i) => mod(g) === code[i] && Math.abs(s.digits[i] - g) < 0.025);
export default product({
  initial,
  film,
  height: 554,
  hint: (s) => (s.open > 0.7 ? 'Unlocked · Tap to relock' : 'Roll the wheels to 2 · 4 · 1'),
  controls: [
    ...code.map((_, i) => ({
      label: 'Digit ' + (i + 1),
      range: [0, 9],
      value: (s) => mod(s.goal[i]),
      box: [144 + i * 96, 245, 80, 164],
      cursor: 'ns-resize',
      down: (s) => {
        s.start = s.digits[i];
        s.holding = i;
      },
      move: (s, p) => {
        s.digits[i] = s.goal[i] = s.start - p.dy / 48;
      },
      up: (s, p) => {
        s.holding = -1;
        s.goal[i] = Math.round(
          p.cancelled ? s.start : Math.abs(p.dy) < 4 ? s.start + (p.y < 325 ? -1 : 1) : s.digits[i],
        );
      },
      change: (s, n) => {
        s.goal[i] = n;
        s.holding = -1;
      },
    })),
    {
      label: 'Reset lock',
      name: (s) => (s.open > 0.5 ? 'Relock' : 'Reset combination'),
      box: [144, 452, 272, 73],
      tap: lock,
    },
  ],
  update(s, dt, reduced) {
    if (
      s.holding === -1 &&
      s.open === Number(ready(s)) &&
      s.digits.every((d, i) => d === s.goal[i])
    )
      return false;
    s.digits.forEach((v, i) => {
      if (i !== s.holding)
        s.digits[i] = mix(
          v,
          s.goal[i],
          reduced || Math.abs(s.goal[i] - v) < 0.001 ? 1 : 1 - Math.exp(-19 * dt),
        );
    });
    const on = ready(s) && s.holding === -1;
    s.open = reduced ? Number(on) : clamp(s.open + dt * (on ? 3.2 : -4.4));
    return true;
  },
  paint({ c, box, linear, path, text, group, oval, shadow }, s) {
    const p = s.open;
    group(280, 224 - 45 * p + 7 * Math.sin(p * 5), -0.083 * p, 1, () => {
      shadow('#14233844', 10, 4, () =>
        path('M-107 71V-35A107 107 0 0 1 107 -35V23', null, '#50555b', 43),
      );
      for (let j = 0; j < 42; j++) {
        const t = j / 42;
        const v = Math.round(
          64 + 174 * Math.exp(-(((t - 0.34) * 5.2) ** 2)) + 60 * Math.sin(t * 9) ** 2,
        );
        const col = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 7) + ')';
        const r = 127 - j;
        path(`M${-r} 71V-35A${r} ${r} 0 0 1 ${r} -35V23`, null, col, 1.8);
      }
      path('M108 6H126V22H108', null, '#38414b', 5);
    });
    shadow('#10213c55', 20, 13, () =>
      box(
        82,
        208,
        396,
        229,
        50,
        linear(0, 208, 0, 438, '#313538', '#55595b', '#262932', '#181a20', '#393b40', '#12151c'),
        '#25282b',
        2,
      ),
    );
    box(91, 216, 378, 212, 44, null, '#ffffff18', 1.3);
    for (const x of [113, 447])
      for (const y of [246, 399]) {
        oval(x, y, 7, 7, '#0d0f13', '#62656c', 1.4);
        path(`M${x - 3} ${y + 3}l6 -6`, null, '#4e5158', 2);
      }
    for (let i = 0; i < 3; i++)
      group(184 + i * 96, 322, 0, 1, () => {
        box(-44, -91, 88, 182, 15, '#090b0e', '#616167', 1.3);
        box(
          -38,
          -85,
          76,
          170,
          10,
          linear(
            0,
            -85,
            0,
            85,
            '#11141a',
            '#757c85',
            '#ccd0d2',
            '#f7f8f5',
            '#bcbfc1',
            '#686d73',
            '#171b23',
          ),
        );
        c.clip();
        for (let n = Math.floor(s.digits[i]) - 2; n <= Math.ceil(s.digits[i]) + 2; n++) {
          const u = (n - s.digits[i]) * 0.72;
          if (Math.abs(u) > 1.65) continue;
          const v = Math.cos(u);
          c.save();
          c.translate(0, 87 * Math.sin(u));
          c.scale(1, Math.max(0.01, v));
          text(mod(n), 0, 1, 47, '#191e25', 710);
          c.restore();
          const y = 87 * Math.sin(u + 0.36);
          if (u + 0.36 < 1.57) {
            box(-38, y, 76, 2, 0, '#161b22a0');
            box(-38, y + 2, 76, 1, 0, '#fff8');
          }
        }
        box(-38, -85, 76, 170, 10, linear(-38, 0, 38, 0, '#0004', '#ffffff28', '#fff0', '#0003'));
      });
    const lit = p > 0.7 ? '#6ef9ad' : '#ff8751';
    path('M106 312l16 10 -16 10Z M454 312l-16 10 16 10Z', lit);
    box(163, 461, 234, 55, 28, p > 0.7 ? '#184c36' : '#d5dbe1');
    text(
      p > 0.7 ? 'Unlocked  ·  Relock' : 'Code   2   4   1    ↻',
      280,
      489,
      20,
      p > 0.7 ? 'white' : '#29343d',
      640,
    );
  },
});

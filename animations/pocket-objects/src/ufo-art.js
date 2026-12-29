import { clamp, mix, smooth } from './ufo-motion.js';

const { PI, sin, cos, abs } = Math;
const circle = PI * 2;
const paths = new Map();
// Layers are drawn in a 564 × 424 space. Shading stays in the object's local
// coordinates as it twists, stretches or disappears into a tractor beam.
function brushes(c) {
  function gradient(g, colors) {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function path(d, fill, stroke, w) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const p = paths.get(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke(p);
    }
    return p;
  }
  function oval(x, y, a, b, fill, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, a, b, angle, 0, circle);
    c.fillStyle = fill;
    c.fill();
  }
  function glow(x, y, w, h, color) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    oval(0, 0, 1, 1, radial(0, 0, 1, color, color.slice(0, 7) + '00'));
    c.restore();
  }
  function vertical(y1, y2, ...colors) {
    return gradient(c.createLinearGradient(0, y1, 0, y2), colors);
  }
  function radial(x, y, r, ...colors) {
    return gradient(c.createRadialGradient(x, y, 0, x, y, r), colors);
  }
  function capsule(x, y, w, h, fill) {
    c.beginPath();
    c.roundRect(x, y, w, h, h / 2);
    c.fillStyle = fill;
    c.fill();
  }
  function sparkle(x, y, size, color) {
    if (size <= 0) return;
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    path('M0 -1Q.12 -.1 .8 0Q.12 .1 0 1Q-.12 .1 -.8 0Q-.12 -.1 0 -1', color);
    c.restore();
  }
  return { c, glow, oval, path, radial, vertical, capsule, sparkle };
}

function backdrop(b) {
  const { c, oval, path, vertical, glow, radial, capsule, sparkle } = b;
  let seed = 541;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  glow(282, 194, 279, 192, '#5363be8a');
  glow(279, 210, 226, 95, '#e68ae736');
  glow(378, 90, 55, 55, '#ffdc9666');
  c.save();
  c.translate(378, 90);
  c.rotate(-0.43);
  path('M4 -23A23 23 0 1 0 23 5A21 21 0 0 1 4 -23', vertical(-22, 22, '#fffef2', '#ffda95'));
  oval(-15, 2, 3.1, 3.6, '#fab88288');
  oval(-7, 13, 2.2, 2, '#fab88266');
  c.restore();
  for (let i = 0; i < 122; ++i) {
    const x = 40 + rand() * 484;
    const y = 50 + rand() * 175;
    if ((x - 378) ** 2 + (y - 90) ** 2 < 28 ** 2) continue;
    const r = 0.31 + rand() * 0.85;
    oval(x, y, r, r, ['#d3dbff91', '#f6fafce0', '#9aabf8aa'][i % 3]);
  }
  sparkle(218, 81, 6.3, '#fffce7');
  sparkle(495, 157, 5, '#ffdb90');
  sparkle(70, 124, 4.5, '#bcedff');
  glow(282, 303, 258, 24, '#000123ca');
  // The far ridge, dwarf pines and fence recede into the blue haze.
  path(
    'M60 258 Q72 228 100 220Q128 211 159 220Q218 185 269 219Q317 218 339 227Q378 194 406 210Q466 212 503 258Z',
    vertical(201, 255, '#7271b6', '#33376a')
  );
  path(
    'M59 262Q102 204 171 231Q224 210 283 234Q338 192 399 228Q471 210 512 262Z',
    vertical(212, 255, '#4f7fa0', '#30425f')
  );
  function pine(x, y, scale, light) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    capsule(-3, -30, 6, 30, '#4e3357');
    for (let k = 0; k < 3; k++) {
      c.save();
      c.translate(0, -17 - k * 14);
      c.scale(1 - k * 0.19, 1 - k * 0.2);
      path(
        'M-19 0Q-23 -3 -3 -32Q0 -38 3 -32Q23 -3 19 0Q0 7 -19 0',
        radial(-8, -20, 32, light, '#226277', '#182b5d')
      );
      c.restore();
    }
    c.restore();
  }
  pine(295, 239, 0.61, '#64aea8');
  pine(316, 242, 0.43, '#7f9fc4');
  pine(147, 232, 0.46, '#9a95c7');
  pine(176, 241, 0.9, '#62acb3');
  pine(197, 241, 0.57, '#6ca5bf');
  pine(392, 241, 0.78, '#449eb2');
  pine(470, 247, 0.62, '#57b4b3');
  pine(491, 255, 0.99, '#49899f');
  pine(74, 250, 1.04, '#59baa7');
  // Three layers of sod, the bioluminescent rim and a shallow lawn.
  capsule(50, 246, 464, 58, vertical(278, 305, '#382c50', '#25233f', '#1c182d'));
  capsule(49, 242, 466, 52, vertical(267, 294, '#71debb', '#329780', '#1a605c'));
  capsule(49, 236, 466, 52, vertical(236, 287, '#5fca94', '#45b47f', '#2f966d'));
  for (let i = 0; i < 1120; ++i) {
    const x = 52 + rand() * 460;
    const y = 237 + rand() * 49;
    if (Math.max(abs(x - 282) - 206, 0) ** 2 + (y - 262) ** 2 > 602) continue;
    c.save();
    c.translate(x, y);
    c.scale(0.25 + rand() * 0.7, rand() * 0.86 + 0.3);
    path(
      'M-3 0L-4 -4L-1 -1L0 -6L1 -2L4 -4L2 0Z',
      ['#246b6280', '#7fe678', '#75dd95', '#bee87b85'][i % 4]
    );
    c.restore();
  }
  for (let k = 0; k < 2; k++) {
    capsule(
      86,
      224 + k * 9,
      392,
      5,
      vertical(224 + k * 9, 229 + k * 9, '#ffddc0', '#b78ca4', '#765782')
    );
  }
  for (let i = 0; i < 10; ++i) {
    const x = 91 + i * 42.5;
    oval(x, 242, 10, 3, '#1c43688c');
    capsule(x - 4, 219, 8, 25, vertical(219, 244, '#ffebd8', '#d2abc5', '#8c7298'));
    oval(x + 1, 226, 1, 1, '#825d74');
  }
  for (let i = 0; i < 75; ++i) {
    const x = 68 + rand() * 428;
    const y = 249 + rand() * 33;
    const flower = ['#f8cc65', '#ffffff', '#9e91f7'][i % 3];
    oval(x, y, 1.4, 1.25, flower);
  }
}

function cow(b, a, i, t) {
  if (a.size <= 0) return;
  const { c, oval, path, glow, radial, vertical, capsule } = b;
  const side = i % 2 ? -1 : 1;
  const brown = i === 1;
  const dark = brown ? '#7c412b' : '#202035';
  const spot = brown ? '#cb7445' : '#353248';
  const phase = t * PI + i * 4;
  const body = radial(-7, -9, 37, '#ffffff', '#fffbf5', '#d6cce2', '#a192bb');
  const ground = smooth(140, 250, a.y);
  c.save();
  c.translate(a.x, 273);
  c.scale(ground * a.size + 0.001, ground * a.size + 0.001);
  glow(0, 0, 43, 11, '#072951d8');
  c.restore();
  c.save();
  c.translate(a.x, a.y);
  c.rotate(a.roll);
  c.scale(a.size * side, a.size);
  c.lineCap = 'round';
  // A loose tail and four independent hooves sell the weightless moment.
  c.save();
  c.translate(-20, 1);
  c.rotate(sin(phase * 2) * 0.18 + a.float * 0.7);
  path('M0 0 Q-13 0 -12 -12', null, '#ffefe7', 2.5);
  oval(-12, -13, 3.1, 4.9, dark, 0.26);
  c.restore();
  for (let j = 0; j < 4; j++) {
    c.save();
    c.translate([-17, 13, -13, 8][j], 7);
    c.rotate((j % 2 ? -1 : 1) * (a.float + a.kick * 0.64) + a.float * sin(phase * 5 + j));
    c.scale(1, j < 2 ? 0.78 : 1);
    capsule(-4.9, 0, 9.8, 17.1, j < 2 ? '#aca6c0' : vertical(7, 17, '#cfc3dd', '#fff3e2'));
    capsule(-5.1, 12, 10.2, 6.2, dark);
    c.restore();
  }
  c.save();
  c.scale(1 + a.puff * 0.36, 1 + 0.023 * sin(phase) + a.puff * 0.23);
  oval(-3, 0, 23, 19.5, body);
  c.clip();
  oval(-22, 3, 10.7, 11, spot);
  oval(-15, 14, 4.6, 5, dark);
  oval(17, 5, 5, 7, dark);
  c.restore();
  // Collar and charm.
  oval(6, 9, 15, 6.5, ['#e9534f', '#45bed4', '#ae73e7', '#f28839'][i]);
  oval(5, 16, 4.8, 4.5, radial(4, 13, 6, '#fff8c9', '#ffdf46', '#a3592a'));
  oval(5, 17.5, 1, 1, '#a3592a');
  c.translate(5 - 5 * a.hungry, -8 + sin(phase) * 0.78 - 3 * a.hungry);
  c.rotate(a.lean * (1 - a.hungry));
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    c.translate(14, -10);
    path('M-6 2Q3 2 3 -10Q2 -15 -1 -12Q-3 -7 -9 -6Z', vertical(-13, 2, '#fffcdd', '#ffc571', '#97613d'));
    c.rotate(0.05 * sin(phase * 2) + a.shiver * 0.45);
    path('M0 0Q6 -6 15 -3Q21 1 14 6Q2 12 0 0', vertical(-5, 7, spot, dark));
    oval(9.5, 2, 5.5, 2.7, '#de8695', -0.25);
    c.restore();
  }
  c.save();
  oval(0, 0, 20.5, 18.5, radial(-5, -8, 28, '#ffffff', '#fffdf9', '#d7d5e7'));
  c.clip();
  c.save();
  c.scale(i > 1 ? -1 : 1, 1);
  path('M-22 10Q-7 10 -5 -1C-1 -16 -13 -6 -5 -22H-24Z', vertical(-17, 8, spot, dark));
  c.restore();
  if (a.glow > 0) {
    c.globalAlpha *= a.glow * 0.6;
    oval(0, -14, 21, 8, vertical(-22, -6, '#66ffff', '#36fbff00'));
  }
  c.restore();
  for (const d of [-1, 1]) {
    const x = 10 * d;
    const h = 0.1 + 0.9 * a.awake;
    oval(x, -1, 4, h * 4.9, '#17132c');
    oval(x - 1, -1 - h * 1.5, 1.35, h * 1.35, 'white');
    oval(x + 1.5, 0, 0.6, h * 0.6, '#dbe2ff');
    oval(x + 5 * d, 4, 3.4, 1.9, '#ff92adac');
    if (a.shiver > 0.11 || a.hungry > 0.08) {
      oval(x, -7 - a.hungry, 4, a.shiver + a.hungry, '#36243d', -0.45 * d);
    }
  }
  const mouth = a.hungry;
  if (mouth) {
    oval(0, 9, 13 * mouth, 11 * mouth, '#ab395b');
    oval(0, 9, 11.3 * mouth, 9.7 * mouth, '#321431');
    oval(0, 14, 7 * mouth, 3.6 * mouth, '#fe6382');
  }
  c.translate(0, 8 - 8 * mouth);
  c.scale(1 - 0.2 * mouth, 1 - 0.42 * mouth);
  oval(0, 0, 12.9, 8.4, vertical(-8, 9, '#ffe0dc', '#ffacb3', '#d97289'));
  for (const d of [-1, 1]) {
    oval(5 * d, -1, 1.8, 2.4, '#9b4b5e', d * 0.3);
  }
  c.restore();
}

function saucer(b, ship, t, alarm, active) {
  if (ship.size < 0.001) return;
  const { c, oval, path, glow, radial, vertical, capsule, sparkle } = b;
  c.save();
  c.translate(ship.x, ship.y);
  c.rotate(ship.roll);
  c.scale(ship.size, ship.size);
  glow(0, -6, 87, 60, '#40effd42');
  // Laid into the belly of the ship, the lamp brightens during a capture.
  oval(0, 11.1, 43, 14.7, vertical(0, 27, '#6793d6', '#23315f', '#604caa'));
  oval(0, 21, 27, 6, '#142044');
  oval(0, 22, 23, 4.4, active ? '#53faee' : '#83a5d7');
  oval(0, 22, 18, 2.6, '#d9ffff');
  glow(0, 23, 42, 12, active ? '#89fffeb7' : '#66edff54');
  // Rolled metal rim with an inset enamel band.
  oval(0, 4, 67.2, 17.8, vertical(-8, 23, '#87f9ff', '#95abfe', '#334a9b', '#776ad2'));
  oval(0, 1, 68.2, 17.4, vertical(-6, 18, '#30335c', '#252944', '#484e9e'));
  oval(0, -3, 68.3, 13.5, '#86ebfc');
  path(
    'M-68 -4Q-67 -17 -27 -26H27Q67 -17 68 -4C62 13 -62 13 -68 -4',
    vertical(-23, 11, '#54baeb', '#9cd5ff', '#f3f7ff', '#8ea5ea', '#4e69b5')
  );
  path('M-63 -7Q-59 -16 -38 -19Q-46 -15 -44 -9Q-52 -3 -63 -7', '#f3ffffb0');
  path('M46 -12Q61 -11 65 -4Q59 1 45 2Q53 -5 46 -12', '#625db56e');
  // A carousel of lights wraps around the rim.
  for (let j = 0; j < 16; j++) {
    const phase = ((j / 16 + t / 6) % 1) * circle;
    if (phase > PI) continue;
    const x = 64.7 * cos(phase);
    const y = 0.5 + 13 * sin(phase);
    const r = 4.2 * sin(phase);
    oval(x, y, r * 1.23, 3.9, '#263563');
    oval(x, y, r, 3, alarm ? '#ff739d' : j % 2 ? '#ffbd56' : '#50e6fa');
    oval(x, y - 0.45, r * 0.73, 1.65, j % 2 ? '#fff8cf' : '#d8ffff');
    glow(x, y, 10, 7.1, alarm ? '#ff3d6fa1' : j % 2 ? '#ffbd566e' : '#50e6fa78');
  }
  oval(0, -10, 44, 11, vertical(-21, 1, '#354e98', '#4d65bd', '#8ae7ff'));
  oval(0, -11, 41, 8, '#273364');
  // The transparent bubble holds a tiny two-antenna pilot.
  c.save();
  const bubble = path(
    'M-40 -12C-40 -77 40 -77 40 -12C38 -1 -38 -1 -40 -12Z',
    radial(-15, -48, 58, '#84f5ffbf', '#5296d7a8', '#124685e0', '#17648e')
  );
  c.clip(bubble);
  oval(0, -14, 31, 21, '#385181');
  oval(0, -11, 24, 19, '#253366');
  c.save();
  c.translate(0, -26 + 1.6 * sin(t * PI * 2) - 2 * alarm);
  c.rotate(-ship.roll * 0.17);
  oval(0, 14, 11.6, 14, vertical(6, 24, '#739d46', '#bdf068'));
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    path('M8 -10 Q8 -17 14 -20', null, '#8bbd51', 2);
    oval(14, -20, 2.7, 2.7, radial(13, -22, 5, '#fcffb4', '#8bd85c'));
    c.restore();
  }
  path(
    'M-19 -2C-19 -22 19 -22 19 -2C19 6 7 14 0 14C-7 14 -19 6 -19 -2',
    radial(-6, -11, 29, '#edffad', '#c1f375', '#83c54d', '#5a9750')
  );
  const blink = 0.1 + 0.9 * smooth(0, 0.095, abs(((t + 1) % 3) - 2));
  for (const d of [-1, 1]) {
    oval(
      8.2 * d,
      -0.8,
      5.2 + alarm,
      (6.8 + alarm) * blink,
      vertical(-7, 6, '#32354e', '#171536', '#465381'),
      0.51 * d
    );
    oval(8 * d - 1, -1 - 2 * blink, 1.5, 1.5 * blink, '#f4ffff');
    oval(8 * d + 1, -1 - 3 * blink, 0.7, 0.7 * blink, '#f4ffff');
    oval(12 * d, 5, 2.9, 1.5, '#ff9289a6');
  }
  if (alarm > 0.2) oval(0, 7.5, 2.6, 3 * alarm, '#35544a');
  else path('M-2.8 6Q0 9 2.8 6', null, '#35544a', 1.4);
  c.restore();
  oval(0, -7, 29, 6, '#19294f');
  for (const d of [-1, 1]) {
    c.save();
    c.translate(d * 16, -12 - alarm * 13);
    c.rotate(d * 0.21);
    oval(0, 0, 5, 3, '#85bb57');
    for (let k = -1; k <= 1; k++) oval(k * 2.5, 0, 1.55, 2.3, '#cafd8c');
    c.restore();
  }
  c.restore();
  path(
    'M-40 -12C-40 -77 40 -77 40 -12C38 -1 -38 -1 -40 -12Z',
    vertical(-57, -6, '#eefeff6e', '#96f6ff0a', '#6bd8ff00', '#96eeff38'),
    '#abfbff',
    1.7
  );
  path('M-35 -24Q-31 -49 -8 -54Q-22 -48 -25 -38Q-28 -24 -35 -24', '#f8ffff84');
  oval(-26, -41, 2.2, 6.8, '#ffffffd8', 0.78);
  path('M26 -43Q37 -33 37 -15Q35 -12 31 -11Q33 -25 26 -43', '#8ee6ff83');
  sparkle(-33, -36, 4.9, '#ffffff');
  if (alarm > 0) {
    c.save();
    c.translate(48, -44);
    c.rotate(0.41);
    c.scale(alarm, alarm);
    capsule(-2.6, -17, 5.2, 13.7, '#ffe588');
    oval(0, 2, 2.8, 2.8, '#ffe588');
    c.restore();
  }
  c.restore();
}

function tractor(b, a, t, front) {
  const { c, oval, glow, vertical, sparkle } = b;
  const backward = a.reverse > 0;
  const intensity = backward ? a.reverse : a.beam;
  if (!intensity) return;
  const cow = a.cows[a.id];
  const top = backward ? 120 : a.ship.y + 21;
  const bottom = backward ? 248 : 275;
  const baseX = backward ? cow.x : a.ship.x;
  const color = backward ? '#ff8bc2' : '#50f9f4';
  const white = backward ? '#ffcee9' : '#cefff7';
  const h = bottom - top;
  const topR = backward ? 75 : 18;
  const baseR = backward ? 7 : 49;
  c.save();
  c.globalAlpha = intensity;
  if (!front) {
    c.beginPath();
    c.moveTo(a.ship.x - topR, top);
    c.lineTo(a.ship.x + topR, top);
    c.lineTo(baseX + baseR, bottom);
    c.ellipse(baseX, bottom, baseR, 7.2, 0, 0, PI);
    c.closePath();
    c.fillStyle = vertical(
      top,
      bottom,
      ...(backward
        ? [color + '10', color + '60', color + 'e8']
        : [color + 'cb', color + '70', color + '30'])
    );
    c.fill();
    c.strokeStyle = vertical(
      top,
      bottom,
      white + (backward ? '05' : 'cc'),
      white + (backward ? 'ff' : '68')
    );
    c.lineWidth = 1.25;
    c.stroke();
    if (!backward) {
      glow(baseX, bottom, 67, 17, color + 'b8');
      oval(baseX, bottom, 49, 8, color + '81');
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const k = (t * 1.3 + i * 0.25) % 1;
      const phase = backward ? k : 1 - k;
      const x = mix(a.ship.x, baseX, phase);
      const y = top + h * phase;
      const r = mix(topR, baseR, phase);
      c.globalAlpha = sin(PI * phase) * intensity * 0.86;
      c.beginPath();
      c.ellipse(x, y, r, 0.16 * r, 0, 0, PI);
      c.lineWidth = 1.5;
      c.strokeStyle = white;
      c.stroke();
    }
    for (let j = 0; j < 29; ++j) {
      const k = (t * (j % 2 ? 1.25 : 0.75) + j * 0.683) % 1;
      const p = backward ? k : 1 - k;
      const r = mix(topR, baseR, p);
      const x = mix(a.ship.x, baseX, p) + r * 1.26 * sin(j * 6.85 + t * PI);
      const y = top + h * p;
      c.globalAlpha = 0.86 * sin(PI * p) * intensity;
      if (j % 4 === 0) sparkle(x, y, 4, white);
      else oval(x, y, 0.97, 1.4, white);
    }
    c.globalAlpha = intensity;
    glow(baseX, bottom - 3, backward ? 27 : 55, 18, color + 'aa');
    if (backward) glow(baseX, bottom, 12, 8, '#fffadd');
  }
  c.restore();
}

function heart(b, k) {
  if (!k || k === 1) return;
  const { c, glow, path, sparkle } = b;
  c.save();
  c.globalAlpha = 1 - smooth(0.68, 1, k);
  c.translate(282 + 18 * sin(k * PI), 222 - k * 93);
  const scale = clamp(k * 4.8) + 0.2 * sin(k * 15);
  c.scale(scale, scale);
  glow(0, 0, 39, 39, '#ff83c781');
  path('M0 -5C-14 -26 -32 -2 0 16C32 -2 14 -26 0 -5', '#ff679c', '#ffbdd2', 1.4);
  sparkle(-8, -5, 3.2, '#fff5fc');
  sparkle(23, -10, 4.7, '#ffebc1');
  sparkle(-22, 15, 3.8, '#ffebc1');
  c.restore();
}

export function illustration(canvas) {
  const b = brushes(canvas.getContext('2d'));
  const { c, sparkle, glow, capsule } = b;
  const sky = document.createElement('canvas');
  function size(width) {
    const pixels = Math.round(Math.min(2180, Math.max(840, width * window.devicePixelRatio)));
    if (canvas.width === pixels) return;
    canvas.width = sky.width = pixels;
    canvas.height = sky.height = Math.round((pixels * 424) / 564);
    const ctx = sky.getContext('2d');
    ctx.scale(pixels / 564, sky.height / 424);
    backdrop(brushes(ctx));
    c.scale(pixels / 564, canvas.height / 424);
    c.lineCap = 'round';
  }
  return function draw(a, t, width) {
    size(width);
    c.clearRect(0, 0, 564, 424);
    c.drawImage(sky, 0, 0, 564, 424);
    for (let i = 0; i < 12; ++i) {
      const x = 52 + ((i * 67.2) % 460);
      const y = 63 + ((i * 93.7) % 132);
      const r = 2.3 + sin(t * PI + i * 3.2) * 2.1;
      sparkle(x, y, r, '#bbecff');
    }
    // The progress strip is a luminous seam in the stone.
    capsule(79, 295, 406, 5.1, '#191734');
    if (a.percentage) {
      const w = (406 * a.percentage) / 100;
      capsule(79, 295, w, 4.3, '#64ebdc');
      capsule(79, 295, w, 1.8, '#cefff4');
      glow(78 + w, 297, 13, 8, '#59ffecb0');
    }
    tractor(b, a, t, false);
    a.cows.forEach((item, index) => cow(b, item, index, t));
    saucer(b, a.ship, t, a.alarm, a.beam);
    tractor(b, a, t, true);
    heart(b, a.burp);
  };
}

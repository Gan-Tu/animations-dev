import plushURL from './plush.webp';
/*
 * A little electromechanical prize machine. All time is in seconds and all
 * geometry uses the 400 × 880 logical display, independent of screen scale.
 */
const S = 2,
  PI = Math.PI,
  TAU = 2 * PI;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
function ease(t, a, b) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
function out(t, a, b) {
  return 1 - Math.pow(1 - clamp((t - a) / (b - a)), 3);
}
const rnd = (k) => {
  const u = Math.sin(578.53 * k + 42.73) * 23757.31;
  return u - Math.floor(u);
};
const range = (k, a, b) => mix(a, b, rnd(k));
const pulse = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));
const letters = 'Inter, Arial, sans-serif';
function surface(w, h, parent) {
  const c = document.createElement('canvas');
  c.width = w * S;
  c.height = h * S;
  if (parent) {
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    c.setAttribute('aria-hidden', 'true');
    parent.append(c);
  }
  const g = c.getContext('2d');
  g.scale(S, S);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.imageSmoothingQuality = 'high';
  return g;
}
function gradient(gr, stops) {
  for (let i = 0; i < stops.length; i += 2) gr.addColorStop(stops[i], stops[i + 1]);
  return gr;
}
const lin = (g, x, y, u, v, ...s) => gradient(g.createLinearGradient(x, y, u, v), s);
const vgrad = (g, y, h, ...s) => lin(g, 0, y, 0, y + h, ...s);
const hgrad = (g, x, w, ...s) => lin(g, x, 0, x + w, 0, ...s);
const rad = (g, x, y, r, ...s) => gradient(g.createRadialGradient(x, y, 0, x, y, r), s);
function fillStroke(g, fill, stroke, width = 1) {
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.lineWidth = width;
    g.strokeStyle = stroke;
    g.stroke();
  }
}
function round(g, x, y, w, h, r, f, s, b) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  fillStroke(g, f, s, b);
}
function oval(g, x, y, w, h, f, s, b, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, rot, 0, TAU);
  fillStroke(g, f, s, b);
}
function path(g, coords, f, s, b) {
  g.beginPath();
  for (let k = 0; k < coords.length; k += 2) {
    if (!k) g.moveTo(coords[k], coords[k + 1]);
    else g.lineTo(coords[k], coords[k + 1]);
  }
  if (f) g.closePath();
  fillStroke(g, f, s, b);
}
function line(g, x, y, u, v, w, s) {
  path(g, [x, y, u, v], null, s, w);
}
function glow(g, x, y, w, h, color) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  oval(
    g,
    0,
    0,
    1,
    1,
    rad(g, 0, 0, 1, 0, color, 0.32, color.slice(0, 7) + '56', 1, color.slice(0, 7) + '00')
  );
  g.restore();
}
function star(g, x, y, r, color, points = 4, a = 0) {
  const v = [];
  for (let i = 0; i < 2 * points; i++) {
    const ang = (i * PI) / points + a - PI * 0.5,
      radius = r * (i % 2 === 0 ? 1 : points === 4 ? 0.28 : 0.52);
    v.push(x + Math.cos(ang) * radius, y + Math.sin(ang) * radius);
  }
  path(g, v, color);
}
function text(g, word, x, y, size, weight, color) {
  g.font = weight + ' ' + size + 'px ' + letters;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillStyle = color;
  g.fillText(word, x, y);
}
const STEEL = [
  0,
  '#5d5768',
  0.07,
  '#c3d5e5',
  0.14,
  '#ffffff',
  0.24,
  '#f4fbff',
  0.36,
  '#9eb7c7',
  0.54,
  '#687991',
  0.62,
  '#293749',
  0.75,
  '#657790',
  0.89,
  '#e4f6ff',
  0.96,
  '#fffbee',
  1,
  '#76747a',
];
const GOLD = [
  0,
  '#88412c',
  0.12,
  '#ffbf56',
  0.25,
  '#fff6bd',
  0.52,
  '#ffc864',
  0.72,
  '#c96a1b',
  0.9,
  '#ffdb7b',
  1,
  '#8d451b',
];
const steelX = (g, x, w) => hgrad(g, x, w, ...STEEL);
const steelY = (g, y, h) => vgrad(g, y, h, ...STEEL);
const goldY = (g, y, h) => vgrad(g, y, h, ...GOLD);
function bolt(g, x, y, r = 4) {
  oval(g, x, y + 1, r + 0.9, r + 0.9, '#3a151a66');
  oval(g, x, y, r, r, lin(g, x - r, y - r, x + r, y + r, ...STEEL), '#43323798', 0.65);
  line(g, x - 0.44 * r, y + 0.38 * r, x + 0.44 * r, y - 0.38 * r, r * 0.34, '#523e3db5');
}
const NICKEL = [
  0,
  '#30282b',
  0.055,
  '#a89887',
  0.102,
  '#fff2dc',
  0.21,
  '#dbd4cc',
  0.35,
  '#95887c',
  0.46,
  '#4d4141',
  0.59,
  '#595258',
  0.71,
  '#c4c9cd',
  0.79,
  '#fff8ea',
  0.89,
  '#b9a599',
  0.97,
  '#62504a',
  1,
  '#362729',
];
const metal = (g, x, w) => hgrad(g, x, w, ...NICKEL);
const RED = [
  0,
  '#6c151b',
  0.012,
  '#af2a31',
  0.026,
  '#dc4235',
  0.048,
  '#a6141c',
  0.085,
  '#761215',
  0.132,
  '#911619',
  0.39,
  '#b31d1c',
  0.73,
  '#971317',
  0.9,
  '#911319',
  0.95,
  '#c2312a',
  0.973,
  '#dd5140',
  0.988,
  '#9a2226',
  1,
  '#541521',
];
function backdrop(g) {
  g.fillStyle = vgrad(g, 0, 880, 0, '#74899c', 0.33, '#8fa6b6', 0.79, '#8097aa', 1, '#7f96a9');
  g.fillRect(0, 0, 400, 880);
  glow(g, 214, 317, 370, 442, '#bed9ec68');
  // Table contact shadows anchor the housing under the two rubber feet.
  glow(g, 199, 814, 305, 60, '#182333f2');
  glow(g, 216, 795, 351, 111, '#142136a8');
  glow(g, 204, 828, 235, 21, '#111928dd');
  for (const x of [48, 352]) {
    glow(g, x, 828, 53, 10, '#0d1926b8');
    round(g, x - 20, 804, 40, 24, 7, metal(g, x - 20, 40), '#302023', 1.1);
    round(g, x - 18, 824, 36, 4, 2, '#211b1a94');
    line(g, x - 14, 826, x + 14, 826, 1, '#b8ad9a60');
  }
}
function chamberClip(g) {
  round(g, 14, 203, 372, 323, 8);
  g.clip();
}
function chamber(g) {
  g.save();
  chamberClip(g);
  g.fillStyle = vgrad(g, 201, 337, 0, '#314462', 0.24, '#536f88', 0.6, '#668ca0', 1, '#969e9d');
  g.fillRect(0, 200, 400, 345);
  glow(g, 193, 350, 213, 213, '#9fd4d957');
  for (const sign of [-1, 1]) {
    g.save();
    g.translate(200, 0);
    g.scale(sign, 1);
    path(
      g,
      [134, 230, 186, 206, 186, 540, 134, 505],
      hgrad(g, 134, 52, 0, '#39281f7e', 0.47, '#745b534d', 1, '#1a1e2ec9')
    );
    round(g, 132, 224, 15, 304, 4, metal(g, 132, 15));
    round(g, 135, 235, 10, 274, 3, '#503d309e');
    line(g, 136, 237, 136, 520, 1.2, '#ffeece9a');
    line(g, 151, 223, 151, 534, 1.35, '#f5d4ae80');
    g.restore();
  }
  path(
    g,
    [13, 204, 66, 233, 334, 233, 388, 204],
    vgrad(g, 206, 30, 0, '#282428', 0.6, '#584e49', 1, '#9a9288')
  );
  line(g, 62, 233, 337, 233, 1.5, '#e7bd8b8a');
  g.fillStyle = vgrad(g, 205, 124, 0, '#120f15da', 0.35, '#16152621', 1, '#16152600');
  g.fillRect(0, 205, 400, 124);
  for (const x of [112, 288]) {
    glow(g, x, 226, 62, 57, '#ffc79693');
    oval(g, x, 222, 21, 5, '#372725', '#fff1c176');
    oval(g, x, 223, 15.5, 3.5, '#fffde0');
    glow(g, x, 223, 32, 10, '#fff5cfe8');
    path(
      g,
      [x - 15, 224, x + 15, 224, x + 86, 494, x - 86, 494],
      vgrad(g, 224, 270, 0, '#ffe8c31b', 1, '#ffe8c300')
    );
  }
  for (const [x, y, r, a] of [
    [100, 290, 14, 0.13],
    [290, 270, 12, 0.04],
    [281, 377, 12, -0.18],
    [152, 384, 7, -0.4],
  ]) {
    star(g, x, y, r, '#edd4a7df', 5, a);
  }
  g.restore();
}
function glass(g) {
  g.save();
  chamberClip(g);
  for (const sign of [-1, 1]) {
    g.save();
    g.translate(200, 0);
    g.scale(sign, 1);
    round(g, 168, 204, 18, 338, 4, metal(g, 168, 18));
    round(
      g,
      171,
      205,
      12,
      326,
      4,
      vgrad(
        g,
        205,
        326,
        0,
        '#97765f70',
        0.21,
        '#f3f6ef79',
        0.36,
        '#8baebea0',
        0.68,
        '#e3e7e0a0',
        1,
        '#98755b76'
      )
    );
    round(
      g,
      155,
      202,
      21,
      340,
      4,
      hgrad(
        g,
        155,
        21,
        0,
        '#fff1dc4d',
        0.125,
        '#fffceaa1',
        0.22,
        '#ccdef325',
        0.36,
        '#3a445625',
        0.67,
        '#ecffff56',
        0.97,
        '#686d7766',
        1,
        '#cbc6b250'
      )
    );
    line(g, 150, 214, 150, 531, 1.5, '#eed2bd7e');
    line(g, 180, 228, 180, 527, 1.3, '#fcf4e370');
    line(g, 157, 231, 157, 344, 0.8, '#fffffbc9');
    path(
      g,
      [150, 220, 177, 216, 177, 452, 162, 507],
      vgrad(g, 225, 285, 0, '#ffd3a126', 0.45, '#c0e8ff18', 1, '#c0efff00')
    );
    round(g, 151, 206, 23, 11, 5, '#fff5d153');
    path(g, [138, 230, 140, 515, 127, 493], vgrad(g, 230, 263, 0, '#f9ffff27', 1, '#f9ffff00'));
    g.restore();
  }
  // Faint broad studio reflections live in front of the moving mechanism.
  path(g, [41, 209, 119, 210, 45, 382, 22, 432], vgrad(g, 209, 218, 0, '#fff3de19', 1, '#f3fdff00'));
  path(g, [280, 531, 362, 398, 362, 507, 337, 531], vgrad(g, 396, 135, 0, '#ffe1b300', 1, '#fff1c125'));
  g.restore();
}

const LAMPS = [
  [56, 95],
  [102, 91],
  [151, 91],
  [200, 91],
  [249, 91],
  [298, 91],
  [344, 95],
  [372, 126],
  [370, 165],
  [328, 186],
  [277, 186],
  [226, 186],
  [174, 186],
  [123, 186],
  [72, 186],
  [30, 165],
  [28, 126],
];
function marquee(g) {
  g.save();
  const shell = new Path2D(
    'M 7 210 L 7 163 Q 7 77 89 77 L 311 77 Q 393 77 393 163 L 393 210 Q 378 202 353 203 L 47 203 Q 19 202 7 210 Z'
  );
  g.fillStyle = hgrad(g, 7, 386, ...RED);
  g.strokeStyle = '#64141c';
  g.fill(shell);
  g.lineWidth = 1.5;
  g.stroke(shell);
  g.clip(shell);
  g.fillStyle = vgrad(
    g,
    77,
    130,
    0,
    '#ff7359ce',
    0.1,
    '#e64e3b87',
    0.42,
    '#cf170c00',
    0.8,
    '#d51e0d00',
    1,
    '#40132094'
  );
  g.fillRect(0, 77, 400, 140);
  round(
    g,
    15,
    80,
    370,
    120,
    [70, 70, 32, 32],
    vgrad(g, 80, 123, 0, '#e14335', 0.18, '#d53325', 0.45, '#bd201b', 0.83, '#c32921', 1, '#7c1113'),
    '#ff937d',
    1.4
  );
  round(
    g,
    17,
    82,
    366,
    116,
    [67, 67, 30, 30],
    hgrad(
      g,
      17,
      366,
      0,
      '#fd776139',
      0.1,
      '#ffb27611',
      0.16,
      '#5e060860',
      0.23,
      '#ff846038',
      0.37,
      '#ffb8a900',
      0.63,
      '#521b230c',
      0.88,
      '#5e060837',
      0.96,
      '#fb938248',
      1,
      '#ffb79f41'
    ),
    '#ffdec9a9',
    1
  );
  const inset = new Path2D(
    'M 35 149 C 35 117 60 101 88 101 L 311 101 C 339 101 365 117 365 149 Q 365 178 332 178 L 68 178 Q 35 178 35 149 Z'
  );
  g.lineWidth = 3.6;
  g.strokeStyle = '#6b0e14a9';
  g.stroke(inset);
  g.fillStyle = vgrad(
    g,
    101,
    77,
    0,
    '#650912',
    0.08,
    '#811317',
    0.22,
    '#a61c1c',
    0.75,
    '#b31f19',
    0.96,
    '#961311',
    1,
    '#d8371d'
  );
  g.fill(inset);
  g.lineWidth = 1.2;
  g.strokeStyle = '#efa472bd';
  g.stroke(inset);
  line(g, 57, 199, 345, 199, 1, '#4d091580');
  line(g, 67, 201, 333, 201, 0.8, '#ff936b7d');
  g.restore();
  g.save();
  g.translate(200, 139);
  g.rotate(-0.022);
  g.transform(1, 0, -0.072, 1, 0, 0);
  g.font = '400 55px "Lucky Script"';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const word = 'Lucky Claw';
  const size = g.measureText(word);
  const dy = 15;
  g.scale(278 / size.width, 1);
  g.shadowColor = '#521025ad';
  g.shadowBlur = 8;
  g.shadowOffsetY = 7;
  g.lineWidth = 2.2;
  g.strokeStyle = '#66191a';
  g.strokeText(word, 0, dy + 3.4);
  g.shadowColor = 'transparent';
  for (let i = 4; i > 0; i--) {
    g.fillStyle = i === 4 ? '#74211b' : i === 1 ? '#ffc765' : '#c36226';
    g.fillText(word, 0, dy + i);
  }
  g.fillStyle = vgrad(g, -26, 54, 0, '#fffcda', 0.4, '#ffeab1', 0.75, '#ffe198', 1, '#fff6c1');
  g.strokeStyle = '#ffefbc';
  g.lineWidth = 0.9;
  g.strokeText(word, 0, dy);
  g.fillText(word, 0, dy);
  g.restore();
  for (const [x, y] of LAMPS) {
    oval(g, x, y + 1, 8.3, 8.3, goldY(g, y - 8, 16), '#6a2f1cc4', 0.7);
    glow(g, x, y, 24, 22, '#ffbc3cfd');
    oval(
      g,
      x,
      y,
      6.8,
      6.8,
      rad(g, x - 1.5, y - 2.1, 8.7, 0, '#fffef7', 0.45, '#fffce9', 0.87, '#ffdc79', 1, '#ff9150'),
      '#ffeab7',
      0.76
    );
  }
}

function bayClip(g) {
  round(g, 108, 693, 184, 99, 12);
  g.clip();
}
function cabinet(g) {
  g.save();
  g.shadowBlur = 25;
  g.shadowOffsetY = 17;
  g.shadowOffsetX = 8;
  g.shadowColor = '#1222329e';
  round(g, 7, 539, 386, 277, [15, 15, 35, 35], hgrad(g, 7, 386, ...RED), '#5c1615');
  g.shadowColor = 'transparent';
  round(
    g,
    8,
    543,
    384,
    271,
    [15, 15, 34, 34],
    vgrad(
      g,
      539,
      276,
      0,
      '#ff7650',
      0.07,
      '#ac191d37',
      0.14,
      '#75141400',
      0.67,
      '#75141400',
      0.96,
      '#42061044',
      0.98,
      '#ca4e3e22',
      1,
      '#2b071184'
    ),
    '#feaba15e',
    1.2
  );
  round(
    g,
    9,
    546,
    382,
    264,
    [13, 13, 30, 30],
    null,
    vgrad(g, 546, 264, 0, '#ffefcb69', 0.14, '#fff0bb00', 0.89, '#fff0bb00', 1, '#ffbcaf78'),
    1.45
  );
  for (const x of [47, 353]) {
    line(g, x, 643, x, 808, 1.9, '#430e1254');
    line(g, x + 1, 651, x + 1, 806, 0.9, '#fd71674a');
  }
  // A replaceable chrome threshold around the warm-lit prize return.
  g.shadowBlur = 12;
  g.shadowOffsetY = 5;
  g.shadowOffsetX = 3;
  g.shadowColor = '#530900c2';
  round(g, 96, 681, 208, 123, 24, metal(g, 96, 208), '#641517bd', 2.1);
  g.shadowColor = 'transparent';
  round(g, 97, 682, 206, 121, 23, null, steelY(g, 682, 121), 1.8);
  round(
    g,
    99,
    684,
    202,
    117,
    21,
    null,
    vgrad(
      g,
      684,
      117,
      0,
      '#fffbe1',
      0.08,
      '#fff4df44',
      0.37,
      '#ffd8c343',
      0.89,
      '#fbeccb71',
      1,
      '#756258'
    ),
    1.4
  );
  round(g, 102, 687, 196, 111, 19, null, '#493a33d7', 2.4);
  round(g, 105, 690, 190, 105, 15, null, '#f5e8c8', 1.9);
  round(g, 107, 692, 186, 101, 13, '#5f371e', '#352017', 2);
  g.save();
  bayClip(g);
  g.fillStyle = vgrad(g, 692, 100, 0, '#ab5d22', 0.74, '#69422c', 1, '#e5994b');
  g.fillRect(107, 692, 186, 101);
  g.fillStyle = rad(
    g,
    200,
    686,
    114,
    0,
    '#fffdd7',
    0.19,
    '#ffd786',
    0.52,
    '#bd814a',
    0.83,
    '#765031',
    1,
    '#462a21'
  );
  g.fillRect(119, 692, 162, 89);
  path(
    g,
    [108, 690, 128, 692, 128, 765, 108, 794],
    hgrad(g, 108, 22, 0, '#8f4b21', 0.51, '#a5642b', 1, '#794625')
  );
  path(
    g,
    [293, 690, 272, 692, 272, 765, 293, 794],
    hgrad(g, 272, 20, 0, '#814722', 0.51, '#a96730', 1, '#8f5327')
  );
  path(
    g,
    [127, 765, 273, 765, 294, 795, 106, 795],
    rad(g, 200, 790, 105, 0, '#fff8d1', 0.43, '#ffcc73', 0.85, '#c68742', 1, '#8b4b24')
  );
  line(g, 128, 766, 272, 766, 1, '#48271997');
  glow(g, 200, 691, 72, 28, '#ffffd9e3');
  line(g, 155, 694, 245, 694, 1.5, '#ffffcfd7');
  g.restore();
  g.restore();
}
function deck(g) {
  g.save();
  // Chrome band below the curved glass.
  round(g, 10, 524, 380, 29, 9, metal(g, 10, 380), '#765952', 1.5);
  round(
    g,
    11,
    528,
    378,
    25,
    8,
    vgrad(
      g,
      528,
      25,
      0,
      '#fff6dcb0',
      0.1,
      '#ffd39a28',
      0.72,
      '#3131421f',
      0.93,
      '#5f3d33b0',
      1,
      '#fff0c9cc'
    )
  );
  for (const x of [25, 42, 356, 373]) {
    line(g, x, 528, x, 550, 2, '#2d1c1e91');
    line(g, x + 2, 528, x + 2, 550, 0.9, '#ffedcdd7');
  }
  line(g, 18, 530, 382, 530, 1.25, '#fff8dc');
  line(g, 26, 546, 374, 546, 0.75, '#ffdbb98c');
  const board = new Path2D(
    'M 45 550 L 355 550 Q 371 550 373 564 L 381 632 Q 383 653 359 653 L 41 653 Q 17 653 19 632 L 27 564 Q 29 550 45 550 Z'
  );
  g.shadowBlur = 19;
  g.shadowOffsetY = 13;
  g.shadowOffsetX = 4;
  g.shadowColor = '#460318bf';
  g.translate(0, 11);
  g.fillStyle = hgrad(
    g,
    18,
    364,
    0,
    '#9c7046',
    0.05,
    '#f6e2c5',
    0.12,
    '#ccb49b',
    0.48,
    '#b9a38e',
    0.87,
    '#d9bfa3',
    0.95,
    '#eddec2',
    1,
    '#a87554'
  );
  g.fill(board);
  g.shadowColor = 'transparent';
  g.lineWidth = 1.3;
  g.strokeStyle = '#ffdfb3ac';
  g.stroke(board);
  g.translate(0, -7);
  g.strokeStyle = '#b395724e';
  g.stroke(board);
  g.translate(0, -4);
  g.fillStyle = lin(
    g,
    99,
    548,
    132,
    663,
    0,
    '#ffebd1',
    0.18,
    '#f2dcc1',
    0.61,
    '#f4dec3',
    0.94,
    '#e4c9aa',
    1,
    '#cfad8b'
  );
  g.fill(board);
  g.strokeStyle = '#fbeed3';
  g.lineWidth = 1.6;
  g.stroke(board);
  line(g, 49, 552, 351, 552, 1.1, '#97645166');
  line(g, 48, 555, 350, 555, 0.9, '#fff7d9');
  for (const [x, y] of [
    [42, 564],
    [358, 564],
    [37, 638],
    [363, 638],
  ])
    bolt(g, x, y, 5.4);
  // Defocused reflections in the vertical strip behind the controls.
  oval(g, 99, 546, 19, 4, '#85080041');
  oval(g, 308, 546, 29, 3.7, '#c2151145');
  // Scoreboard.
  round(g, 155, 572, 90, 50, 9, metal(g, 155, 90), '#956c45', 1.6);
  round(g, 157, 573, 86, 47, 8, null, steelY(g, 573, 47), 2);
  round(g, 160, 576, 80, 41, 6, '#2b1b20', '#f9efcc', 1.1);
  round(
    g,
    162,
    577,
    76,
    38,
    5,
    vgrad(g, 577, 38, 0, '#09070b', 0.33, '#1f131d', 0.8, '#23111c', 1, '#362630')
  );
  // Ball stick pivot and drop-button mounting flanges.
  for (const [x, y, w, h] of [
    [98, 612, 32, 20.2],
    [309, 607, 47.5, 34],
  ]) {
    glow(g, x + 5, y + 7, w * 1.42, h * 1.62, '#86503a80');
    oval(g, x + 2, y + 5, w, h, '#51281190');
    oval(g, x, y + 3, w, h, metal(g, x - w, 2 * w), '#5f4437');
    oval(g, x, y, w, h, lin(g, x - w, y - h, x + w, y + h, ...NICKEL), '#fff5e6', 1.25);
    oval(g, x, y, w - 2.1, h - 1.8, null, '#43332c88', 0.7);
  }
  oval(g, 98, 611, 15, 10, '#392c2b', '#f2e3c7', 1.3);
  oval(g, 98, 609.5, 13, 8, '#110f13');
  g.restore();
}
function scoreDisplay(g, score, heat) {
  g.save();
  g.translate(168, 587.5);
  g.transform(1, 0, -0.085, 1, 0, 0);
  const digits = String(score % 10000).padStart(4, '0');
  const nSegments = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
  const segments = [
    [2, 0, 10, 0],
    [11.7, 1.4, 11.7, 7.9],
    [11.7, 11, 11.7, 17.7],
    [2, 19.1, 10, 19.1],
    [0.4, 11, 0.4, 17.7],
    [0.4, 1.4, 0.4, 7.9],
    [2, 9.5, 10, 9.5],
  ];
  for (let n = 0; n < 4; n++) {
    const v = nSegments[digits[n]];
    const off = 17.9 * n;
    for (let i = 0; i < 7; i++) {
      const [x, y, u, w] = segments[i];
      const lit = v & (1 << i);
      line(g, off + x, y, off + u, w, 2.1, lit ? (heat > 0.3 ? '#ffbd74' : '#ff5342') : '#592329');
    }
  }
  g.restore();
  for (let k = 0; k < 4; k++) glow(g, 173 + 17.9 * k, 597, 18, 17, '#ff34282d');
  round(
    g,
    162,
    578,
    76,
    37,
    5,
    lin(g, 173, 579, 227, 609, 0, '#fff6ee28', 0.38, '#fff6ee0d', 0.4, '#ffffff01', 1, '#ff88730e')
  );
}
function dropButton(g, depth) {
  g.save();
  g.translate(309, 587 + 10 * depth);
  const h = 0 - 10 * depth;
  oval(g, 0, 16 + h, 41.8, 32.5, '#670706', '#8e3523', 1.3);
  const side = hgrad(
    g,
    -42,
    84,
    0,
    '#8b201f',
    0.08,
    '#c93d30',
    0.21,
    '#971512',
    0.57,
    '#75110f',
    0.86,
    '#b72120',
    1,
    '#8a1417'
  );
  oval(g, 0, 12 + h, 41.8, 31.8, side);
  round(g, -41.8, 0, 83.6, 13 + h, 1, side);
  oval(g, 0, 4, 42.1, 32.5, side, '#960e11', 0.8);
  oval(
    g,
    0,
    0,
    42,
    32.5,
    rad(g, 11, -7, 51, 0, '#ea3425', 0.42, '#d82119', 0.86, '#c31210', 1, '#881315'),
    '#f77150',
    1.5
  );
  oval(
    g,
    0,
    -0.4,
    40.5,
    31.5,
    null,
    vgrad(g, -32, 64, 0, '#ffecd4', 0.42, '#ffc3a338', 0.72, '#ff977a4d', 1, '#ffb082'),
    1.6
  );
  oval(g, -10, -18, 22, 8.2, '#ffdcd528', null, 1, -0.25);
  oval(g, -16, -25, 8.2, 1.5, '#ffefcd93', null, 1, -0.34);
  g.scale(0.94, 0.92);
  text(g, 'DROP', 0, 3, 21, 800, '#830c10');
  text(g, 'DROP', 0, 1.7, 21, 800, '#ffedc6');
  g.restore();
}
function stick(g, angle) {
  const dx = angle * 31;
  const top = 560 + angle * angle * 10.5;
  glow(g, 102 + dx * 0.29, 609, 31, 16, '#3c191c6f');
  g.save();
  g.translate(98, 611);
  g.rotate(Math.atan2(dx, 611 - top));
  const len = Math.hypot(dx, 611 - top);
  round(g, -8.1, -len, 16.2, len + 2, 5, metal(g, -8.1, 16.2), '#2e2226', 0.8);
  round(g, -9.4, -len + 18, 18.8, 9, 3, metal(g, -9.4, 18.8), '#251816', 0.8);
  round(g, -8.5, -len + 25, 17, 12, 1, vgrad(g, -len + 25, 12, 0, '#200b09be', 1, '#230c0900'));
  g.restore();
  g.save();
  g.translate(98 + dx, top);
  oval(g, 0, 1, 26.4, 26.4, '#6d160e');
  oval(
    g,
    0,
    0,
    26.1,
    26.1,
    rad(
      g,
      -7,
      -10,
      39,
      0,
      '#ff5446',
      0.33,
      '#da2318',
      0.61,
      '#b71112',
      0.77,
      '#870b11',
      0.86,
      '#920b0a',
      0.95,
      '#e4482f',
      1,
      '#b13825'
    ),
    '#ffb092',
    0.8
  );
  oval(g, -2, -8, 19.5, 14.8, vgrad(g, -22, 29, 0, '#ffdddd43', 0.95, '#ff999900'), null, 1, -0.25);
  oval(g, -8, -16, 7.7, 3.6, '#fff1dcd4', null, 1, -0.41);
  oval(g, -18.6, -6, 2.4, 5.5, '#ffd4ba83', null, 1, 0.28);
  oval(g, 19, 4.6, 2.6, 7.7, '#ec798759', null, 1, 0.16);
  oval(g, 1, 16, 14, 5.2, '#ff686426');
  g.restore();
}

// Work from a single transparent atlas. Bake individual shadows once, so a
// moving prize casts the same soft contact shadow as the ones in the pile.
function preparePlushes(atlas) {
  return Array.from({ length: 6 }, (_, i) => {
    const g = surface(160, 160);
    const x = i === 5 ? 1006 : (i % 3) * 512;
    const width = i === 5 ? 530 : i === 4 ? 493 : 512;
    g.shadowBlur = 15;
    g.shadowOffsetX = 2;
    g.shadowOffsetY = 10;
    g.shadowColor = '#1710186e';
    g.drawImage(atlas, x, i < 3 ? 0 : 512, width, 512, 12, 12, 136, 136);
    return g.canvas;
  });
}
function plush(g, toys, id, x, y, w, angle = 0, squeeze = 0) {
  const size = (w * 160) / 136;
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(1 - 0.076 * squeeze, 1 + 0.047 * squeeze);
  g.drawImage(toys[id], -size / 2, -size / 2, size, size);
  g.restore();
}
const SLOTS = [
  { x: 69, y: 494, w: 115, a: -0.12, id: 5 },
  { x: 106, y: 406, w: 128, a: 0.19, id: 0 },
  { x: 168, y: 480, w: 129, a: -0.12, id: 4 },
  { x: 220, y: 417, w: 119, a: 0.12, id: 1 },
  { x: 265, y: 493, w: 107, a: 0.09, id: 2 },
  { x: 327, y: 471, w: 120, a: -0.14, id: 3 },
];
const NAMES = ['bunny', 'frog', 'chick', 'kitten', 'bear', 'whale'];
const HOME = 209,
  TOP = 286,
  END = 4.42;
const order = [1, 3, 5, 0, 2, 4];
const nextType = [4, 3, 5, 2, 1, 0];
function machine() {
  return { ids: SLOTS.map((s) => s.id), winnings: [], score: 0 };
}
function commit(m, lane) {
  if (lane < 0) return;
  const caught = m.ids[lane];
  m.winnings = [...m.winnings, caught].slice(-3);
  m.score++;
  m.ids[lane] = nextType[caught];
}
function nearest(x) {
  let best = 0;
  for (let i = 1; i < SLOTS.length; i++) {
    if (Math.abs(x - SLOTS[i].x) < Math.abs(x - SLOTS[best].x)) best = i;
  }
  return best;
}
function targetAt(x) {
  const lane = nearest(x);
  return Math.abs(x - SLOTS[lane].x) <= SLOTS[lane].w * 0.248 ? lane : -1;
}
function rollCable(g, x, y, v) {
  // A coiled side cable wraps the corner of the piston. The same number of
  // links is stretched over the changing length of the telescoping arm.
  g.save();
  g.translate(x, 0);
  const bend = 22,
    end = y - 18;
  const straight = end - bend - 205;
  const total = straight + bend * PI * 0.5;
  const link = (s) => {
    const t = clamp((s - straight) / bend, 0, PI * 0.5);
    return [
      -37 + bend * (1 - Math.cos(t)) + Math.sin((PI * Math.min(s, straight)) / straight) * v,
      s < straight ? 205 + s : end - bend + bend * Math.sin(t),
      -t,
    ];
  };
  const count = 21;
  let [ax, ay] = link(0);
  for (let k = 1; k <= count; k++) {
    const [bx, by] = link((total * k) / count);
    line(g, ax, ay, bx, by, 7, '#241c1b');
    ax = bx;
    ay = by;
  }
  const ridge = hgrad(
    g,
    -5.5,
    11,
    0,
    '#080608',
    0.18,
    '#362929',
    0.32,
    '#705444',
    0.48,
    '#251d1b',
    0.74,
    '#161113',
    0.92,
    '#403331',
    1,
    '#130f11'
  );
  for (let k = 0; k <= count; k++) {
    const [u, w, a] = link((total * k) / count);
    g.save();
    g.translate(u, w);
    g.rotate(a - 0.145);
    round(g, -5.55, -2.3, 11.1, 4.5, 2.1, ridge, '#140e10', 0.85);
    line(g, -3.2, -1.3, -0.9, -1.3, 0.58, '#ffdec08d');
    g.restore();
  }
  g.restore();
}
function piston(g, p) {
  const { x, y, drift } = p;
  rollCable(g, x, y, drift * 3.8);
  g.save();
  g.translate(x, 0);
  round(g, -8.8, 222, 17.6, y - 225, 4, metal(g, -8.8, 17.6), '#392c28', 1);
  const sleeve = 17 + (y - TOP) * 0.43;
  round(g, -10.6, 238, 21.2, sleeve, 2, metal(g, -10.6, 21.2), '#574239', 1);
  round(g, -11.7, 236 + sleeve, 23.4, 5, 2, metal(g, -11.7, 23.4), '#45362f', 1);
  // The carriage runs on a rail just under the canopy.
  round(g, -21, 199, 42, 39, 4, metal(g, -21, 42), '#281717', 1.25);
  round(g, -23, 200, 46, 11, 3, metal(g, -23, 46), '#4a372d');
  round(g, -22.5, 235, 45, 5.5, 2, metal(g, -22.5, 45), '#3a2d25');
  oval(g, 0, 239, 21.8, 3.1, '#3b302a', '#e0c1a6', 0.9);
  round(g, -11.5, 238, 23, 7, 2, metal(g, -11.5, 23), '#37291f');
  round(
    g,
    -20,
    203,
    40,
    31,
    1,
    vgrad(g, 203, 31, 0, '#1b0d09da', 0.39, '#5e402835', 0.82, '#ffefdd0e', 1, '#773b1c2e')
  );
  round(g, -10, 209, 4, 22, 2, '#fff9de38');
  round(g, -12, y - 26, 24, 29, 3, metal(g, -12, 24), '#49382b');
  round(g, -14, y - 12, 28, 5, 2, metal(g, -14, 28), '#42362c');
  // Rear jaw can be hidden behind the toy; the other two stay in front.
  const len = 65 - 19 * p.grip;
  round(g, -4.6, y + 5, 9.2, len - 5, 4.4, metal(g, -4.6, 9.2), '#372b22', 1);
  oval(g, 0, y + len - 1.8, 3.6, 2.8, '#e8d4a9', '#75442b', 1);
  g.restore();
}
function claw(g, p) {
  g.save();
  g.translate(p.x, p.y);
  const grip = p.grip;
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    const reach = 54 - 9 * grip,
      tip = 43 - 17 * grip;
    const height = 64 + 4 * grip;
    // Each polished jaw pivots inward and curls around a prize. Multiple
    // strokes keep the chrome's sharp rim and dark reflected center separate.
    function finger(dx, dy, weight, color) {
      g.beginPath();
      g.moveTo(27 + dx, dy);
      g.bezierCurveTo(reach - 6 + dx, 9 + dy, reach + 10 + dx, 41 + dy, tip + dx, height + dy);
      g.lineWidth = weight;
      g.strokeStyle = color;
      g.stroke();
    }
    finger(0.75, 0.65, 10.2, '#392623');
    finger(
      0,
      0,
      9,
      vgrad(
        g,
        0,
        68,
        0,
        '#6c4b31',
        0.18,
        '#fff6da',
        0.25,
        '#dbc3a9',
        0.5,
        '#968a84',
        0.75,
        '#575668',
        1,
        '#e1bfa6'
      )
    );
    finger(
      0.1,
      0,
      5.1,
      vgrad(
        g,
        0,
        65,
        0,
        '#483c34',
        0.19,
        '#fff9eb',
        0.31,
        '#6f5241',
        0.6,
        '#2a2323',
        0.92,
        '#958478',
        1,
        '#766252'
      )
    );
    finger(-2.4, 0, 1.25, '#fff9e7e5');
    finger(3.65, 0, 1, '#fff3d4b8');
    oval(g, tip, height, 3.8, 2.3, '#c3a27b', '#33241a', 0.7, 0.35);
    const link = [5, -3.5, 24, -8, 31, -4, 27, 6, 10, 11];
    path(g, link, steelY(g, -8, 18), '#564335', 1.3);
    oval(g, 27, 0, 8.5, 8.5, steelY(g, -9, 18), '#472e21', 1.5);
    bolt(g, 27, 0, 5.6);
    g.restore();
  }
  round(g, -13.6, -7, 27.2, 20, 3, metal(g, -13.6, 27.2), '#493528', 1);
  round(g, -10, 11, 20, 4.5, 1.5, metal(g, -10, 20), '#392619', 1);
  oval(g, 0, 16.4, 3.8, 2.2, p.grip > 0.4 ? '#ffb742' : '#763e24', '#423025', 0.7);
  g.restore();
}
function move(x, u, slot) {
  const won = slot >= 0;
  const target = won ? SLOTS[slot] : { x, y: 481 };
  const goal = target.x > 185 ? 69 : 331;
  const lower = ease(u, 0.065, 0.855),
    lift = ease(u, 1.08, 1.91);
  const carry = ease(u, 1.89, 2.87),
    home = ease(u, 3.17, 4.22);
  const pinch = pulse(u, 0.75, 1.107, won ? 2.84 : 1.47, won ? 3.143 : 1.83);
  const pickX = mix(x, target.x, ease(u, 0.5, 0.93));
  const travel = won ? mix(pickX, goal, carry) : pickX;
  const lean = Math.sin(TAU * clamp((u - 1.89) / 0.98)) * Math.sign(goal - target.x);
  const recoil = u > 2.8 ? Math.exp((2.8 - u) * 5.5) * Math.sin((u - 2.8) * 13) : 0;
  const slip = ease(u, 2.98, 3.48);
  const falling = clamp((u - 2.99) / 0.475);
  const bay = ease(u, 3.47, 3.785);
  const y = TOP + (target.y - TOP - 65) * (lower - lift) + 3.1 * pulse(u, 0.79, 0.995, 1.04, 1.2);
  return {
    x: mix(travel, HOME, home),
    y,
    grip: pinch - 0.68 * pulse(u, 0.05, 0.53, 0.78, 1.09) - 0.32 * pulse(u, 2.89, 3.125, 3.22, 3.52),
    drift: lean + recoil,
    press: pulse(u, -0.022, 0.07, 0.156, 0.3),
    squeezing: pinch,
    tug: ease(u, 1.074, 1.65),
    slip,
    offsetY: -9 * pulse(u, 0.9, 1.11, 1.12, 1.42),
    tilt: -0.167 * lean + 0.097 * recoil,
    dropY: falling * falling * 254,
    replace: ease(u, 2.91, 3.71),
    bay,
    landed: u >= 3.61,
    blink: pulse(u, 3.58, 3.65, 3.73, 4.167),
    u,
    slot,
    won,
  };
}
function pile(g, toys, m, p) {
  const pulling = p.slot >= 0 && p.u > 0.77;
  const held = pulling && p.u >= 1.26;
  const under = pulling && p.u > 2.982;
  const tug = p.squeezing;
  // A second layer is visible through gaps as the front toys move.
  plush(g, toys, 3, 57, 428, 84, -0.37);
  plush(g, toys, 5, 169, 454, 103, -0.13);
  plush(g, toys, 4, 295, 458, 105, 0.28);
  plush(g, toys, 2, 346, 500, 108, 0.46);
  plush(g, toys, 1, 119, 528, 111, -0.33);
  plush(g, toys, 0, 224, 541, 136, -0.27);
  plush(g, toys, 5, 320, 548, 127, 0.44);
  g.fillStyle = vgrad(g, 391, 152, 0, '#4282ac00', 0.46, '#34223136', 1, '#22191a84');
  g.fillRect(20, 390, 360, 154);
  const selected = SLOTS[p.slot];
  if (under)
    plush(
      g,
      toys,
      m.ids[p.slot],
      p.x + p.tilt * 46,
      p.y + 65 + p.dropY,
      selected.w * 0.85,
      p.tilt + p.slip * 0.69
    );
  for (const lane of order) {
    const { x, y, w, a } = SLOTS[lane];
    const isTarget = lane === p.slot;
    const near = selected ? clamp(1 - Math.hypot(selected.x - x, selected.y - y) / 151) : 0;
    const bounce = pulse(p.u, 0.79, 1.025, 1.1, 1.57) - 0.49 * pulse(p.u, 1.16, 1.37, 1.4, 1.77);
    const separation = selected ? Math.sign(x - selected.x) * bounce * near * 19 : 0;
    const settle = under
      ? Math.sin((p.u - 3.35) * 21) *
        pulse(p.u, 3.32, 3.43, 3.51, 3.93) *
        clamp(1 - Math.abs(x - p.x) / 110)
      : 0;
    if (isTarget && held) {
      if (p.replace > 0) {
        const nextY = y + (1 - p.replace) * 156 - 8 * pulse(p.u, 3.37, 3.65, 3.69, 3.87);
        plush(g, toys, nextType[m.ids[lane]], x, nextY, w, a + 0.36 * (1 - p.replace));
      }
      continue;
    }
    if (isTarget && pulling) {
      plush(g, toys, m.ids[lane], x, p.y + 65 + p.offsetY, w, a * (1 - p.tug), tug);
    } else {
      const tx = x + separation,
        ty = y + near * 5 * bounce + settle * 7,
        theta = a + 0.022 * separation + 0.09 * settle;
      if (p.reset > 0 && m.ids[lane] !== SLOTS[lane].id) {
        plush(g, toys, m.ids[lane], tx, ty + p.reset * 168, w, theta);
        plush(g, toys, SLOTS[lane].id, tx, ty + (1 - p.reset) * 168, w, theta);
      } else plush(g, toys, m.ids[lane], tx, ty, w, theta);
    }
  }
  plush(g, toys, 0, 359, 552, 88, 0.27);
  if (held && !under) {
    plush(
      g,
      toys,
      m.ids[p.slot],
      p.x + p.tilt * 46,
      p.y + 65 + p.offsetY,
      selected.w * (1 - 0.15 * p.tug),
      p.tilt + selected.a * (1 - p.tug),
      tug
    );
  }
}
function prizes(g, toys, m, p) {
  const values = m.winnings;
  if (!values.length && (!p.won || p.bay <= 0)) return;
  g.save();
  bayClip(g);
  const step = p.won ? p.bay : 0,
    extra = values.length === 3 ? step : 0;
  const n = values.length + step - extra;
  const size = mix(92, 70, clamp(n - 2));
  const separation = mix(79, 55, clamp(n - 2));
  const bounce = Math.sin((p.u - 3.78) * 19) * pulse(p.u, 3.78, 3.87, 3.89, 4.17);
  for (let i = 0; i < values.length + (step > 0 ? 1 : 0); i++) {
    const isNew = i === values.length;
    const tx = 200 + (i - extra - 0.5 * (n - 1)) * separation;
    const ty = 789 - size * 0.46 - (isNew ? (1 - step) * 99 + bounce * 7 : 0) + (p.reset || 0) * 112;
    glow(g, tx, 784, size * 0.54, 8, '#6d341b88');
    g.globalAlpha = i === 0 ? 1 - extra : 1;
    plush(
      g,
      toys,
      isNew ? m.ids[p.slot] : values[i],
      tx,
      ty,
      size,
      (i % 2 ? 1 : -1) * 0.083 + (isNew ? 0.6 * (1 - step) : 0)
    );
  }
  g.restore();
}

function lights(g, t, heat) {
  const chase = ((t % 3) / 3) * LAMPS.length;
  for (let i = 0; i < LAMPS.length; i++) {
    const [x, y] = LAMPS[i];
    const power = (0.5 + 0.5 * Math.cos(((i - chase) * TAU * 3) / LAMPS.length)) ** 3;
    g.globalAlpha = 0.21 + 0.57 * power + 0.19 * heat;
    glow(g, x, y, 17 + heat * 9, 17 + heat * 9, '#ffe5a7e0');
  }
  g.globalAlpha = 1;
}
function sparkle(g, p) {
  if (!p.won || p.u < 3.41 || p.u > 4.4) return;
  for (let i = 0; i < 17; i++) {
    const u = clamp((p.u - 3.48 - rnd(i + 2) * 0.21) / 0.72);
    if (!u || u === 1) continue;
    const x = 200 + (i % 2 ? 1 : -1) * (76 + range(i + 66, 46, 162) * u);
    const y = 735 - 4 * u * (1 - u) * range(i + 59, 26, 74) + 66 * u * u;
    const h = Math.sin(PI * u);
    const color = ['#fff1a9', '#ffda7b', '#fffcee'][i % 3];
    star(g, x, y, (i % 3 === 1 ? 7.5 : 4.8) * h, color, 4, 0.73 * i + u * 3);
  }
}
function touch(g, x, y, a) {
  if (!a) return;
  g.globalAlpha = a;
  oval(g, x, y, 17, 17, '#10102422', '#fff', 1.4);
  g.globalAlpha = 1;
}

const demoSlots = [4, 1];
function playback(t) {
  const second = t >= 6,
    time = t % 6,
    u = time - 1.05;
  const m = machine();
  if (second) commit(m, demoSlots[0]);
  const slot = demoSlots[+second];
  const goal = SLOTS[slot].x,
    dir = Math.sign(goal - HOME);
  const aiming = ease(time, 0.12, 0.93);
  const lean = dir * pulse(time, 0.12, 0.41, 0.69, 0.99) * 0.92;
  let p;
  if (u < 0) {
    p = move(mix(HOME, goal, aiming), -1, -1);
    p.drift = dir * Math.sin(TAU * aiming);
  } else if (u < END) {
    p = move(goal, u, slot);
  } else {
    commit(m, slot);
    p = move(HOME, -1, -1);
    p.reset = ease(t, 11.48, 11.95);
  }
  return { m, p, lean, time };
}
function aimGuide(g, p, alpha) {
  const slot = targetAt(p.x);
  const bottom = slot === -1 ? 450 : SLOTS[slot].y - 37;
  g.save();
  g.globalAlpha = alpha;
  for (let y = TOP + 71; y < bottom - 5; y += 9) oval(g, p.x, y, 1.5, 1.5, '#fffbe2e6');
  const color = slot === -1 ? '#ffb37a' : '#fffdcf';
  oval(g, p.x, bottom, 9, 4.5, '#ffffff33', color, 1.5);
  glow(g, p.x, bottom, 11, 7, '#fffaff70');
  g.restore();
}

export async function createClaw(root, options) {
  const image = new Image();
  const ready = new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
    image.src = plushURL;
  });
  await Promise.all([
    ready,
    document.fonts.load('400 55px "Lucky Script"'),
    document.fonts.load('800 21px Inter'),
  ]);
  const toys = preparePlushes(image);
  const scene = document.createElement('div');
  scene.className = 'lucky-case';
  root.append(scene);
  const base = surface(400, 880, scene);
  backdrop(base);
  chamber(base);
  cabinet(base);
  deck(base);
  marquee(base);
  const reflection = surface(400, 326);
  reflection.translate(0, -202);
  glass(reflection);
  const g = surface(400, 880, scene);
  const aimHint = 'Aim for a toy, then press DROP.';
  let manual = false,
    reduced = options.reduced,
    game = machine(),
    time = 0,
    attempt = null;
  let x = HOME,
    aim = HOME,
    handle = 0,
    pointer = null,
    tilt = 0,
    guideUntil = 0,
    resting = false;
  function paint(m, p, angle, clock, autoTime) {
    g.clearRect(0, 0, 400, 880);
    g.save();
    chamberClip(g);
    piston(g, p);
    pile(g, toys, m, p);
    claw(g, p);
    if (manual && !attempt && (pointer || guideUntil > time)) {
      aimGuide(g, p, pointer ? 1 : clamp((guideUntil - time) / 0.32));
    }
    g.drawImage(reflection.canvas, 0, 202, 400, 326);
    g.restore();
    prizes(g, toys, m, p);
    if (!reduced || !manual) lights(g, clock, p.blink);
    const won = m.score + Number(p.won && p.landed);
    scoreDisplay(g, p.reset ? Math.round(won * (1 - p.reset)) : won, p.blink);
    dropButton(g, p.press);
    stick(g, angle);
    if (!reduced || !manual) sparkle(g, p);
    if (!manual) {
      touch(g, 98 + angle * 31, 562 + angle * angle * 10, pulse(autoTime, 0.07, 0.18, 0.83, 0.99));
      touch(g, 310, 608 + 6 * p.press, pulse(autoTime, 0.99, 1.06, 1.2, 1.35));
    }
  }
  function button(cls, name) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lc-' + cls;
    b.setAttribute('aria-label', name);
    scene.append(b);
    return b;
  }
  const glassArea = button('glass', 'Move claw over the toys');
  const joystick = button('stick', 'Aim claw with arrow keys');
  const drop = button('drop', 'Drop claw');
  const live = document.createElement('span');
  live.className = 'lc-live';
  live.setAttribute('role', 'status');
  scene.append(live);
  joystick.setAttribute('role', 'slider');
  joystick.setAttribute('aria-valuemin', 0);
  joystick.setAttribute('aria-valuemax', 100);
  function updateLabel() {
    const lane = targetAt(aim);
    joystick.setAttribute('aria-valuenow', Math.round(((aim - 57) / 286) * 100));
    joystick.setAttribute(
      'aria-valuetext',
      lane >= 0 ? 'Above the ' + NAMES[game.ids[lane]] : 'Between toys'
    );
    for (const b of [joystick, glassArea, drop]) b.setAttribute('aria-disabled', String(!!attempt));
  }
  function takeOver() {
    if (!manual) options.requestManual();
    return !attempt;
  }
  function trigger() {
    if (!takeOver()) return;
    const lane = targetAt(aim);
    pointer = null;
    tilt = 0;
    x = aim;
    attempt = { lane, x, u: 0 };
    updateLabel();
    show();
  }
  function pointAt(value) {
    aim = clamp(value, 57, 343);
    guideUntil = time + 1.15;
    if (reduced) x = aim;
    options.hint(aimHint);
    updateLabel();
  }
  function moveHand(e) {
    if (!pointer || pointer.id !== e.pointerId || attempt) return;
    const px = (e.clientX - pointer.left) / pointer.scale;
    if (pointer.stick) {
      const delta = clamp((px - pointer.origin) / 42, -1, 1);
      tilt = delta;
      pointAt(pointer.initial + delta * 166);
    } else {
      tilt = 0.44 * clamp((px - x) / 39, -1, 1);
      pointAt(px);
    }
  }
  function begin(e) {
    if (e.button !== 0 || !e.isPrimary || !takeOver()) return;
    const b = e.currentTarget;
    const rect = scene.getBoundingClientRect();
    const scale = rect.width / 400;
    const px = (e.clientX - rect.left) / scale;
    const py = (e.clientY - rect.top) / scale;
    pointer = {
      id: e.pointerId,
      left: rect.left,
      scale,
      origin: px,
      initial: aim,
      stick: b === joystick,
    };
    b.setPointerCapture(e.pointerId);
    if (pointer.stick) {
      if (Math.abs(px - 98) > 24) {
        const delta = clamp((px - 98) / 42, -1, 1);
        tilt = delta;
        pointAt(aim + delta * 85);
        pointer.origin = 98;
      }
    } else if (py > 345) {
      // A tap directly on a face selects its lane, including the back row.
      const distances = SLOTS.map((s) => Math.hypot(px - s.x, py - s.y));
      const lane = distances.indexOf(Math.min(...distances));
      pointAt(distances[lane] < 66 ? SLOTS[lane].x : px);
    } else moveHand(e);
  }
  function release(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    pointer = null;
    tilt = 0;
    guideUntil = time + 0.72;
  }
  function key(e) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'ArrowUp', 'ArrowDown'];
    if (!keys.includes(e.key)) return;
    e.stopPropagation();
    e.preventDefault();
    if (!takeOver()) return;
    const sign = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
    const lane =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? SLOTS.length - 1
          : clamp(nearest(aim) + sign, 0, SLOTS.length - 1);
    pointAt(SLOTS[lane].x);
    handle = sign * 0.66;
  }
  for (const b of [glassArea, joystick]) {
    b.addEventListener('pointerdown', begin);
    b.addEventListener('pointermove', moveHand);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(type, release);
    b.addEventListener('click', (e) => {
      if (!e.detail) trigger();
    });
  }
  for (const b of [glassArea, joystick, drop]) b.addEventListener('keydown', key);
  drop.addEventListener('click', trigger);
  function show() {
    const settled = reduced && !attempt && !pointer && time >= guideUntil;
    if (settled && resting) return;
    resting = settled;
    // A reduced-motion round keeps the mechanical button feedback, then
    // presents the caught plush in the bay without sweeping it across the glass.
    const pose = attempt ? move(attempt.x, reduced ? 0.074 : attempt.u, attempt.lane) : move(x, -1, -1);
    paint(game, pose, handle, time, 0);
  }
  function clear() {
    attempt = null;
    pointer = null;
    resting = false;
    tilt = handle = time = guideUntil = 0;
    x = aim = HOME;
    live.textContent = '';
    game = machine();
    updateLabel();
  }
  clear();
  return {
    render(t) {
      if (manual) return;
      const { m, p, lean, time: play } = playback(t === 12 ? 0 : t);
      paint(m, p, lean, t, play);
    },
    startManual() {
      manual = true;
      clear();
      options.hint('Drag to aim, then press DROP.');
      show();
    },
    update(dt) {
      if (!manual) return;
      time += dt;
      if (attempt) {
        attempt.u += dt;
        if (attempt.u >= (reduced ? 0.15 : END)) {
          if (attempt.lane >= 0) {
            const name = NAMES[game.ids[attempt.lane]];
            commit(game, attempt.lane);
            live.textContent = 'You caught a ' + name + '. Total prizes ' + game.score + '.';
            options.hint('You caught a ' + name + '! Aim again.');
          } else {
            live.textContent = 'Missed. Try again.';
            options.hint('Aim closer to a toy and try again.');
          }
          x = aim = HOME;
          attempt = null;
          updateLabel();
        }
      }
      if (pointer?.stick && Math.abs(tilt) > 0.91 && !attempt) {
        pointAt(aim + tilt * dt * 180);
      }
      const response = reduced ? 1 : 1 - Math.exp(-dt * 19);
      x = mix(x, aim, response);
      handle = mix(handle, tilt, response);
      show();
    },
    stopManual() {
      manual = false;
      clear();
    },
    setReducedMotion(value) {
      reduced = value;
      resting = false;
    },
  };
}

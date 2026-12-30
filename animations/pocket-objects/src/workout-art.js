import { mix, ramp } from './timeline.js';
import { attachments, plateY, rack, tools } from './workout-motion.js';

// Drawing coordinates match the player's 400 x 880 phone. The machine is
// front-facing, so only the axle rotation, cable length and load change.
const density = 2.5;
const tau = Math.PI * 2;
const blue = ['#082ca4', '#1564ff', '#0749e6', '#002da8', '#03196c', '#051746'];
const steel = ['#17191d', '#ebeced', '#96979a', '#fff', '#63656b', '#212327', '#babcc1'];

function gradient(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
  return g;
}

function box(c, x, y, w, h, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function disk(c, x, y, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}

function line(c, points, width, stroke) {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.stroke();
}

function shadow(c, blur = 10, x = 8, y = 9, strength = 0.27) {
  c.shadowBlur = blur * density;
  c.shadowOffsetX = x * density;
  c.shadowOffsetY = y * density;
  c.shadowColor = 'rgba(20,26,47,' + strength + ')';
}

// Cache the textured pieces and their soft contact shadows. A frame only
// needs to place these parts, rotate two wheels and draw the cable.
function part(w, h, paint, shade = true) {
  const pad = shade ? 36 : 0;
  function layer() {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil((w + 2 * pad) * density);
    canvas.height = Math.ceil((h + 2 * pad) * density);
    const ctx = canvas.getContext('2d');
    ctx.scale(density, density);
    return ctx;
  }
  let c = layer();
  c.translate(pad, pad);
  paint(c);
  if (shade) {
    const composite = layer();
    shadow(composite);
    composite.drawImage(c.canvas, 0, 0, c.canvas.width / density, c.canvas.height / density);
    c = composite;
  }
  return (ctx, x, y) =>
    ctx.drawImage(c.canvas, x - pad, y - pad, c.canvas.width / density, c.canvas.height / density);
}

function rubber(c, x, y, w, h) {
  box(c, x, y, w, h, 2.4, '#0a0a0c');
  box(
    c,
    x + 1,
    y + 0.3,
    w - 2,
    h - 1,
    1.8,
    gradient(c, x, y, 0, h, ['#606164', '#29292b', '#242425', '#202022', '#1b1b1c', '#161619']),
  );
  box(
    c,
    x + 1.5,
    y + 2,
    w - 3,
    h - 3.8,
    1.3,
    gradient(c, x, y, w, h, ['#29292a', '#222224', '#1e1e1f', '#222224']),
  );
  box(
    c,
    x + 3,
    y + 0.6,
    w - 6,
    0.9,
    0.45,
    gradient(c, x, y, w, 0, ['#434345', '#969697', '#5f6062', '#828285', '#404043']),
  );
  box(c, x + 1, y + 2.5, 1.2, h - 5, 0.6, '#ffffff12');
}

function bolt(c, x, y, r) {
  const g = gradient(c, x - r, y - r, 2 * r, 2 * r, steel);
  disk(c, x, y, r + 0.7, '#111216');
  disk(c, x, y, r, g);
  disk(c, x, y, r * 0.8, '#424245');
  disk(c, x, y, r * 0.68, gradient(c, x, y - r, 0, 2 * r, ['#f6f6f5', '#b1b1b4', '#d6d6d8']));
}

function plate(c) {
  rubber(c, 0, 0, 214, 26.8);
  bolt(c, 107, 13.4, 6.35);
}

function ball(c, x, y, r, pin = false) {
  const g = c.createRadialGradient(x - 0.37 * r, y - 0.53 * r, 0.03 * r, x, y, r);
  const stops = pin
    ? ['#214dff', '#103de3', '#0021b4', '#001672']
    : ['#1474ff', '#075ae5', '#0937b0', '#001457'];
  stops.forEach((v, i) => g.addColorStop(i / 3, v));
  disk(c, x, y, r, g);
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.rotate(0.54);
  if (pin) {
    c.fillStyle = '#fff7';
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) c.fillRect(-0.82 + i * 0.17, -0.43 + j * 0.15, 0.143, 0.118);
    c.beginPath();
    c.arc(0, 0, 0.93, -2.9, -0.6);
    c.strokeStyle = '#8ba6ff9c';
    c.lineWidth = 0.043;
    c.stroke();
  } else {
    c.fillStyle = '#7ec5ff59';
    c.beginPath();
    c.ellipse(-0.35, -0.55, 0.31, 0.12, -0.42, 0, tau);
    c.fill();
  }
  c.restore();
}

function wheel(c) {
  c.translate(27, 27);
  const rim = gradient(c, 0, -27, 0, 54, ['#515256', '#121215', '#3c3d3e', '#0b0c10']);
  for (const [r, color] of [
    [26.5, '#111216'],
    [25.5, rim],
    [24, '#141519'],
    [22.7, rim],
    [21, '#101114'],
  ])
    disk(c, 0, 0, r, color);
  // Open spokes let the rail and daylight show through the pulley.
  for (let i = 0; i < 6; i++) {
    c.save();
    c.rotate((i * tau) / 6);
    disk(c, 15.5, 0, 5.8, '#35363a');
    disk(c, 15.5, 0.4, 5.55, '#050608');
    c.globalCompositeOperation = 'destination-out';
    disk(c, 15.6, 0, 4.75, '#000');
    c.restore();
  }
  disk(c, 0, 0, 10, '#232427');
  bolt(c, 0, 0, 6.25);
  disk(c, 0, 0, 3.2, '#808183');
}

function stem(c) {
  const g = gradient(c, 3, 0, 25, 0, steel);
  box(c, 3, 39, 25, 10, 1, g);
  box(c, 10, 18, 11, 22, 0, gradient(c, 10, 0, 11, 0, steel));
  for (let y = 20; y < 39; y += 2)
    line(
      c,
      [
        [10, y],
        [21, y + 1],
      ],
      0.9,
      '#121214aa',
    );
  c.lineWidth = 5;
  c.strokeStyle = '#46474a';
  c.beginPath();
  c.arc(15.5, 11, 9, 0, tau);
  c.stroke();
  c.lineWidth = 3.5;
  c.strokeStyle = g;
  c.stroke();
  c.lineWidth = 0.95;
  c.strokeStyle = '#fff';
  c.stroke();
}

function carabiner(c) {
  const hook = new Path2D('M-3 27 L-7 9 C-9 -2 9 -2 7 9 L3 27 Q0 31 -3 27 Z M6 12 L3 23');
  const metal = gradient(c, -9, 1, 15, 21, steel);
  for (const [stroke, width] of [
    ['#25262a', 3.7],
    [metal, 2.8],
    ['#fff', 0.85],
  ]) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(hook);
    c.beginPath();
    c.arc(0, 34, 7.6, 0, tau);
    c.stroke();
  }
  line(
    c,
    [
      [6.4, 13],
      [4, 22],
    ],
    3.6,
    '#9a9a9c',
  );
  line(
    c,
    [
      [6.4, 13],
      [4, 22],
    ],
    0.85,
    '#eee',
  );
}

function rope(c, side) {
  c.save();
  c.scale(side, 1);
  const x = (y) => 2 + 12.5 * Math.sin((y - 37) * 0.014);
  const curve = new Path2D('M-1 39 Q4 35 7 49 Q12 79 15 131');
  c.lineCap = 'round';
  c.lineWidth = 9;
  c.strokeStyle = '#111114';
  c.stroke(curve);
  // Helical strands wind in opposite directions on the two legs.
  for (let y = 42; y < 131; y += 6) {
    const u = x(y);
    c.beginPath();
    c.moveTo(u - 3.2, y + 2.2);
    c.bezierCurveTo(u - 2, y - 1, u + 3.7, y - 1, u + 3.2, y - 5.1);
    c.lineWidth = 5.5;
    c.strokeStyle = '#101013';
    c.stroke();
    c.lineWidth = 4.3;
    c.strokeStyle = gradient(c, u - 4, y - 5, 7.5, 6, ['#151518', '#4a4b50', '#242426', '#101012']);
    c.stroke();
    c.lineWidth = 0.64;
    c.strokeStyle = '#ffffff24';
    c.stroke();
  }
  ball(c, 14, 136, 11.7);
  c.restore();
}

function grip(c, x, y, w, h) {
  box(c, x - 6, y, w + 12, h, 5, gradient(c, x, y, 0, h, steel));
  box(c, x, y, w, h, 1.2, gradient(c, x, y, 0, h, blue));
  c.save();
  c.beginPath();
  c.rect(x, y + 1, w, h - 2);
  c.clip();
  for (let i = x - h; i < x + w; i += 3) {
    line(
      c,
      [
        [i, y],
        [i + h, y + h],
      ],
      0.6,
      '#ccdfff3b',
    );
    line(
      c,
      [
        [i, y + h],
        [i + h, y],
      ],
      0.7,
      '#0008344a',
    );
  }
  c.restore();
}

function handle(c, tool) {
  c.translate(57, 2);
  carabiner(c);
  if (tool === 'rope') {
    rope(c, -1);
    rope(c, 1);
  } else if (tool === 'handle') {
    c.lineJoin = 'round';
    line(
      c,
      [
        [-44, 119],
        [-44, 110],
        [-4, 39],
        [4, 39],
        [44, 110],
        [44, 119],
      ],
      11,
      '#111216',
    );
    line(
      c,
      [
        [-44, 119],
        [-44, 110],
        [-4, 39],
        [4, 39],
        [44, 110],
        [44, 119],
      ],
      8,
      '#242426',
    );
    box(c, -9, 34, 18, 16, 2, '#1b1b1e');
    line(
      c,
      [
        [-7, 35],
        [7, 47],
      ],
      1,
      '#09090b',
    );
    line(
      c,
      [
        [-7, 47],
        [7, 35],
      ],
      1,
      '#09090b',
    );
    grip(c, -40, 109, 80, 24);
  } else {
    box(c, -52, 42, 104, 11, 2, gradient(c, 0, 42, 0, 11, steel));
    box(c, -6, 35, 12, 19, 3, gradient(c, -6, 35, 12, 0, steel));
    grip(c, -47, 40, 31, 15);
    grip(c, 16, 40, 31, 15);
  }
}

// The two attachments trade places along separate arcs, settling into the
// clip and the empty rack slot. Rotation is around the suspension point.
function hang(ctx, parts, pose) {
  const { tool, lift, sway, swap } = pose;
  const main = [326 + sway, 299 + lift, 1];
  const slot = (i) => [292 + i * 63, 649, 0.5];
  function put(key, [x, y, scale], angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    parts[key](ctx, -57, 0);
    ctx.restore();
  }
  if (!swap) {
    put(tool, main, -sway * 0.012);
    rack(tool).forEach((key, i) => put(key, slot(i), 0));
    return;
  }
  const { from, to, progress } = swap;
  const u = ramp(progress, 0, 1);
  const swing = Math.sin(u * Math.PI);
  for (const key of tools) {
    const a = key === from ? main : slot(rack(from).indexOf(key));
    const b = key === to ? main : slot(rack(to).indexOf(key));
    const pos = a.map((v, j) => mix(v, b[j], u));
    const dir = key === from ? 1 : key === to ? -1 : 0;
    pos[0] += dir * swing * 41;
    pos[1] -= Math.abs(dir) * swing * 26;
    put(
      key,
      pos,
      dir * (-0.42 * swing + 0.17 * Math.sin(progress * tau * 1.5) * Math.sin(progress * Math.PI)),
    );
  }
}

// Compact chalk numerals keep the handwritten marks consistent on phones
// without a handwriting font. Each path is one digit on an 8 x 14 grid.
const numerals = [
  'M5 0 C-1 0 -1 15 4 14 C9 13 10 0 5 0',
  'M1 5 L5 0 L4 14',
  'M0 4 Q1 0 5 0 Q11 1 5 8 L0 14 L8 13',
  'M0 2 Q8 -2 7 2 Q7 5 3 6 Q9 6 7 11 Q4 16 0 13',
  'M5 0 L0 9 L8 8 M6 4 L6 14',
  'M8 0 L2 1 L1 6 Q9 3 7 10 Q6 15 0 13',
  'M7 0 Q-1 5 1 12 C2 17 10 12 7 8 Q4 5 1 9',
  'M0 2 L8 0 L2 14',
  'M6 0 C-2 1 2 6 5 8 C12 15 -4 17 1 10 C4 6 11 2 6 0',
  'M7 4 Q7 -2 3 1 C-2 5 1 11 7 5 L4 14',
].map((d) => new Path2D(d));

function chalk(c, x, y, n, fresh) {
  c.save();
  c.translate(x + 1, y - 13);
  c.transform(0.97, -0.045, -0.18, 1, 0, 0);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const text = String(n);
  const spacing = Math.min(9.5, (fresh ? 72 : 40) / text.length);
  c.scale(spacing / 9.5, 1);
  c.strokeStyle = fresh ? '#fff' : '#f6f6f7a8';
  c.lineWidth = fresh ? 1.9 : 1.4;
  for (const digit of text) {
    if (digit !== ' ') c.stroke(numerals[Number(digit)]);
    c.translate(digit === ' ' ? 5 : 9.5, 0);
  }
  c.restore();
}

export function createMachine(canvas) {
  canvas.width = 400 * density;
  canvas.height = 880 * density;
  const c = canvas.getContext('2d');
  c.scale(density, density);
  const frame = part(400, 820, (ctx) => {
    for (const x of [51, 197]) box(ctx, x, 241, 8, 550, 1, gradient(ctx, x, 0, 8, 0, steel));
    rubber(ctx, 43, 230, 314, 25);
    rubber(ctx, 9, 788, 238, 15);
    for (const x of [292, 355]) bolt(ctx, x, 657, 5.3);
  });
  const pulley = part(54, 54, wheel, false);
  const tile = part(214, 27, plate, false);
  const top = part(214, 34, (ctx) => rubber(ctx, 0, 0, 214, 33), false);
  const connector = part(31, 51, stem);
  const pin = part(32, 32, (ctx) => ball(ctx, 16, 16, 15.6, true));
  const parts = Object.fromEntries(
    tools.map((key) => [key, part(114, 151, (ctx) => handle(ctx, key))]),
  );
  const rod = gradient(c, 123, 0, 10, 0, steel);

  return (pose) => {
    const { weight, tool, lift, sway, sets, touch } = pose;
    const selected = weight / 15;
    const movingTop = 427 - lift;
    c.clearRect(0, 0, 400, 880);
    frame(c, 0, 0);
    c.save();
    shadow(c, 6, 5, 6);
    c.beginPath();
    c.moveTo(128, movingTop - 46);
    c.lineTo(128, 242);
    c.arc(154, 242, 26, Math.PI, 1.5 * Math.PI);
    c.lineTo(300, 216);
    c.arc(300, 242, 26, -Math.PI / 2, 0);
    c.lineTo(326 + sway, 304 + lift);
    c.strokeStyle = '#111319';
    c.lineWidth = 4.2;
    c.stroke();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.15;
    c.strokeStyle = '#777980';
    c.stroke();
    c.restore();
    for (const x of [154, 300]) {
      c.save();
      c.translate(x, 242);
      c.rotate(lift / 26);
      pulley(c, -27, -27);
      c.restore();
    }

    box(c, 123, movingTop + 30, 10, 330, 2, rod);
    for (let i = selected; i < 12; i++) disk(c, 129, plateY((i + 1) * 15) - lift, 2.5, '#232431');
    connector(c, 112.5, movingTop - 47);
    c.save();
    shadow(c, 10, 9, 9);
    const split = plateY(weight) + 13.65;
    box(c, 21, movingTop, 214, split - 427, 3, '#1a1a1c');
    if (selected < 12) box(c, 21, split, 214, 788 - split, 2, '#151518');
    c.restore();
    top(c, 21, movingTop);
    const { initial, previous } = attachments[tool];
    for (let i = 0; i < 12; i++) {
      const lb = 15 * (i + 1),
        y = plateY(lb) - (lb <= weight ? lift : 0);
      tile(c, 21, y - 13.4);
      c.font = '520 15px Inter, sans-serif';
      c.fillStyle = lb <= weight ? '#f8f8f8' : '#a4a4a7';
      c.fillText(lb, 34, y + 5);
      if (lb === initial) chalk(c, 66, y + 5, previous.join(' '), false);
      if (lb === initial - 15) chalk(c, 66, y + 5, 12, false);
      const logged = sets.filter((set) => set.tool === tool && set.weight === lb).slice(-4);
      if (logged.length) chalk(c, 153, y + 5, logged.map((set) => set.reps).join(' '), true);
    }
    const py = plateY(pose.pin) - lift;
    pin(c, 112, py - 16);
    hang(c, parts, pose);
    if (touch) {
      const [x, y] =
        touch === 'grip' ? [326 + sway, 424 + lift] : touch === 'pin' ? [128, py] : [292, 696];
      disk(c, x, y, 17, '#0001');
      c.strokeStyle = '#fffffff0';
      c.lineWidth = 1.5;
      c.stroke();
    }
  };
}

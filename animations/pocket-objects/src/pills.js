/*
 * Two columns of hinges viewed from above. All geometry is in logical screen
 * pixels. Only the rigid door transforms and two pill layers change each frame.
 */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const COUNT = 14,
  SCALE = 2,
  STEP = 1 / 120;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const smooth = (n) => ((n = clamp(n)), n * n * (3 - 2 * n));
const ramp = (t, a, b) => smooth((t - a) / (b - a));
const mix = (a, b, u) => a + (b - a) * u;
const seed = (i) => {
  const n = 9137.753 * Math.sin(i * 456.45 + 42.3);
  return n - Math.floor(n);
};
const row = (i) => i >> 1;
const cx = (i) => 105 + (i % 2) * 188;
const hinge = (i) => 173 + 97 * row(i);
const cy = (i) => hinge(i) + 44;
const takeTime = (i) => (i === 0 ? 1.53 : 5.55 + (i - 1) * 0.389);
const fillStart = (i) => -0.258 + row(i) * 0.111 + (i % 2) * 0.034;
const fillTime = (i) => 0.255 + row(i) * 0.127 + (i % 2) * 0.028;
const rng = (i, a, b) => mix(a, b, seed(i));
const label = (i) => DAYS[row(i)] + (i % 2 ? ' evening' : ' morning');

function node(parent, className, tag = 'div') {
  const el = document.createElement(tag);
  parent.append(el);
  el.className = className;
  return el;
}
function surface(w, h, parent = null, name = '') {
  const c = document.createElement('canvas');
  c.width = w * SCALE;
  c.height = h * SCALE;
  c.style.width = w + 'px';
  c.style.height = h + 'px';
  if (parent) {
    c.className = name;
    parent.append(c);
    c.setAttribute('aria-hidden', 'true');
  }
  const g = c.getContext('2d');
  g.scale(SCALE, SCALE);
  return g;
}
function paint(g, stops) {
  for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
  return g;
}
const linear = (g, x, y, u, v, ...stops) => paint(g.createLinearGradient(x, y, u, v), stops);
const radial = (g, x, y, r, ...stops) => paint(g.createRadialGradient(x, y, 0, x, y, r), stops);
const vert = (g, y, h, ...stops) => linear(g, 0, y, 0, y + h, ...stops);
function box(g, x, y, w, h, r, fill, stroke, lw = 1) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.lineWidth = lw;
    g.strokeStyle = stroke;
    g.stroke();
  }
}
function oval(g, x, y, rx, ry, fill, angle = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}
// The mold has two lighting states. Fade between the prelit surfaces so the
// lid highlights and their contents stay crisp when the light turns warm.
function tray(g, night) {
  const plastic = vert(
    g,
    10,
    705,
    ...(night
      ? [0, '#76a2ce', 0.26, '#79a0c9', 0.65, '#658dbf', 1, '#426fa8']
      : [0, '#8cc4eb', 0.26, '#80bce7', 0.65, '#79b1df', 1, '#6398d0'])
  );
  const bevel = linear(
    g,
    0,
    0,
    400,
    705,
    0,
    '#eefbff',
    0.04,
    '#76aed6',
    0.27,
    '#437bb5',
    0.52,
    '#bfdcf7',
    0.78,
    '#7198bf',
    1,
    '#305888'
  );
  box(g, 5, 10, 390, 705, 42, plastic, bevel, 2);
  box(g, 7, 12, 386, 701, 40, null, '#f4ffff80', 1.2);
  box(g, 9, 15, 382, 696, 37, null, '#284c873d', 3.2);
  box(g, 11, 16, 378, 693, 36, null, '#e4f9ff6c', 1.5);
  box(g, 28, 13, 344, 6, 3, vert(g, 13, 6, 0, '#c7e7ff25', 0.5, '#e2f3ff9c', 1, '#7ca1d000'));
  box(g, 40, 707, 318, 4, 2, vert(g, 707, 4, 0, '#34567d40', 1, '#d0edff96'));
  for (let i = 0; i < COUNT; i++) {
    g.save();
    g.translate(cx(i), hinge(i) - 142);
    // Recessed side walls and the shallow cavity shadow beneath each lid.
    const w = vert(
      g,
      0,
      87,
      ...(night
        ? [0, '#295989', 0.09, '#396699', 0.31, '#5e89b8', 0.7, '#799bcc', 0.9, '#8eadd2', 1, '#87a8d2']
        : [
            0,
            '#1a689c',
            0.09,
            '#2f81b6',
            0.31,
            '#66a4d2',
            0.68,
            '#93c4e8',
            0.93,
            '#add2ed',
            1,
            '#94bfe5',
          ])
    );
    box(g, -93, -3, 186, 94, 25, '#5792bf69', '#d5f5ff7a', 1.2);
    box(g, -90.5, -1, 181, 90, 22, w, '#25476688', 2.8);
    box(
      g,
      -90.5,
      -1,
      181,
      90,
      22,
      null,
      vert(g, 0, 90, 0, '#e2f6ffd6', 0.23, '#ceedff7a', 0.85, '#bceaff60', 1, '#e9f9ffd5'),
      1.2
    );
    box(
      g,
      -89,
      0,
      178,
      88,
      21,
      linear(
        g,
        -89,
        0,
        89,
        0,
        0,
        '#275d9296',
        0.055,
        '#31679933',
        0.2,
        '#4c91cc00',
        0.84,
        '#3d699800',
        0.96,
        '#2e5b8d38',
        1,
        '#094b859c'
      )
    );
    box(g, -87, 2, 174, 84, 20, null, '#e2f8ff55', 1);
    box(g, -85, 5, 170, 81, 19, null, '#90d4f747', 1.3);
    box(g, -84, 67, 168, 19, [4, 4, 18, 18], vert(g, 67, 19, 0, '#b4e3ff00', 1, '#bfecff52'));
    // Lip under the snap.
    box(
      g,
      -23,
      84,
      46,
      8,
      4,
      vert(g, 84, 8, 0, '#375f9177', 0.48, '#6491b9', 0.7, '#e6f7ff', 1, '#5986ad')
    );
    // Hinge barrels have a narrow, hard highlight.
    for (const x of [-62, 36]) {
      box(
        g,
        x,
        -7,
        26,
        10,
        2.9,
        vert(g, -7, 10, 0, '#4878a5', 0.2, '#c2e4fc', 0.35, '#f0fcff', 0.62, '#b1d5f2', 1, '#416b97'),
        '#bad8f2af',
        0.8
      );
      box(g, x + 2, -6, 22, 8, 1, null, '#3a6c9844', 0.85);
    }
    g.restore();
  }
}
const INITIALS = {
  S: 'M 14 -11 C 9 -21 -14 -20 -14 -9 C -14 3 15 -3 15 9 C 15 21 -10 21 -15 11',
  M: 'M -18 17 L -18 -17 L 0 7 L 18 -17 L 18 17',
  T: 'M -18 -17 L 18 -17 M 0 -17 L 0 17',
  W: 'M -23 -17 L -12 17 L 0 -10 L 12 17 L 23 -17',
  F: 'M -14 17 L -14 -17 L 15 -17 M -14 -1 L 10 -1',
};
function emboss(g, letter, orange) {
  const path = new Path2D(INITIALS[letter]);
  // Draw both edges of a low convex ridge, keeping the center translucent.
  const ridge = surface(76, 60);
  ridge.translate(38, 30);
  ridge.lineCap = ridge.lineJoin = 'round';
  const stroke = (dx, dy, weight, color) => {
    ridge.save();
    ridge.translate(dx, dy);
    ridge.lineWidth = weight;
    ridge.strokeStyle = color;
    ridge.stroke(path);
    ridge.restore();
  };
  const dark = orange ? '#993207' : '#41729a';
  const bright = orange ? '#fff1b8' : '#f1fcff';
  ridge.shadowColor = dark + '77';
  ridge.shadowBlur = 5;
  ridge.shadowOffsetX = 1.4;
  ridge.shadowOffsetY = 3;
  stroke(0.35, 1.2, 8.2, dark + '50');
  ridge.shadowColor = 'transparent';
  stroke(-0.35, -0.85, 8.4, bright + '9d');
  stroke(0.2, 0.45, 7.6, dark + 'ae');
  stroke(
    0.3,
    0.08,
    6.55,
    vert(
      ridge,
      -22,
      44,
      0,
      bright + 'e8',
      0.25,
      bright + '8c',
      0.45,
      dark + '25',
      0.91,
      bright + 'b5',
      1,
      bright + 'e0'
    )
  );
  ridge.globalCompositeOperation = 'destination-out';
  stroke(0.3, 0.15, 4.9, '#000b');
  ridge.globalCompositeOperation = 'source-over';
  stroke(-0.55, -2.35, 0.78, bright + 'a2');
  stroke(0.37, 2.15, 0.64, bright + '85');
  g.drawImage(ridge.canvas, -38, 14, 76, 60);
}
function skin(g, letter, hot) {
  g.save();
  g.translate(96, 7);
  const blue = hot ? '#b62c03' : '#225580',
    white = hot ? '#fff1b0' : '#f4ffff';
  const rim = hot ? '#ffd169' : '#dcf5ff';
  const tone = vert(
    g,
    0,
    88,
    ...(hot
      ? [
          0,
          '#de3304ee',
          0.06,
          '#ec4c00f7',
          0.14,
          '#ff6700fa',
          0.39,
          '#ff7909fa',
          0.71,
          '#ff7100fa',
          0.91,
          '#fd7201fa',
          1,
          '#ed5310fe',
        ]
      : [
          0,
          '#d7ebff9a',
          0.09,
          '#e4f2ffc0',
          0.2,
          '#c5e1fb79',
          0.59,
          '#c1e0ff3f',
          0.91,
          '#c3d9fd1f',
          1,
          '#badcfc8f',
        ])
  );
  g.shadowColor = hot ? '#99380096' : '#284e8177';
  g.shadowBlur = 5;
  g.shadowOffsetX = 1.5;
  g.shadowOffsetY = 3.3;
  box(g, -90, 0, 180, 88, 22, tone);
  g.shadowColor = 'transparent';
  // Bright upper edge, a dark rolled side and two refracted thin inner rims.
  const side = linear(
    g,
    -90,
    1,
    90,
    88,
    0,
    white + 'bd',
    0.15,
    rim + '75',
    0.29,
    blue + '96',
    0.47,
    white + 'd3',
    0.6,
    blue + '6f',
    0.85,
    rim + 'a6',
    1,
    white + 'e0'
  );
  box(g, -90, 0, 180, 88, 22, null, hot ? '#bd3405' : '#497ca7ad', 2);
  box(g, -89.5, 0.5, 179, 87, 21.5, null, side, 2.1);
  box(g, -88, 2, 176, 84, 20, null, hot ? '#ce3a04c4' : '#285a814a', 1.9);
  box(
    g,
    -86.8,
    3.2,
    173.6,
    81.6,
    19,
    null,
    vert(
      g,
      3,
      82,
      0,
      white + 'f1',
      0.165,
      rim + '73',
      0.46,
      white + 'b5',
      0.84,
      rim + '8b',
      1,
      white + 'e4'
    ),
    1.35
  );
  box(g, -84.2, 5.2, 168.4, 77, 17, null, side, 0.85);
  box(g, -80, 9, 160, 69, 14, null, rim + '3f', 0.9);
  box(
    g,
    -86,
    5,
    172,
    78,
    19,
    linear(
      g,
      -87,
      0,
      87,
      0,
      0,
      blue + '4b',
      0.065,
      white + '36',
      0.2,
      white + '00',
      0.76,
      white + '00',
      0.94,
      blue + '1a',
      1,
      rim + '5a'
    )
  );
  for (const x of [-77, 77]) {
    const k = radial(g, x, 13, 24, 0, white + '5f', 0.4, rim + '35', 1, rim + '00');
    box(g, -86, 4, 172, 80, 19, k);
    box(
      g,
      x > 0 ? 83 : -85,
      17,
      2,
      41,
      1,
      vert(
        g,
        17,
        41,
        0,
        white + '00',
        0.16,
        white + 'c0',
        0.26,
        white + 'f1',
        0.65,
        white + '36',
        1,
        rim + '00'
      )
    );
  }
  // Gloss coming from a broad window above the organizer.
  box(
    g,
    -82,
    5,
    164,
    48,
    16,
    linear(g, -27, 5, -24, 47, 0, white + '46', 0.18, white + '13', 0.68, white + '00', 1, white + '00')
  );
  box(
    g,
    -64,
    3,
    55,
    1.65,
    0.82,
    linear(g, -65, 0, -7, 0, 0, white + '34', 0.22, white + 'e8', 0.88, white + '70', 1, white + '00')
  );
  box(g, 6, 84, 55, 1, 0.5, linear(g, 6, 0, 61, 0, 0, rim + '00', 0.72, white + 'ca', 1, white + '55'));
  emboss(g, letter, hot);
  // Snap flap and the two sleeves around the hinge.
  const latch = vert(
    g,
    84,
    10,
    ...(hot
      ? [0, '#db3608', 0.34, '#ff7711', 0.56, '#ffaf29', 0.82, '#ee5404', 1, '#ae2308']
      : [0, '#37689988', 0.3, '#aacff690', 0.65, '#e8f9ff99', 0.76, '#74a5c97f', 1, '#5484acc3'])
  );
  box(g, -23, 84, 46, 10, 4, latch, blue + '60', 0.8);
  box(g, -20, 85, 40, 1, 0.5, white + '9b');
  for (const x of [-62, 36]) {
    box(
      g,
      x,
      -6,
      26,
      9,
      2.5,
      hot
        ? vert(g, -6, 9, 0, '#a42501', 0.23, '#ef4d01', 0.5, '#ff8c21', 0.77, '#e34702', 1, '#a72c00')
        : side,
      blue + '63',
      0.7
    );
    box(g, x + 1, -4, 24, 1, 0.5, white + '99');
  }
  g.restore();
}

// A gel capsule, a small vitamin, a scored tablet and a two-piece capsule.
// The long axis is horizontal, with local origin at the center of mass.
function tablet(g, id) {
  if (id === 0) {
    oval(
      g,
      0,
      0.6,
      24,
      12.2,
      vert(
        g,
        -12,
        25,
        0,
        '#a25506',
        0.17,
        '#f4bd14',
        0.32,
        '#ffe66d',
        0.55,
        '#eb8d00',
        0.81,
        '#ce6100',
        1,
        '#fff287'
      )
    );
    oval(
      g,
      0,
      0,
      22.8,
      11.3,
      radial(
        g,
        -4,
        -5,
        25,
        0,
        '#f0a400',
        0.58,
        '#e98a00',
        0.79,
        '#f4af00',
        0.89,
        '#ffda37',
        0.965,
        '#f8af03',
        1,
        '#ffc618'
      )
    );
    oval(
      g,
      0,
      0,
      22.2,
      10.8,
      vert(
        g,
        -11,
        22,
        0,
        '#ffff96bd',
        0.29,
        '#fff05100',
        0.48,
        '#fff41100',
        0.88,
        '#ffd100cf',
        1,
        '#ffff5a'
      )
    );
    oval(g, -7, -6, 7.7, 2.1, '#fffcbdbe', -0.17);
    oval(g, -12, -5, 2.4, 1.6, '#fffef8ec', -0.25);
    oval(g, 11, 6.5, 5.7, 0.94, '#fff7b3b0', -0.18);
  } else if (id === 1) {
    oval(
      g,
      0,
      0.5,
      11.6,
      11.6,
      radial(
        g,
        -2.6,
        -3.4,
        15,
        0,
        '#ffff69',
        0.53,
        '#ffd20c',
        0.76,
        '#ffb909',
        0.91,
        '#d88001',
        1,
        '#fbbe04'
      )
    );
    oval(g, -3.5, -4.5, 4, 2.6, '#fffcbdca', -0.51);
    oval(g, -4.5, -5.6, 2.3, 1.2, '#fff', -0.35);
    oval(g, 4.4, 6.3, 4, 1.15, '#fff48875', -0.49);
  } else if (id === 2) {
    oval(g, 0, 1.8, 15.3, 15, linear(g, -14, 0, 15, 0, 0, '#ded9d0', 0.5, '#c4bcb4', 1, '#908983'));
    oval(
      g,
      0,
      -1,
      15.3,
      15,
      radial(g, -6, -7, 24, 0, '#fffdfa', 0.75, '#eee9e4', 0.92, '#e8e3df', 1, '#c8c4c2')
    );
    box(g, -15, 0, 30, 1.25, 0.6, '#fffcf8');
    box(g, -15, -1.5, 30, 1.5, 0.75, '#b9b3ab');
    box(g, -14, -1.4, 28, 0.68, 0.32, '#847f795e');
  } else {
    box(
      g,
      -24,
      -10,
      48,
      20,
      10,
      vert(g, -10, 20, 0, '#d8d8d6', 0.23, '#fffdf7', 0.45, '#fafaf7', 0.83, '#d5d0cf', 1, '#a89f98'),
      '#ddd8d4',
      0.45
    );
    box(
      g,
      -24.5,
      -10.5,
      26.5,
      21,
      [10.5, 1, 1, 10.5],
      vert(
        g,
        -10.5,
        21,
        0,
        '#fd7153',
        0.23,
        '#ff8d70',
        0.38,
        '#ff775a',
        0.65,
        '#f25e42',
        0.87,
        '#e94939',
        1,
        '#bf3a29'
      )
    );
    box(g, 1.7, -10, 1.2, 20, 0.55, '#ab413c89');
    box(g, 2.8, -9.7, 0.8, 19, 0.4, '#d5cec6aa');
    box(g, -19, -7.3, 20, 2.2, 1.1, linear(g, -19, 0, 2, 0, 0, '#fff6', 0.35, '#fff9', 1, '#fff4'));
    box(g, 4, -7.3, 15, 2.1, 1, '#ffffffa0');
  }
}
// Bake a soft-focus copy once, including a fallback for browsers without
// canvas filters, instead of blurring the entire organizer at frame rate.
function makeSprite(id) {
  const ink = surface(92, 80);
  ink.translate(46, 40);
  tablet(ink, id);
  const soft = surface(92, 80);
  if ('filter' in soft) {
    soft.filter = 'blur(' + 4.2 * SCALE + 'px)';
    soft.drawImage(ink.canvas, 0, 0, 92, 80);
  } else {
    const tmp = surface(6, 5);
    tmp.imageSmoothingQuality = 'high';
    tmp.drawImage(ink.canvas, 0, 0, 6, 5);
    soft.drawImage(tmp.canvas, 0, 0, 92, 80);
  }
  const shadow = surface(118, 94);
  shadow.translate(59, 47);
  shadow.scale(id === 0 || id === 3 ? 1.26 : 0.9, 0.77);
  oval(
    shadow,
    0,
    0,
    42,
    42,
    radial(shadow, 0, 0, 42, 0, '#142445a6', 0.34, '#24345475', 0.57, '#20335735', 1, '#18244300')
  );
  return { ink: ink.canvas, soft: soft.canvas, shadow: shadow.canvas };
}
function drawPill(g, sprite, x, y, angle, blur = 0, z = 0, tilt = 1) {
  const scale = 1 + z * 0.33;
  g.save();
  g.translate(x + 3 + z * 19, y + 6 + z * 25);
  g.rotate(angle);
  g.scale(scale * tilt, scale);
  g.globalAlpha = 0.85 - 0.7 * z;
  g.drawImage(sprite.shadow, -59, -47, 118, 94);
  g.restore();
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale * tilt, scale);
  if (blur > 0) {
    g.globalAlpha = blur;
    g.drawImage(sprite.soft, -46, -40, 92, 80);
  }
  if (blur < 1) {
    g.globalAlpha = 1 - blur;
    g.drawImage(sprite.ink, -46, -40, 92, 80);
  }
  g.restore();
}

// Capsule rigid bodies. Each well holds one short segment with round ends and
// one disc, so their closest contact can be solved without a general engine.
function spawn(i, j) {
  const id = (i % 2) * 2 + j;
  const k = i * 41 + j * 7;
  const r = [12, 11.5, 15.5, 10.5][id],
    stem = [12, 0, 0, 14][id];
  const a = [rng(k + 2, -1.09, 1.03), 0, rng(k + 2, -1.5, 1.5), rng(k + 2, 0.2, 1.37)][id];
  return {
    id,
    r,
    stem,
    x: (j ? 34 : -34) + rng(k + 3, -10, 10),
    y: rng(k + 4, -10, 10),
    a,
    vx: 0,
    vy: 0,
    omega: 0,
    massInv: id === 1 ? 1.6 : 1,
    inertiaInv: 1 / (r * r * 0.62 + stem * stem),
    response: rng(k + 26, 0.8, 1.13),
  };
}
function contents() {
  return Array.from({ length: COUNT }, (_, i) => [spawn(i, 0), spawn(i, 1)]);
}
function hitWall(p, offsetX, offsetY, nx, ny, d) {
  p.x += nx * d;
  p.y += ny * d;
  const lever = offsetX * ny - offsetY * nx;
  const vn = p.vx * nx + p.vy * ny + p.omega * lever;
  if (vn >= 0) return;
  const impulse = (-(Math.abs(vn) > 24 ? 1.52 : 1.01) * vn) / (1 + p.inertiaInv * lever * lever);
  p.vx += nx * impulse;
  p.vy += ny * impulse;
  p.omega += lever * impulse * p.inertiaInv;
}
function constrain(p) {
  const dx = Math.cos(p.a) * p.stem,
    dy = Math.sin(p.a) * p.stem;
  for (let k = -1; k <= 1; k += 2) {
    const x = p.x + k * dx,
      y = p.y + k * dy;
    const gapX = Math.abs(x) - (83 - p.r),
      gapY = Math.abs(y) - (38 - p.r);
    if (gapX > 0) hitWall(p, k * dx, k * dy, -Math.sign(x), 0, gapX);
    if (gapY > 0) hitWall(p, k * dx, k * dy, 0, -Math.sign(y), gapY);
    if (!p.stem) break;
  }
}
function collide(s, d) {
  const c = Math.cos(s.a),
    u = Math.sin(s.a);
  const t = clamp((d.x - s.x) * c + (d.y - s.y) * u, -s.stem, s.stem);
  const x = d.x - s.x - t * c,
    y = d.y - s.y - t * u;
  const len = Math.hypot(x, y);
  if (len >= s.r + d.r || len < 1e-6) return;
  const nx = x / len,
    ny = y / len;
  const depth = (s.r + d.r - len) / (s.massInv + d.massInv);
  s.x -= nx * depth * s.massInv;
  s.y -= ny * depth * s.massInv;
  d.x += nx * depth * d.massInv;
  d.y += ny * depth * d.massInv;
  const lever = t * (c * ny - u * nx);
  const v = (d.vx - s.vx) * nx + (d.vy - s.vy) * ny - s.omega * lever;
  if (v >= 0) return;
  const f = (-1.46 * v) / (s.massInv + d.massInv + s.inertiaInv * lever * lever);
  s.vx -= f * nx * s.massInv;
  s.vy -= f * ny * s.massInv;
  d.vx += f * nx * d.massInv;
  d.vy += f * ny * d.massInv;
  s.omega -= f * s.inertiaInv * lever;
  d.omega += 0.024 * ((s.vx - d.vx) * ny - (s.vy - d.vy) * nx);
}
function physics(bodies, gx, gy, empty) {
  for (let i = 0; i < COUNT; i++) {
    if (empty?.[i] != null) continue;
    const pair = bodies[i];
    for (const p of pair) {
      p.vx = (p.vx + gx * STEP * p.response) * 0.966;
      p.vy = (p.vy + gy * STEP * p.response) * 0.966;
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.a += p.omega * STEP;
      p.omega = clamp(p.omega * 0.956, -19, 19);
      constrain(p);
    }
    if (i % 2) collide(pair[1], pair[0]);
    else collide(pair[0], pair[1]);
    constrain(pair[0]);
    constrain(pair[1]);
  }
}
// Bake a fixed-step simulation so seeking backward is identical to playing.
const SHAKE = 3.35;
function simulateTilt() {
  const motion = [
    [0, 0, 0],
    [0.12, -1720, -1080],
    [0.25, -380, -590],
    [0.48, 1160, 905],
    [0.7, -1240, 340],
    [0.86, -300, -1290],
    [1.08, 2020, -670],
    [1.23, 85, -290],
    [1.4, 610, 1540],
    [1.64, 2250, -780],
    [1.84, 570, -270],
    [2.02, -3300, 630],
    [2.2, -1710, -630],
    [2.47, -160, -85],
    [2.6, 0, 0],
    [3.6, 0, 0],
  ];
  const bodies = contents(),
    frames = [];
  let key = 1;
  for (let f = 0; f * STEP < motion.at(-1)[0]; f++) {
    const t = f * STEP;
    while (t > motion[key][0]) key++;
    const from = motion[key - 1],
      to = motion[key],
      u = ramp(t, from[0], to[0]);
    physics(bodies, mix(from[1], to[1], u), mix(from[2], to[2], u));
    const values = new Float32Array(COUNT * 6);
    for (let i = 0; i < COUNT; i++) {
      for (let j = 0; j < 2; j++) {
        const p = bodies[i][j],
          n = i * 6 + j * 3;
        values[n] = p.x;
        values[n + 1] = p.y;
        values[n + 2] = p.a;
      }
    }
    frames.push(values);
  }
  return frames;
}

function createDoor(stage, i, textures) {
  const axis = node(stage, 'rx-axis');
  axis.style.left = cx(i) - 90 + 'px';
  axis.style.top = hinge(i) + 'px';
  axis.setAttribute('aria-hidden', 'true');
  const letter = DAYS[row(i)][0];
  const panels = [];
  for (const hot of [false, true]) {
    const key = letter + hot;
    if (!textures.has(key)) {
      const g = surface(192, 108);
      skin(g, letter, hot);
      textures.set(key, g.canvas);
    }
    const g = surface(192, 108, axis);
    g.drawImage(textures.get(key), 0, 0, 192, 108);
    panels.push(g.canvas);
  }
  const edge = node(axis, 'rx-edge');
  const sheen = node(axis, 'rx-light');
  let prevRise = -1,
    prevHot = -1;
  return (rise, hot) => {
    if (hot !== prevHot) {
      panels[1].style.opacity = hot;
      edge.classList.toggle('rx-orange', hot > 0.5);
      prevHot = hot;
    }
    if (rise === prevRise) return;
    prevRise = rise;
    // A local perspective for each lid keeps every pivot on its own hinge.
    axis.style.transform = rise
      ? 'perspective(1680px) rotateX(' + (rise * 107.5).toFixed(2) + 'deg)'
      : 'none';
    const flash = Math.pow(Math.sin(Math.PI * clamp(rise)), 1.8);
    sheen.style.opacity = flash * (1 - hot * 0.42);
    sheen.style.setProperty('--rx-glint', (0.31 - 0.55 * rise) * 100 + '%');
    edge.style.opacity = ramp(rise, 0, 0.34);
  };
}

const opening = (t) => ramp(t, 0, 0.202) + 0.034 * Math.sin(Math.PI * ramp(t, 0.155, 0.286));
const closing = (t) => 1 - ramp(t, 0, 0.222) + 0.025 * Math.sin(Math.PI * ramp(t, 0.224, 0.31));

function drop(g, sprite, x, y, angle, elapsed, i, j) {
  const k = i * 11 + j * 5;
  const span = 0.345 + row(i) * 0.042;
  const u = 1 + elapsed / span;
  if (u <= 0) return;
  const z = 1 - u;
  drawPill(
    g,
    sprite,
    x + rng(k + 52, -135, 135) * z,
    -52 + (y + 52) * u * u,
    angle + z * rng(k + 53, -10.5, 10.5),
    0,
    z,
    0.68 + 0.32 * Math.cos(7.1 * z)
  );
}
function launch(g, sprite, x, y, a, t, i, j, first) {
  const k = i * 31 + j * 5;
  if (first) {
    const drag = ramp(t, 0, 0.252);
    x += drag * (j ? 9 : -12);
    y += drag * (j ? 107 : 110);
    a += drag * (j ? 1.86 : -0.88);
    if (t < 0.252) {
      drawPill(g, sprite, x, y, a, 0, drag * 0.53);
      return;
    }
    t -= 0.252;
  }
  const span = 0.361 + row(i) * 0.044 + j * 0.018;
  const u = t / span;
  if (u > 1) return;
  // Ballistic trajectory with a rotating, foreshortened local shape.
  const bend = (j ? 1 : -1) * rng(k + 4, 35, 107);
  const dstX = rng(k + 5, 100, 305);
  const arc = (y + 50) * 0.64;
  const z = Math.sin(u * 2.28 + (first ? 0.56 : 0));
  drawPill(
    g,
    sprite,
    mix(x, dstX, u) + Math.sin(u * Math.PI) * bend,
    mix(y, -73, u) - arc * u * (1 - u),
    a + rng(k + 9, 5.8, 12.4) * u * (j ? 1 : -1),
    0,
    z,
    0.55 + 0.45 * Math.abs(Math.cos(rng(k + 12, 6, 10) * u))
  );
}
function subtitle(t, used) {
  if (t < 2.08) return '2 to take this morning';
  if (t < 2.61) return '1 to take this morning';
  if (t < 3.52) return 'Done until tonight';
  if (t < takeTime(1) + 0.115) return '2 to take tonight';
  if (used === COUNT) return 'Done for the week';
  return 2 * (COUNT - used) + ' to go';
}
function staticHeader(el, text, amount) {
  if (el.textContent !== text) el.textContent = text;
  const opacity = 1 - 0.75 * Math.exp(-amount * 23);
  el.style.opacity = amount >= 0.23 ? 1 : opacity;
  el.style.transform = amount >= 0.23 ? 'none' : 'translateY(' + (1 - opacity) * 4 + 'px)';
}

function touchRing(g, t) {
  let x, y, opacity;
  if (t > 1.38 && t < 2.77) {
    const one = ramp(t, 1.56, 1.93),
      two = ramp(t, 2.17, 2.49);
    x = 137 - 66 * one + 66 * two;
    y = 234 + 89 * one - 7 * two;
    opacity = ramp(t, 1.38, 1.51) * (1 - ramp(t, 2.6, 2.77));
  } else if (t > 3.48 && t < 5.35) {
    const u = ramp(t, 3.48, 5.35);
    x = 269 - 64 * u + 19 * Math.sin(8 * u);
    y = 606 + 39 * Math.sin(10 * u) - 9 * Math.sin(5 * u);
    opacity = ramp(t, 3.48, 3.69) * (1 - ramp(t, 5.14, 5.35));
  } else {
    const i = clamp(1 + Math.round((t - takeTime(1)) / 0.389), 1, 13);
    const dt = t - takeTime(i);
    if (dt < -0.115 || dt > 0.246) return;
    x = cx(i) + rng(i + 12, -40, 38);
    y = cy(i) + rng(i + 47, -16, 13) + ramp(dt, 0, 0.17) * 6;
    opacity = ramp(dt, -0.115, -0.01) * (1 - ramp(dt, 0.128, 0.246));
  }
  g.save();
  g.globalAlpha = opacity;
  oval(g, x, y, 17, 17, '#10102422');
  g.lineWidth = 1.4;
  g.strokeStyle = 'white';
  g.stroke();
  g.restore();
}

export function createPills(root, options) {
  const scene = node(root, 'rx-scene');
  const sunset = node(scene, 'rx-evening');
  const header = node(scene, 'rx-heading');
  const title = node(header, 'rx-day', 'span');
  title.setAttribute('role', 'heading');
  title.setAttribute('aria-level', '2');
  const count = node(header, 'rx-count', 'span');
  tray(surface(400, 730, scene, 'rx-tray'), false);
  const dark = surface(400, 730, scene, 'rx-night-tray');
  tray(dark, true);
  const inside = surface(400, 880, scene, 'rx-pills');
  const cache = new Map();
  const lids = Array.from({ length: COUNT }, (_, i) => createDoor(scene, i, cache));
  cache.clear();
  const flying = surface(400, 880, scene, 'rx-pills');
  const sprites = [0, 1, 2, 3].map(makeSprite);
  const tilt = simulateTilt();
  const used = new Array(COUNT).fill(null),
    refills = new Array(COUNT).fill(null);
  const buttons = [];
  let bodies = contents(),
    reduced = options.reduced,
    manual = false;
  let clock = 0,
    settleUntil = 0,
    physicsWait = 0,
    gx = 0,
    gy = 0;
  let active = 0,
    lastChanged = -2,
    lastTap = -1,
    currentNight = 0;
  let drag = null,
    suppressClick = false,
    dirty = true;
  const activeCount = () => used.reduce((n, time) => n + Number(time !== null), 0);
  const remaining = () => used.findIndex((t) => t === null);
  function setHeader(t, lit) {
    if (manual) {
      const n = activeCount();
      const elapsed = reduced ? 2 : Math.max(0, t - lastChanged);
      staticHeader(title, DAYS[row(lit)], elapsed);
      const message =
        n === 0
          ? '2 to take this morning'
          : n === COUNT
            ? 'Done for the week'
            : n === 1 && used[0] !== null
              ? '2 to take tonight'
              : (COUNT - n) * 2 + ' to go';
      staticHeader(count, message, elapsed);
    } else {
      let n = 0;
      while (n < COUNT && t >= takeTime(n) + 0.115) n++;
      const today = clamp(row(n - 1), 0, 6);
      const sinceDay = t - (today ? takeTime(today * 2) + 0.115 : -4);
      const sinceChange =
        t -
        (n > 1 ? takeTime(n - 1) + 0.115 : t >= 3.52 ? 3.52 : t >= 2.61 ? 2.61 : t >= 2.08 ? 2.08 : -4);
      staticHeader(title, DAYS[today], sinceDay);
      staticHeader(count, subtitle(t, n), sinceChange);
    }
  }
  let lastLight = -1;
  function paintFrame(t) {
    const restart = !manual && t > 11.5;
    if (restart) t -= 12;
    const f = clamp((t - SHAKE) / STEP, 0, tilt.length - 1);
    const p0 = tilt[Math.floor(f)],
      p1 = tilt[Math.ceil(f)],
      fraction = f % 1;
    const light = manual
      ? currentNight
      : ramp(t, 3.18, 5.03) *
        (1 - 0.66 * ramp(t, 5.75, 6.15) + 0.37 * ramp(t, 6.15, 6.9) + 0.28 * ramp(t, 8, 9.8)) *
        (1 - ramp(t, 10.97, 11.49));
    if (light !== lastLight) {
      sunset.style.opacity = light;
      dark.canvas.style.opacity = light;
      lastLight = light;
    }
    setHeader(t, active);
    inside.clearRect(0, 0, 400, 880);
    flying.clearRect(0, 0, 400, 880);
    for (let i = 0; i < COUNT; i++) {
      const first = !manual && i === 0;
      const sinceFill = manual ? (refills[i] == null || reduced ? 5 : t - refills[i]) : t;
      const arrival = fillTime(i);
      const depart = manual
        ? used[i] == null
          ? -Infinity
          : reduced
            ? 3
            : t - used[i]
        : t - takeTime(i);
      const filling = opening(sinceFill - fillStart(i)) * closing(sinceFill - arrival - 0.056);
      const emptying = opening(depart) * closing(depart - (first ? 1.74 : 0.458));
      // sin(PI) leaves a tiny residue. An exact zero releases the 3D layer.
      const rise = Math.max(filling, emptying) < 0.00001 ? 0 : Math.max(filling, emptying);
      let hot;
      if (manual) {
        const shift = reduced ? 1 : ramp(t - lastChanged, 0.088, 0.26);
        hot =
          (i === active && used[i] === null ? shift : 0) +
          (lastTap === i && used[i] !== null ? 1 - shift : 0);
      } else {
        const end = first ? 3.29 : takeTime(i) + 0.085;
        const start = i === 1 ? 3.32 : takeTime(i - 1) + 0.082;
        hot = (i === 0 ? 1 : ramp(t, start, start + 0.145)) * (1 - ramp(t, end, end + 0.12));
      }
      lids[i](rise, hot);
      if (depart > 1.6) continue;
      for (let j = 0; j < 2; j++) {
        const piece = bodies[i][j];
        const id = piece.id,
          sprite = sprites[id],
          n = 6 * i + 3 * j;
        const landed = sinceFill - arrival - (j ? 0.03 : 0);
        if (landed < 0) {
          drop(flying, sprite, cx(i) + piece.x, cy(i) + piece.y, piece.a, landed, i, j);
          continue;
        }
        const elapsed = depart - (first ? 0.225 + j * 0.49 : 0.165 + j * 0.063);
        const x = cx(i) + (manual ? piece.x : mix(p0[n], p1[n], fraction));
        const y = cy(i) + (manual ? piece.y : mix(p0[n + 1], p1[n + 1], fraction));
        const angle = manual ? piece.a : mix(p0[n + 2], p1[n + 2], fraction);
        if (elapsed >= 0) {
          launch(flying, sprite, x, y, angle, elapsed, i, j, first);
        } else {
          const bounce = landed < 0.39 ? Math.abs(Math.sin(26 * landed)) * Math.exp(-9 * landed) : 0;
          const frost = 1 - ramp(rise, 0.1, 0.48);
          drawPill(
            inside,
            sprite,
            x,
            y - 20 * bounce,
            angle + bounce * 0.35 * (j ? 1 : -1),
            frost,
            bounce * 0.54
          );
        }
      }
    }
    if (!manual) touchRing(flying, t);
  }

  function announce() {
    const done = remaining() === -1;
    options.hint(
      done
        ? 'Tap the case to refill the week.'
        : activeCount() > 0
          ? 'Tap a lid to empty or refill it.'
          : 'Tap a lid to empty it. Drag to tilt.'
    );
    buttons.forEach((button, i) => {
      const action = done
        ? 'Refill the week'
        : used[i] === null
          ? 'Empty ' + label(i)
          : 'Refill ' + label(i);
      button.setAttribute('aria-label', action);
    });
  }
  function toggle(i) {
    if (!manual) options.requestManual();
    const fullWeek = remaining() === -1;
    if (fullWeek) {
      if (!reduced && clock - lastChanged < 0.59) return;
      used.fill(null);
      refills.fill(clock - fillStart(0));
      bodies = contents();
    } else if (used[i] != null) {
      if (!reduced && clock - used[i] < 0.72) return;
      used[i] = null;
      refills[i] = clock - fillStart(i);
      bodies[i] = [spawn(i, 0), spawn(i, 1)];
    } else {
      if (!reduced && refills[i] != null && clock - refills[i] < fillTime(i) + 0.25) return;
      used[i] = clock;
      refills[i] = null;
    }
    lastChanged = clock;
    lastTap = i;
    active = remaining();
    if (active < 0) active = 13;
    settleUntil = clock + (reduced ? 0.1 : 1.85);
    dirty = true;
    announce();
    paintFrame(clock);
  }
  for (let i = 0; i < COUNT; i++) {
    const b = node(scene, 'rx-hit', 'button');
    buttons.push(b);
    b.type = 'button';
    b.style.left = cx(i) - 94 + 'px';
    b.style.top = hinge(i) - 4 + 'px';
    b.setAttribute('aria-label', 'Empty ' + label(i));
    b.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      suppressClick = false;
      drag = {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        zoom: scene.getBoundingClientRect().width / 400,
      };
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('click', (e) => {
      if (!suppressClick || e.detail === 0) toggle(i);
      suppressClick = false;
    });
  }
  scene.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = (e.clientX - drag.x) / drag.zoom,
      dy = (e.clientY - drag.y) / drag.zoom;
    if (!suppressClick && Math.hypot(dx, dy) < 8) return;
    if (!manual) options.requestManual();
    suppressClick = true;
    scene.classList.add('rx-dragging');
    gx = clamp(dx * 32, -3000, 3000);
    gy = clamp(dy * 32, -3000, 3000);
    settleUntil = clock + 1.6;
  });
  function endDrag(e) {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    gx = gy = 0;
    if (suppressClick) settleUntil = clock + 1.6;
    scene.classList.remove('rx-dragging');
  }
  scene.addEventListener('pointerup', endDrag);
  scene.addEventListener('pointercancel', endDrag);
  scene.addEventListener('lostpointercapture', endDrag);

  return {
    render(t) {
      if (!manual) paintFrame(clamp(t, 0, 12));
    },
    startManual() {
      manual = true;
      clock = physicsWait = settleUntil = currentNight = 0;
      lastChanged = -2;
      lastTap = -1;
      active = 0;
      bodies = contents();
      gx = gy = 0;
      dirty = true;
      drag = null;
      suppressClick = false;
      used.fill(null);
      refills.fill(null);
      header.setAttribute('aria-live', 'polite');
      announce();
      paintFrame(0);
    },
    update(dt) {
      if (!manual) return;
      clock += dt;
      if (!dirty && clock > settleUntil && !gx && !gy) return;
      dirty = false;
      physicsWait += dt;
      while (physicsWait >= STEP) {
        physics(bodies, gx, gy, used);
        physicsWait -= STEP;
      }
      const target = active % 2;
      currentNight = reduced ? target : mix(currentNight, target, 1 - Math.exp(-dt * 6));
      paintFrame(clock);
    },
    stopManual() {
      manual = false;
      bodies = contents();
      gx = gy = 0;
      header.removeAttribute('aria-live');
      buttons.forEach((b, i) => b.setAttribute('aria-label', 'Empty ' + label(i)));
    },
    setReducedMotion(reduce) {
      reduced = reduce;
      dirty = true;
    },
  };
}

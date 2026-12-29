// One canvas and one frame clock per scene. No animation callbacks survive unmount.
export function createAssembly(root, labs, colors, interact) {
  return mountIsoObjects(root, interact, false);
}
export function createPath(root, labs, colors, interact) {
  return mountIsoObjects(root, interact, true);
}

const porcelain = '#fffdf9';
const peach = '#ffb084';
const walnut = '#46271f';
const coal = '#2d1917';
const turn = 2 * Math.PI;

// Each miniature has a local origin at the center of its foot. In this coordinate
// system a cube edge is 100 units long. Art on the lid or the vertical faces can
// be painted as ordinary flat shapes after the corresponding affine transform.
function makeMiniatures(g) {
  const axis = Math.sqrt(3) / 2;
  const lid = [axis, 0.5, -axis, 0.5];
  const left = [axis, 0.5, 0, 1];
  const right = [axis, -0.5, 0, 1];
  function on(axes, x, y, paint) {
    g.save();
    g.transform(...axes, x, y);
    paint();
    g.restore();
  }
  function rect(color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function oval(color, x, y, rx, ry = rx) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, turn);
    g.fillStyle = color;
    g.fill();
  }
  function shape(color, ...points) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function line(color, width, ...points) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  function block(fill, width, depth, height, floor, x = 0, y = 0) {
    const top = y - floor - height;
    const front = top + (width + depth) / 4;
    const seam = x + ((width - depth) * axis) / 2;
    on(left, seam, front, () => {
      rect(fill, -width, 0, width, height);
      rect('#48211a34', -width, 0, width, height);
    });
    on(right, seam, front, () => {
      rect(fill, 0, 0, depth, height);
      rect('#1c10215c', 0, 0, depth, height);
    });
    on(lid, x, top, () => {
      rect(fill, -width / 2, -depth / 2, width, depth);
      rect('#fff4e61a', -width / 2, -depth / 2, width, depth);
    });
  }
  function puck(fill, radius, floor, thickness) {
    const ry = radius / Math.sqrt(3),
      top = -floor - thickness;
    const wall = g.createLinearGradient(-radius, 0, radius, 0);
    wall.addColorStop(0, '#210e1726');
    wall.addColorStop(0.3, '#fff9e72b');
    wall.addColorStop(0.78, '#33182130');
    wall.addColorStop(1, '#24151681');
    g.beginPath();
    g.ellipse(0, -floor, radius, ry, 0, 0, Math.PI);
    g.lineTo(-radius, top);
    g.ellipse(0, top, radius, ry, 0, Math.PI, 0, true);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.fillStyle = wall;
    g.fill();
    oval(fill, 0, top, radius, ry);
    oval('#fffbea2b', 0, top, radius, ry);
  }
  function tick(color, x, y, scale) {
    line(
      color,
      scale * 0.31,
      [x - scale * 0.62, y],
      [x - scale * 0.19, y + scale * 0.44],
      [x + scale * 0.65, y - scale * 0.49],
    );
  }
  function layers(t, open, ink) {
    [coal, ink, peach, porcelain].forEach((color, i) => {
      const width = 122 - i * 6;
      const floor = i * (35 + 13 * open) + 5 * Math.sin(2 * t - i * 0.85);
      block(color, width, width, 16, floor);
      on(lid, 0, -floor - 16, () => {
        for (const pin of [-1, 1]) oval('#64382480', pin * (width / 2 - 11), width / 2 - 11, 3.2);
      });
    });
  }
  function messages(t, open, ink) {
    block(walnut, 121, 121, 14, 0);
    const wobble = Math.cos(t * 1.9) * 5;
    on(left, 11, -103 - 14 * open + wobble, () => {
      rect(ink, -52, -31, 106, 64);
      rect(porcelain, -56, -27, 106, 64);
      for (let i = 0; i < 3; i++) {
        const amount = Math.min(1, Math.max(0, ((t * 1.2) % 3.4) - i));
        rect(ink, -43, -14 + i * 15, 5 + [70, 55, 60][i] * amount, 6);
      }
    });
    on(left, -12, -38 - wobble, () => {
      rect(coal, -34, -23, 76, 42);
      rect(ink, -38, -20, 76, 42);
      for (let i = -1; i <= 1; i++) oval(porcelain, i * 17, Math.sin(6 * t - i) * 4, 5.6);
    });
  }
  function database(t, open, ink) {
    [walnut, ink, peach, porcelain].forEach((color, index) => {
      const z = index * (34 + 15 * open) + 6 * Math.sin(index - t * 1.8);
      puck(color, 73, z, 24);
      if (index < 3) oval(porcelain, 31, -z + 24, 3.3);
    });
  }
  function switches(t, open, ink) {
    block(coal, 118, 118, 20, 0);
    const layout = [
      [0, -29, ink],
      [-51, 0, peach],
      [51, 0, porcelain],
      [0, 29, ink],
    ];
    layout.forEach(([x, y, color], i) => {
      const height = 38 + 29 * open + 23 * (1 + Math.cos(t * 2.5 + i * 1.8));
      block(color, 47, 47, height, 20, x, y);
      oval(color === porcelain ? ink : porcelain, x, y - 20 - height, 10, 6);
    });
  }
  function crystal(t, open, ink) {
    puck(walnut, 68, 0, 19);
    puck(ink, 49, 19, 10);
    const center = -101 - 26 * open + 7 * Math.cos(t * 2.8);
    const haze = g.createRadialGradient(0, center, 8, 0, center, 141);
    haze.addColorStop(0, '#ff9d55bf');
    haze.addColorStop(1, '#ff9d5500');
    oval(haze, 0, center, 141);
    const orbit = (start) => {
      g.beginPath();
      g.ellipse(0, center, 97, 32, -0.27, start, start + Math.PI);
      g.lineWidth = 4;
      g.strokeStyle = porcelain;
      g.stroke();
      const phase = (1.85 * t) % turn;
      if (phase >= start && phase < start + Math.PI) {
        g.save();
        g.translate(0, center);
        g.rotate(-0.27);
        oval(porcelain, 97 * Math.cos(phase), 32 * Math.sin(phase), 8);
        g.restore();
      }
    };
    orbit(Math.PI);
    // Rotate a ring of vertices about the up axis. Only front-facing facets
    // meet the lower tip, while all upper facets are drawn back to front.
    const ring = Array.from({ length: 5 }, (_, i) => {
      const theta = (i * turn) / 5 + 0.83 * t;
      return [55 * Math.cos(theta), center + 23 * Math.sin(theta)];
    });
    const sides = ring.map((a, i) => [a, ring[(i + 1) % ring.length]]);
    sides.sort(([a, b], [c, d]) => a[1] + b[1] - c[1] - d[1]);
    for (const [a, b] of sides) {
      const lit = a[0] + b[0] < -22;
      shape(lit ? ink : '#86391d', [0, center + 67], a, b);
      shape(lit ? peach : ink, [0, center - 72], a, b);
      shape(a[0] + b[0] > 39 ? '#5d171442' : '#fff5da15', [0, center - 72], a, b);
    }
    orbit(0);
  }
  function laptop(t, open, ink) {
    block(walnut, 130, 88, 11, 0, -12, 9);
    on(lid, -12, -2, () => {
      for (let row = 0; row < 3; row++)
        for (let col = 0; col < 8; col++) {
          const active = (Math.floor(t * 11) + 2 * row) % 8 === col;
          rect(active ? porcelain : peach, -55 + 14 * col, -29 + 14 * row, 10, 10);
        }
      rect('#dc9d7a', -20, 16, 40, 10);
    });
    on(left, 24, -32, () => {
      g.transform(1, 0, -0.03 - open * 0.11, 1, 0, 0);
      rect(ink, -61, -103, 128, 102);
      rect(coal, -65, -98, 128, 98);
      const typing = (t * 2.8) % 6;
      for (let i = 0; i < 5 && i <= typing; i++) {
        rect(
          i % 2 ? peach : porcelain,
          -52 + (i % 3) * 10,
          -85 + 16 * i,
          [45, 71, 34, 58, 42][i] * Math.min(1, typing - i + 0.12),
          5,
        );
      }
    });
  }
  function bars(t, open, ink) {
    block(walnut, 122, 118, 10, 0);
    const heights = [40, 66, 92, 122];
    heights.forEach((target, i) => {
      const x = (i - 1.5) * 27;
      const height = target * (0.95 + 0.08 * Math.sin(3 * t - i) + open * 0.13);
      block([peach, '#f48d67', ink, porcelain][i], 21, 60, height, 10, x * axis, x / 2);
      if (i === 3) {
        const y = x / 2 - height - 51;
        oval('#15955b', x * axis, y, 24);
        tick(porcelain, x * axis, y, 18);
      }
    });
  }
  function coil(t, open, ink) {
    const height = 130 + open * 17;
    puck(walnut, 74, 0, 19);
    function loops(back) {
      for (let i = 0; i < 4; i++) {
        const progress = (i * 0.25 + t * 0.38) % 1;
        const y = -18 - (height - 18) * progress;
        g.save();
        g.globalAlpha *= Math.sin(progress * Math.PI) ** 0.55;
        g.beginPath();
        g.ellipse(0, y, 64, 33, 0, back ? Math.PI : 0, back ? turn : Math.PI);
        g.strokeStyle = i % 2 ? porcelain : peach;
        g.lineWidth = 8;
        g.stroke();
        g.restore();
      }
    }
    loops(true);
    puck(ink, 34, 19, height - 19);
    puck(porcelain, 42, height, 9);
    loops(false);
  }
  function servers(t, open, ink) {
    const pitch = 41 + 18 * open;
    for (let row = 0; row < 3; row++) {
      const z = row * pitch;
      block(row === 1 ? ink : coal, 113, 113, 35, z);
      on(left, 0, 56 - z - 21, () => {
        for (let i = 0; i < 5; i++) {
          const bright = Math.sin(4.1 * t + row * 3 + i * 1.5) > 0.05;
          rect(bright ? porcelain : '#80594e', -102 + i * 19, -2, 11, 9);
        }
      });
      on(right, 0, 56 - z - 21, () => rect('#97695e', 11, 0, 92, 6));
    }
    on(lid, 0, -(pitch * 2 + 35), () => {
      oval('#2b1512', 0, 0, 49);
      g.rotate(t * 3.2);
      for (let i = 0; i < 6; i++) {
        g.rotate(turn / 6);
        shape(peach, [2, 2], [32, -29], [47, -6], [28, 1]);
      }
      oval(porcelain, 0, 0, 10);
    });
  }
  function shield(t, open, ink) {
    block(walnut, 114, 114, 16, 0);
    on(left, 0, -95 + 5 * Math.sin(2.2 * t) - 14 * open, () => {
      function badge(color) {
        shape(color, [-58, -36], [0, -65], [58, -36], [53, 19], [29, 48], [0, 69], [-29, 48], [-53, 19]);
      }
      g.translate(9, -11);
      badge(coal);
      g.translate(-9, 11);
      badge(ink);
      g.scale(0.71, 0.71);
      badge(porcelain);
      tick(ink, 0, 0, 41);
    });
  }
  const path = [layers, messages, database, switches, crystal, laptop, bars, coil, servers, shield];
  const system = [crystal, switches, servers, coil, database, bars, laptop];
  const inks = [
    '#df744a',
    '#cc5129',
    '#fb925e',
    '#e76d36',
    '#ff9452',
    '#ec6840',
    '#db582e',
    '#f79871',
    '#ca5324',
    '#ff7846',
  ];

  function paint(node, roadmap, time, elapsed, hot, bounce, float) {
    const ink = roadmap ? inks[node.i] : '#d56236';
    const floor = 5.5 + 24 * hot + 15 * bounce;
    node.center = floor / 100 + 0.6 + hot * 0.18;
    if (hot > 0.01) block(ink, 178, 178, 6, 3);
    const tileColor = 'rgb(255 ' + Math.round(255 - 118 * hot) + ' ' + Math.round(255 - 168 * hot) + ')';
    block(tileColor, 171, 171, 14, floor);
    if (elapsed < 0) return;
    g.globalAlpha = Math.min(1, elapsed * 6);
    g.translate(0, -floor - 14 - bounce * 95 - float * 100 - 13.5 * hot);
    (roadmap ? path : system)[node.i](time, hot, ink);
  }
  return paint;
}

function mountIsoObjects(root, interact, roadmap) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  canvas.setAttribute(
    'aria-label',
    (roadmap ? 'Isometric path' : 'Isometric system') + '. Hover to lift, click or tap to expand a module.',
  );
  if (roadmap)
    root.style.background = 'radial-gradient(ellipse at 45% 52%, #673422 0%, #472216 55%, #311912 100%)';
  root.append(canvas);
  const ctx = canvas.getContext('2d');
  const paint = makeMiniatures(ctx);
  const glows = new Map();
  function sprite(key) {
    if (glows.has(key)) return glows.get(key);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 96;
    const brush = tile.getContext('2d');
    const glow = brush.createRadialGradient(48, 48, 3, 48, 48, 48);
    const fill = key === 'shade' ? '#39140e' : key;
    glow.addColorStop(0, fill + (key === 'shade' ? '64' : 'ff'));
    glow.addColorStop(1, fill + '00');
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 96, 96);
    glows.set(key, tile);
    return tile;
  }
  // Screen-plane distances are in units of one cube. A portrait viewport uses
  // a tall hexagon or a winding series of pairs rather than shrinking the scene.
  const nodes = Array.from({ length: roadmap ? 10 : 7 }, (_, i) => ({
    i,
    x: 0,
    y: 0,
    lift: 0,
    v: 0,
  }));
  let hover = -1,
    selected = -1,
    clock = 0,
    lastHit = -10,
    origin = 0;
  let w, h, portrait, unit, x0, y0;
  function layout() {
    w = root.clientWidth;
    h = root.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = ctx.lineJoin = 'round';
    portrait = w / h < (roadmap ? 1.02 : 0.87);
    unit = roadmap
      ? portrait
        ? Math.min(w / 8.3, (h * 0.7) / 20.3)
        : Math.min(w / 22.8, (h * 0.7) / 6.7)
      : portrait
        ? Math.min(w / 10.5, (h * 0.7) / 15.6)
        : Math.min(w / 17.8, (h * 0.7) / 9.8);
    x0 = w / 2;
    y0 = h * 0.445 + unit * (roadmap ? 0.85 : 0.45);
    const positions = portrait
      ? [
          [0, 0],
          [-2.5, -2.3],
          [0, -4.45],
          [2.5, -2.3],
          [2.5, 2.3],
          [0, 4.45],
          [-2.5, 2.3],
        ]
      : [
          [0, 0],
          [-2.75, -2.02],
          [2.75, -2.02],
          [5.45, 0],
          [2.75, 2.02],
          [-2.75, 2.02],
          [-5.45, 0],
        ];
    for (const n of nodes) {
      const i = n.i,
        row = Math.floor(i / 2),
        side = i % 2 ? 1 : -1;
      [n.x, n.y] = !roadmap
        ? positions[i]
        : portrait
          ? [side * (row % 2 ? -1 : 1) * 1.87, (row - 2) * 3.9 + side * 0.235]
          : [(i - 4.5) * 2.07, side * 0.84];
    }
  }
  function board() {
    const corners = portrait
      ? [
          [0, -6.5],
          [4.44, -3.94],
          [4.44, 3.94],
          [0, 6.5],
          [-4.44, 3.94],
          [-4.44, -3.94],
        ]
      : [
          [-7.9, 0],
          [-1.68, -3.59],
          [1.68, -3.59],
          [7.9, 0],
          [1.68, 3.59],
          [-1.68, 3.59],
        ];
    ctx.save();
    function outline(z) {
      ctx.beginPath();
      for (const [x, y] of corners) ctx.lineTo(x * unit, (y + z) * unit);
      ctx.closePath();
    }
    outline(0.22);
    ctx.save();
    ctx.shadowColor = '#48231940';
    ctx.shadowBlur = unit * 0.58;
    ctx.shadowOffsetY = unit * 0.42;
    ctx.fillStyle = '#c97851';
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const [a, b] = corners[i],
        [c, d] = corners[(i + 1) % 6];
      if (c >= a) continue;
      ctx.beginPath();
      ctx.moveTo(a * unit, b * unit);
      ctx.lineTo(c * unit, d * unit);
      ctx.lineTo(c * unit, (d + 0.22) * unit);
      ctx.lineTo(a * unit, (b + 0.22) * unit);
      ctx.closePath();
      ctx.fillStyle = d > b ? '#b45d38' : '#e99363';
      ctx.fill();
    }
    outline(0);
    const cream = ctx.createLinearGradient(-unit * 5, -unit * 4, unit * 6, unit * 4);
    cream.addColorStop(0, '#fff4e7');
    cream.addColorStop(0.5, '#fffcf7');
    cream.addColorStop(1, '#fae5d5');
    ctx.fillStyle = cream;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.025 * unit;
    ctx.stroke();
    ctx.restore();
  }

  function connect(a, b, t, index) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const bend = !roadmap && Math.abs(dy) < 0.01;
    const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2 + (bend ? -Math.sign(dx) * 0.42 : 0)];
    ctx.beginPath();
    ctx.moveTo(a.x * unit, a.y * unit);
    ctx.lineTo(mid[0] * unit, mid[1] * unit);
    ctx.lineTo(b.x * unit, b.y * unit);
    for (const [width, color] of [
      [0.25, roadmap ? '#ffe4d341' : '#f0c3a4'],
      [0.14, roadmap ? '#ffb081' : '#6a2f1c'],
      [0.07, '#e66d31'],
    ]) {
      ctx.lineWidth = unit * width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    const pos = ((t * 0.56 + index * 0.211) % 1) * 2;
    const x = unit * (pos < 1 ? a.x + (mid[0] - a.x) * pos : mid[0] + (b.x - mid[0]) * (pos - 1));
    const y = unit * (pos < 1 ? a.y + (mid[1] - a.y) * pos : mid[1] + (b.y - mid[1]) * (pos - 1));
    const r = unit * 0.39;
    ctx.drawImage(sprite('#ffac5e'), x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, 0.069 * unit, 0, 7);
    ctx.fill();
  }
  function frame(dt, time, auto, reduce) {
    if (w !== root.clientWidth || h !== root.clientHeight) layout();
    if (!w || !h) return;
    const t = reduce ? 2.45 : time;
    clock = t;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(x0, y0);
    if (!roadmap) board();
    for (let i = 1; i < nodes.length; i++) connect(nodes[roadmap ? i - 1 : 0], nodes[i], t, i);
    const focus = hover >= 0 ? hover : selected;
    for (const n of [...nodes].sort((a, b) => a.y - b.y)) {
      const i = n.i;
      const elapsed = t - i * (roadmap ? 0.081 : 0.104);
      const demo =
        auto && !reduce
          ? Math.max(0, 1 - Math.abs((t % 4.25) - 1.05 - i * (roadmap ? 0.26 : 0.4)) / 0.4)
          : 0;
      const wave = reduce
        ? 0
        : Math.max(0, 1 - Math.abs(t - lastHit - 0.13 * Math.abs(i - origin) - 0.14) / 0.23);
      const target = focus === i ? 1 : Math.max(wave * 0.82, demo);
      if (reduce) {
        n.lift = target;
        n.v = 0;
      } else {
        for (let remain = Math.min(dt, 0.06); remain > 0; remain -= 0.008) {
          const step = Math.min(0.008, remain);
          n.v += ((target - n.lift) * 220 - n.v * 21) * step;
          n.lift += n.v * step;
        }
      }
      const x = n.x * unit,
        y = n.y * unit,
        size = n.i === 0 && !roadmap ? 1.19 : 1;
      const hot = Math.max(0, Math.min(n.lift, 1)),
        u = unit * size;
      ctx.drawImage(sprite('shade'), x - 2.05 * u, y - 1.05 * u, 4.1 * u, 2.4 * u);
      const bounce = reduce
        ? 0
        : Math.abs(Math.cos(Math.max(0, elapsed) * 11)) * Math.exp(-Math.max(0, elapsed) * 5);
      n.scale = size;
      const float = reduce ? 0 : 0.035 * (1 + Math.sin(2 * t + i));
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(u / 100, u / 100);
      paint(n, roadmap, t + i * 0.6, elapsed, hot, bounce, float);
      ctx.restore();
    }
    ctx.restore();
  }
  function pick(event) {
    const box = canvas.getBoundingClientRect();
    const px = (event.clientX - box.left - x0) / unit,
      py = (event.clientY - box.top - y0) / unit;
    let id = -1,
      best = 1.42;
    for (const n of nodes) {
      const distance = Math.hypot((px - n.x) / n.scale, ((py - n.y) / n.scale + n.center) * 0.83);
      if (distance < best) {
        id = n.i;
        best = distance;
      }
    }
    return id;
  }
  function select(id) {
    interact();
    selected = id;
    lastHit = clock;
    origin = Math.max(0, id);
  }
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    hover = pick(e);
    canvas.style.cursor = hover < 0 ? '' : 'pointer';
  });
  canvas.addEventListener('pointerleave', () => {
    hover = -1;
  });
  canvas.addEventListener('click', (e) => {
    const id = pick(e);
    hover = -1;
    select(id === selected ? -1 : id);
  });
  function key(name) {
    hover = -1;
    if (name === 'Escape') selected = -1;
    if (name === 'Enter') select(selected < 0 ? 0 : -1);
    if (name === 'ArrowRight') select((selected + 1) % nodes.length);
    if (name === 'ArrowLeft') select(((selected < 0 ? 0 : selected) + nodes.length - 1) % nodes.length);
  }
  function reset() {
    hover = selected = -1;
    lastHit = -10;
    clock = 0;
    for (const n of nodes) n.lift = n.v = 0;
    canvas.style.cursor = '';
    layout();
  }
  return { reset, frame, key };
}

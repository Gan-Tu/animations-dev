// A soft, opaque underlay. Its colour field is deliberately much smaller than the
// display canvas. The marks sit above that field, at three different focal depths.
const clamp = (x) => Math.min(1, Math.max(0, x));
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

const washes = {
  // Paper, reflected light, shaded fold.
  anthropic: ['fff7ed', 'ffce91', 'ff9578'],
  microsoft: ['f6faff', 'afedff', '91b8fa'],
  nvidia: ['f9ffec', 'f3ec94', '9ade78'],
  meta: ['f3f6ff', 'b9aaff', '73bdff'],
  openai: ['faf9fc', 'e9d4ed', 'abb5cb'],
  'google-deepmind': ['f0fbff', '89ebe1', '89acff'],
  'hugging-face': ['fffbed', 'ffe97b', 'ffaa67'],
  deepseek: ['f7f5ff', '9eceff', 'aa96ff'],
  mistral: ['fff7ea', 'ffcd74', 'ff9063'],
};

// The bundled lab marks use simple, flat SVG paths. Rasterize each one directly
// from its path data and bake the blur once, never in the animation loop.
function makeSprites(lab, accent) {
  const source = document.createElement('canvas');
  source.width = source.height = 160;
  const ink = source.getContext('2d');
  const svg = new DOMParser().parseFromString(lab.svg, 'image/svg+xml').documentElement;
  const view = svg.getAttribute('viewBox') || '0 0 24 24';
  const [left, top, w, h] = view.trim().split(/[ ,]+/).map(Number);
  const scale = 100 / Math.max(w, h);
  ink.translate(80, 80);
  ink.scale(scale, scale);
  ink.translate(-left - w / 2, -top - h / 2);
  for (const path of svg.querySelectorAll('path[d]')) {
    const color = path.getAttribute('fill') || svg.getAttribute('fill');
    if (color === 'none') continue;
    ink.fillStyle = color && color !== 'currentColor' ? color : '#' + accent;
    ink.fill(
      new Path2D(path.getAttribute('d')),
      path.getAttribute('fill-rule') || svg.getAttribute('fill-rule') || 'nonzero',
    );
  }
  return [2, 5, 9].map((blur) => {
    const sprite = document.createElement('canvas');
    const g = sprite.getContext('2d');
    if ('filter' in g) {
      sprite.width = sprite.height = 160;
      g.filter = `blur(${blur}px)`;
    } else {
      // Bilinear upscaling of tiny thumbnails also gives a soft silhouette.
      sprite.width = sprite.height = Math.ceil(120 / blur);
    }
    g.drawImage(source, 0, 0, sprite.width, sprite.height);
    return sprite;
  });
}

// Positions on the opening frame, from farthest to nearest. Each row wraps
// beyond the edge so the same arrangement can drift indefinitely.
const marks = [
  [0.94, 0.43, 0],
  [0.07, 0.49, 0],
  [0.71, 0.14, 0],
  [0.46, 0.76, 0],
  [0.27, 0.31, 0],
  [0.54, 0.05, 1],
  [0.21, 0.65, 1],
  [0.82, 0.81, 1],
  [0.4, 0.43, 1],
  [0.89, 0.17, 1],
  [0.15, 0.07, 2],
  [0.65, 0.79, 2],
  [0.98, 0.71, 2],
  [0.58, 0.34, 2],
  [0.32, 0.92, 2],
];
const depths = [
  { size: 0.14, speed: 0.012, opacity: 0.24 },
  { size: 0.24, speed: 0.022, opacity: 0.19 },
  { size: 0.39, speed: 0.035, opacity: 0.14 },
];

function quietArea(x, y, detail) {
  const caption = (1 - smooth((x - 0.13) * 2.7)) * smooth((y - 0.56) * 2.9);
  return Math.max(caption, detail * smooth((x - 0.31) * 2.6));
}

export function createBackground(canvas, labs, palette) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const field = document.createElement('canvas');
  const brush = field.getContext('2d', { alpha: false });
  const themes = labs.map((lab) => (washes[lab.id] || washes.anthropic).flatMap(rgb));
  const color = new Float32Array(9);
  const sprites = new Map();
  const weights = new Float32Array(labs.length);
  let width = 0,
    height = 0,
    pixels;
  let pointerX = 0.5,
    pointerY = 0.5,
    focus = 0;
  let initialized = false,
    lastPaint = -Infinity,
    lastStill = '';

  function resize(w, h) {
    width = w;
    height = h;
    // No high-DPI amplification for already defocused content.
    const resolution = Math.min(1, Math.sqrt(1800000 / (w * h)));
    canvas.width = Math.round(w * resolution);
    canvas.height = Math.round(h * resolution);
    const density = Math.min(0.25, Math.sqrt(10500 / (w * h)));
    field.width = Math.max(2, Math.round(w * density));
    field.height = Math.max(2, Math.round(h * density));
    pixels = brush.createImageData(field.width, field.height);
  }

  function paintField(t) {
    const { data, width: w, height: h } = pixels;
    const aspect = Math.min(2.4, width / height);
    const span = Math.sqrt(aspect);
    const [r, g, b, lr, lg, lb, sr, sg, sb] = color;
    let pos = 0;
    for (let j = 0; j < h; j++) {
      const y = (j + 0.5) / h,
        dy = y - pointerY;
      const wave = Math.sin(y * 5.4 - t * 0.38) * 0.16 + Math.sin(y * 9.7 + t * 0.51) * 0.045;
      const v = (y - 0.5) / span;
      for (let i = 0; i < w; i++) {
        const x = (i + 0.5) / w;
        const dx = (x - pointerX) * aspect;
        const light = 1 / (1 + 17 * (dx * dx + dy * dy));
        // Two bent waves cross at a shallow angle. A narrower reflection along
        // their folds produces a soft changing highlight without per-pixel noise.
        const u = (x - 0.5) * span + wave - 0.28 * v - 0.13 * light * dx;
        const fold = u * 5.3 + Math.sin(u * 2.8 + v * 4.6 + t * 0.32) * 0.66 - t * 0.28;
        const roll = 0.5 + 0.5 * Math.sin(v * 5.2 - u * 2.1 - t * 0.54);
        const band = 0.5 - 0.5 * Math.cos(fold);
        const gleam = 1 / (1 + 105 * (band - 0.22) * (band - 0.22));
        const amount = (1 - 0.87 * quietArea(x, y, focus)) * (1 - 0.36 * light);
        const shade = amount * (0.16 + 0.73 * band) * (0.48 + 0.58 * roll);
        const bounce = amount * (0.15 + 0.64 * band) * (1 - roll);
        const shine = 10 * gleam + 6 * light;
        data[pos++] = r + (sr - r) * shade + (lr - r) * bounce + shine;
        data[pos++] = g + (sg - g) * shade + (lg - g) * bounce + shine;
        data[pos++] = b + (sb - b) * shade + (lb - b) * bounce + shine;
        data[pos++] = 255;
      }
    }
    brush.putImageData(pixels, 0, 0);
  }

  function drawMarks(t) {
    const w = canvas.width,
      h = canvas.height,
      mobile = w < h;
    const unit = Math.min(h, w * 0.88);
    for (let i = 0; i < marks.length; i++) {
      if (mobile && i % 3 === 2) continue;
      const [x0, y0, layer] = marks[i];
      const { size, speed, opacity } = depths[layer];
      const side = unit * size * (1.34 + 0.21 * Math.sin(i * 39));
      const shift = speed * unit;
      const period = w + side;
      const travel = x0 * w + side / 2 + shift * t * (0.9 + 0.27 * Math.cos(i * 13));
      const x =
        travel - period * Math.floor(travel / period) - side / 2 + (0.5 - pointerX) * shift * 3;
      const y =
        y0 * h + unit * 0.037 * Math.sin(0.39 * t + i * 1.95) + (0.5 - pointerY) * shift * 2;
      const visibility = opacity * (1 - 0.94 * quietArea(x / w, y / h, focus));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.32 * Math.sin(0.41 * t + i * 3.46));
      for (let k = 0; k < weights.length; k++) {
        if (weights[k] < 0.018) continue;
        if (!sprites.has(k)) sprites.set(k, makeSprites(labs[k], palette[labs[k].id][3]));
        ctx.globalAlpha = weights[k] * visibility;
        ctx.drawImage(sprites.get(k)[layer], -side / 2, -side / 2, side, side);
      }
      ctx.restore();
    }
  }

  function frame(dt, time, index, u = 0.5, v = 0.5, detail = false, still = false) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const resized = w !== width || h !== height;
    if (resized) resize(w, h);
    const key = still ? index + '-' + detail : '';
    if (!resized && still && lastStill === key) return;
    const snap = !initialized || still || !!lastStill || time < lastPaint;
    const blend = snap ? 1 : 1 - Math.exp(-dt * 4.6);
    const track = snap ? 1 : 1 - Math.exp(-dt * 6);
    const target = themes[index];
    for (let i = 0; i < color.length; i++) color[i] += (target[i] - color[i]) * blend;
    for (let i = 0; i < weights.length; i++) weights[i] += (+(i === index) - weights[i]) * blend;
    pointerX += ((still ? 0.5 : clamp(u)) - pointerX) * track;
    pointerY += ((still ? 0.5 : clamp(v)) - pointerY) * track;
    focus += (+detail - focus) * track;
    // The soft field only needs 30 Hz. Camera movement and marks keep the host cadence.
    const t = still ? 0 : time;
    if (snap || resized || t - lastPaint >= 1 / 30 - 0.001) {
      paintField(t);
      lastPaint = t;
    }
    ctx.drawImage(field, 0, 0, canvas.width, canvas.height);
    drawMarks(t);
    initialized = true;
    lastStill = key;
  }
  return { frame };
}

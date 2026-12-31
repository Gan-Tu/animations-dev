// A date is a soft rectangle. Draw one contour through their combined
// values, so bridges can form and break without swapping paths or masks.
// Distances are in calendar coordinates, independent of the screen DPI.
export const cellWidth = 180;
export const cellHeight = 144;
export const width = 7 * cellWidth;
export const height = 5 * cellHeight;
const step = 3;
const cols = cellWidth / step,
  rows = cellHeight / step;
const stride = width / step + 1,
  lines = height / step + 1;
const threshold = 0.565;

function falloff(distance, radius) {
  if (distance >= radius) return 0;
  if (distance <= -radius) return 1;
  const t = distance / radius;
  return 0.5 - 0.25 * t * (3 - t * t);
}

// Pull facing edges towards the middle of their gap. The attraction
// peaks while a date is part-grown, then vanishes as the edges settle.
function reach(size, other) {
  const progress = Math.min(size, other);
  const attraction = 0.32 + 0.21 * Math.max(0, Math.min(1, (progress - 0.46) / 0.36));
  return (
    attraction * (2 - size - other) * Math.min(1, 2.15 * progress) * (1 + 0.6 * (size - other))
  );
}

function axis(n) {
  return {
    body: new Float32Array(n * 2 + 1),
    pull: new Float32Array(n * 2 + 1),
    center: new Float32Array(n * 2 + 1),
  };
}

function profile({ body, pull, center }, n, size, offset, before, after) {
  const half = (n * step) / 2;
  const radius = Math.min(46, 68 * size);
  const left = half * reach(size, before),
    right = half * reach(size, after);
  for (let i = 0; i <= 2 * n; i++) {
    const x = (i - n) * step - offset;
    const d = Math.abs(x) - half * size;
    const value = falloff(d, radius);
    body[i] = value;
    pull[i] = falloff(d - (x < 0 ? left : right), radius) - value;
    const t = Math.min(1, (x / half) ** 2);
    center[i] = value * (1 - t * (1 - size + size * t * t * t));
  }
}

function sample(tile, i, j) {
  if (!tile) return 0;
  const { x, y } = tile;
  return x.body[i] * y.body[j] + x.pull[i] * y.center[j] + y.pull[j] * x.center[i];
}

function contourField() {
  const field = new Float32Array(stride * lines);
  const tiles = Array.from({ length: 31 }, () => ({ x: axis(cols), y: axis(rows) }));
  return (days) => {
    const size = (i) => days[i]?.size || 0;
    for (let i = 0; i < days.length; i++) {
      if (!size(i)) continue;
      const { x, y } = tiles[i];
      tiles[i].join = Math.max(0, Math.min(1, (size(i) - 0.4) * 2.5));
      profile(x, cols, size(i), days[i].dx, i % 7 ? size(i - 1) : 0, i % 7 === 6 ? 0 : size(i + 1));
      profile(y, rows, size(i), days[i].dy, size(i - 7), size(i + 7));
    }
    const tile = (x, y) => (x < 0 || x >= 7 || !size(y * 7 + x) ? null : tiles[y * 7 + x]);
    field.fill(0);
    // Evaluate a quadrant from each of the four dates around a grid
    // intersection. Without a shared edge two diagonal tips stay apart.
    for (let y = -1; y < 5; y++)
      for (let x = -1; x < 7; x++) {
        const a = tile(x, y),
          b = tile(x + 1, y),
          c = tile(x + 1, y + 1),
          d = tile(x, y + 1);
        if (!a && !b && !c && !d) continue;
        const ac = a && c ? 1 - Math.max(b?.join || 0, d?.join || 0) : 0;
        const bd = b && d ? 1 - Math.max(a?.join || 0, c?.join || 0) : 0;
        const x0 = cols * (x + 0.5),
          y0 = rows * (y + 0.5);
        // Keep a one-sample empty border so every traced path closes.
        for (let j = Math.max(0, 1 - y0); j < rows && j + y0 < lines - 1; j++) {
          let k = (y0 + j) * stride + x0;
          for (let i = Math.max(0, 1 - x0); i < cols && i + x0 < stride - 1; i++) {
            const tl = sample(a, i + cols, j + rows),
              tr = sample(b, i, j + rows);
            const br = sample(c, i, j),
              bl = sample(d, i + cols, j);
            field[k + i] = tl + tr + br + bl - ac * Math.min(tl, br) - bd * Math.min(tr, bl);
          }
        }
      }
    return field;
  };
}

// Marching squares. Each pair links two crossings of one square, in
// clockwise order (top, right, bottom, left). Shared edges have one ID.
const edges = [
  [],
  [0, 3],
  [1, 0],
  [1, 3],
  [2, 1],
  [0, 3, 2, 1],
  [2, 0],
  [2, 3],
  [3, 2],
  [0, 2],
  [1, 0, 3, 2],
  [1, 2],
  [3, 1],
  [0, 1],
  [3, 0],
  [],
];

export function createContours() {
  const evaluate = contourField();
  const next = new Int32Array(stride * lines * 2);
  const sides = new Int32Array(4);
  const starts = [];
  return (days, path) => {
    const field = evaluate(days);
    starts.length = 0;
    for (let y = 0; y < lines - 1; y++)
      for (let x = 0; x < stride - 1; x++) {
        const k = y * stride + x;
        const code =
          Number(field[k] > threshold) |
          ((field[k + 1] > threshold) << 1) |
          ((field[k + stride + 1] > threshold) << 2) |
          ((field[k + stride] > threshold) << 3);
        if (!code || code === 15) continue;
        sides[0] = k * 2;
        sides[1] = k * 2 + 3;
        sides[2] = (k + stride) * 2;
        sides[3] = k * 2 + 1;
        const links = edges[code];
        for (let i = 0; i < links.length; i += 2) {
          const start = sides[links[i]];
          next[start] = sides[links[i + 1]];
          starts.push(start);
        }
      }
    for (const start of starts) {
      if (next[start] === -1) continue;
      let edge = start;
      do {
        const k = edge >> 1,
          vertical = edge & 1;
        const v = field[k],
          u = (threshold - v) / (field[k + (vertical ? stride : 1)] - v);
        const x = ((k % stride) + (vertical ? 0 : u)) * step;
        const y = (Math.floor(k / stride) + (vertical ? u : 0)) * step;
        if (edge === start) path.moveTo(x, y);
        else path.lineTo(x, y);
        const following = next[edge];
        next[edge] = -1;
        edge = following;
      } while (edge !== start);
      path.closePath();
    }
  };
}

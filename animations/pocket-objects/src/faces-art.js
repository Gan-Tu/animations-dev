import { clamp, mix, ramp } from './timeline.js';
import { deletePose, sleepPose } from './faces-motion.js';

const ink = '#17171a',
  red = '#ff3c30',
  blue = '#316aff',
  gray = '#dedfdb';
const tau = Math.PI * 2;

function color(a, b, t) {
  return 'rgb(' + a.map((value, i) => Math.round(mix(value, b[i], t))).join(',') + ')';
}

function oval(c, x, y, w, h, fill, angle = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, tau);
  c.fill();
}

function pill(c, x, y, w, h, r, fill) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}

// The canvas extends beyond the square so the drops and eyes can fly out.
export function painter(canvas) {
  const c = canvas.getContext('2d');
  return (tile, press = 0) => {
    const side = Math.min(1800, Math.round(canvas.clientWidth * Math.max(1.5, devicePixelRatio)));
    if (canvas.width !== side) canvas.width = canvas.height = side;
    const scale = side / 600;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.clearRect(0, 0, 600, 600);
    c.translate(300, 300);
    c.scale(1 - 0.017 * press, 1 - 0.017 * press);
    c.translate(-200, -200);
    pill(c, 0, 0, 400, 400, 86, tile);
    return c;
  };
}

function track(c, w, h, background, press = 0) {
  c.save();
  c.translate(200, 200);
  c.scale(1 - 0.032 * press, 1 - 0.032 * press);
  c.translate(-200, -200);
  pill(c, 200 - w / 2, 200 - h / 2, w, h, h / 2, background);
  c.clip();
}

function wave(c, x, bend, stroke, fill, rim, shadow) {
  for (const [offset, paint] of [
    [stroke * 1.55, shadow],
    [stroke, rim],
    [0, fill],
  ]) {
    const edge = x + offset;
    c.fillStyle = paint;
    c.beginPath();
    c.moveTo(25, 120);
    c.lineTo(edge - bend, 120);
    c.quadraticCurveTo(edge + bend, 200, edge - bend, 280);
    c.lineTo(25, 280);
    c.fill();
  }
}

// Eye states interpolate between a capsule, a heavy lid and a closed arc.
function eye(c, x, y, amount, width, tilt = 0, force = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const half = clamp(amount),
    shut = clamp(amount - 1);
  const w = width * (1 - shut * 0.86);
  const h = width * mix(1.96, 1, half) * (1 - shut * 0.95) + force;
  if (shut < 1) {
    const r = Math.min(w * 0.5, h * 0.5);
    const top = r * (1 - 0.9 * half);
    pill(c, -w / 2, width - h, w, h, [top, top, r, r], ink);
  }
  if (shut > 0) {
    c.strokeStyle = ink;
    c.lineWidth = width * 0.36 * shut;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-width * 0.69, width * 0.27);
    c.quadraticCurveTo(0, width * (0.25 + 0.95 * shut), width * 0.69, width * 0.27);
    c.stroke();
  }
  c.restore();
}

export function drawSleep(begin, pose) {
  const { light, x, angle, squash, cover, breathe, eyes } = sleepPose(pose.on, pose.age, pose.peek);
  const c = begin(color([18, 18, 21], [255, 255, 255], light));
  track(c, 248, 137, color([45, 46, 52], [222, 223, 219], light));
  c.save();
  c.translate(x, 200);
  c.scale(1 + squash, 1 - squash * 0.65);
  oval(c, 0, 3, 59, 59, '#0002');
  oval(c, 0, 0, 59, 59, color([232, 237, 252], [255, 255, 255], light));
  c.rotate(angle + 0.055 * breathe);
  c.translate(0, -16 * cover);
  eye(c, -20, 0, eyes[0], 17.4);
  eye(c, 20, 0, eyes[1], 17.4);
  c.restore();
  wave(c, mix(44, 206, cover) + 4 * breathe, 21 + 6 * breathe, 17, blue, '#aac5ff', '#1125562e');
  c.restore();
}

function deleteLabel(c, x) {
  const word = 'Delete';
  c.font = '560 39px Inter, sans-serif';
  c.textAlign = 'center';
  c.fillStyle = ink;
  let left = 191;
  for (const char of word) {
    const w = c.measureText(char).width - 1.5;
    const center = left + w / 2;
    const k = ramp(center - x, 50, 91);
    if (k > 0) {
      c.save();
      c.translate(center, 214 - (1 - k) * 8);
      c.rotate((1 - k) * 0.68);
      c.scale(k, k);
      c.fillText(char, 0, 0);
      c.restore();
    }
    left += w;
  }
}

function undoLabel(c, s) {
  c.fillStyle = '#fff';
  c.font = '560 39px Inter, sans-serif';
  c.textAlign = 'center';
  const word = 'Undo';
  let x = 200 - (c.measureText(word).width - 6) / 2;
  for (let i = 0; i < word.length; i++) {
    const t = s.age - i * 0.018;
    const scale = s.undo
      ? 1 - ramp(s.age, 0, 0.09)
      : ramp(t, 0.015, 0.14) + 0.09 * Math.sin(ramp(t, 0.06, 0.22) * Math.PI);
    const w = c.measureText(word[i]).width - 1.5;
    c.save();
    c.translate(x + w / 2, 200);
    c.scale(scale, scale);
    c.fillText(word[i], 0, 14);
    c.restore();
    x += w;
  }
}

function drop(c, x, y, angle, k) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(k, k);
  c.fillStyle = '#4aa8ff';
  c.beginPath();
  c.moveTo(0, -16);
  c.bezierCurveTo(0, -16, -9, -4, -9, 1);
  c.bezierCurveTo(-9, 13, 9, 13, 9, 1);
  c.bezierCurveTo(9, -4, 0, -16, 0, -16);
  c.fill();
  c.restore();
}

function sweat(c, s) {
  if (s.released) {
    const u = ramp(s.age, 0.1, 0.88);
    drop(
      c,
      s.x + mix(44, 31, u),
      145 + 14 * u,
      -1.6 + 1.4 * u,
      ramp(s.age, 0, 0.2) * (1 - ramp(s.age, 0.69, 1.1)),
    );
  }
  if (!s.holding || s.progress < 0.1) return;
  for (let i = 0; i < 10; i++) {
    const u = (s.age - 0.22 - i * 0.16) / 0.49;
    if (u < 0 || u >= 1) continue;
    const angle = [-0.34, -1.36, 0.12, -0.86, -1.69][i % 5];
    const reach = 45 + u * (80 + 16 * Math.sin(i * 13));
    drop(
      c,
      s.x + reach * Math.cos(angle) - 47 * u,
      188 + reach * Math.sin(angle) + 52 * u * u,
      angle - Math.PI / 2 + u * 0.61,
      Math.sin(Math.PI * u) * (0.79 + 0.26 * Math.cos(i * 17)),
    );
  }
}

function expression(c, s) {
  const { age, holding, released, undo, progress } = s;
  for (const side of [-1, 1]) {
    const x = side * 16.7;
    if (holding && progress > 0.63) {
      c.beginPath();
      c.moveTo(x + side * 5, -9);
      c.lineTo(x - side * 6, 0);
      c.lineTo(x + side * 5, 9);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.lineWidth = 6;
      c.strokeStyle = ink;
      c.stroke();
    } else if (undo && age < 1.37) {
      eye(c, x, -3, 1, 14.2, side * -0.42, -1.3);
    } else {
      const blink = undo
        ? 2 * (1 - ramp(age, 1.37, 1.63))
        : released
          ? 2 * ramp(age, 0.04, 0.24) * (1 - ramp(age, 0.75, 1.03))
          : 0;
      eye(
        c,
        x,
        0,
        blink,
        14.3,
        holding ? side * 0.09 : 0,
        holding ? 4 + Math.sin(age * 13) * 2 : 0,
      );
    }
  }
}

// After the face pops, the eyes tumble out separately from the red splash.
function burst(c, t) {
  if (t >= 0.7) return;
  for (let i = 0; i < 14; i++) {
    const angle = i * 2.4;
    const progress = clamp(t / (0.25 + (0.17 * (i % 4)) / 3));
    const r = (1 - (1 - progress) ** 2) * (50 + ((i * 31) % 79));
    const size = (1 - progress) * ramp(progress, 0, 0.18);
    if (size > 0)
      oval(
        c,
        342 + r * Math.cos(angle),
        194 + r * Math.sin(angle) + 50 * progress * progress,
        size * 19,
        size * 8,
        i % 3 ? red : '#ffb5b0',
        angle,
      );
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(333 + (145 + side * 51) * t + side * 15, 190 - (366 - side * 74) * t + 422 * t * t);
    c.rotate((side * 0.42 - 1) * 1.4 + t * 11);
    const k = 1 - ramp(t, 0.36, 0.64);
    c.scale(k, k);
    pill(c, -7, -14, 14, 28, 7, ink);
    c.restore();
  }
}

export function drawDelete(begin, action, reduced) {
  const s = deletePose(action);
  if (reduced) s.press = s.rotation = s.squash = 0;
  const c = begin('#fff', s.press);
  track(c, 310, 117, gray, s.press);
  deleteLabel(c, s.x);
  if (!s.deleted && (!s.undo || s.age > 0.055)) {
    c.save();
    c.translate(s.x, 200);
    c.scale(1 + s.squash - 0.53 * s.squeeze, 1 - 0.55 * s.squash - 0.12 * s.squeeze);
    oval(c, 0, 5, 49, 49, '#10101825');
    oval(c, 0, 0, 49, 49, '#fff');
    c.rotate(s.rotation);
    expression(c, s);
    c.restore();
  }
  const front = 20 + 306 * s.fill + 57 * ramp(s.fill, 0.88, 1);
  wave(c, front, 15 + 6 * Math.sin(s.fill * 5), 13, red, '#ffb3af', '#73222232');
  if (s.deleted || s.undo) undoLabel(c, s);
  c.restore();
  if (reduced) return;
  sweat(c, s);
  if (s.deleted) burst(c, s.age);
}

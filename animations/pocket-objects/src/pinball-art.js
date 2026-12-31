import { angle, axle, bumpers, corner, crown, drain, length, pivot, radius, rail, shoulder } from './pinball-motion.js';

const width = 456, height = 520;
const tau = Math.PI * 2;
const scoreFormat = new Intl.NumberFormat('en-US');

function gradient(paint, colors) {
  colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
  return paint;
}
const linear = (c, ...colors) => gradient(c.createLinearGradient(-135, 0, 135, 420), colors);
const radial = (c, x, y, r, ...colors) => gradient(c.createRadialGradient(x, y, 0, x, y, r), colors);
function circle(x, y, r) {
  const p = new Path2D();
  p.arc(x, y, r, 0, tau);
  return p;
}

function fill(c, shape, paint) {
  c.fillStyle = paint;
  c.fill(shape);
}

function shadow(c, path, color, blur, x, y, inset = false) {
  c.save();
  if (inset) {
    c.clip(path);
    path = new Path2D(path);
    path.rect(-320, -120, 640, 680);
  }
  // Shadow offsets are in backing pixels, even when the object rotates.
  const matrix = c.getTransform();
  const scale = Math.hypot(matrix.a, matrix.b);
  c.shadowColor = color;
  c.shadowBlur = blur * scale;
  c.shadowOffsetX = x * scale;
  c.shadowOffsetY = y * scale;
  c.fillStyle = '#e9ecf3';
  c.fill(path, 'evenodd');
  c.restore();
}

function raised(c, path, depth, paint) {
  shadow(c, path, '#fff', 9 * depth, -5 * depth, -5 * depth);
  shadow(c, path, '#5a698855', 10 * depth, 5 * depth, 6 * depth);
  shadow(c, path, '#525c7626', 3 * depth, 1.4 * depth, 2.4 * depth);
  fill(c, path, paint);
  shadow(c, path, '#ffffffd0', 1.7, 0.75, 0.95, true);
  shadow(c, path, '#7d89a31c', 2, -0.65, -0.9, true);
}

function recessed(c, path, depth, paint) {
  fill(c, path, paint);
  shadow(c, path, '#64718d70', 9 * depth, 4 * depth, 5 * depth, true);
  shadow(c, path, '#ffffffed', 9 * depth, -5 * depth, -5 * depth, true);
  shadow(c, path, '#5a69852b', 2.8 * depth, 1.2 * depth, 1.5 * depth, true);
}

// Trace one side from the top arch, down the rail and into the return cup.
// Sampling just the outline lets the inside and outside bend independently
// around the impact, thinning the material at the point of greatest strain.
function edge(inner) {
  const points = [];
  function arc(x, y, r, start, end) {
    for (let i = 0; i <= 48; i++) {
      const a = start + (end - start) * i / 48;
      points.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
    }
  }
  if (!inner) {
    arc(114, 36, 36, -tau / 4, 0);
    for (let y = 38; y < 384; y += 2) points.push([150, y]);
    arc(114, 384, 36, 0, tau / 4);
  } else {
    arc(rail - corner, crown + corner, corner, -tau / 4, 0);
    const a = Math.atan2(rail - pivot, axle - shoulder);
    const bend = shoulder - 28 * Math.tan(a / 2);
    for (let y = crown + corner + 2; y < bend; y += 2) points.push([rail, y]);
    arc(rail - 28, bend, 28, 0, a);
    const end = axle + 18 * Math.tan(a / 2);
    const [x, y] = points.at(-1);
    for (let i = 1; i < 32; i++) {
      points.push([x + (pivot + 18 - 18 * Math.cos(a) - x) * i / 32,
        y + (end - 18 * Math.sin(a) - y) * i / 32]);
    }
    arc(pivot + 18, end, 18, Math.PI + a, Math.PI);
    arc(pivot - 33, 369, 33, 0, tau / 4);
  }
  return points;
}
const rim = edge(false), well = edge(true);

function contour(points, side, center, stretch) {
  const path = new Path2D();
  const outer = points === rim;
  const reach = stretch * (outer ? 42 : 54);
  for (const sign of [1, -1]) {
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[sign > 0 ? i : points.length - 1 - i];
      const distance = (y - center) / (outer ? 47 : 40);
      const offset = sign === side ? reach * Math.exp(-distance * distance) : 0;
      path.lineTo(sign * (x + offset), y);
    }
  }
  path.closePath();
  return path;
}

function cabinet(c, side = 0, y = 0, stretch = 0) {
  const shell = contour(rim, side, y, stretch);
  const field = contour(well, side, y, stretch);
  shadow(c, shell, '#ffffffec', 21, -11, -11);
  shadow(c, shell, '#64708e5c', 23, 12, 13);
  shadow(c, shell, '#717d9621', 5, 2, 3);
  fill(c, shell, linear(c, '#f3f4f9', '#eaeef6', '#e2e6ef'));
  shadow(c, shell, '#ffffffdc', 2.5, 0.9, 1.2, true);
  shadow(c, shell, '#ffffff70', 1.5, -0.4, -0.7, true);
  recessed(c, field, 1.2, linear(c, '#dde2ec', '#e1e5ef', '#e7eaf3'));
  if (stretch) {
    c.save();
    c.clip(shell);
    c.globalAlpha = stretch;
    const x = side * (rail + 54 * stretch);
    fill(c, shell, radial(c, x, y, 43, '#ff8a30bd', '#ffa75e5c', '#ffa75400'));
    c.restore();
  }
  recessed(c, circle(0, drain, 15.8), 0.88, '#dce1ec');
}

// A small, debossed version of the gallery's spring mark.
function logo(c) {
  c.save();
  c.translate(-101, 36);
  const spring = new Path2D();
  for (let i = -12; i <= 12; i += 8) {
    spring.moveTo(i + 7 * Math.cos(0.4), 7 * Math.sin(0.4));
    spring.ellipse(i, 0, 7, 13, 0.4, 0, tau);
  }
  c.lineWidth = 2.4;
  c.translate(0.8, 1.3);
  c.strokeStyle = '#fff';
  c.stroke(spring);
  c.translate(-0.8, -1.3);
  c.strokeStyle = gradient(c.createLinearGradient(-10, -11, 12, 12), ['#abb5c8', '#c1c8d6']);
  c.stroke(spring);
  c.restore();
}

function face(c, r) {
  return gradient(c.createLinearGradient(-r * 0.75, -r, r * 0.76, r),
    ['#fcfdff', '#eef0f7', '#e0e5f0']);
}

function bumper(c, r) {
  raised(c, circle(0, 0, r), 1.08, face(c, r));
  recessed(c, circle(0, 0, r * 0.61), 0.84, '#e7eaf2');
  recessed(c, circle(0, 0, r * 0.17), 0.34, '#ccd2df');
}

function flipper(c, i, lift) {
  c.save();
  c.scale(i ? -1 : 1, 1);
  c.rotate(angle(lift));
  const bat = new Path2D();
  bat.arc(0, 0, 7.5, tau / 4, tau * 0.75);
  bat.arc(length, 0, 5, -tau / 4, tau / 4);
  bat.closePath();
  raised(c, bat, 0.73, gradient(c.createLinearGradient(0, -7, 0, 7), ['#fafbff', '#e8eaf2']));
  recessed(c, circle(0, 0, 3), 0.34, '#e2e5ee');
  c.restore();
}

function key(c, down) {
  const shape = circle(0, 0, 26);
  if (down) recessed(c, shape, 1.08, '#e4e8f0');
  else raised(c, shape, 1, face(c, 26));
}

function marble(c) {
  const ball = circle(0, 0, radius);
  shadow(c, ball, '#49516e6b', 7, 4, 5);
  shadow(c, ball, '#743c213d', 2.6, 1.5, 2.5);
  fill(c, ball, radial(c, -6, -8, 25, '#ffc58a', '#ffac65', '#ff994c', '#f88436', '#d36421'));
  shadow(c, ball, '#ffedd18a', 2.4, 1.1, 1.4, true);
  shadow(c, ball, '#ffe6b85c', 1.5, -0.45, -0.6, true);
}

export function createPinballArt(canvas, scale) {
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  c.translate(width / 2, 50);

  // Cache the soft shadows at device resolution. Only the tension shot
  // needs to repaint the two large contours.
  function layer(w, h, render) {
    const image = document.createElement('canvas');
    image.width = w * scale;
    image.height = h * scale;
    const ctx = image.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(w / 2, h / 2);
    render?.(ctx);
    return ctx;
  }
  function stamp({ canvas: image }, x = 0, y = 0) {
    const w = image.width / scale, h = image.height / scale;
    c.drawImage(image, x - w / 2, y - h / 2, w, h);
  }
  const base = layer(width, height);
  base.translate(0, -210);
  let lastStretch, lastContact, lastSide;
  const caps = bumpers.map(({ r }) => layer(128, 128, (ctx) => bumper(ctx, r)));
  const keys = [false, true].map((down) => layer(114, 114, (ctx) => key(ctx, down)));
  const bats = [0, 1].map((i) => layer(146, 96, (ctx) => flipper(ctx, i, 0)));
  const ball = layer(66, 66, marble);
  const wake = layer(52, 52, (ctx) => {
    fill(ctx, circle(0, 0, 25), radial(ctx, -5, -6, 18, '#7586a95c', '#8592ac40', '#8794ac00'));
    fill(ctx, circle(0, 0, 25), radial(ctx, 5, 6, 18, '#ffffffba', '#ffffff83', '#ffffff00'));
  });
  const arrow = new Path2D('M-3.8-5.45Q-3.8-7.6-2-6.4L5.6-1.3Q7.4 0 5.6 1.3L-2 6.4Q-3.8 7.6-3.8 5.45Z');

  return (s, reduced) => {
    c.clearRect(-width / 2, -50, width, height);
    const stretch = s.stretch * (reduced ? 0.16 : 1);
    if (stretch !== lastStretch || (stretch && (s.y !== lastContact || s.wall !== lastSide))) {
      base.clearRect(-width / 2, -50, width, height);
      cabinet(base, s.wall, s.y, stretch);
      lastStretch = stretch;
      lastContact = s.y;
      lastSide = s.wall;
    }
    stamp(base, 0, 210);
    logo(c);
    c.textAlign = 'right';
    c.font = '280 ' + (s.score >= 100000 ? 38 : 44) + 'px Inter, system-ui, sans-serif';
    c.letterSpacing = '-0.6px';
    c.fillStyle = '#2e313b';
    c.fillText(scoreFormat.format(s.score), 125, 51, 188);

    if (!reduced) {
      for (let i = 1; i < s.trail.length; i++) {
        const p = s.trail[i], prev = s.trail[i - 1];
        const distance = Math.hypot(p.x - prev.x, p.y - prev.y);
        c.save();
        c.translate(p.x, p.y);
        c.globalAlpha = Math.min(0.46, distance * 0.06) * i / 12;
        stamp(wake);
        c.restore();
      }
    }
    bumpers.forEach(({ x, y, r }, i) => {
      c.save();
      const light = s.lights[i], direction = s.impact[i];
      const hit = reduced ? 0 : Math.sin((1 - light) * 12) * light ** 4;
      c.translate(x, y);
      c.rotate(direction);
      c.translate(-4 * hit, 0);
      c.scale(1 - 0.18 * hit, 1 + 0.08 * hit);
      c.rotate(-direction);
      stamp(caps[i]);
      if (light) {
        c.globalAlpha = Math.sqrt(light);
        fill(c, circle(0, 0, r), radial(c, 0, 0, r, '#ff8c38ce', '#ffa25c4d', '#ff893000'));
        fill(c, circle(0, 0, r * (0.17 + 0.065 * light)),
          radial(c, -1, -2, 9, '#ffad5f', '#fb873a', '#e97430'));
      }
      c.restore();
    });
    for (let i = 0; i < 2; i++) {
      const lift = s.lift[i];
      c.save();
      c.translate(i ? pivot : -pivot, axle);
      if (lift) flipper(c, i, lift);
      else stamp(bats[i]);
      c.restore();
      c.save();
      c.translate(i ? 104 : -104, 373);
      if (lift < 1) {
        c.globalAlpha = 1 - lift;
        stamp(keys[0]);
      }
      if (lift > 0) {
        c.globalAlpha = lift;
        stamp(keys[1]);
      }
      c.globalAlpha = 1;
      c.scale(i ? 1 : -1, 1);
      fill(c, arrow, '#9ba4b7');
      c.globalAlpha = lift;
      fill(c, arrow, '#fa8b3c');
      c.restore();
    }
    if (s.size) {
      c.save();
      c.translate(s.x - s.wall * 54 * (s.stretch - stretch), s.y);
      c.globalAlpha = Math.min(1, s.size * 1.4);
      c.scale(s.size * (1 - 0.14 * stretch), s.size * (1 + 0.08 * stretch));
      stamp(ball);
      c.restore();
    }
  };
}

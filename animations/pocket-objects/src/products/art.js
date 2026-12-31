export { clamp, ramp, mix } from '../timeline.js';
const tau = Math.PI * 2;
export function art(c) {
  function stops(g, colors) {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function finish(fill, stroke, w) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke();
    }
  }
  c.lineJoin = 'round';
  c.lineCap = 'round';
  return {
    c,
    linear: (x, y, u, v, ...colors) => stops(c.createLinearGradient(x, y, u, v), colors),
    box(x, y, w, h, r, fill, stroke, lw = 1) {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      finish(fill, stroke, lw);
    },
    oval(x, y, rx, ry, fill, stroke, lw = 1) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, tau);
      finish(fill, stroke, lw);
    },
    path(d, fill, stroke, lw = 1) {
      const p = new Path2D(d);
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke(p);
      }
    },
    text(value, x, y, size, color, weight = 500, align = 'center', face = 'Inter, sans-serif') {
      c.font = weight + ' ' + size + 'px ' + face;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.fillStyle = color;
      c.fillText(value, x, y);
    },
    group(x, y, angle, k, draw) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(k, k);
      draw();
      c.restore();
    },
    shadow(color, blur, y, draw) {
      c.save();
      c.shadowColor = color;
      c.shadowBlur = blur * c.getTransform().a;
      c.shadowOffsetY = y * c.getTransform().a;
      draw();
      c.restore();
    },
  };
}
// Reuse static layers with fine texture while scrubbing.
export function layer(width, height, draw) {
  let canvas;
  return () => {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = width * 2;
      canvas.height = height * 2;
      const c = canvas.getContext('2d');
      c.scale(2, 2);
      draw(art(c));
    }
    return canvas;
  };
}

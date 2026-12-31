import { randomSequence } from './random.js';
import { clamp, ramp } from './timeline.js';
import { crossing, limit, period, sinceWipe, stroke } from './wiper-motion.js';

const tau = Math.PI * 2;

// Each water bead inverts the light behind it. The tiny bright reflection
// near the crown stays sharp, while a broader pool of light sits at the foot.
function bead(c, seed) {
  c.translate(8, 7.6);
  c.beginPath();
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48;
    const r = 5.5 + 0.32 * Math.sin(a * 3 + seed) + 0.2 * Math.cos(a * 5 - seed);
    c.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  c.closePath();
  c.shadowOffsetY = c.getTransform().a * 0.83;
  c.shadowBlur = c.getTransform().a * 0.94;
  c.shadowColor = '#000a';
  const body = c.createLinearGradient(-1, -5.5, 1, 5.5);
  body.addColorStop(0, '#31394bd9');
  body.addColorStop(0.16, '#0c101bee');
  body.addColorStop(0.52, '#111623a6');
  body.addColorStop(0.86, '#1c23339c');
  body.addColorStop(1, '#8b98a6b3');
  c.fillStyle = body;
  c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = 0.47;
  c.strokeStyle = '#daeaff69';
  c.stroke();
  c.clip();
  const shine = c.createRadialGradient(1.6, 5.6, 0, 1.6, 5.6, 3.8);
  shine.addColorStop(0, '#ffffffce');
  shine.addColorStop(0.44, '#e3f1ff50');
  shine.addColorStop(1, '#849fc600');
  c.fillStyle = shine;
  c.fillRect(-5, 0, 11, 6);
  c.beginPath();
  c.ellipse(-2 + 0.55 * Math.sin(seed), -3.5, 1.2, 0.74, -0.54, 0, tau);
  c.ellipse(0.3, -4, 0.44, 0.4, 0, 0, tau);
  c.fillStyle = '#f9ffff';
  c.fill();
}

function streaks(c) {
  const random = randomSequence(129);
  c.translate(108, 108);
  const film = c.createRadialGradient(0, 0, 0, 0, 0, 104);
  film.addColorStop(0, '#0a131a22');
  film.addColorStop(0.78, '#19253827');
  film.addColorStop(0.94, '#adbfc612');
  film.addColorStop(1, '#c0d0dc00');
  c.fillStyle = film;
  c.fillRect(-108, -108, 216, 108);
  for (let i = 0; i < 104; i++) {
    c.strokeStyle = i % 4 ? '#acbac9' : '#050f19';
    c.globalAlpha = 0.013 + random() ** 5 * 0.082;
    c.beginPath();
    c.lineWidth = 0.18 + 1.33 * random() ** 2;
    c.arc(0, 0, 11 + 90 * random(), -Math.PI + random() * 0.85, -random() * 0.82);
    c.stroke();
  }
}

function showers() {
  const random = randomSequence(83), drops = [];
  for (let i = 0; i < 1130; i++) {
    // Smaller satellite beads cluster around the larger impacts.
    const parent = i >= 800 ? drops[i - 800] : null;
    const x = parent ? parent.x + 18 * (random() - 0.5) : (random() - 0.5) * 218;
    const y = parent ? parent.y + 20 * (random() - 0.5) : 10 - random() * 122;
    const r = 0.48 + (parent ? 1.14 : 3.47) * random() ** (parent ? 2 : 3.4);
    if (r > 1 && drops.some((d) => (d.x - x) ** 2 + (d.y - y) ** 2 < (d.r + r) ** 2)) continue;
    const angle = Math.atan2(x, -y);
    const swept = Math.abs(angle) <= limit && Math.hypot(x, y) < 103;
    drops.push({
      x, y, r,
      out: swept ? crossing(angle) : null,
      delay: 0.06 + 1.61 * random() ** 0.72,
      phase: random(),
      stretch: 0.85 + 0.54 * random(),
    });
  }
  return drops;
}

export function createRain(c, layer) {
  const drops = showers();
  const beads = [0, 1, 2, 3].map((seed) => layer(16, 16, (ctx) => bead(ctx, seed * 2)));
  const arcs = layer(216, 108, streaks);
  function drop(i, x, y, r, height) {
    beads[i % 4](x - 1.45 * r, y - 1.38 * height, 2.9 * r, 2.9 * height);
  }

  function trail(from, to, elapsed) {
    if (elapsed >= stroke + 0.55 || to <= from) return;
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 105, from - Math.PI / 2, to - Math.PI / 2);
    c.closePath();
    c.clip();
    c.globalAlpha = 1 - ramp(elapsed, stroke, stroke + 0.55);
    arcs(-108, -108);
    c.restore();
  }

  return (state, angle) => {
    const { t, age } = state;
    c.save();
    c.beginPath();
    c.roundRect(-109.5, -112, 219, 123.5, 28);
    c.clip();

    // A queued swipe can begin while the previous film is still drying.
    const edge = age < stroke / 2 ? angle : limit;
    trail(-limit, edge, age);
    trail(edge, limit, state.previous);

    const phase = t / period;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      const wet = d.out === null ? 1 : ramp(sinceWipe(state, d.out) - d.delay, 0, 0.21);
      if (!wet) continue;
      // Beads cling to the pane, gaining mass until surface tension breaks.
      const life = (d.phase + phase * (1 + (i % 3))) % 1;
      const slip = ramp(life, 0.82, 1);
      const r = d.r * wet * ramp(life, 0, 0.05) * (0.86 + 0.2 * life) * (1 - slip);
      drop(i, d.x, d.y + d.r * slip, r, r * (d.stretch + slip * 0.5));
    }

    // Heavy drops break loose at different times and leave short wet trails.
    for (let i = 0; i < 10; i++) {
      const fall = ((phase + i * 0.3) % 1) * 9;
      if (fall > 1) continue;
      const x = Math.sin(i * 42 + 3) * 95;
      const y = -113 + 135 * fall ** 1.7;
      const a = Math.atan2(x, -y);
      if (Math.abs(a) < limit && Math.hypot(x, y) < 103 && sinceWipe(state, crossing(a)) < fall) continue;
      c.fillStyle = '#e4f3ff26';
      c.fillRect(x - 0.65, y - 17 * fall, 1.3, 17 * fall);
      drop(i, x, y, 1.7, 2.2 + 2.9 * fall);
    }

    // The blade carries fine spray to each end of the stroke.
    for (let side = 0; side < 2; side++) {
      const elapsed = age - (side * stroke) / 2;
      if (elapsed < 0 || elapsed > 1.62) continue;
      c.save();
      c.globalAlpha = ramp(elapsed, 0, 0.34) * (1 - ramp(elapsed, 0.71, 1.62));
      c.rotate(elapsed < stroke / 2 ? angle : side ? -limit : limit);
      for (let i = 0; i < 58; i++) {
        const d = drops[i];
        const spread = 3.7 + (d.x + 110) * 0.032 * clamp(elapsed * 1.4);
        const r = d.r * 0.32;
        drop(i, side ? -spread : spread, -96 - d.y * 0.65, r, r * 1.4);
      }
      c.restore();
    }
    c.restore();
  };
}

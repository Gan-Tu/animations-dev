import { clamp, mix, ramp } from './timeline.js';
import { drawing, instrument } from './instruments.js';

const alarms = [
  [405, 'Wake up'],
  [415, 'Backup'],
  [430, 'Get ready'],
];
const orange = '#ff9239';
export function alarmText(minutes) {
  const t = ((minutes % 1440) + 1440) % 1440;
  return (
    (Math.floor(t / 60) % 12 || 12) +
    ':' +
    String(t % 60).padStart(2, '0') +
    (t < 720 ? ' AM' : ' PM')
  );
}

function demo(t) {
  const shift =
    ramp(t, 1.13, 1.36) + ramp(t, 1.81, 2.02) + 4 * ramp(t, 2.51, 3.47) - 6 * ramp(t, 7.08, 7.68);
  const saved = t >= 5.33 && t < 7;
  const contact = ramp(t, 1.05, 1.13) * (1 - ramp(t, 3.57, 3.72));
  const undo = ramp(t, 7.04, 7.12) * (1 - ramp(t, 7.61, 7.86));
  return {
    shift,
    saved,
    age: saved ? t - 5.33 : 0,
    active: Math.max(undo, contact),
    touch: contact,
    press: Math.max(
      ramp(t, 5.16, 5.28) * (1 - ramp(t, 5.36, 5.48)),
      ramp(t, 6.74, 6.9) * (1 - ramp(t, 7, 7.12)),
    ),
  };
}

function gradient(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  stops.forEach(([p, color]) => g.addColorStop(p, color));
  return g;
}
function box(c, x, y, w, h, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function dot(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fillStyle = fill;
  c.fill();
}

// Each groove is projected on a cylinder. Its apparent spacing and specular
// edge both fall away as it turns out of sight at the ends of the slot.
function drum(c, phase) {
  c.save();
  c.translate(442, 131);
  box(
    c,
    0,
    0,
    120,
    341,
    32,
    gradient(c, 0, 0, 0, 341, [
      [0, '#434346'],
      [0.14, '#242426'],
      [0.65, '#111115'],
      [1, '#19191c'],
    ]),
  );
  box(c, 2.5, 2.5, 115, 336, 30, '#08080b');
  c.clip();
  box(
    c,
    9,
    5,
    19,
    331,
    8,
    gradient(c, 0, 5, 0, 331, [
      [0, '#121215'],
      [0.25, '#58585c'],
      [0.46, '#aaa9ae'],
      [0.53, '#78787f'],
      [1, '#151518'],
    ]),
  );
  for (let i = -48; i <= 48; i++) {
    const a = (i + (phase % 1)) * 0.086;
    if (Math.abs(a) > 1.53) continue;
    const y = 170 + 156 * Math.sin(a);
    const h = 13.5 * Math.cos(a);
    const power = 0.16 + 0.84 * Math.exp(-(((y - 151) / 79) ** 2));
    c.globalAlpha = power;
    box(
      c,
      30,
      y - h * 0.5,
      73,
      h,
      0.8,
      gradient(c, 0, y - h * 0.5, 0, h, [
        [0, '#08080a'],
        [0.14, '#2c2c31'],
        [0.26, '#a0a0a7'],
        [0.36, '#d2d2da'],
        [0.53, '#a4a4ac'],
        [0.77, '#6f6f77'],
        [0.9, '#26262a'],
        [1, '#09090c'],
      ]),
    );
  }
  for (let i = -10; i <= 10; i++) {
    const a = (i + ((phase * 0.5) % 1)) * 0.18;
    if (Math.abs(a) > 1.45) continue;
    c.globalAlpha = Math.cos(a) * 0.93;
    box(
      c,
      i % 3 === 0 ? 12 : 16,
      170 + 155 * Math.sin(a),
      i % 3 === 0 ? 15 : 11,
      1.9,
      1,
      '#efeff4',
    );
  }
  c.globalAlpha = 1;
  box(
    c,
    0,
    0,
    120,
    341,
    32,
    gradient(c, 0, 0, 120, 0, [
      [0, '#000e'],
      [0.23, '#0000'],
      [0.72, '#0000'],
      [0.97, '#000e'],
    ]),
  );
  box(
    c,
    0,
    0,
    120,
    341,
    32,
    gradient(c, 0, 0, 0, 341, [
      [0, '#000f'],
      [0.12, '#0006'],
      [0.37, '#0000'],
      [0.63, '#0000'],
      [0.9, '#0008'],
      [1, '#000f'],
    ]),
  );
  c.restore();
}

function clocks(c, shift) {
  const base = Math.floor(shift),
    f = shift - base;
  alarms.forEach(([minutes, label], row) => {
    const y = 161 + 142 * row;
    const a = alarmText(minutes + base * 5),
      b = alarmText(minutes + (base + 1) * 5);
    const [old, period] = a.split(' '),
      [next, nextPeriod] = b.split(' ');
    c.fillStyle = '#9d9da1';
    c.font = '440 21px Inter, sans-serif';
    c.letterSpacing = '-.5px';
    c.fillText(label, 1, y + 59);
    const count = Math.max(old.length, next.length);
    const px = count === 5 ? 68 : 80;
    c.font = '400 ' + px + 'px Inter, sans-serif';
    c.letterSpacing = '-.85px';
    let x = -2;
    c.save();
    c.beginPath();
    c.rect(-5, y - 44, 275, 84);
    c.clip();
    for (let i = 0; i < count; i++) {
      const j = i - count;
      const from = old.at(j) || '',
        to = next.at(j) || '';
      const draw = (char, v) => {
        c.fillStyle = '#f8f8fa';
        c.globalAlpha = 1 - Math.abs(v) * 0.8;
        c.fillText(char, x, y + px * 0.36 + v * px * 1.09);
      };
      if (from === to) draw(from, 0);
      else {
        draw(from, f);
        draw(to, f - 1);
      }
      x += mix(c.measureText(from).width, c.measureText(to).width, f);
    }
    c.restore();
    c.font = '440 23px Inter, sans-serif';
    c.letterSpacing = '-.55px';
    c.fillText(f < 0.5 ? period : nextPeriod, x + 10, y + 29);
  });
}

function links(c, s) {
  const path = new Path2D('M278 161H330Q352 161 352 183V423Q352 445 330 445H278 M278 303H431');
  c.strokeStyle = orange;
  c.lineWidth = 1.65;
  c.globalAlpha = 0.38 + 0.62 * s.active;
  c.stroke(path);
  for (const y of [161, 303, 445]) {
    dot(c, 278, y, 5.7, orange);
    dot(c, 278, y, 3.7, '#0d0d10');
    c.strokeStyle = orange;
  }
  c.globalAlpha = 1;
  if (s.active) for (const y of [161, 303, 445]) dot(c, 278, y, 5.6 * s.active, orange);
  c.fillStyle = orange;
  c.fill(new Path2D('M438 303l-11 -7q-2 -1 -2 2v10q0 3 2 2Z'));
  dot(c, 352, 303, 24, '#30251c');
  c.strokeStyle = '#85542c';
  c.lineWidth = 1;
  c.stroke();
  c.save();
  c.translate(352, 303);
  c.rotate(-Math.PI / 4);
  c.strokeStyle = orange;
  c.lineWidth = 2.25;
  c.lineCap = 'round';
  c.stroke(new Path2D('M-4 -5H-8a5 5 0 0 0 0 10H-4 M4 -5H8a5 5 0 0 1 0 10H4 M-5 0H5'));
  c.restore();
}

export function createAlarms(host, options) {
  host.innerHTML = `<canvas aria-hidden="true"></canvas>
    <div class="alarm-ui">
      <div class="alarm-top">
        <svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none" aria-hidden="true">
          <circle cx="16" cy="17" r="11"/><path d="M16 10v7l4 2M7 4 2 9M25 4l5 5M8 26l-2 3M24 26l2 3"/>
        </svg>
        Tomorrow only<button type="button">Done</button>
      </div>
      <div class="alarm-control" tabindex="0" role="slider" aria-label="Shift all three alarms in minutes" aria-orientation="vertical" aria-valuemin="-720" aria-valuemax="720"></div>
      <div class="alarm-shift">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M7 7l5-5 5 5M7 17l5 5 5-5"/></svg>
        <span></span>
        <button type="button" aria-label="Revert shift"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10a7.5 7.5 0 1 1 2 8M4 5l1 6 6-1"/></svg></button>
      </div>
    </div>`;
  const context = drawing(host.querySelector('canvas'), 562, 606);
  const slider = host.querySelector('.alarm-control'),
    footer = host.querySelector('.alarm-shift');
  const [done, revert] = host.querySelectorAll('button');
  let drag = null;
  function draw(s, manual) {
    const c = context();
    if (!c) return;
    clocks(c, s.shift);
    links(c, s);
    drum(c, s.shift);
    if (!manual && (s.touch || s.press)) {
      c.save();
      c.globalAlpha = s.press || s.touch;
      dot(c, 512, s.press ? 28 : 224 + s.shift * 27, 24, '#ffffff34');
      c.strokeStyle = '#ffffff68';
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
    }
    const minutes = Math.round(s.shift) * 5;
    const text = minutes
      ? Math.abs(minutes) + ' min ' + (minutes > 0 ? 'later' : 'earlier')
      : 'Shift all 3 alarms';
    const status = s.saved ? (s.age < 1 ? '✓' : 'Undo') : 'Done';
    if (done.textContent !== status) done.textContent = status;
    done.setAttribute('aria-label', s.saved ? 'Undo' : 'Done');
    done.classList.toggle('saved', s.saved);
    done.disabled = !minutes && !s.saved;
    done.style.transform = !manual && s.press ? 'scale(.91)' : '';
    footer.classList.toggle('changed', !!minutes);
    footer.firstElementChild.toggleAttribute('hidden', !!minutes);
    footer.querySelector('span').textContent = text;
    revert.hidden = !minutes || !!s.active;
    slider.setAttribute('aria-valuenow', minutes);
    slider.setAttribute(
      'aria-valuetext',
      text + ', ' + alarms.map(([m]) => alarmText(m + minutes)).join(', '),
    );
  }
  const player = instrument(options, {
    demo,
    reset: () => demo(0),
    draw,
    hint: 'Drag or scroll the wheel to shift all three alarms',
    advance(s, dt, reduced) {
      if (s.saved && s.age < 1) {
        s.age += dt;
        return true;
      }
      if (!s.motion) return false;
      const a = s.motion;
      a.t += dt;
      const u = reduced ? 1 : clamp(a.t / a.duration);
      s.shift = mix(a.from, a.to, 1 - (1 - u) ** 3);
      s.active = 1 - ramp(u, 0.4, 1);
      if (u === 1) s.motion = null;
      return true;
    },
  });
  function go(target) {
    const s = player.control();
    s.saved = false;
    const to = clamp(Math.round(target), -144, 144);
    s.motion = {
      from: s.shift,
      to,
      t: 0,
      duration: Math.min(0.55, 0.18 + Math.abs(s.shift - to) * 0.04),
    };
    player.update(0);
  }
  slider.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return;
    const s = player.control();
    s.motion = null;
    s.saved = false;
    s.active = 1;
    drag = {
      id: e.pointerId,
      start: s.shift,
      y: e.clientY,
      step: slider.getBoundingClientRect().height / 12.5,
    };
    slider.setPointerCapture(e.pointerId);
    player.paint();
  };
  slider.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const s = player.control();
    const steps = (e.clientY - drag.y) / drag.step;
    if (Math.abs(steps) > 0.16) drag.moved = true;
    s.shift = clamp(drag.start + steps, -144, 144);
    if (player.reduced) s.shift = Math.round(s.shift);
    player.paint();
  };
  slider.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const rect = slider.getBoundingClientRect();
    go(
      drag.moved
        ? player.control().shift
        : drag.start + (e.clientY < rect.top + rect.height / 2 ? -1 : 1),
    );
    drag = null;
  };
  slider.onlostpointercapture = () => {
    if (drag) go(drag.start);
    drag = null;
  };
  const step = (n) => {
    const s = player.control();
    go((s.motion?.to ?? s.shift) + n);
  };
  slider.onwheel = (e) => {
    if (!e.ctrlKey && e.deltaY) {
      e.preventDefault();
      step(Math.sign(e.deltaY));
    }
  };
  slider.onkeydown = (e) => {
    const n = {
      ArrowUp: -1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowRight: 1,
      PageUp: -6,
      PageDown: 6,
      Home: -288,
      End: 288,
    }[e.key];
    if (n) {
      e.preventDefault();
      step(n);
    }
  };
  revert.onclick = () => go(0);
  done.onclick = () => {
    const s = player.control();
    if (s.saved) return go(0);
    s.shift = Math.round(s.motion?.to ?? s.shift);
    s.motion = null;
    s.active = 0;
    s.saved = true;
    s.age = 0;
    player.paint();
  };
  document.fonts.ready.then(player.paint);
  return player;
}

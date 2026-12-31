import { createContours, width, height } from './calendar-shape.js';
import {
  month,
  setDay,
  shapes,
  clearMonth,
  demoAt,
  pointerAt,
  dateAt,
  paintBetween,
} from './calendar-motion.js';
import { ramp } from './timeline.js';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function createCalendar(host, options) {
  host.innerHTML = `
  <div class="month">
    <div class="month-head">
      <h2>March 2027</h2><output></output><button type="button">Clear</button>
    </div>
    <div class="weekdays" aria-hidden="true">${weekdays.map((day) => '<span>' + day + '</span>').join('')}</div>
    <div class="dates" role="group" aria-label="Days off in March 2027">
      <canvas aria-hidden="true"></canvas>
      ${Array.from({ length: 31 }, (_, i) => `<button type="button" aria-label="${weekdays[i % 7]}, March ${i + 1}" data-day="${i + 1}">${i + 1}</button>`).join('')}
      <span aria-hidden="true">1</span><span aria-hidden="true">2</span><span aria-hidden="true">3</span><span aria-hidden="true">4</span>
    </div>
    <svg class="demo-pointer" aria-hidden="true" viewBox="0 0 36 46"><path d="M3 2L32 29H19L25 41L17 44L11 32L3 39Z" stroke="white" stroke-width="3" stroke-linejoin="round"/></svg>
  </div>`;
  const grid = host.querySelector('.dates');
  const buttons = [...grid.querySelectorAll('button')];
  const clear = host.querySelector('.month-head button');
  const counter = host.querySelector('output');
  const cursor = host.querySelector('.demo-pointer');
  const canvas = grid.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const contour = createContours();
  let reduced = options.reduced,
    manual = false,
    time = 0,
    drag = null,
    days = month(),
    hover = month([]);
  let hovered = 0,
    lastChange = 0,
    saved = null;

  function layer(cells, fill) {
    ctx.beginPath();
    contour(cells, ctx);
    ctx.fillStyle = fill;
    ctx.fill('evenodd');
  }
  function paint() {
    if (!host.clientWidth) return;
    const scale = Math.min(3, Math.max(1.5, devicePixelRatio));
    const w = Math.round(grid.clientWidth * scale),
      h = Math.round(grid.clientHeight * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
    }
    const now = reduced ? time + 1 : time;
    const selected = shapes(days, now);
    const highlight = shapes(hover, now, true);
    ctx.clearRect(0, 0, width, height);
    if (highlight.some((cell, i) => cell.size > selected[i].size)) {
      layer(
        highlight.map((cell, i) => (cell.size > selected[i].size ? cell : selected[i])),
        '#f0f0f1',
      );
    }
    layer(selected, '#19161c');
    let count = 0;
    days.forEach(({ on }, i) => {
      if (on) count++;
      const button = buttons[i];
      if (button.getAttribute('aria-pressed') !== String(on))
        button.setAttribute('aria-pressed', on);
      const shade = Math.round(23 + 229 * ramp(selected[i].size, 0.15, 0.46));
      button.style.color = 'rgb(' + shade + ',' + (shade - 1) + ',' + (shade + 3) + ')';
    });
    const text = count + (count === 1 ? ' day off' : ' days off');
    if (counter.textContent !== text) counter.textContent = text;
    if (!manual && !reduced) {
      const { x, y } = pointerAt(time);
      cursor.style.left = (x - 48) / 13.44 + '%';
      cursor.style.top = (y - 64) / 9.52 + '%';
      clear.classList.toggle('demo-clear', time > 7.71 && time < 7.86);
    }
    cursor.toggleAttribute('hidden', manual || reduced);
  }

  function moveHover(day, point, t) {
    if (day === hovered) return;
    if (hovered) setDay(hover, hovered, false, t, undefined, true);
    if (day) setDay(hover, day, true, t, point, true);
    hovered = day;
    lastChange = t;
  }
  function demo(t) {
    time = t;
    days = demoAt(t);
    hover = month([]);
    hovered = 0;
    // Replay only the short-lived hover trail so scrubbing is deterministic.
    if (!reduced)
      for (let frame = 16; frame >= 0; frame--) {
        const at = Math.max(0, t - frame / 60);
        const { x, y } = pointerAt(at);
        const point = { x: x - 90, y: y - 258 };
        moveHover(dateAt(point.x, point.y), point, at);
      }
    paint();
  }
  function beginManual() {
    if (manual) return;
    saved = { days, time };
    options.requestManual();
    saved = null;
  }
  function reset() {
    manual = true;
    days = saved?.days ?? month();
    time = saved?.time ?? 0;
    drag = null;
    hovered = 0;
    hover = month([]);
    clear.classList.remove('demo-clear');
    lastChange = time;
    options.hint('Tap a date or drag to add or remove days');
    paint();
  }
  function mark(day, point, on) {
    if (!day || days[day - 1].on === on) return;
    setDay(days, day, on, time, point);
    lastChange = time;
  }
  function at(e) {
    const box = grid.getBoundingClientRect();
    return {
      x: ((e.clientX - box.left) * width) / box.width,
      y: ((e.clientY - box.top) * height) / box.height,
    };
  }
  grid.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const point = at(e),
      day = dateAt(point.x, point.y);
    if (!day) return;
    beginManual();
    grid.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, point, on: !days[day - 1].on };
    mark(day, point, drag.on);
    moveHover(day, point, time);
    paint();
  };
  grid.onpointermove = (e) => {
    if (!manual || !e.isPrimary) return;
    const point = at(e);
    moveHover(dateAt(point.x, point.y), point, time);
    if (drag?.id === e.pointerId) {
      paintBetween(drag.point, point, (day, p) => mark(day, p, drag.on));
      drag.point = point;
    }
  };
  grid.onpointerleave = () => {
    if (manual) moveHover(0, null, time);
  };
  grid.onlostpointercapture = (e) => {
    drag = null;
    if (e.pointerType !== 'mouse') moveHover(0, null, time);
  };
  grid.onclick = (e) => {
    // Keyboard and assistive clicks have no preceding pointerdown.
    const day = Number(e.target.dataset.day);
    if (e.detail !== 0 || !day) return;
    beginManual();
    mark(day, undefined, !days[day - 1].on);
    paint();
  };
  grid.onkeydown = (e) => {
    const i = buttons.indexOf(e.target);
    const shift = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (i < 0 || !shift) return;
    e.preventDefault();
    buttons[i + shift]?.focus();
  };
  clear.onclick = () => {
    beginManual();
    clearMonth(days, time);
    moveHover(0, null, time);
    lastChange = time;
    paint();
  };
  return {
    render: demo,
    startManual: reset,
    stopManual() {
      manual = false;
      drag = null;
    },
    update(dt) {
      time += dt;
      if (!dt || time - lastChange < 0.49) paint();
    },
    setReducedMotion(value) {
      reduced = value;
      paint();
    },
  };
}

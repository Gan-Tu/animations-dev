import casing from './casing.webp';
import { clamp, mix, ramp } from './timeline.js';
import { filmPreview, frameFor, compose, printPose, setZoom, titles } from './film.js';
import { createExposure, exportPrint } from './exposure.js';

const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3.6 7.5 12l8.5 8.4"/></svg>';
function controller(which, label) {
  return `<button class="cam-button cam-${which}" aria-label="${label}" title="${label}"><i class="cam-cap">${which === 'fire' ? '' : chevron}</i></button>`;
}
function createMarkup(root) {
  root.innerHTML = `
    <div class="cam-housing">
      <img class="cam-base" src="${casing}" alt="" draggable="false">
      <button class="cam-view" aria-label="Viewfinder. Tap to zoom or drag to frame the picture">
        <canvas class="cam-window" width="570" height="438"></canvas>
        <span class="cam-iris"><svg viewBox="0 0 216 158" aria-hidden="true"><path d="M2 19V5a3 3 0 0 1 3-3h14M197 2h14a3 3 0 0 1 3 3v14M214 139v14a3 3 0 0 1-3 3h-14M19 156H5a3 3 0 0 1-3-3v-14"/></svg></span>
        <span class="cam-focus"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="M2 11V5a3 3 0 0 1 3-3h6M33 2h6a3 3 0 0 1 3 3v6M42 33v6a3 3 0 0 1-3 3h-6M11 42H5a3 3 0 0 1-3-3v-6"/><path d="M18 22h8m-4-4v8" stroke-width="1.6"/></svg></span>
        <span class="cam-white"></span><span class="cam-glass"></span>
      </button>
      ${controller('prev', 'Previous scene')}${controller('fire', 'Take a picture')}${controller('next', 'Next scene')}
    </div>
    <div class="cam-printer">
      <div class="cam-stock"><canvas width="684" height="525" aria-hidden="true"></canvas></div>
      <div class="cam-paper">
        <div class="cam-front"><canvas width="912" height="700" aria-hidden="true"></canvas><button class="cam-hit" aria-label="Flip print to save it"></button></div>
        <div class="cam-back">
          <canvas class="stamp" width="180" height="156"></canvas>
          <strong></strong><span></span>
          <button class="cam-save"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1v11m-4-4 4 4 4-4M3 13v4h14v-4"/></svg>Save print</button>
        </div>
      </div>
    </div>
    <div class="cam-touch"></div>`;
  return (name) => root.querySelector('.cam-' + name);
}
const frameID = (s, t) => [s.index, s.x, s.y, s.zoom, t].join('|');
const output = (el, s) => {
  if (el.textContent !== s) el.textContent = s;
};
export async function createCamera(root, options) {
  const el = createMarkup(root);
  const [draw] = await Promise.all([createExposure(), el('base').decode()]);
  const paper = el('paper'),
    stock = el('stock'),
    finder = el('view'),
    focus = el('focus');
  const front = el('front'),
    back = el('back'),
    save = el('save'),
    flash = el('white'),
    touch = el('touch');
  const print = front.querySelector('canvas').getContext('2d');
  const prior = stock.querySelector('canvas').getContext('2d');
  const stamp = back.querySelector('.stamp').getContext('2d');
  const display = el('window').getContext('2d');
  const camera = el('housing'),
    fire = el('fire'),
    prev = el('prev'),
    next = el('next');
  let manual = false,
    reduced = options.reduced;
  let view = frameFor(0),
    photo = frameFor(0),
    previous = frameFor(2),
    oldView,
    lastDemo;
  let now = 0,
    age = 9,
    boost = 0,
    flip = 0,
    reverse = false,
    photoTime = 0,
    priorTime = 0;
  let transit = 1,
    direction = 1,
    shutterCount = 1,
    focusTime = -1,
    fx = 0.5,
    fy = 0.5;
  let d = null,
    tx = 0,
    ty = 0,
    twist = 0,
    vx = 0,
    vy = 0,
    va = 0,
    dirty = true;
  let prevFrame = '',
    printFrame = '',
    lastHint = '';
  function describe() {
    if (!manual) return;
    const hint =
      age < 1.12
        ? 'The print is coming out.'
        : reverse
          ? 'Tap the paper to turn it back.'
          : age + boost < 2.58
            ? 'Shake the print to develop it faster.'
            : shutterCount > 1
              ? 'Tap the print to flip and save it.'
              : 'Tap the view to zoom. Press the shutter.';
    if (hint !== lastHint) options.hint((lastHint = hint));
  }
  function screen(shot, t, from, slide = 0, dir = 1, press = 0) {
    draw(display, shot, t, 1, -dir * slide);
    if (slide > 0 && from) draw(display, from, t, 1, dir * (1 - slide));
    const f = manual ? 1 - ramp(now - focusTime, 0.1, 0.68) : press;
    const x = clamp(mix(0.5, fx, f), 0.13, 0.87),
      y = clamp(mix(0.5, fy, f), 0.16, 0.84);
    focus.style.transform = `translate(${x * 241 - 21}px,${y * 183 - 21}px) scale(${1 - 0.22 * f})`;
    focus.style.color = f > 0.53 ? '#ffe598' : '#fff';
  }
  function feed(shot, oldShot, clock, capture, oldCapture, pose) {
    const { y, angle, bend, develop } = pose;
    stock.hidden = pose.old >= 1;
    if (!stock.hidden) {
      const key = frameID(oldShot, oldCapture);
      if (prevFrame !== key) {
        draw(prior, oldShot, oldCapture);
        prevFrame = key;
      }
      stock.style.transform = `translate(${-392 * pose.old}px,-25px) rotate(${-15 * pose.old}deg)`;
    }
    // Keep a fully developed shot distinct from a rounded, almost-clear frame.
    const key =
      frameID(shot, capture) + '|' + (develop === 1 ? 'complete-' + shutterCount : develop.toFixed(4));
    if (printFrame !== key) {
      draw(print, shot, capture, develop);
      print.canvas.dataset.scene = shot.index;
      printFrame = key;
      if (develop >= 1) {
        stamp.drawImage(print.canvas, 100, 41, 706, 612, 0, 0, 180, 156);
        output(back.querySelector('strong'), titles[shot.index]);
        output(
          back.querySelector('span'),
          'Frame ' + String(shutterCount).padStart(2, '0') + ' · ' + shot.zoom.toFixed(1) + '×'
        );
      }
    }
    paper.style.transform = `translate3d(${tx}px,${y + ty}px,0px) rotateZ(${angle + twist}deg) rotateX(${bend + 0.075 * ty}deg) rotateY(${flip * 180 + tx * 0.13}deg)`;
    paper.style.transformOrigin = flip > 0 ? '50% 50%' : '50% 95%';
    el('printer').style.setProperty('--shade', clamp((y + 24) / 24));
    front.inert = flip > 0.5 || clock < 1.03;
    back.inert = flip <= 0.5;
    flash.style.opacity = clock < 0 ? 0 : pose.flash;
    camera.style.transform = `translateY(${(clock < 0 ? 0 : pose.flash) * -2.5}px)`;
    fire.style.setProperty('--down', pose.press);
    fire.disabled = manual && clock < 1.06;
  }
  function model(t) {
    const demo = filmPreview(t);
    lastDemo = demo;
    const pose = printPose(demo.exposure);
    const tau = demo.elapsed;
    const press = pose.press;
    const tShot = demo.photo.index * 4 + 0.52;
    screen(demo.shot, t, demo.next, demo.move, 1, press);
    feed(demo.photo, demo.previous, demo.exposure, tShot, demo.previous.index * 4 + 0.52, pose);
    next.style.setProperty('--down', demo.advance);
    const advance = tau > 3.05;
    touch.style.transform = advance ? 'translate(292px,738px)' : 'translate(189px,743px)';
    touch.style.opacity = advance
      ? ramp(tau, 3.2, 3.35) * (1 - ramp(tau, 3.51, 3.73))
      : ramp(tau, 0.24, 0.43) * (1 - ramp(tau, 0.55, 0.81));
  }
  function startManual() {
    manual = true;
    now = 0;
    age = 9;
    boost = 0;
    shotReset();
    previous = frameFor(2);
    view = frameFor(0);
    photo = { ...view };
    oldView = null;
    transit = 1;
    shutterCount = 1;
    photoTime = priorTime = 0;
    touch.style.opacity = 0;
    next.style.setProperty('--down', 0);
    lastHint = '';
    describe();
  }
  function shotReset() {
    reverse = false;
    flip = tx = ty = twist = vx = vy = va = 0;
    d = null;
    focusTime = -1;
    fx = fy = 0.5;
    dirty = true;
  }
  function stopManual() {
    manual = false;
    shotReset();
    fire.disabled = false;
  }
  function own() {
    if (manual) return;
    const origin = lastDemo;
    options.requestManual();
    if (!origin) return;
    view = { ...origin.shot };
    now = origin.photo.index * 4 + origin.elapsed;
    photo = { ...(origin.exposure < 0.9 ? origin.previous : origin.photo) };
    photoTime = photo.index * 4 + 0.52;
    dirty = true;
  }
  function shoot() {
    own();
    if (age < 1.06) return;
    shotReset();
    previous = photo;
    priorTime = photoTime;
    photo = { ...view };
    photoTime = now;
    shutterCount++;
    age = reduced ? 3 : 0;
    boost = 0;
    transit = 1;
    describe();
  }
  function change(dir) {
    own();
    oldView = view;
    direction = dir;
    view = frameFor((view.index + dir + 3) % 3);
    transit = reduced ? 1 : 0;
    focusTime = -1;
    dirty = true;
  }
  fire.onclick = shoot;
  prev.onclick = () => change(-1);
  next.onclick = () => change(1);
  function zoomAt(x, y) {
    setZoom(view, view.zoom > 1.2 ? 1 : 1.7, x, y);
    focusTime = now;
    fx = x;
    fy = y;
    dirty = true;
  }
  function flipOver() {
    own();
    if (age < 1.03) return;
    boost = 3;
    reverse = !reverse;
    if (reduced) flip = reverse ? 1 : 0;
    dirty = true;
    describe();
  }
  const start = (e, area) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('.cam-save')) return;
    own();
    if (area === 'paper' && age < 1.02) return;
    const box = root.getBoundingClientRect();
    d = {
      area,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      move: 0,
      px: e.clientX,
      py: e.clientY,
      r: 400 / box.width,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  paper.onpointerdown = (e) => start(e, 'paper');
  finder.onpointerdown = (e) => start(e, 'frame');
  root.onpointermove = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = (e.clientX - d.px) * d.r,
      dy = (e.clientY - d.py) * d.r;
    d.move += Math.hypot(dx, dy);
    d.px = e.clientX;
    d.py = e.clientY;
    if (d.area === 'frame') {
      compose(view, dx / 241, dy / 183);
      transit = 1;
    } else {
      if (!reduced) {
        tx = clamp((d.px - d.x) * d.r, -56, 56);
        ty = clamp((d.py - d.y) * d.r, -54, 19);
        twist = clamp(tx * 0.118 + dx * 0.28, -12, 12);
        vx = clamp(dx * 20, -280, 280);
        vy = clamp(dy * 22, -260, 260);
        va = clamp(dx * 3, -80, 80);
      }
      boost += Math.hypot(dx, dy) * 0.009;
    }
    dirty = true;
  };
  const end = (e, cancel = false) => {
    if (!d || e.pointerId !== d.id) return;
    if (!cancel && d.move < 6) {
      if (d.area === 'paper') flipOver();
      else {
        const b = finder.getBoundingClientRect();
        zoomAt((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
      }
    }
    d = null;
    dirty = true;
  };
  root.onpointerup = (e) => end(e);
  root.onpointercancel = (e) => end(e, true);
  root.onlostpointercapture = (e) => end(e, true);
  el('hit').onclick = (e) => {
    if (e.detail === 0) flipOver();
  };
  finder.onclick = (e) => {
    if (e.detail === 0) {
      own();
      zoomAt(0.5, 0.5);
    }
  };
  save.onclick = (e) => {
    e.stopPropagation();
    exportPrint(print.canvas);
  };
  back.onkeydown = (e) => {
    if (e.key === 'Escape') {
      flipOver();
      el('hit').focus();
    }
  };
  function update(delta) {
    if (!dirty && reduced) return;
    dirty = false;
    if (!reduced) now += delta;
    age += delta;
    transit = clamp(transit + delta / 0.35);
    const k = 1 - Math.exp(-delta * 12.6);
    flip = mix(flip, Number(reverse), k);
    if (Math.abs(flip - Number(reverse)) < 0.0005) flip = Number(reverse);
    if (!d && !reduced && (vx || vy || va || tx || ty || twist)) {
      const dt = Math.min(0.032, delta),
        drag = Math.exp(-dt * 18);
      vx = (vx - tx * 365 * dt) * drag;
      tx += vx * dt;
      vy = (vy - ty * 355 * dt) * drag;
      ty += vy * dt;
      va = (va - twist * 362 * dt) * drag;
      twist += va * dt;
    }
    if (transit < 1) screen(oldView, now, view, ramp(transit, 0, 1), direction);
    else screen(view, now);
    const pose = printPose(age, boost);
    feed(photo, previous, age, photoTime, priorTime, pose);
    describe();
  }
  return {
    render: model,
    startManual,
    stopManual,
    update,
    setReducedMotion(value) {
      reduced = value;
      dirty = true;
      if (value) {
        age = 3;
        flip = +reverse;
        transit = 1;
      }
    },
  };
}

import * as T from 'three';
import { dogAt, manualDog, dogView, across, aligned, fits } from './dog-motion.js';
import { createYard, shadowFactory } from './dog-yard.js';
import { pastureViewport } from './pasture.js';
import { puppy } from './retriever.js';
import { clamp, ease } from './flock.js';

function yard(host) {
  const view = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  view.localClippingEnabled = true;
  const canvas = view.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-282, 282, 212, -212, 1, 2800);
  scene.add(new T.HemisphereLight(0xfff9ee, 0xf7d6b6, 1.82));
  const sun = new T.DirectionalLight(0xfffaf1, 2.14);
  sun.position.set(-270, 510, -205);
  scene.add(sun);
  const fill = new T.DirectionalLight(0xfff4de, 0.42);
  fill.position.set(80, 150, 310);
  scene.add(fill);
  const shadow = shadowFactory(scene);
  const yard = createYard(scene, shadow),
    dog = puppy(scene, shadow);
  const sizeViewport = pastureViewport(host, view, camera);
  return (s, v) => {
    sizeViewport();
    const z = (212 - v.ground) / (v.zoom * 0.4);
    camera.position.set(v.center, 400, z + Math.sqrt(840000));
    camera.lookAt(v.center, 0, z);
    camera.zoom = v.zoom;
    camera.updateProjectionMatrix();
    yard(s);
    dog(s);
    view.render(scene, camera);
  };
}

const labels = {
  ready: 'Drag the stick until it’s level, or tap the dog',
  drag: 'Keep turning the stick',
  aligned: 'Let go to send him through',
  sit: 'Tap to give him a treat',
  snack: 'Good boy!',
  bump: 'Bonk! Try a longer drag',
  pass: 'Here he goes…',
};

export function createGoodBoy(host, { hint, requestManual, reduced }) {
  host.innerHTML = `<svg viewBox="0 0 564 424" aria-hidden="true">
  <g class="lettering"><text x="54" y="302">Loading</text><text x="508" y="302" text-anchor="end">0%</text></g>
  <g class="impact" stroke="#ed632f" stroke-width="3.7" stroke-linecap="round" fill="none"><path d="M-6-11l-7-13 M-12-4l-12-4 M-12 6l-13 4 M-6 11l-7 13"/></g>
  <path class="puzzle" d="M-7-5C-7-15 9-15 9-6Q9-2 5 0T1 6M1 14v.15" fill="none" stroke="#784524" stroke-width="6" stroke-linecap="round"/>
  <path class="love" d="M0 11C-34-11-7-25 0-12C8-25 33-11 0 11" fill="#e45044"/>
  <g class="sparkles" fill="#fff9bb"><path d="M0-17Q2-1 14 0Q2 1 0 17Q-2 1-14 0Q-2-1 0-17 M-35 9Q-34 17-27 18Q-34 19-35 27Q-36 19-43 18Q-36 17-35 9 M38-2Q39 10 48 11Q39 12 38 24Q37 12 28 11Q37 10 38-2"/></g></svg>`;
  const label = host.querySelector('.lettering'),
    pct = label.lastElementChild;
  const marks = ['impact', 'puzzle', 'love', 'sparkles'].map((key) =>
    host.querySelector('.' + key)
  );
  const draw = yard(host);
  let mode = null,
    clock = 0,
    age = 0,
    angle = across,
    drag = null,
    last = 0;
  function paint() {
    if (!host.clientWidth) return;
    const s = mode ? manualDog(clock, mode, age, angle) : dogAt(last);
    const v = dogView(s);
    draw(s, v);
    const value = s.percent + '%';
    if (pct.textContent !== value) pct.textContent = value;
    label.setAttribute('transform', 'translate(0 ' + s.close * 43 + ')');
    function pop(i, x, y, amount, rotation = 0) {
      const el = marks[i];
      if (amount <= 0) {
        el.setAttribute('display', 'none');
        return;
      }
      el.removeAttribute('display');
      el.setAttribute(
        'transform',
        'translate(' +
          (282 + (x - v.center) * v.zoom) +
          ' ' +
          (v.ground - y * v.zoom) +
          ') rotate(' +
          rotation +
          ') scale(' +
          amount +
          ')'
      );
    }
    pop(0, 419, 66, Math.sin(Math.PI * clamp(s.hit / 0.43)) * 1.45, 12);
    const puzzled = mode ? 0 : ease(5.84, 6.1, s.t) - ease(6.81, 7.08, s.t);
    pop(1, s.x + 57, 105 + 2 * Math.sin(s.t * 5), puzzled * 1.17, 17);
    pop(2, s.x + 57, 88 + age * 21, s.delight * 1.4, -15);
    pop(3, 465, 147, s.flash * 1.2);
  }
  function say(text) {
    host.setAttribute('aria-label', text || 'Drag the stick or tap the dog');
    hint(text);
  }
  function begin(next) {
    mode = next;
    age = 0;
    if (reduced) {
      if (next === 'sit') age = 1;
      if (next === 'pass') age = 2.39;
      if (next === 'bump' || next === 'snack') mode = 'ready';
    }
    say(mode === 'pass' && reduced ? 'He made it! Tap to play again' : labels[mode]);
    paint();
  }
  function reset() {
    angle = across;
    drag = null;
    clock = 0;
    begin('ready');
  }
  function tap() {
    if (!mode) requestManual();
    if (mode === 'pass' && age >= 1.8) reset();
    else if (mode === 'sit') begin('snack');
    else if (mode === 'ready' || mode === 'bump') begin('sit');
  }
  function release() {
    if (fits(angle)) begin('pass');
    else {
      angle = across;
      begin('bump');
    }
  }
  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    if (!mode) requestManual();
    if (!['ready', 'sit', 'pass'].includes(mode)) return;
    host.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle };
  });
  host.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || !['ready', 'drag'].includes(mode)) return;
    const distance = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    if (distance < 5 && mode !== 'drag') return;
    mode = 'drag';
    angle = Math.min(
      aligned,
      drag.angle + ((aligned - across) * distance) / (host.clientWidth * 0.18)
    );
    const nextLabel = labels[fits(angle) ? 'aligned' : 'drag'];
    if (host.getAttribute('aria-label') !== nextLabel) say(nextLabel);
    paint();
  });
  host.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    if (mode === 'drag') release();
    else tap();
  });
  host.addEventListener('lostpointercapture', () => {
    if (drag && mode === 'drag') reset();
    drag = null;
  });
  host.addEventListener('keydown', (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    )
      return;
    e.preventDefault();
    if (!mode) requestManual();
    if (mode !== 'ready') return;
    angle = Math.min(aligned, angle + 0.24);
    if (fits(angle)) release();
    else {
      say('Keep pressing an arrow to turn the stick');
      paint();
    }
  });
  host.addEventListener('click', (e) => {
    if (e.detail === 0) tap();
  });
  new ResizeObserver(paint).observe(host);
  return {
    render(t) {
      last = t;
      paint();
    },
    startManual: reset,
    stopManual() {
      drag = mode = null;
      say('');
    },
    update(dt) {
      if (!mode || reduced) return;
      if (mode === 'pass' && age < 1.9 && age + dt >= 1.9) say('He made it! Tap to play again');
      clock += dt;
      age += dt;
      if ((mode === 'snack' && age >= 1.5) || (mode === 'bump' && age >= 0.85)) begin('ready');
      else if (mode !== 'pass' || age < 3) paint();
    },
    setReducedMotion(on) {
      reduced = on;
      if (on && mode) begin(mode);
    },
  };
}

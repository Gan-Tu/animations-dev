import { createWorld } from './tea-world.js';
import { createPours } from './pours.js';
import { preview, stateAt, teas, clamp, mix, ramp } from './timeline.js';

function droplets(ctx, p, origin) {
  const t = p.stream,
    milk = p.kind === 'milk',
    size = p.width * p.scale;
  const x = p.x - (milk ? 0.283 * size : 0),
    y = p.y + (milk ? 0.21 : 0.303) * size;
  const ex = origin[0] * 138 + 200,
    ey = origin[1] * 138 + 444;
  ctx.clearRect(0, 200, 400, 680);
  if (milk && t >= -0.06 && t < 0.94) {
    const appear = ramp(t, -0.06, 0.08),
      finish = ramp(t, 0.765, 0.94);
    const thick = (1 - ramp(t, 0.643, 0.89)) * (4.4 + 0.7 * Math.sin(17 * t)) + 1.2;
    const startX = mix(x, ex, finish),
      startY = mix(y, ey, finish);
    const tx = mix(x, ex, appear),
      ty = mix(y, ey, appear);
    const u = ctx.createLinearGradient(x, y, ex, ey);
    u.addColorStop(0, '#fffbef');
    u.addColorStop(0.5, '#fffcf2');
    u.addColorStop(1, '#fff3dce8');
    ctx.save();
    ctx.fillStyle = u;
    ctx.beginPath();
    ctx.moveTo(startX - thick, startY - thick);
    ctx.quadraticCurveTo(
      (startX + tx) * 0.5 - 6.3,
      (startY + ty) * 0.5 - thick - 3,
      tx - thick * 0.63,
      ty - thick * 0.6
    );
    ctx.lineTo(tx + thick * 0.63, ty + thick * 0.64);
    ctx.quadraticCurveTo(
      (startX + tx) * 0.5 - 0.8,
      (startY + ty) * 0.5 + thick - 3,
      startX + thick,
      startY + thick
    );
    ctx.fill();
    ctx.globalAlpha = appear * (1 - finish);
    for (let i = 1; i <= 7; i++) {
      const s = (i + 1.8 * t) % 1,
        a = 2.39 * i + 3.1 * t;
      ctx.fillStyle = '#fff7e993';
      ctx.beginPath();
      ctx.arc(tx + Math.sin(a) * s * 9, ty + Math.cos(a) * s * 12, 2 + 3 * s, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
  } else if (!milk && t >= -0.166 && t <= 0.68) {
    for (let i = 0; i < 4; i++) {
      const f = (t + 0.158 - i * 0.15) / 0.184;
      if (f < 0 || f > 1) continue;
      const dx = mix(x, ex, f) + Math.sin(i * 46 + 1) * 3.6 * f;
      const dy = mix(y - 4, ey + 8, f * f);
      const r = (2.95 + 0.77 * Math.sin(i * 4.52)) * Math.min(1, 0.1 + 6 * f);
      const glass = ctx.createRadialGradient(dx + 0.6 * r, dy + 0.4 * r, 0, dx, dy, 1.14 * r);
      glass.addColorStop(0, '#ffffffc2');
      glass.addColorStop(0.65, '#ded9b479');
      glass.addColorStop(1, '#231a266b');
      ctx.fillStyle = glass;
      ctx.strokeStyle = '#ffffffbc';
      ctx.lineWidth = 0.86;
      ctx.beginPath();
      ctx.ellipse(dx, dy, r, 1.36 * r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(dx - 0.38 * r, dy - 0.64 * r, 0.38 * r, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }
  }
}

function layoutTea(root) {
  root.innerHTML = `
    <div class="counter"><span>0</span><i>:</i><span>00</span></div><div class="saying"></div>
    <div class="saucer"></div><div class="handle"></div><div class="rim"></div>
    <canvas class="world" width="800" height="1360" aria-hidden="true"></canvas>
    <button class="drink" aria-label="Tea cup"></button>
    <div class="leaves">${teas.map((t) => `<button class="leaf" aria-label="Brew ${t.name}" title="${t.name}"></button>`).join('')}</div>
    <canvas class="spout" width="800" height="1360" aria-hidden="true"></canvas>
    <button class="add-in" aria-label="Add lemon"><canvas width="320" height="320" aria-hidden="true"></canvas></button>
    <div class="gesture" aria-hidden="true"></div>`;
  return (name) => root.querySelector('.' + name);
}
const setText = (el, t) => {
  if (el.textContent !== t) el.textContent = t;
};
export async function createTea(root, options) {
  const find = layoutTea(root);
  const digits = find('counter'),
    title = find('saying'),
    add = find('add-in'),
    cup = find('drink');
  const leaves = find('leaves'),
    touch = find('gesture');
  const flow = find('spout').getContext('2d');
  flow.setTransform(2, 0, 0, 2, 0, -400);
  const world = createWorld(find('world'));
  const renderProp = createPours(find('add-in canvas'));
  const renderWorld = await world;
  let manual = false,
    reduced = options.reduced;
  let phase = 'choose',
    selection = 0,
    elapsed = 0,
    clock = 0,
    action,
    finish,
    spin = 0,
    velocity = 0,
    focus,
    disturbance = 0;
  let drag = null,
    hover = null,
    spout = null,
    lastFrame,
    previousProp = '',
    wasPouring = false,
    orbit = [0, 0];
  let dirty = true,
    poured = false;
  const format = (kind) => (kind === 1 ? 'Pour milk' : 'Squeeze lemon');

  function paint(s) {
    lastFrame = s;
    setText(digits.firstElementChild, String(Math.floor(s.seconds / 60)));
    setText(digits.lastElementChild, String(s.seconds % 60).padStart(2, '0'));
    setText(title, s.text);
    title.style.opacity = s.textOpacity;
    renderWorld(s);
    const prop = s.prop;
    add.hidden = !prop.visible;
    add.disabled = !prop.visible || (manual && phase === 'mixing');
    if (prop.visible) {
      add.setAttribute('aria-label', format(s.type));
      const id = [prop.kind, prop.turn.toFixed(4), prop.squeeze.toFixed(4)].join(':');
      if (id !== previousProp || add.style.transform === '') {
        renderProp(prop.kind, prop.turn, prop.squeeze);
        previousProp = id;
      }
      const scale = (prop.width * prop.scale) / 118;
      add.style.transform = `translate3d(${prop.x - 59}px,${prop.y - 59}px,0) scale(${scale})`;
    }
    const pouring = prop.visible && prop.stream > -0.18 && prop.stream < 1;
    if (pouring || wasPouring) droplets(flow, prop, s.origin);
    wasPouring = pouring;
    const v = s.ingredients;
    leaves.hidden = v < 0.01;
    leaves.style.transform = `translate3d(0,${(1 - v) * 124}px,0) scale(${0.88 + 0.12 * v})`;
    leaves.style.opacity = clamp(v * 1.5);
    leaves.inert = v < 0.45;
    if (s.touch && s.touch.a > 0.005) {
      touch.style.opacity = s.touch.a;
      touch.style.transform = `translate3d(${s.touch.x - 17.5}px,${s.touch.y - 17.5}px,0)`;
    } else touch.style.opacity = '0';
  }
  function change(next) {
    dirty = true;
    phase = next;
    const milk = selection === 1;
    const hint = {
      choose: 'Pick a tea to start.',
      steep: 'Drag in the cup to stir.',
      ready: milk ? 'Tap or drag the milk jug to pour.' : 'Tap or drag the lemon to squeeze.',
      mixing: milk ? 'Watch the milk swirl in.' : 'Watch the color change.',
      drink: 'Drag to stir, then tap the cup to drink.',
      empty: 'Pick another tea.',
    };
    options.hint(hint[phase]);
    const aria = {
      choose: 'Brew butterfly pea tea',
      steep: 'Stir the tea',
      ready: format(selection),
      mixing: 'Stir the tea',
      drink: 'Drink the tea',
      empty: 'Finish',
    };
    cup.setAttribute('aria-label', aria[phase]);
  }
  function startManual() {
    manual = true;
    elapsed = clock = spin = velocity = disturbance = selection = 0;
    orbit = [0, 0];
    focus = [0, 0];
    drag = spout = hover = null;
    action = finish = undefined;
    poured = false;
    change('choose');
  }
  function brew(type) {
    selection = type;
    elapsed = clock = spin = velocity = disturbance = 0;
    orbit = [0, 0];
    focus = [0, 0];
    if (reduced) elapsed = 2.38;
    hover = spout = null;
    action = finish = undefined;
    poured = false;
    change(reduced ? 'ready' : 'steep');
  }
  function mixTea(dropPoint = null) {
    if (phase !== 'ready' && phase !== 'drink') return;
    poured = phase === 'drink';
    spout = dropPoint;
    action = reduced ? 2.34 : dropPoint ? 0.452 : 0;
    change(reduced ? 'drink' : 'mixing');
  }
  function sip() {
    if (phase !== 'drink') return;
    if (reduced) {
      startManual();
      return;
    }
    finish = 0;
    change('empty');
  }
  function takeControl() {
    if (manual) return;
    const demo = lastFrame;
    options.requestManual();
    if (demo.drain >= 0.6) return;
    selection = demo.type;
    clock = elapsed = demo.clock;
    action = demo.prop.stream + (selection === 1 ? 0.625 : 0.566);
    if (action < 0) action = undefined;
    if (reduced) {
      elapsed = 2.4;
      if (action !== undefined) action = 2.34;
    }
    spin = demo.spin;
    if (action !== undefined) change(action > (selection === 1 ? 1.93 : 1.53) ? 'drink' : 'mixing');
    else change(elapsed < 2.17 ? 'steep' : 'ready');
  }
  const point = (e) => {
    const b = root.getBoundingClientRect();
    return [((e.clientX - b.x) * 400) / b.width, ((e.clientY - b.y) * 880) / b.height];
  };
  const manipulate = (e, which) => {
    if (!e.isPrimary || e.button !== 0) return;
    takeControl();
    if (which === 'add' && add.hidden) update(0);
    const p = point(e);
    drag = { which, id: e.pointerId, start: p, prev: p, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  cup.onpointerdown = (e) => manipulate(e, 'cup');
  add.onpointerdown = (e) => manipulate(e, 'add');
  root.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const p = point(e);
    if (Math.hypot(p[0] - drag.start[0], p[1] - drag.start[1]) > 6) drag.moved = true;
    if (!drag.moved) return;
    if (drag.which === 'add' && (phase === 'ready' || phase === 'drink')) {
      hover = [clamp(p[0], 48, 352), clamp(p[1] - 12, 295, 809)];
      dirty = true;
    } else if (drag.which === 'cup' && phase !== 'choose') {
      const x = p[0] - 200,
        y = p[1] - 444;
      focus = [x / 138, y / 138];
      if (!reduced) {
        const delta = (x * (p[1] - drag.prev[1]) - y * (p[0] - drag.prev[0])) / (x * x + y * y + 1360);
        spin += clamp(delta, -0.32, 0.32) * 1.4;
        velocity = clamp(velocity * 0.7 + delta * 12, -5, 5);
        disturbance = 1;
        if (phase === 'ready' || phase === 'steep') {
          const f = Math.min(1, 75 / Math.hypot(x, y));
          orbit = [x * f + 46, y * f - 36];
        }
      }
    }
    drag.prev = p;
  };
  function pressCup() {
    if (phase === 'choose') brew(0);
    else if (phase === 'ready') mixTea();
    else if (phase === 'drink') sip();
    else if (phase === 'steep') {
      velocity = 3.8;
      disturbance = 1;
    }
  }
  function release(e, cancel = false) {
    if (!drag || drag.id !== e.pointerId) return;
    if (!cancel) {
      if (drag.which === 'add') {
        if (hover) {
          const d = Math.hypot(hover[0] - 200, hover[1] - 444);
          if (d < 185) {
            const milk = selection === 1;
            const drop = [
              clamp(hover[0], milk ? 172 : 120, milk ? 301 : 275),
              clamp(hover[1], 350, 461),
            ];
            mixTea(drop);
          }
        } else mixTea();
      } else if (!drag.moved) pressCup();
    }
    hover = drag = null;
    dirty = true;
  }
  root.onpointerup = (e) => release(e);
  root.onpointercancel = (e) => release(e, true);
  root.onlostpointercapture = (e) => release(e, true);
  cup.onclick = (e) => {
    if (!e.detail) {
      takeControl();
      pressCup();
    }
  };
  add.onclick = (e) => {
    if (!e.detail) {
      takeControl();
      mixTea();
    }
  };
  Array.from(leaves.children).forEach(
    (b, i) =>
      (b.onclick = () => {
        options.requestManual();
        brew(i);
      })
  );
  function update(dt) {
    if (!dirty && (phase === 'choose' || reduced)) return;
    dirty = false;
    if (phase === 'choose') {
      paint(stateAt());
      return;
    }
    elapsed += dt;
    clock += dt;
    if (phase === 'steep' && elapsed >= 2.17) change('ready');
    if (action !== undefined) action += dt;
    if (phase === 'mixing' && action > (selection === 1 ? 2.09 : 1.66)) change('drink');
    if (phase === 'empty') {
      finish += dt;
      if (finish >= (selection === 1 ? 0.47 : 0.72)) {
        startManual();
        paint(stateAt());
        return;
      }
    }
    if (!drag) {
      orbit = orbit.map((n) => n * Math.exp(-dt * 5));
      spin += velocity * dt;
      velocity *= Math.exp(-dt * 1.94);
      disturbance *= Math.exp(-dt * 3.87);
    }
    const s = stateAt({
      type: selection,
      time: elapsed,
      action,
      finish,
      clock,
      spin,
      disturbance,
      focus,
      hover,
      spout,
      orbit,
      poured,
    });
    paint(s);
  }
  return {
    render(t) {
      paint(preview(t));
    },
    startManual,
    update,
    stopManual() {
      manual = false;
      drag = hover = null;
      cup.setAttribute('aria-label', 'Tea cup');
    },
    setReducedMotion(bool) {
      reduced = bool;
      dirty = true;
      if (reduced && manual) {
        if (phase === 'steep') {
          elapsed = 2.37;
          change('ready');
        }
        if (phase === 'mixing') {
          action = 2.3;
          change('drink');
        }
        if (phase === 'empty') startManual();
      }
    },
  };
}

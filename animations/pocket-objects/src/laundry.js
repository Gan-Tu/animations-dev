import { createWasher } from './laundry-art.js';
import { washAt, spinEnd, clingTime, finishTime, turn } from './laundry-motion.js';

// Demo time is also our manual timeline. The user winds through the first
// part, then the spring-loaded door takes over until the sock is pulled away.
export function createLaundry(host, options) {
  const { hint, requestManual } = options;
  let reduced = options.reduced,
    paint,
    previousHint;
  let t = 0,
    manual = false,
    target = 0,
    extraTurn = 0;
  let drag,
    pullX = 0,
    pullY = 0;
  const autoLabel = 'Spin the washing machine and catch the runaway sock';

  function describe() {
    const label = !manual
      ? autoLabel
      : t >= finishTime
        ? 'Tap to wash another load'
        : t >= 9.55
          ? 'Finishing the wash'
          : t >= 7.93
            ? 'Drag the sock off the screen or tap to peel it away'
            : t >= spinEnd
              ? 'Watch out for the sock!'
              : 'Drag in circles or tap to spin the drum';
    if (label === previousHint) return;
    previousHint = label;
    host.setAttribute('aria-label', label);
    hint(manual ? label : '');
  }

  function show() {
    if (!host.clientWidth) return;
    if (!paint) {
      try {
        paint = createWasher(host);
      } catch (error) {
        console.warn('Cannot start Spin Cycle', error);
        host.innerHTML =
          '<span class="compatibility">Spin Cycle needs WebGL 2. Please enable hardware acceleration to play.</span>';
        paint = () => {};
        return;
      }
    }
    const state = washAt(t);
    state.drum += extraTurn;
    if (reduced && manual) {
      state.shake = state.hop = state.bounce = 0;
      state.impact = 2;
    }
    paint(state, pullX, pullY);
  }
  function reset(at = 0) {
    drag = null;
    t = target = at;
    extraTurn = pullX = pullY = 0;
    describe();
    show();
  }
  function advance(dt) {
    if (!manual || target === t || drag) return;
    if (reduced) {
      t = target;
    } else {
      const speed = t < spinEnd ? 3.5 : 1.1;
      t = Math.min(target, t + dt * speed);
    }
    describe();
    show();
  }
  function takeControl() {
    if (manual) return;
    const time = t;
    requestManual();
    // A grab during the demo keeps the current load and its progress.
    reset(time < 7.93 ? time : time < 10.13 ? clingTime : finishTime);
    if (t >= spinEnd && t < clingTime) target = clingTime;
  }
  function wind(amount) {
    target = Math.min(spinEnd, target + amount);
    if (target >= spinEnd) target = clingTime;
  }
  function activate() {
    if (t >= finishTime) reset();
    else if (t >= 7.93) {
      target = finishTime;
      t = Math.max(t, 9.55);
    } else if (t < spinEnd) wind(spinEnd / 3);
    if (reduced) advance(0);
    describe();
  }
  function point(e) {
    const b = host.getBoundingClientRect();
    const x = (564 * (e.clientX - b.left)) / b.width;
    const y = (424 * (e.clientY - b.top)) / b.height;
    return { x, y, a: Math.atan2(y - 267, x - 262) };
  }

  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    takeControl();
    host.setPointerCapture(e.pointerId);
    const start = point(e);
    drag = { id: e.pointerId, start, moved: false, a: start.a };
  });
  host.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const p = point(e);
    const dx = p.x - drag.start.x,
      dy = p.y - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    if (t < spinEnd) {
      const delta = turn(drag.a, p.a);
      drag.a = p.a;
      // Progress works in either direction. Preserve the exact motion of the
      // user's finger even though the demo accelerates the spin over time.
      const lastAngle = washAt(t).drum + extraTurn;
      t = Math.min(spinEnd, t + Math.abs(delta) * 0.63);
      extraTurn = lastAngle + delta - washAt(t).drum;
      target = t >= spinEnd ? clingTime : t;
    } else if (t >= 7.93 && t < 9.55) {
      pullX = dx;
      pullY = -dy;
    }
    describe();
    show();
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const action = e.type === 'pointerup' && (!drag.moved || Math.hypot(pullX, pullY) >= 70);
    drag = null;
    if (action) activate();
    else {
      pullX = pullY = 0;
      if (reduced) advance(0);
      show();
    }
  }
  host.addEventListener('pointerup', release);
  host.addEventListener('lostpointercapture', release);
  host.addEventListener('pointercancel', release);
  host.addEventListener('click', (e) => {
    // Native button activation covers keyboard and assistive technology.
    if (e.detail === 0) {
      takeControl();
      activate();
    }
  });
  new ResizeObserver(() => {
    if (paint) show();
  }).observe(host);

  return {
    render(time) {
      t = time;
      describe();
      show();
    },
    startManual() {
      manual = true;
      reset();
    },
    stopManual() {
      manual = false;
      reset();
    },
    setReducedMotion(on) {
      reduced = on;
      if (on && manual) advance(0);
    },
    update: advance,
  };
}

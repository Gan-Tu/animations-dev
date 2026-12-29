import { createKitchen } from './sushi-model.js';
import { attempt, catchDelay, runner, sushiAt, sushiPlay } from './sushi-motion.js';

export function createSushi(host, options) {
  host.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 564 424"><g class="lettering"><text x="52" y="338">Loading</text><text x="512" y="338" text-anchor="end">8%</text></g></svg>';
  let paint = host.clientWidth ? createKitchen(host) : null;
  const counter = host.querySelector('text:last-child');
  let reduced = options.reduced,
    manual = false,
    aim = 0,
    time = 0,
    shot = null;
  let last = sushiAt(0),
    activePointer = null;
  const label = host.getAttribute('aria-label');

  function show(state) {
    last = state;
    if (!host.clientWidth) return;
    paint ??= createKitchen(host);
    paint(state);
    const pct = state.pct + '%';
    if (counter.textContent !== pct) counter.textContent = pct;
  }
  new ResizeObserver(() => {
    if (host.clientWidth) show(last);
  }).observe(host);
  const drawManual = () => show(sushiPlay(time, aim, shot));
  function prompt(text) {
    host.setAttribute('aria-label', text);
    options.hint(text);
  }
  function startManual() {
    manual = true;
    aim = 0;
    shot = null;
    time = 0;
    activePointer = null;
    prompt(reduced ? 'Tap the sushi to catch it' : 'Tap where the sushi is headed to catch it');
    drawManual();
  }
  function resetOrAim() {
    if (!manual) {
      const x = last.x;
      options.requestManual();
      time = Math.asin(x / 145) / 1.8;
    }
    if (shot?.win && time - shot.time >= 0.88) {
      startManual();
      return false;
    }
    return !shot;
  }
  function target(e) {
    const rect = host.getBoundingClientRect();
    aim = Math.min(156, Math.max(-156, (564 * (e.clientX - rect.left)) / rect.width - 282));
    drawManual();
  }
  function result() {
    prompt(
      shot.win
        ? 'Caught it! Tap to play again'
        : reduced
          ? 'Tap the sushi to catch it'
          : 'Almost! Aim a little ahead and tap again'
    );
  }
  function grab() {
    // Freeze the target under reduced motion, then show the result instantly.
    shot = attempt(time, aim, reduced);
    if (reduced) {
      result();
      if (shot.win) time += 1;
      else shot = null;
    }
    drawManual();
  }
  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || !resetOrAim()) return;
    activePointer = e.pointerId;
    host.setPointerCapture(activePointer);
    target(e);
  });
  host.addEventListener('pointermove', (e) => {
    if (activePointer === e.pointerId) target(e);
  });
  host.addEventListener('pointerup', (e) => {
    if (activePointer !== e.pointerId) return;
    activePointer = null;
    target(e);
    grab();
  });
  host.addEventListener('pointercancel', () => {
    activePointer = null;
  });
  host.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    if (resetOrAim()) {
      aim = Math.min(156, Math.max(-156, aim + (e.key === 'ArrowLeft' ? -1 : 1) * 16));
      drawManual();
    }
  });
  host.addEventListener('click', (e) => {
    if (e.detail === 0 && resetOrAim()) grab();
  });

  return {
    render(t) {
      show(sushiAt(t));
    },
    startManual,
    stopManual() {
      manual = false;
      activePointer = null;
      options.hint('');
      host.setAttribute('aria-label', label);
    },
    update(dt) {
      if (!manual || reduced || (shot?.win && time - shot.time >= 1.35)) return;
      const previous = time;
      time += dt;
      if (shot && previous - shot.time < catchDelay && time - shot.time >= catchDelay) result();
      if (shot && !shot.win && time - shot.time >= 0.9) shot = null;
      drawManual();
    },
    setReducedMotion(on) {
      reduced = on;
      if (on && manual) startManual();
    },
  };
}

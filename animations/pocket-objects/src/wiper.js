import { createWiperArt } from './wiper-art.js';
import { activate, advance, stroke, wiperAt } from './wiper-motion.js';

export function createWiper(host, options) {
  host.innerHTML = `<div class="wiper-unit" role="group" aria-label="Wiper controls">
    <canvas aria-hidden="true"></canvas>
    <button type="button" aria-label="Wipe once"></button>
    <button type="button" role="switch" aria-label="Auto" aria-checked="false"></button>
  </div>`;
  const unit = host.firstElementChild;
  const canvas = unit.querySelector('canvas');
  const [single, auto] = unit.querySelectorAll('button');
  let state = wiperAt(0), manual = false, reduced = options.reduced;
  let held = null, draw, scale;

  function paint() {
    const width = host.clientWidth;
    if (!width) return;
    const ratio = Math.min(6, Math.max(2, Math.ceil((width * devicePixelRatio * 1.08) / 256)));
    if (scale !== ratio) {
      scale = ratio;
      draw = createWiperArt(canvas, scale);
    }
    unit.style.transform = `scale(${state.zoom})`;
    if (auto.getAttribute('aria-checked') !== String(state.auto))
      auto.setAttribute('aria-checked', state.auto);
    if (manual) options.hint(state.auto ? 'Tap Auto to stop' : 'Tap the left button for one wipe or turn on Auto');
    if (held && !reduced) state[held] = 1;
    draw(state);
  }

  function reset() {
    manual = true;
    held = null;
    state = wiperAt(0);
    state.hand = null;
  }

  function control() {
    if (manual) return;
    // The shared player resets all scenes on takeover. Preserve the current
    // stroke and wet glass when the visitor presses a key during playback.
    const current = state;
    options.requestManual();
    state = { ...current, hand: null };
  }

  for (const key of [single, auto]) {
    key.onpointerdown = (event) => {
      if (event.button || !event.isPrimary) return;
      control();
      held = key === auto ? 'autoPress' : 'singlePress';
      paint();
    };
    key.onpointerup = key.onpointerleave = key.onpointercancel = () => {
      held = null;
    };
    key.onkeydown = (event) => {
      if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
    };
    key.onclick = () => {
      control();
      activate(state, key === auto, reduced);
      paint();
    };
  }

  return {
    render(t) {
      state = wiperAt(t);
      paint();
    },
    startManual: reset,
    stopManual() {
      held = null;
      manual = false;
    },
    update(dt) {
      // Once the static reduced-motion pose settles, only repaint on input or resize.
      if (dt && reduced && (state.auto ? state.age === stroke : state.age > stroke + 2)) return;
      advance(state, dt, reduced);
      paint();
    },
    setReducedMotion(value) {
      reduced = value;
    },
  };
}

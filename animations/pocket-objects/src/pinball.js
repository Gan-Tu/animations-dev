import { createPinballArt } from './pinball-art.js';
import { advance, flip, newTable, replay } from './pinball-motion.js';

export function createPinball(host, options) {
  host.innerHTML = `<canvas aria-hidden="true"></canvas>
    <span class="pinball-score"></span>
    <button type="button" aria-label="Left flipper" aria-keyshortcuts="ArrowLeft"></button>
    <button type="button" aria-label="Right flipper" aria-keyshortcuts="ArrowRight"></button>`;
  const canvas = host.querySelector('canvas');
  const score = host.querySelector('.pinball-score');
  const keys = [...host.querySelectorAll('button')];
  const held = [new Set(), new Set()];
  let state = newTable(), manual = false, reduced = options.reduced;
  let draw, scale, lastScore, takingOver = false;

  function paint() {
    const width = host.clientWidth;
    if (!width) return;
    const ratio = Math.min(4, Math.max(2, Math.ceil(width * devicePixelRatio / 300)));
    if (ratio !== scale) {
      scale = ratio;
      draw = createPinballArt(canvas, scale);
    }
    if (state.score !== lastScore) {
      lastScore = state.score;
      score.textContent = 'Score ' + state.score.toLocaleString('en-US');
    }
    draw(state, reduced);
  }
  document.fonts.load('280 44px Inter').then(paint);

  function release() {
    for (const inputs of held) inputs.clear();
  }
  function press(i, id) {
    if (!manual) {
      // Keep the position, score and velocity on direct takeover. The
      // player's separate Try it and Reset actions start a fresh game.
      takingOver = true;
      options.requestManual();
      takingOver = false;
    }
    if (id !== undefined) held[i].add(id);
    flip(state, i);
  }

  host.onpointerdown = (event) => {
    if (event.button !== 0) return;
    const box = host.getBoundingClientRect();
    const index = keys.indexOf(event.target);
    const i = index < 0 ? Number(event.clientX >= box.left + box.width / 2) : index;
    event.target.setPointerCapture(event.pointerId);
    press(i, event.pointerId);
  };
  host.onlostpointercapture = host.onpointerup = host.onpointercancel = (event) => {
    for (const inputs of held) inputs.delete(event.pointerId);
  };
  keys.forEach((key, i) => {
    key.onclick = (event) => {
      if (event.detail === 0) press(i);
    };
  });

  // Receive arrows before the timeline shortcuts, but leave the scene
  // picker and the focused scrubber's native keyboard controls intact.
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented ||
        !host.clientWidth || event.target.matches('input,select')) return;
    const { code } = event;
    let i = ['ArrowLeft', 'ArrowRight'].indexOf(code);
    if (code === 'Space' || code === 'Enter') i = keys.indexOf(event.target);
    if (i === -1) return;
    event.preventDefault();
    if (!event.repeat) press(i, code);
  }, true);
  document.addEventListener('keyup', (event) => {
    for (const inputs of held) inputs.delete(event.code);
  });
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);

  return {
    render(time) {
      state = replay(time, state);
      paint();
    },
    startManual() {
      release();
      manual = true;
      if (!takingOver) state = newTable();
      options.hint('Tap either side or use ← and → to flip');
    },
    stopManual() {
      release();
      manual = false;
      state = newTable();
    },
    update(dt) {
      advance(state, dt, [held[0].size, held[1].size]);
      paint();
    },
    setReducedMotion(value) {
      reduced = value;
    },
  };
}

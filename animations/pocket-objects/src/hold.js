import { instrument } from './instruments.js';
import { clamp, ramp } from './timeline.js';

const duration = 1.5;
function demo(t) {
  const first = clamp((t - 0.25) / duration, 0, 0.55) * (1 - ramp(t, 1.12, 1.65));
  const progress = first + clamp((t - 1.72) / duration);
  return {
    progress,
    held: (t > 0.25 && t < 1.13) || (t > 1.72 && t < 3.22),
    done: Math.max(0, t - 3.22),
  };
}

export function createHold(host, options) {
  const label =
    '<span><svg viewBox="0 0 24 24"><path d="M3 6h18M8 6l1-2.7Q9.3 2 11 2h2q1.7 0 2 1.3L16 6M5 6l.8 13q.2 3 3.2 3h6q3 0 3.2-3L19 6M10 11v6m4-6v6"/></svg>Hold to delete</span>';
  host.innerHTML =
    '<div><button aria-label="Hold to delete" aria-description="Hold for one and a half seconds. This is a simulation.">' +
    label +
    '<div aria-hidden="true">' +
    label +
    '<span><svg viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>Deleted</span></div></button></div>';
  const button = host.querySelector('button');
  const reset = () => ({ progress: 0, held: false, done: 0 });
  const player = instrument(options, {
    reset,
    demo,
    hint: (s) => (s.done ? 'Deleted · Demo only' : 'Press and hold · Release to cancel'),
    advance(s, dt) {
      if (s.done) {
        s.done += dt;
        if (s.done > 1.46) Object.assign(s, reset());
      } else if (s.held) {
        s.progress = Math.min(1, s.progress + dt / duration);
        if (s.progress === 1) {
          s.held = false;
          s.done = 0.001;
        }
      } else if (s.progress > 0) s.progress = Math.max(0, s.progress - dt * 3.2);
      else return false;
      return true;
    },
    draw(s, manual, reduced) {
      const check = reduced ? Number(s.done > 0) : ramp(s.done, 0, 0.23);
      const clear = ramp(s.done, 1.02, 1.44);
      button.style.transform = 'scale(' + (s.held && !reduced ? 0.957 : 1) + ')';
      button.style.setProperty('--rise', check);
      // Both labels stay aligned while the rounded leading edge crosses each glyph.
      button.firstElementChild.style.opacity = 1 - check * (1 - clear);
      button.lastElementChild.style.clipPath =
        'inset(0 ' +
        (1 - s.progress) * 100 +
        '% 0 ' +
        (clear * 100 - 35 * (1 - s.progress)) +
        '% round 99px)';
      button.setAttribute('aria-label', check > 0.5 && clear < 0.5 ? 'Deleted' : 'Hold to delete');
    },
  });
  function start() {
    const wasManual = player.manual;
    const s = player.control();
    if (!wasManual || s.done) Object.assign(s, reset());
    s.held = true;
    player.paint();
  }
  function end() {
    if (player.manual) player.control().held = false;
  }
  button.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    button.setPointerCapture(e.pointerId);
    start();
  };
  button.onlostpointercapture = button.onblur = end;
  button.onkeydown = (e) => {
    if (['Space', 'Enter'].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) start();
    }
  };
  button.onkeyup = (e) => {
    if (['Space', 'Enter'].includes(e.code)) end();
  };
  button.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener('blur', end);
  return player;
}

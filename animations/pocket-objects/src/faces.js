import { drawDelete, drawSleep, painter } from './faces-art.js';
import { facesAt, holdAt, holdDuration, idle } from './faces-motion.js';
import { clamp } from './timeline.js';

export function createFaces(host, options) {
  host.innerHTML = `
    <div class="faces-pair">
      <div><canvas aria-hidden="true"></canvas><button type="button" role="switch" aria-label="Sleepy dark mode"></button></div>
      <div><canvas aria-hidden="true"></canvas><button type="button" aria-label="Hold to delete"></button></div>
    </div>`;
  const [sleep, remove] = host.querySelectorAll('button');
  const [sleepCanvas, deleteCanvas] = Array.from(host.querySelectorAll('canvas'), painter);
  let manual = false,
    reduced = options.reduced,
    pose = facesAt(0);
  let pointer = null,
    key = null,
    hovering = false,
    pressedAt = 0;
  function paint() {
    if (!host.clientWidth) return;
    const { on, action } = pose;
    const deleted = action.phase === 'deleted';
    drawSleep(sleepCanvas, pose);
    drawDelete(deleteCanvas, action, reduced);
    if (sleep.getAttribute('aria-checked') !== String(on)) sleep.setAttribute('aria-checked', on);
    const label = deleted ? 'Undo' : 'Hold to delete';
    if (remove.getAttribute('aria-label') !== label) remove.setAttribute('aria-label', label);
    if (manual)
      options.hint(
        deleted
          ? 'Tap Undo to bring the face back'
          : 'Tap the switch or hold Delete for two seconds',
      );
  }

  function control() {
    if (manual) return;
    const { on, action } = pose;
    options.requestManual();
    pose = {
      on,
      age: 3,
      peek: 0,
      action:
        action.phase === 'holding'
          ? { phase: 'relief', age: 0, progress: action.age / holdDuration }
          : action,
    };
  }
  function begin() {
    control();
    pressedAt = performance.now();
    pose.action =
      pose.action.phase === 'deleted'
        ? { phase: 'undo', age: reduced ? 2 : 0 }
        : { phase: 'holding', age: 0 };
    paint();
  }
  // A deliberate two-second hold uses wall time, even on a slow display.
  function advanceHold() {
    pose.action = holdAt((performance.now() - pressedAt) / 1000);
    if (reduced && pose.action.phase === 'deleted') pose.action.age = 2;
  }
  function release() {
    pointer = key = null;
    if (pose.action.phase !== 'holding') return;
    advanceHold();
    if (pose.action.phase === 'deleted') {
      paint();
      return;
    }
    const progress = pose.action.age / holdDuration;
    pose.action = reduced ? idle : { phase: 'relief', age: 0, progress };
    paint();
  }
  sleep.onclick = () => {
    control();
    pose.on = !pose.on;
    pose.age = reduced ? 3 : 0;
    pose.peek = 0;
    hovering = false;
    paint();
  };
  sleep.onpointerenter = (e) => {
    hovering = e.pointerType === 'mouse';
  };
  sleep.onpointerleave = () => {
    hovering = false;
  };
  remove.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || key) return;
    remove.setPointerCapture(e.pointerId);
    begin();
    pointer = e.pointerId;
  };
  remove.onpointermove = (e) => {
    if (e.pointerId !== pointer) return;
    const box = remove.getBoundingClientRect();
    if (
      e.clientX < box.left - 12 ||
      e.clientX > box.right + 12 ||
      e.clientY < box.top - 12 ||
      e.clientY > box.bottom + 12
    )
      release();
  };
  remove.onlostpointercapture = remove.onpointercancel = remove.onpointerup = release;
  remove.onkeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat || pointer !== null || key) return;
    begin();
    key = e.key;
  };
  remove.onkeyup = (e) => {
    if (e.key === key) release();
  };
  remove.onblur = release;
  // Assistive technology can send a single activation without a hold.
  remove.onclick = (e) => {
    if (e.detail !== 0) return;
    control();
    pose.action = {
      phase: pose.action.phase === 'deleted' ? 'undo' : 'deleted',
      age: reduced ? 2 : 0,
    };
    paint();
  };
  function reset() {
    manual = true;
    pointer = key = null;
    hovering = false;
    pose = facesAt(0);
    paint();
  }
  return {
    render(t) {
      pose = facesAt(t);
      paint();
    },
    startManual: reset,
    stopManual() {
      manual = false;
      pointer = key = null;
    },
    setReducedMotion(value) {
      reduced = value;
    },
    update(dt) {
      if (!host.clientWidth) return;
      const { action } = pose;
      const peek = pose.on && hovering && pose.age > 0.8;
      if (
        dt &&
        (!pose.on || reduced) &&
        pose.age > 1 &&
        (action.phase === 'idle' || action.age >= 2) &&
        action.phase !== 'holding'
      )
        return;
      pose.age = reduced ? 3 : pose.age + dt;
      pose.peek = clamp(pose.peek + dt * (peek ? 6 : -7));
      if (action.phase === 'holding') {
        advanceHold();
      } else if (action.phase !== 'idle') {
        action.age = reduced ? 2 : action.age + dt;
        if (action.age >= 2 && action.phase !== 'deleted') pose.action = idle;
      }
      paint();
    },
  };
}

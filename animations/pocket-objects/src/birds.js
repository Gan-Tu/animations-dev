import { aviary } from './bird-wire.js';
import { birdsAt, flockTiming } from './bird-motion.js';

export function createBirdLoader(host, options) {
  host.innerHTML =
    '<span class="bird-progress" aria-hidden="true"><span>Loading</span><span>0%</span></span>';
  const text = host.querySelector('.bird-progress');
  const value = text.lastElementChild;
  const render = aviary(host);
  let time = 0,
    manual = null,
    reduced = options.reduced;
  function paint() {
    const pose = birdsAt(time, manual ?? flockTiming);
    const label = pose.percent + '%';
    if (value.textContent !== label) value.textContent = label;
    text.style.opacity = pose.opacity;
    render(pose);
  }
  function instructions() {
    const hint =
      manual.launch < Infinity
        ? 'Tap to start another flock'
        : manual.room < Infinity
          ? 'Tap to send the flock flying'
          : manual.land.length === 6
            ? 'Tap to make room for the orange bird'
            : 'Tap to call the next bird';
    options.hint(hint);
    host.setAttribute('aria-label', hint);
  }
  function reset() {
    time = 0;
    manual = { land: [], room: Infinity, launch: Infinity };
    instructions();
    paint();
  }
  function advance() {
    if (!manual) {
      const t = time;
      options.requestManual();
      time = t;
      manual.land = flockTiming.land.filter((at) => at - 0.68 <= t);
      if (t >= flockTiming.room) manual.room = flockTiming.room;
      if (t >= flockTiming.launch) manual.launch = flockTiming.launch;
    }
    if (Number.isFinite(manual.launch)) reset();
    const { land } = manual;
    if (land.length < 6) {
      const at = Math.max(time + 0.68, (land.at(-1) ?? 0) + 0.24);
      land.push(at);
      if (reduced) time = at + (land.length === 6 ? 1.02 : 0.45);
    } else if (!Number.isFinite(manual.room)) {
      manual.room = Math.max(time, land[5] + 1.28);
      if (reduced) time = manual.room + 1.7;
    } else {
      manual.launch = Math.max(time, manual.room + 1.1);
      if (reduced) time = manual.launch + 1.65;
    }
    instructions();
    paint();
  }
  host.addEventListener('click', advance);
  return {
    render(t) {
      time = t;
      paint();
    },
    startManual: reset,
    stopManual() {
      manual = null;
      host.setAttribute('aria-label', 'Take control of Birds on a Wire');
    },
    setReducedMotion(value) {
      reduced = value;
    },
    update(dt) {
      if (dt && (reduced || !manual.land.length || time > manual.launch + 1.65)) return;
      time += dt;
      paint();
    },
  };
}

import { createSheep } from './sheep.js';

const reduced = matchMedia('(prefers-reduced-motion:reduce)');
let previous = 0,
  position = reduced.matches ? 1.68 : 0,
  manual = false,
  playing = !reduced.matches,
  frame = 0;
const field = document.getElementById('flock');
const scene = createSheep(field, {
  hint() {},
  reduced: reduced.matches,
  requestManual() {
    manual = true;
    playing = false;
    scene.startManual();
    schedule();
  },
});
function display() {
  if (manual) scene.update(0);
  else scene.render(position);
}
function schedule() {
  if (!frame && !document.hidden && (manual || playing)) frame = requestAnimationFrame(tick);
}
function tick(now) {
  frame = 0;
  const dt = Math.min(0.067, (now - (previous || now)) / 1000);
  previous = now;
  if (playing) position = (position + dt) % 12;
  if (manual) scene.update(dt);
  else scene.render(position);
  schedule();
}
function toggle(restart) {
  if (manual || restart) {
    position = 0;
    scene.stopManual();
    manual = false;
    playing = false;
  }
  previous = 0;
  playing = !playing;
  display();
  schedule();
}
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return;
  if (e.code === 'Space' || e.code === 'KeyR') {
    e.preventDefault();
    if (!e.repeat) toggle(e.code === 'KeyR');
  }
});
reduced.addEventListener('change', () => {
  scene.setReducedMotion(reduced.matches);
  if (reduced.matches) playing = false;
});
document.addEventListener('visibilitychange', () => {
  previous = 0;
  schedule();
});
window.addEventListener('resize', display);
display();
schedule();

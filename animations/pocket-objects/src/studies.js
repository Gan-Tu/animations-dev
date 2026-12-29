import { studies } from '../catalog.mjs';
import { updateHead } from '../metadata.mjs';
import { setupPicker } from './picker.js';
import { labs, palette } from './studies/art.js';
import { createBackground } from './studies/background.js';
import { sequence, sequenceDuration } from './studies/motion.mjs';
import { mountProgress } from './studies/overlay.js';
import './studies/scene.css';

// Keep each renderer in its own chunk. The gallery never needs to start WebGL,
// and a user opening a book or a carton only downloads the chosen renderer.
const loaders = [
  () => import('./studies/passes.js').then((m) => m.createPasses),
  () => import('./studies/assembly.js').then((m) => m.createPath),
  () => import('./studies/shelf.js').then((m) => m.createShelf),
  () => import('./studies/float.js').then((m) => m.createFloat),
  () => import('./studies/boxes.js').then((m) => m.createBoxes),
  () => import('./studies/assembly.js').then((m) => m.createAssembly),
  () => import('./studies/network.js').then((m) => m.createNetwork),
];
const one = (selector) => document.querySelector(selector);
const stage = one('#stage');
const picker = setupPicker(studies, startScene);
const problem = one('#problem');
const background = createBackground(one('#background'), labs, palette);
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => motionPreference.matches && !motionOptIn;
const options = () => new URLSearchParams(location.search);
const initialScene = () =>
  Math.max(
    0,
    studies.findIndex((s) => location.pathname === '/' + s.slug),
  );
const cache = new Map();
const fontReady = document.fonts.load('600 40px Ins').catch(() => {});
let motionOptIn = false,
  activeIndex = 0,
  showingDetail = false,
  returnToPass = false;
let sceneIndex = -1,
  currentEffect,
  request = 0,
  elapsed = 0,
  simulation = 0,
  lastFrame;
let playing = false,
  paused = false,
  tour = false,
  step = 0,
  tourTime = 0,
  dirty = true;
let u = 0.5,
  v = 0.5;

const icons = [
  'M10 3h4v5h-4z M8 6H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2 M9 13h6m-6 4h4',
  'M3 17h4v4H3z M10 10h4v4h-4z M17 3h4v4h-4z M5 17v-5h5m4 0h5V7',
  'M3 4h4v16H3z M8 4h4v16H8z M13 5l4-1 4 15-4 1z',
  'M12 3l6 3v7l-6 3-6-3V6z M6 6l6 3 6-3 M12 9v7 M3 16l9 5 9-5',
  'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10 M7.5 5l9 4v4',
  'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  'M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M7 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M21 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M7 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M21 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M6.5 6.5l3.8 3.8m3.4 3.4 3.8 3.8m-11 0 3.8-3.8m3.4-3.4 3.8-3.8',
];
const overlay = mountProgress(stage);
overlay.element.id = 'progress';
const switcher = one('#switcher'),
  playAll = one('#sequence'),
  hold = one('#hold');
const showNumber = (n) => String(n + 1).padStart(2, '0');
const setTitle = (button, name, key) => {
  button.setAttribute('aria-label', name);
  button.title = key ? name + ' (' + key + ')' : name;
};
function paintCaption() {
  const detail = !sceneIndex && showingDetail;
  const name = sceneIndex ? studies[sceneIndex].name : labs[activeIndex].name;
  const caption = one('#word');
  let delay = 0;
  caption.replaceChildren();
  name.split(' ').forEach((word, index) => {
    if (index) caption.append(' ');
    const row = document.createElement('span');
    for (const ch of word) {
      const letter = document.createElement('i');
      letter.textContent = ch;
      letter.style.animationDelay = delay++ * 20 + 'ms';
      row.append(letter);
    }
    caption.append(row);
  });
  one('#number').textContent = sceneIndex
    ? showNumber(sceneIndex) + ' / 07'
    : showNumber(activeIndex) + ' / 09';
  stage.classList.toggle('focus', detail);
  one('#back').hidden = !detail && !returnToPass;
  setTitle(one('#back'), 'Back to passes', 'Esc');
  one('#status').textContent = playing
    ? studies[sceneIndex].name
    : name + (detail ? ', drag to spin' : '');
}
function paintControls() {
  stage.classList.toggle('paused', paused);

  playAll.setAttribute('aria-pressed', String(tour));
  playAll.querySelector('span').textContent = tour ? 'Stop' : 'Play all';
  setTitle(playAll, tour ? 'Stop sequence' : 'Play all effects', 'A');
  setTitle(hold, paused ? 'Resume motion' : 'Pause motion', 'Space');
  overlay.element.hidden = !tour;
  dirty = true;
}
const selectors = studies.map(({ tab, name }, index) => {
  const button = document.createElement('button');
  setTitle(button, name, index + 1);
  button.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    icons[index] +
    '"/></svg><span>' +
    tab +
    '</span>';
  button.onclick = () => startScene(index);
  switcher.append(button);
  return button;
});

function setRoute(index, replace = false) {
  const path = '/' + studies[index].slug + (stage.classList.contains('clean') ? '?full' : '');
  if (path !== location.pathname + location.search)
    history[replace ? 'replaceState' : 'pushState'](null, '', path);
}

function interact(index) {
  if (paused) pauseMotion();
  if (playing || tour) {
    playing = tour = false;
    paintControls();
  }
  if (Number.isInteger(index) && labs[index]) activeIndex = index;
  dirty = true;
}

const player = {
  get paused() {
    return paused;
  },
  get tour() {
    return tour;
  },
  select(index, detail) {
    activeIndex = index;
    showingDetail = detail;
    paintCaption();
  },
  openBook(k) {
    startScene(2, k);
  },
};

async function makeScene(index) {
  const [create] = await Promise.all([loaders[index](), fontReady]);
  const root = document.createElement('div');
  root.className = 'effect';
  root.hidden = true;
  one('#scenes').append(root);
  try {
    const effect = await create(root, labs, palette, interact, player);
    return { root, ...effect };
  } catch (error) {
    root.remove();
    throw error;
  }
}

async function showScene(index, bookIndex, mode = 'push') {
  const id = ++request;
  const old = sceneIndex;
  const back = returnToPass && index === 0 && !playing;
  if (currentEffect) currentEffect.root.hidden = true;
  currentEffect = null;
  sceneIndex = index;
  const study = studies[index];
  if (mode !== 'history') setRoute(index, mode === 'replace');
  updateHead(study);
  picker.value = study.slug;
  one('.compact span').textContent = study.name;
  stage.dataset.scene = index;
  stage.classList.toggle('dark', [1, 4, 6].includes(index));
  selectors.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  if (index === 0) {
    if (playing) activeIndex = 0;
    if (!back) showingDetail = false;
  }
  returnToPass = index === 2 && Number.isInteger(bookIndex);
  problem.hidden = true;
  stage.setAttribute('aria-busy', 'true');
  paintCaption();
  paintControls();
  try {
    // Cache promises as well as scenes. Quick tab switches must never mount
    // the same WebGL context twice or display a late response over a new scene.
    if (!cache.has(index)) cache.set(index, makeScene(index));
    const effect = await cache.get(index);
    if (id !== request) return;
    currentEffect = effect;
    effect.root.hidden = false;
    const reduce = reduced();
    const entrance = index === 0 && old > 0 && !back && !reduce && !(tour && step === 0);
    effect.reset(activeIndex, bookIndex, { entrance, detail: showingDetail, reduce });
    elapsed = 0;
    lastFrame = undefined;
    if (old >= 0 && old !== index && !reduce && !entrance) {
      const layer = effect.root;
      layer.getAnimations().forEach((a) => a.cancel());
      layer.animate(
        [
          { opacity: 0, transform: 'translateY(' + (old < index ? '5%' : '-5%') + ') scale(.975)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 440, easing: 'cubic-bezier(.19,.87,.26,1)' },
      );
    }
  } catch (error) {
    cache.delete(index);
    if (id !== request) return;
    currentEffect?.root.remove();
    console.error(error);
    currentEffect = null;
    problem.hidden = false;
    problem.textContent =
      index === 0
        ? 'Swinging Passes needs WebGL 2. Check graphics acceleration or choose another animation.'
        : 'This animation could not load. Try replaying it or choose another animation.';
    interact();
  } finally {
    if (id === request) {
      stage.removeAttribute('aria-busy');
      dirty = true;
    }
  }
}

function startScene(index, bookIndex, replay = false, mode = 'push') {
  if (paused) pauseMotion();
  tour = false;
  if (replay) motionOptIn = true;
  playing =
    !reduced() && !Number.isInteger(bookIndex) && (mode !== 'history' || !options().has('manual'));
  showScene(index, bookIndex, mode);
}
function playSequence() {
  if (tour) return interact();
  if (paused) pauseMotion();
  motionOptIn = playing = tour = true;
  paused = false;
  step = tourTime = 0;
  showScene(0);
}
function pauseMotion() {
  paused = !paused;
  for (const animation of stage.getAnimations({ subtree: true })) {
    if (paused && animation.playState === 'running') animation.pause();
    else if (!paused && animation.playState === 'paused') animation.play();
  }
  paintControls();
}
function backToPasses() {
  interact();
  if (sceneIndex) showScene(0);
  else currentEffect?.key('Escape');
}
function fullscreen() {
  const operation = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  operation?.catch(() => {});
}
one('#back').onclick = backToPasses;
one('#replay').onclick = () => startScene(sceneIndex, undefined, true);
playAll.onclick = playSequence;
hold.onclick = pauseMotion;
one('#expand').onclick = fullscreen;
one('#expand').hidden = !document.fullscreenEnabled;
// Let Space and Enter control the scene after a mouse click. Keyboard users retain focus.
stage.addEventListener('click', (event) => {
  if (event.detail > 0) event.target.closest('button')?.blur();
});
document.addEventListener('fullscreenchange', () =>
  setTitle(one('#expand'), document.fullscreenElement ? 'Exit full screen' : 'Full screen', 'F'),
);
motionPreference.onchange = () => {
  motionOptIn = false;
  interact();
  currentEffect?.resize?.();
};

// Let touch users find the way back without leaving controls over the scene.
let hideTimer;
function hintRestore() {
  if (!stage.classList.contains('clean')) return;
  stage.classList.add('show-restore');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => stage.classList.remove('show-restore'), 1800);
}
stage.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch') hintRestore();
});
function toggleControls() {
  stage.classList.toggle('clean');
  if (matchMedia('(hover: none)').matches) hintRestore();
  setRoute(sceneIndex, true);
}
one('#clean').onclick = one('#restore').onclick = toggleControls;
stage.addEventListener('pointermove', (event) => {
  u = event.clientX / stage.clientWidth;
  v = event.clientY / stage.clientHeight;
});
stage.addEventListener('pointerleave', () => {
  u = v = 0.5;
});
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest('select')) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('button,a')) return;
  const key = e.key.toLowerCase();
  if (/^[1-7]$/.test(key)) startScene(+key - 1);
  else if (key === 'r') startScene(sceneIndex, undefined, true);
  else if (key === 'a') playSequence();
  else if (key === 'f' && document.fullscreenEnabled) fullscreen();
  else if (key === ' ') pauseMotion();
  else if (key === 'h' || (key === 'escape' && stage.classList.contains('clean'))) toggleControls();
  else if (key === 'escape' && returnToPass) backToPasses();
  else if (['arrowleft', 'arrowright', 'escape', 'enter'].includes(key)) {
    interact();
    currentEffect?.key(e.key);
  } else return;
  e.preventDefault();
});

function advancePlayback(dt) {
  elapsed += dt;
  simulation += dt;
  if (tour) {
    tourTime += dt;
    overlay.update(tourTime / sequenceDuration);
    if (elapsed >= sequence[step][1]) {
      if (++step === sequence.length) {
        tour = playing = false;
        paintControls();
      } else {
        showScene(sequence[step][0], undefined, 'replace');
      }
    }
  }
  if (sceneIndex === 0 && !tour && elapsed > 5.55) playing = false;
}

function draw(now) {
  requestAnimationFrame(draw);
  const delta = lastFrame === undefined ? 0 : (now - lastFrame) / 1000;
  lastFrame = now;
  if (document.hidden || !currentEffect || (paused && !dirty)) return;
  dirty = false;
  const dt = paused ? 0 : Math.min(0.075, delta);
  if (!paused) advancePlayback(dt);
  if (!currentEffect) return;
  const still = reduced();
  currentEffect.frame(dt, elapsed, playing && !(tour && step > 0 && sceneIndex === 0), still);
  if (!stage.classList.contains('dark')) {
    background.frame(dt, simulation, activeIndex, u, v, sceneIndex === 0 && showingDetail, still);
  }
}
function openRoute() {
  stage.classList.toggle('clean', options().has('full'));
  if (options().has('all') && !reduced() && !tour) playSequence();
  else startScene(initialScene(), undefined, false, 'history');
}
window.addEventListener('popstate', openRoute);
window.addEventListener('resize', () => {
  currentEffect?.resize?.();
  dirty = true;
});
document.addEventListener('visibilitychange', () => {
  lastFrame = undefined;
});
openRoute();
requestAnimationFrame(draw);

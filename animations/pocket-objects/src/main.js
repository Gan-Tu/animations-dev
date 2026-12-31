import './main.css';
import { demos, products } from '../catalog.mjs';
import { updateHead } from '../metadata.mjs';
import { setupPicker } from './picker.js';
import './tea.css';
import './pills.css';
import './claw.css';
import './camera.css';
import './shore.css';
import './workout.css';
import './calendar.css';
import './faces.css';
import './weather.css';
import './birds.css';
import './wiper.css';
import './pinball.css';
import './instruments.css';
import './alarms.css';
import './cabin.css';
import './months.css';
import './widgets.css';
import './hours.css';
import './fares.css';
import './hold.css';
import './products/products.css';
const get = (id) => document.getElementById(id);
const picker = setupPicker(demos, (index) => navigate(index, false));
const field = get('field');
demos.forEach(({ name, tab, field: id }) => {
  const button = document.createElement('button');
  button.textContent = tab;
  button.setAttribute('aria-label', name);
  get('switcher').append(button);
  if (!id) return;
  const section = field.content.firstElementChild.cloneNode(true);
  section.setAttribute('aria-label', name);
  // Multi-control scenes provide their own native buttons.
  const host = document.createElement(
    ['solar', 'match', 'flock', 'dog', 'sushi', 'ufo', 'laundry', 'birds'].includes(id) ? 'button' : 'div',
  );
  host.className = 'field';
  host.id = id;
  if (products.some(product => product.field === id)) {
    section.classList.add('product-page');
    host.classList.add('product');
  }
  if (host.tagName === 'BUTTON') host.setAttribute('aria-label', 'Take control of ' + name);
  section.prepend(host);
  field.before(section);
});
const devices = [...document.querySelectorAll('.device')];
const tabs = [...get('switcher').children];
const play = get('play'),
  restart = get('restart'),
  progress = get('progress');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pairs = [...get('pairs').children];
const hasPair = (index) => index < pairs.length * 2;
const startingIndex = () => {
  const index = demos.findIndex(({ slug }) => location.pathname === '/' + slug);
  return index < 0 ? 2 : index;
};
const pairRequested = () => new URLSearchParams(location.search).has('pair');
let selected = startingIndex(),
  paired = pairRequested() && hasPair(selected),
  single = false,
  manual = false,
  playing = !reduced.matches;
let position = reduced.matches ? (selected >= 2 ? 3.18 : 2.04) : 0;
const scenes = [],
  pending = [];
let last = 0,
  frame = 0;

devices.forEach((device, i) => {
  tabs[i].setAttribute('aria-controls', device.querySelector('.scene, .field').id);
  tabs[i].onclick = () => navigate(i);
  const shell = device.querySelector('.shell');
  if (!shell) return;
  for (let k = 0; k < 4; k++) {
    const key = document.createElement('i');
    key.className = 'key';
    shell.append(key);
  }
  device.querySelector('.screen').append(get('chrome').content.cloneNode(true));
});
function navigate(i, showPair = paired, push = true) {
  showPair = showPair && hasPair(i);
  if (i === selected && paired === showPair) return;
  const sceneChanged = paired ? Math.floor(selected / 2) !== Math.floor(i / 2) : i !== selected;
  selected = i;
  paired = showPair;
  if (push) history.pushState(null, '', '/' + demos[i].slug + (paired ? '?pair' : ''));
  if (sceneChanged && playing) position = 0;
  if (sceneChanged && reduced.matches && !playing) position = i >= 2 ? 3.18 : 2.04;
  layout();
  draw(0);
  last = 0;
}
get('mode').onclick = () => navigate(selected, !paired);
pairs.forEach((el, i) => (el.onclick = () => navigate(i * 2, true)));
window.addEventListener('popstate', () => navigate(startingIndex(), pairRequested(), false));
function layout() {
  const w = document.documentElement.clientWidth,
    h = window.innerHeight;
  const insets = getComputedStyle(document.querySelector('main'));
  const padding = parseFloat(insets.paddingBottom) + parseFloat(insets.paddingTop);
  const narrow = w < 620 || (w < 760 && h > w * 1.22);
  const demo = demos[selected];
  progress.max = demo.duration ?? 12;
  position = Math.min(position, Number(progress.max));
  const isField = !!demo.field;
  single = !paired || narrow || isField;
  picker.value = demo.slug;
  document.querySelector('.compact-nav span').textContent = demo.name;
  get('mode').hidden = narrow || !hasPair(selected);
  get('mode').textContent = single ? 'Show pair' : 'Single view';
  const plain = document.querySelector('.plain');
  plain.hidden = !isField;
  plain.href = demo.field === 'flock' ? '/pocket-objects/sheep.html' : '/' + demo.slug + '?full';
  updateHead(demo);
  if (!single) document.title = pairs[Math.floor(selected / 2)].textContent + ' · Animations';
  document.body.classList.toggle('single', single);
  document.body.classList.toggle('farm', isField);
  document.body.classList.toggle(
    'full',
    isField && new URLSearchParams(location.search).has('full')
  );
  document.body.dataset.scene = demo.field || '';
  document.body.style.setProperty('--paper', demo.color || '#fff');
  document.querySelector('meta[name=theme-color]').content = demo.color || '#ffffff';
  pairs.forEach((btn, i) => btn.setAttribute('aria-pressed', i === Math.floor(selected / 2)));
  devices.forEach((device, i) => {
    device.hidden = single ? i !== selected : Math.floor(i / 2) !== Math.floor(selected / 2);
    device.classList.toggle('selected', i === selected);
    device.inert = device.hidden;
    tabs[i].setAttribute('aria-pressed', i === selected);
  });
  const controlH = 44 + Math.max(41, Math.min(50, h * 0.05));
  const available = h - padding - controlH - 52;
  const s = Math.min(
    1.18,
    Math.max(404, available - 3) / 904,
    (w - (single ? 24 : 52)) / (single ? 424 : 947)
  );
  const styles = document.documentElement.style;
  styles.setProperty('--width', 424 * s + 'px');
  styles.setProperty('--height', 904 * s + 'px');
  styles.setProperty('--zoom', s);
  styles.setProperty('--gap', 99 * s + 'px');
  devices.forEach((device, i) => {
    if (!device.hidden) loadScene(i);
  });
}
function sync() {
  document.body.classList.toggle('manual', manual);
  document.body.classList.toggle('paused', !playing);
  const on = manual ? 'Play demo' : playing ? 'Pause' : 'Play';
  play.setAttribute('aria-label', on);
  play.title = on + ' (Space)';
  restart.setAttribute('aria-label', manual ? 'Reset' : 'Replay');
  restart.title = (manual ? 'Reset' : 'Replay') + ' (R)';
}
function draw(delta) {
  if (manual) {
    scenes.forEach((s, i) => {
      if (!devices[i].hidden) s.update(delta);
    });
  } else {
    scenes.forEach((s, i) => {
      if (!devices[i].inert) s.render(position);
    });
    progress.value = position;
    progress.style.setProperty('--fill', ((position / progress.max) * 100).toFixed(2) + '%');
  }
}
function tick(now) {
  frame = 0;
  const dt = Math.min(0.05, Math.max(0, (now - (last || now)) * 0.001));
  last = now;
  if (playing) position = (position + dt) % progress.max;
  draw(dt);
  schedule();
}
function schedule() {
  if (!frame && (playing || manual) && !document.hidden) frame = requestAnimationFrame(tick);
}
function setPlaying(active) {
  if (manual) {
    scenes.forEach((s) => s.stopManual());
    manual = false;
  }
  playing = active;
  last = 0;
  sync();
  draw(0);
  schedule();
}
function startManual() {
  if (manual) return;
  playing = false;
  manual = true;
  last = 0;
  scenes.forEach((s) => s.startManual());
  sync();
  draw(0);
  schedule();
}
function toggle() {
  if (manual) position = 0;
  setPlaying(!playing);
}
function reset() {
  if (manual) {
    scenes.forEach((s, i) => {
      if (!devices[i].inert) s.startManual();
    });
    draw(0);
  } else {
    position = 0;
    setPlaying(true);
  }
}
function opts(i) {
  const label = devices[i].querySelector('.hint');
  return {
    reduced: reduced.matches,
    requestManual: startManual,
    share: shareScene,
    hint(t) {
      if (label.textContent !== t) label.textContent = t;
    },
  };
}
// Download only the scenes on screen. Reuse initialized scenes when switching
// tabs so that a half-finished print or an open compartment stays in place.
const productModules = {
  wallet: () => import('./products/wallet.js'),
  flight: () => import('./products/flight.js'),
  parcel: () => import('./products/parcel.js'),
  lock: () => import('./products/lock.js'),
};
const factories = [
  async () => (await import('./tea.js')).createTea(get('tea'), opts(0)),
  async () => (await import('./pills.js')).createPills(get('organizer'), opts(1)),
  async () => (await import('./camera.js')).createCamera(get('camera'), opts(2)),
  async () => (await import('./claw.js')).createClaw(get('claw'), opts(3)),
  async () => (await import('./paper.js')).createPaper(get('paper'), opts(4)),
  async () => (await import('./island.js')).createIsland(get('island'), opts(5)),
  async () => (await import('./workout.js')).createWorkout(get('workout'), opts(6)),
  async () => (await import('./switch.js')).createSwitch(get('solar'), opts(7)),
  async () => (await import('./switch.js')).createSwitch(get('match'), opts(8)),
  async () => (await import('./sheep.js')).createSheep(get('flock'), opts(9)),
  async () => (await import('./good-boy.js')).createGoodBoy(get('dog'), opts(10)),
  async () => (await import('./sushi.js')).createSushi(get('sushi'), opts(11)),
  async () => (await import('./ufo.js')).createUfo(get('ufo'), opts(12)),
  async () => (await import('./laundry.js')).createLaundry(get('laundry'), opts(13)),
  async () => (await import('./calendar.js')).createCalendar(get('calendar'), opts(14)),
  async () => (await import('./faces.js')).createFaces(get('faces'), opts(15)),
  async () => (await import('./weather.js')).createWeather(get('weather'), opts(16)),
  async () => (await import('./birds.js')).createBirdLoader(get('birds'), opts(17)),
  async () => (await import('./wiper.js')).createWiper(get('wiper'), opts(18)),
  async () => (await import('./pinball.js')).createPinball(get('pinball'), opts(19)),
  async () => (await import('./alarms.js')).createAlarms(get('alarms'), opts(20)),
  async () => (await import('./cabin.js')).createCabin(get('cabin'), opts(21)),
  async () => (await import('./months.js')).createMonths(get('months'), opts(22)),
  async () => (await import('./widgets.js')).createWidgets(get('widgets'), opts(23)),
  async () => (await import('./hours.js')).createHours(get('hours'), opts(24)),
  async () => (await import('./fares.js')).createFares(get('fares'), opts(25)),
  async () => (await import('./hold.js')).createHold(get('hold'), opts(26)),
  ...products.map(product => async () => {
    const { default: create } = await productModules[product.field]();
    return create(get(product.field), opts(demos.indexOf(product)));
  }),
];

async function loadScene(i) {
  if (scenes[i] || pending[i]) return;
  const device = devices[i];
  pending[i] = true;
  device.setAttribute('aria-busy', 'true');
  try {
    const scene = await factories[i]();
    scenes[i] = scene;
    if (manual) scene.startManual();
    if (!device.hidden) draw(0);
  } catch (error) {
    console.error('Could not load ' + demos[i].name, error);
    const message = document.createElement('p');
    message.className = 'compatibility';
    message.textContent =
      i === 0 || i === 4 || i === 5 || ['solar', 'match', 'flock', 'dog', 'sushi', 'laundry', 'birds'].includes(demos[i].field)
        ? 'This scene needs WebGL 2. Check hardware acceleration and reload the page.'
        : 'The scene could not load. Check your connection and reload the page.';
    device.querySelector('.scene, .field').replaceChildren(message);
  } finally {
    device.removeAttribute('aria-busy');
    pending[i] = false;
  }
}
// Keep local review links on the current server. Published aliases share
// the canonical URL, including after the user switches scenes in place.
async function shareScene() {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const url = local
    ? location.origin + '/' + demos[selected].slug
    : document.querySelector('link[rel="canonical"]').href;
  const status = document.querySelector('.share-result');
  try {
    if (navigator.share) {
      await navigator.share({ title: demos[selected].name, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    status.textContent = 'Link copied';
  } catch (error) {
    if (error.name === 'AbortError') return;
    status.textContent = url;
  }
  clearTimeout(shareTimer);
  shareTimer = setTimeout(() => { status.textContent = ''; }, 3200);
}
let shareTimer;
function init() {
  get('share').onclick = shareScene;
  layout();
  get('try').onclick = () => {
    startManual();
    if (get('try') === document.activeElement) play.focus({ preventScroll: true });
  };
  play.onclick = toggle;
  restart.onclick = reset;
  progress.addEventListener('pointerdown', () => setPlaying(false));
  progress.addEventListener('input', () => {
    position = +progress.value;
    setPlaying(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || e.target === picker) return;
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      if (!e.repeat) toggle();
    }
    if (e.code === 'KeyR') reset();
    if (
      !manual &&
      e.target !== progress &&
      e.code.startsWith('Arrow') &&
      ['Left', 'Right'].includes(e.key.slice(5))
    ) {
      e.preventDefault();
      position = Math.max(0, Math.min(progress.max, position + (e.key === 'ArrowLeft' ? -0.1 : 0.1)));
      setPlaying(false);
    }
  });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    schedule();
  });
  reduced.addEventListener('change', () => {
    scenes.forEach((s) => s.setReducedMotion?.(reduced.matches));
    if (!manual && reduced.matches) setPlaying(false);
  });
  window.addEventListener('resize', () => {
    layout();
    draw(0);
  });
  setPlaying(playing);
}
init();

import * as T from 'three';
import './sheep.css';
import { actorAt, manualActorAt, percentAt, viewAt, manualTime, manualPercent } from './flock.js';
import { createFlock, down, forward } from './sheep-model.js';
import { createPasture } from './pasture.js';

function meadow(host) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0, 0);
  const canvas = renderer.domElement;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-282, 282, 212, -212, 1, 2600);
  const soil = new T.Mesh(
    new T.PlaneGeometry(2200, 1800),
    new T.MeshBasicMaterial({ colorWrite: false })
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.set(282, -0.6, 0);
  soil.renderOrder = -10;
  scene.add(soil);
  scene.add(new T.HemisphereLight(0xfff9ee, 0xc0b4ab, 1.87));
  const sunlight = new T.DirectionalLight(0xfffffc, 2.17);
  sunlight.position.set(-300, 550, -270);
  scene.add(sunlight);
  createPasture(scene);
  const flock = createFlock(scene);
  let lastWidth = 0,
    lastScreen = 0;
  return (t, step, age, view) => {
    // Keep the 4:3 composition but draw right up to wide screen edges.
    // This also lets the flock enter from outside the design rectangle.
    const w = host.clientWidth,
      screen = document.documentElement.clientWidth;
    if (w !== lastWidth || screen !== lastScreen) {
      lastWidth = w;
      lastScreen = screen;
      const crop = Math.min(2.21, screen / w);
      const width = w * crop;
      const pixels = Math.round(
        Math.min(2290, Math.max(840, width * Math.max(1.23, window.devicePixelRatio)))
      );
      canvas.style.width = width + 'px';
      canvas.style.left = (w - width) / 2 + 'px';
      renderer.setSize(pixels, Math.round((pixels * 424) / 564 / crop), false);
      camera.left = -282 * crop;
      camera.right = 282 * crop;
      canvas.style.setProperty(
        '--sides',
        screen > width + 1
          ? 'linear-gradient(to right,transparent,black 8%,black 92%,transparent)'
          : 'linear-gradient(black,black)'
      );
    }
    const z = (212 - view.ground) / view.zoom / down;
    camera.position.set(view.center, 1000 * down, 1000 * forward + z);
    camera.lookAt(view.center, 0, z);
    camera.zoom = view.zoom;
    camera.updateProjectionMatrix();
    flock.sheep.forEach((pose, id) => {
      const s = step === null ? actorAt(id, t) : manualActorAt(id, step, age);
      pose(s, step === null ? (t > 10.41 ? t - 12 : t) : age);
    });
    flock.wool(step === 8 ? t + Math.max(0, age - 2.436) * 2.03 : t);
    renderer.render(scene, camera);
  };
}
export function createSheep(host, options) {
  const { hint, requestManual } = options;
  let paint,
    step = null,
    age = 0,
    lastTime = 0,
    reduced = options.reduced;
  host.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 564 424"><g class="lettering"><text x="52" y="262">Loading</text><text x="467" y="262" text-anchor="end">17%</text></g></svg>';
  let resize = true;
  const label = host.querySelector('g'),
    value = host.querySelector('text:last-child');
  let broken = false;
  function show(t) {
    if (broken || !host.clientWidth) return;
    lastTime = t;
    resize = false;
    if (!paint)
      try {
        paint = meadow(host);
      } catch (error) {
        console.warn('Cannot start the pasture', error);
        broken = true;
        host.innerHTML =
          '<span class="compatibility">The flock needs WebGL 2. Please enable hardware acceleration to play.</span>';
        return;
      }
    const view = viewAt(t);
    paint(t, step, age, view);
    const pct = step === null ? percentAt(t) : manualPercent(step, age);
    if (value.textContent !== pct + '%') value.textContent = pct + '%';
    label.setAttribute(
      'transform',
      'translate(282 ' + view.ground + ') scale(' + view.zoom + ') translate(' + -view.center + ' -204)'
    );
  }
  const sizeObserver = new ResizeObserver(() => {
    resize = true;
    if (paint && host.clientWidth) show(lastTime);
  });
  sizeObserver.observe(host);
  function instructions() {
    const next =
      step === 8
        ? 'Tap to start a new flock'
        : step === 7
          ? 'Tap to scatter the flock'
          : step === 6
            ? 'Tap to try the jump again'
            : step === 5
              ? 'Tap to send the last sheep'
              : 'Tap to send in a sheep';
    host.setAttribute('aria-label', next);
    hint(next);
  }
  function advance() {
    if (broken) return;
    if (step === null) {
      const t = lastTime;
      requestManual();
      step =
        t < 0.57
          ? 1
          : t < 1.05
            ? 2
            : t < 1.54
              ? 3
              : t < 2
                ? 4
                : t < 2.98
                  ? 5
                  : t < 7.41
                    ? 6
                    : t < 8.86
                      ? 7
                      : t < 11
                        ? 0
                        : 1;
    }
    step = step === 8 ? 1 : step + 1;
    age = reduced ? 3.12 : 0;
    instructions();
    show(manualTime(step, age));
  }
  host.addEventListener('click', advance);
  return {
    render(time) {
      show(time);
    },
    update(dt) {
      if (step === null || (!resize && age >= 3.12)) return;
      age = Math.min(3.12, age + dt);
      show(manualTime(step, age));
    },
    startManual() {
      step = 1;
      age = 2.32;
      instructions();
      show(0);
    },
    stopManual() {
      step = null;
      host.setAttribute('aria-label', 'Take control of the flock');
      hint('');
    },
    setReducedMotion(on) {
      reduced = on;
      if (on && step !== null) {
        age = 3.12;
        show(manualTime(step, age));
      }
    },
  };
}

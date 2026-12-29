import { illustration } from './ufo-art.js';
import { mix, poseAt, sequence, smooth, stalls, starts, target } from './ufo-motion.js';

export function createUfo(host, options) {
  host.innerHTML =
    '<canvas aria-hidden="true"></canvas>' +
    '<svg aria-hidden="true" viewBox="0 0 564 424"><g class="lettering">' +
    '<text x="52" y="342">Loading</text><text x="512" y="342" text-anchor="end">0%</text></g></svg>';
  const draw = illustration(host.querySelector('canvas'));
  const value = host.querySelector('text:last-child');
  let reduced = options.reduced;
  let manual = false,
    order = sequence.slice(),
    count = 0,
    flight = null,
    pointer = null;
  let lastTime = 0,
    clock = 0,
    x = stalls[0],
    goal = x;
  const finished = 10.57;

  function instructions() {
    const text = !manual
      ? 'Take control of the flying saucer'
      : count === 4
        ? 'Tap to bring the herd back'
        : count === 3
          ? 'Tap the last cow'
          : 'Tap a cow or drag the saucer and release';
    host.setAttribute('aria-label', text);
    options.hint(manual ? text : '');
    host.style.cursor = manual && count < 4 ? 'grab' : 'pointer';
  }

  function paint() {
    const width = host.clientWidth;
    if (!width) return;
    const t = !manual
      ? lastTime
      : count === 4
        ? finished
        : starts[count] + (flight ? Math.max(0, flight.age - flight.lead) : 0);
    const pose = poseAt(t, order, manual ? clock : lastTime);
    if (manual && count < 4 && (!flight || flight.age < flight.lead)) {
      pose.ship.x = x;
      if (!reduced) pose.ship.roll += Math.max(-0.22, Math.min(0.22, (goal - x) / 340));
    }
    draw(pose, manual ? clock : lastTime, width);
    const next = pose.percentage + '%';
    if (value.textContent !== next) value.textContent = next;
  }

  function reset() {
    manual = true;
    count = clock = 0;
    flight = pointer = null;
    order = sequence.slice();
    x = goal = stalls[0];
    instructions();
    paint();
  }

  function engage() {
    if (flight) return false;
    if (!manual) {
      const prior = poseAt(lastTime);
      options.requestManual();
      // Preserve existing captures when the viewer grabs the moving saucer.
      count = prior.cows.filter((cow) => !cow.size).length;
      if (lastTime > 10.68) count = 0;
      x = goal = prior.ship.x;
      clock = lastTime;
      instructions();
    }
    if (count === 4) {
      reset();
      return false;
    }
    return true;
  }

  function complete() {
    x = goal;
    count++;
    flight = null;
    instructions();
  }

  function capture() {
    const id = target(order, count, goal);
    order.splice(order.indexOf(id), 1);
    order.splice(count, 0, id);
    goal = stalls[id];
    flight = {
      age: 0,
      lead: Math.abs(goal - x) / 870,
      from: x,
      duration: count === 3 ? finished - starts[3] : 1.39,
    };
    if (reduced) complete();
    paint();
  }

  function steer(event) {
    const box = host.getBoundingClientRect();
    goal = Math.max(80, Math.min(484, ((event.clientX - box.left) / box.width) * 564));
    if (reduced) {
      x = goal;
      paint();
    }
  }
  host.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || pointer !== null || !engage()) return;
    pointer = event.pointerId;
    host.setPointerCapture(pointer);
    host.style.cursor = 'grabbing';
    steer(event);
  });
  host.addEventListener('pointermove', (event) => {
    if (pointer === event.pointerId) steer(event);
  });
  host.addEventListener('pointerup', (event) => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    host.style.cursor = 'grab';
    steer(event);
    capture();
  });
  host.addEventListener('lostpointercapture', (event) => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    instructions();
  });
  host.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (pointer !== null || !engage()) return;
    const remaining = order
      .slice(count)
      .map((id) => stalls[id])
      .sort((a, b) => a - b);
    if (event.key === 'ArrowLeft') remaining.reverse();
    goal =
      remaining.find((left) => (event.key === 'ArrowLeft' ? left < goal : left > goal)) ?? remaining[0];
    if (reduced) x = goal;
    paint();
  });
  // Native button activation handles Enter, Space and assistive technology.
  host.addEventListener('click', (event) => {
    if (event.detail === 0 && pointer === null && engage()) capture();
  });

  new ResizeObserver(paint).observe(host);
  instructions();
  return {
    render(time) {
      lastTime = time;
      paint();
    },
    startManual: reset,
    stopManual() {
      manual = false;
      pointer = flight = null;
      order = sequence.slice();
      instructions();
    },
    update(dt) {
      if (!manual || reduced) return;
      clock = (clock + dt) % 12;
      if (flight) {
        flight.age += dt;
        x = flight.lead ? mix(flight.from, goal, smooth(0, flight.lead, flight.age)) : goal;
        if (flight.age >= flight.lead + flight.duration) complete();
      } else {
        x = mix(x, goal, 1 - Math.exp(-dt * 21));
      }
      paint();
    },
    setReducedMotion(on) {
      reduced = on;
      if (reduced) {
        if (flight) complete();
        x = goal;
        paint();
      }
    },
  };
}

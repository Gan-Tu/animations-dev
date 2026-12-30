import { clamp, mix, ramp } from './timeline.js';
import { createMachine } from './workout-art.js';
import {
  attachments,
  tools,
  rack,
  newWorkout,
  workoutAt,
  pinAt,
  snapWeight,
  plateY,
  readout,
  detail,
  pull,
  finishSet,
  chooseExercise,
} from './workout-motion.js';

// Leave unchanged digits in place when the unit rolls into a rep count.
function counter(root) {
  const [fixed, old, current] = root.children;
  let last;
  return (pose) => {
    const text = readout(pose);
    const from = pose.roll?.from || text;
    const key = from + '|' + text;
    if (key !== last) {
      let i = 0;
      while (i < text.length && from[i] === text[i]) i++;
      fixed.textContent = text.slice(0, i);
      old.textContent = from.slice(i);
      current.textContent = text.slice(i);
      root.classList.toggle('compact-count', text.length > 8);
      last = key;
    }
    const p = ramp(pose.roll?.progress ?? 1, 0, 1);
    old.style.transform = 'translateY(' + -110 * p + '%)';
    current.style.transform = 'translateY(' + 110 * (1 - p) + '%)';
  };
}

function sessionPanel(panel, view, state) {
  const sets = state.sets.slice();
  if (state.reps) sets.push({ tool: state.tool, weight: state.weight, reps: state.reps });
  const total = sets.reduce((n, set) => n + set.weight * set.reps, 0);
  const stats = view === 'Stats';
  const title = stats ? 'Weight lifted' : 'This workout';
  const count = stats
    ? total.toLocaleString('en-US') + ' lb'
    : sets.length + ' set' + (sets.length === 1 ? '' : 's');
  const rows = stats
    ? tools.map((tool) => {
        const volume = sets
          .filter((s) => s.tool === tool)
          .reduce((n, s) => n + s.weight * s.reps, 0);
        return `<li><span>${attachments[tool].exercise}</span><b>${volume.toLocaleString('en-US')} lb</b>
      <div><i style="width:${total ? (100 * volume) / total : 0}%"></i></div></li>`;
      })
    : sets.reverse().map(
        ({ tool, weight, reps }, i) =>
          `<li><span>${attachments[tool].exercise}${!i && state.reps ? ' <small>In progress</small>' : ''}</span>
      <b>${weight} lb × ${reps}</b></li>`,
      );
  panel.innerHTML = `<h2>${title}</h2><strong>${count}</strong>
    <ol>${rows.join('')}</ol>
    ${sets.length ? '' : '<p>Pull a grip on the Lift tab to start your first set.</p>'}`;
}

export function createWorkout(host, options) {
  host.innerHTML = `
    <div class="lift-view">
      <canvas aria-hidden="true"></canvas>
      <h2></h2>
      <button class="lift-count" type="button">
        <span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>
      </button>
      <p class="lift-detail"></p>
      <div class="lift-stack" role="slider" tabindex="0" aria-orientation="vertical"
        aria-label="Weight in pounds" aria-valuemin="15" aria-valuemax="180"></div>
      <button class="lift-grip" type="button"></button>
      <button class="lift-slot" type="button"></button>
      <button class="lift-slot" type="button"></button>
    </div>
    <div class="lift-session" hidden></div>
    <nav aria-label="Workout">
      <button type="button">Lift</button>
      <button type="button">Sets</button>
      <button type="button">Stats</button>
    </nav>`;
  const find = (selector) => host.querySelector(selector);
  const draw = createMachine(find('canvas'));
  const title = find('h2'),
    summary = find('.lift-detail');
  const viewport = find('.lift-view'),
    panel = find('.lift-session');
  const grip = find('.lift-grip'),
    stack = find('.lift-stack'),
    count = find('.lift-count');
  const slots = [...host.querySelectorAll('.lift-slot')],
    tabs = [...host.querySelectorAll('nav button')];
  const rollDigits = counter(count);
  let state = newWorkout(),
    shown,
    manual = false,
    reduced = options.reduced;
  let drag = null,
    stroke = null,
    change = null,
    roll = null,
    view = 'Lift';
  let lastTool, lastWeight, lastValue;

  function paint(pose) {
    shown = pose;
    const { tool, weight, lift } = pose;
    if (tool !== lastTool) {
      title.textContent = attachments[tool].exercise;
      grip.setAttribute(
        'aria-label',
        'Pull ' + attachments[tool].name.toLowerCase() + ' for one rep',
      );
      grip.style.height = tool === 'bar' ? '81px' : '154px';
      rack(tool).forEach((key, i) => {
        slots[i].textContent = attachments[key].name;
        slots[i].setAttribute('aria-label', 'Use ' + attachments[key].name.toLowerCase());
      });
      lastTool = tool;
    }
    grip.style.transform = 'translateY(' + lift + 'px)';
    stack.style.top = 456 - lift + 'px';
    if (weight !== lastWeight) {
      stack.setAttribute('aria-valuenow', weight);
      stack.setAttribute('aria-valuetext', weight + ' lb');
      lastWeight = weight;
    }
    if (readout(pose) !== lastValue) {
      lastValue = readout(pose);
      count.disabled = !pose.reps;
      count.setAttribute(
        'aria-label',
        pose.reps
          ? 'Finish set, ' + weight + ' lb, ' + pose.reps + (pose.reps === 1 ? ' rep' : ' reps')
          : lastValue,
      );
    }
    rollDigits(pose);
    const line = detail(pose);
    if (summary.textContent !== line) summary.textContent = line;
    slots.forEach((slot) => slot.classList.toggle('exchanging', !!pose.swap));
    draw(pose);
    if (manual)
      options.hint(
        pose.reps
          ? 'Pull again or tap the count to finish'
          : 'Move the pin, then pull or tap the grip',
      );
  }

  function display() {
    if (view !== 'Lift') return;
    const progress = change ? change.elapsed / change.duration : 1;
    const pin = change
      ? mix(change.weight, state.weight, ramp(progress, 0.06, 0.72))
      : (drag?.pin ?? state.weight);
    const swap =
      change && change.from !== state.tool ? { from: change.from, to: state.tool, progress } : null;
    paint({
      ...state,
      weight: drag?.pin ? snapWeight(pin) : state.weight,
      pin,
      swap,
      roll,
      sway: drag?.sway || stroke?.sway || 0,
    });
  }
  function show(tab) {
    view = tab;
    viewport.hidden = tab !== 'Lift';
    panel.hidden = !viewport.hidden;
    tabs.forEach((button) => button.setAttribute('aria-pressed', button.textContent === tab));
    if (tab === 'Lift') display();
    else {
      sessionPanel(panel, tab, state);
      panel.scrollTop = 0;
      options.hint('Tap Lift to return to the machine');
    }
  }
  function reset() {
    manual = true;
    drag = stroke = change = roll = null;
    state = newWorkout();
    show('Lift');
  }
  function takeControl() {
    if (!manual) {
      // Touching the running demo continues the visible set. The player's
      // Try it and Reset actions always start an empty session.
      const { tool, weight, reps, sets, rest } = shown;
      options.requestManual();
      state = { ...newWorkout(tool, weight), reps, sets, rest };
      display();
    }
    return !stroke && !drag && !change;
  }
  function mutate(action) {
    const from = readout(state);
    action();
    if (from !== readout(state) && !reduced) roll = { from, progress: 0 };
  }
  function select(tool, weight, old = state.weight) {
    const from = state.tool;
    mutate(() => chooseExercise(state, tool, weight));
    if (!reduced && (from !== tool || old !== weight))
      change = {
        from,
        weight: old,
        elapsed: 0,
        duration: from !== tool ? 0.48 : 0.22,
      };
    display();
  }
  function rep() {
    if (reduced) {
      pull(state, 100);
      pull(state, 0);
    } else {
      // A tap can catch the moving grip halfway through the demo.
      const phase = Math.asin(clamp(state.lift / 114));
      stroke = { elapsed: 0, duration: 0.78 * (1 - phase / Math.PI), tap: true, phase };
    }
    display();
  }
  function point(e) {
    const box = host.getBoundingClientRect();
    return {
      x: ((e.clientX - box.left) * 400) / box.width,
      y: ((e.clientY - box.top) * 880) / box.height,
    };
  }
  function begin(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    const prior = shown;
    if (!takeControl()) return;
    const { x, y } = point(e);
    const isPin = e.currentTarget === stack;
    const correction = isPin && y < plateY(prior.weight) + 14 - prior.lift ? prior.lift : 0;
    drag = { id: e.pointerId, x, y, correction, moved: false, isPin, initial: prior.lift };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (isPin) move(e);
    else {
      pull(state, prior.lift);
      display();
    }
  }
  function move(e) {
    if (e.pointerId !== drag?.id) return;
    const { x, y } = point(e);
    const distance = y - drag.y;
    if (Math.abs(distance) > 4) drag.moved = true;
    if (drag.isPin) {
      drag.pin = pinAt(y + drag.correction);
    } else {
      drag.sway = clamp((x - drag.x) * 0.16, -4, 4);
      mutate(() => pull(state, drag.initial + distance));
    }
    display();
  }
  function end(e) {
    if (e.pointerId !== drag?.id) return;
    const { isPin, moved, sway } = drag;
    const pin = drag.pin;
    drag = null;
    if (isPin) {
      const weight = snapWeight(pin);
      if (weight === state.weight && !moved) mutate(() => finishSet(state));
      select(state.tool, weight, moved ? pin : state.weight);
    } else if (!moved) rep();
    else if (reduced) mutate(() => pull(state, 0));
    else stroke = { elapsed: 0, duration: 0.33, initial: state.lift, startSway: sway };
    display();
  }
  function cancel() {
    if (!drag) return;
    drag = null;
    state.armed = false;
    state.lift = 0;
    display();
  }
  for (const control of [stack, grip]) {
    control.onpointerdown = begin;
    control.onpointermove = move;
    control.onpointerup = end;
    control.onlostpointercapture = cancel;
  }
  grip.onclick = (e) => {
    if (e.detail === 0 && takeControl()) rep();
  };
  stack.onkeydown = (e) => {
    const moves = { ArrowUp: -15, ArrowDown: 15, ArrowRight: 15, ArrowLeft: -15 };
    if (!(e.key in moves) && !['Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    if (!takeControl()) return;
    const weight =
      e.key === 'Home' ? 15 : e.key === 'End' ? 180 : clamp(state.weight + moves[e.key], 15, 180);
    select(state.tool, weight);
  };
  count.onclick = () => {
    if (takeControl()) {
      mutate(() => finishSet(state));
      display();
    }
  };
  slots.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (!takeControl()) return;
        const tool = rack(state.tool)[i];
        select(tool, attachments[tool].initial);
      }),
  );
  tabs.forEach(
    (tab) =>
      (tab.onclick = () => {
        if (takeControl()) show(tab.textContent);
      }),
  );
  tabs[0].setAttribute('aria-pressed', 'true');
  tabs.slice(1).forEach((tab) => tab.setAttribute('aria-pressed', 'false'));

  return {
    render(t) {
      paint(workoutAt(t));
    },
    startManual: reset,
    stopManual() {
      manual = false;
      drag = stroke = change = roll = null;
      show('Lift');
    },
    setReducedMotion(value) {
      reduced = value;
    },
    update(dt) {
      const rest = Math.ceil(state.rest);
      state.rest = Math.max(0, state.rest - dt);
      if (dt && !stroke && !change && !roll && Math.ceil(state.rest) === rest) return;
      if (roll) {
        roll.progress += dt / 0.24;
        if (reduced || roll.progress >= 1) roll = null;
      }
      if (change) {
        change.elapsed += dt;
        if (reduced || change.elapsed >= change.duration) change = null;
      }
      if (stroke) {
        stroke.elapsed += dt;
        const u = reduced ? 1 : clamp(stroke.elapsed / stroke.duration);
        const lift = stroke.tap
          ? 114 * Math.sin(mix(stroke.phase, Math.PI, u))
          : stroke.initial * (1 - ramp(u, 0, 1));
        stroke.sway = (stroke.startSway || 0) * (1 - u) + Math.sin(u * Math.PI * 2) * 1.3;
        mutate(() => pull(state, u === 1 ? 0 : lift));
        if (u === 1) stroke = null;
      }
      display();
    },
  };
}

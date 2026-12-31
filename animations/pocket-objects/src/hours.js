import { clamp, mix, ramp } from './timeline.js';
import { instrument } from './instruments.js';

const time = (n) => (Math.floor(n) % 24) + (n % 1 ? ':30' : ':00');
const half = (n) => Math.round(n * 2) / 2;
const axis = (n) => 36 + n * 25;
function times(t) {
  return [
    half(9 + 7.5 * (ramp(t, 5.9, 7.24) - ramp(t, 7.65, 8.84))),
    half(17.5 - 7.5 * (ramp(t, 1.24, 2.63) - ramp(t, 2.96, 4.25))),
  ];
}
function demo(t) {
  const active = t < 5 ? 1 : 0;
  const lift = ramp(t, 0.94, 1.19) - ramp(t, 4.38, 4.64) + ramp(t, 5.5, 5.76) - ramp(t, 8.94, 9.22);
  return {
    values: times(t),
    active,
    lift,
    bubble: axis(times(t - 0.07)[active]),
    zoom: ramp(t, 0, 1) - ramp(t, 9.15, 10.7),
  };
}

export function createHours(host, options) {
  host.innerHTML = `<div>
    <header>Opening hours <output></output></header><p>At least an hour</p>
    <svg aria-hidden="true" viewBox="0 0 672 80">
      <path d="M39 0H633" stroke="#0003" stroke-width="6" stroke-linecap="round"/>
      <g fill="#101012"><path/><circle r="11.4"/><circle r="11.4"/>
        <g><path/><rect rx="19" width="76" height="38" x="-38" y="-19"/><text fill="white" y="5" text-anchor="middle"/></g>
      </g>
      ${Array.from({ length: 25 }, (_, i) => `<rect x="${axis(i) - (i % 6 ? 0.7 : 1.4)}" y="19" width="${i % 6 ? 1.4 : 2.8}" height="${i % 6 ? 5.4 : 11}"/>${i % 6 ? '' : `<text x="${axis(i)}" y="52" text-anchor="${!i ? 'start' : i === 24 ? 'end' : 'middle'}">${time(i)}</text>`}`).join('')}
    </svg>
    <div class="hours-track">${['Opening', 'Closing'].map((label) => `<div tabindex="0" role="slider" aria-label="${label} time"></div>`).join('')}</div>
  </div>`;
  const frame = host.firstElementChild,
    track = host.querySelector('.hours-track');
  const thumbs = [...track.children],
    bar = host.querySelector('svg>g');
  const [span, a, b, bubble] = bar.children;
  const ticks = host.querySelectorAll('svg>rect'),
    label = host.querySelector('output');
  let drag = null;
  function draw(s, manual, reduced) {
    const [open, close] = s.values,
      [left, right] = s.values.map(axis);
    const zoom = reduced || host.clientWidth < 620 ? 1 : s.zoom;
    frame.style.transform = 'scale(' + mix(0.78, 1, zoom) + ')';
    label.textContent = time(open) + ' – ' + time(close);
    a.setAttribute('cx', left);
    b.setAttribute('cx', right);
    // Flare the bridge between the two thumb circles as the gap closes.
    const edge = 3 + 5 * ramp(right - left, 50, 25);
    const mid = (left + right) / 2;
    span.setAttribute(
      'd',
      `M${left} -10 Q${left + 8} ${-edge} ${Math.min(mid, left + 17)} ${-edge} H${Math.max(mid, right - 17)} Q${right - 8} ${-edge} ${right} -10 V10 Q${right - 8} ${edge} ${Math.max(mid, right - 17)} ${edge} H${Math.min(mid, left + 17)} Q${left + 8} ${edge} ${left} 10Z`,
    );
    ticks.forEach((tick, i) => tick.setAttribute('opacity', i >= open && i <= close ? 1 : 0.38));
    thumbs.forEach((el, i) => {
      el.style.left = (s.values[i] / 24) * 100 + '%';
      el.setAttribute('aria-valuenow', s.values[i]);
      el.setAttribute('aria-valuetext', time(s.values[i]));
      el.setAttribute('aria-valuemin', i ? open + 1 : 0);
      el.setAttribute('aria-valuemax', i ? 24 : close - 1);
    });
    const x = axis(s.values[s.active]);
    const f = s.lift;
    const bx = clamp(mix(x, s.bubble, f), 38, 634);
    const dx = x - bx;
    bubble.setAttribute('transform', `translate(${bx} ${-48 * f})`);
    bubble.style.opacity = clamp(f * 5);
    bubble.firstElementChild.setAttribute(
      'd',
      `M-15 ${18 * f} C7 ${19 * f} ${dx - 8} ${28 * f} ${dx - 10} ${44 * f} H${dx + 10} C${dx + 8} ${28 * f} -7 ${19 * f} 15 ${18 * f}Z`,
    );
    bubble.lastElementChild.textContent = time(s.values[s.active]);
    bubble.lastElementChild.setAttribute('transform', 'scale(' + f + ')');
    bubble.children[1].setAttribute('transform', 'scale(' + f + ')');
  }
  const player = instrument(options, {
    reset: () => ({ ...demo(0), zoom: 1 }),
    demo,
    draw,
    hint: 'Drag either end · Half-hour steps',
    advance(s, dt, reduced) {
      const target = axis(s.values[s.active]);
      const up = Number(drag !== null || s.wait > 0);
      s.wait = Math.max(0, (s.wait || 0) - dt);
      if (up === s.lift && Math.abs(s.bubble - target) < 0.05) return false;
      s.lift = reduced ? up : clamp(s.lift + (up ? 1 : -1) * dt * 6);
      s.bubble = mix(s.bubble, target, reduced ? 1 : 1 - Math.exp(-17 * dt));
      return true;
    },
  });
  function change(s, index, value) {
    s.active = index;
    s.values[index] = clamp(half(value), index ? s.values[0] + 1 : 0, index ? 24 : s.values[1] - 1);
    s.bubble = clamp(s.bubble, axis(s.values[index]) - 28, axis(s.values[index]) + 28);
    player.paint();
  }
  function valueAt(e) {
    const box = track.getBoundingClientRect();
    return ((e.clientX - box.left) / box.width) * 24;
  }
  track.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const s = player.control();
    const t = valueAt(e);
    const i = Number(t > (s.values[0] + s.values[1]) / 2);
    drag = { i, offset: Math.abs(t - s.values[i]) < 0.55 ? s.values[i] - t : 0 };
    track.setPointerCapture(e.pointerId);
    s.bubble = axis(s.values[i]);
    s.lift = 0;
    thumbs[i].focus({ preventScroll: true });
    change(s, i, t + drag.offset);
  };
  track.onpointermove = (e) => {
    if (drag && track.hasPointerCapture(e.pointerId))
      change(player.control(), drag.i, valueAt(e) + drag.offset);
  };
  track.onlostpointercapture = () => {
    drag = null;
  };
  thumbs.forEach(
    (el, i) =>
      (el.onkeydown = (e) => {
        if (!['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'Home', 'End'].includes(e.key))
          return;
        e.preventDefault();
        const s = player.control();
        s.wait = 0.7;
        change(
          s,
          i,
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? 24
              : s.values[i] + (['ArrowDown', 'ArrowLeft'].includes(e.key) ? -0.5 : 0.5),
        );
      }),
  );
  return player;
}

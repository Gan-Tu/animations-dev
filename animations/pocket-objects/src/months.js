import { instrument } from './instruments.js';
import { clamp, mix, ramp } from './timeline.js';

// UTC day numbers make inclusive ranges independent of daylight saving time.
const dayMs = 86400000;
const first = 2026 * 12 + 11;
const months =
  'January February March April May June July August September October November December'.split(
    ' ',
  );
const short = (n) => String(n).padStart(2, '0');
const year = (m) => Math.floor(m / 12);
const monthName = (m) => months[m % 12];
export const dayNumber = (m, d) => Date.UTC(year(m), m % 12, d) / dayMs;
const dateOf = (d) => new Date(d * dayMs);
const label = (d) => months[dateOf(d).getUTCMonth()].slice(0, 3) + ' ' + dateOf(d).getUTCDate();
const monthOf = (d) => dateOf(d).getUTCFullYear() * 12 + dateOf(d).getUTCMonth();

export function monthDays(m) {
  const start = dayNumber(m, 1);
  const lead = (dateOf(start).getUTCDay() + 6) % 7;
  return Array.from({ length: lead + dayNumber(m + 1, 1) - start }, (_, i) => start - lead + i);
}

function initial() {
  return {
    wheel: first,
    grid: first,
    start: dayNumber(first, 31),
    end: dayNumber(first + 1, 3),
    hover: null,
    zoom: 1,
    blur: 0,
    intro: 1,
  };
}
function demo(t) {
  const s = initial();
  s.intro = ramp(t, 0.02, 0.79);
  s.zoom = 1 + 0.26 * (ramp(t, 2, 2.55) - ramp(t, 7.3, 8.02));
  for (const [at, from, to] of [
    [2.64, 0, 2],
    [4.25, 2, 6],
    [5.85, 6, 4],
    [7, 4, 5],
  ]) {
    if (t < at) break;
    const u = t - at;
    s.wheel = first + mix(from, to, ramp(u, 0, 0.54));
    s.grid = first + (u > 0.61 ? to : from);
    s.blur = ramp(u, 0.44, 0.61) - ramp(u, 0.61, 0.82);
  }
  if (t > 8.08 && t < 9.37) s.hover = dayNumber(first + 5, 4 + Math.round(4 * ramp(t, 8.57, 9.03)));
  if (t > 8.34) {
    s.start = dayNumber(first + 5, 4);
    s.end = t < 9.13 ? null : s.start + 4;
  }
  return s;
}

export function createMonths(host, options) {
  host.innerHTML = `<div class="month-frame"><div class="month-wheel">
    <div class="month-rail" role="slider" aria-label="Month" aria-valuemin="12000" aria-valuemax="119999" aria-orientation="vertical" tabindex="0">
      <div class="month-origin"><div class="dial-arc"></div><span class="month-dot"></span>
      <div class="month-numbers">${'<span></span>'.repeat(9)}</div>
      <div class="date-info"><strong></strong><span></span><div></div><small></small></div></div>
    </div>
    <section class="date-card">
      <header><h2></h2><b></b>
        ${['Previous', 'Next'].map((word, i) => `<button aria-label="${word} month"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${i ? 'M7 4l6 6-6 6' : 'M13 4l-6 6 6 6'}"/></svg></button>`).join('')}
      </header>
      <div class="week-row">${'Mo Tu We Th Fr Sa Su'
        .split(' ')
        .map((d) => '<span>' + d + '</span>')
        .join('')}</div>
      <div class="range-grid" role="group" aria-label="Select date range"></div>
    </section>
    <svg class="month-cursor" viewBox="0 0 30 35" aria-hidden="true"><path stroke="white" stroke-width="1.5" d="M2 1v28l6-6 6 10 5-3-6-10h10Z"/></svg>
  </div></div>`;
  const $ = (sel) => host.querySelector(sel);
  const frame = $('.month-frame'),
    rail = $('.month-rail'),
    grid = $('.range-grid'),
    card = $('.date-card');
  const info = $('.date-info').children,
    numbers = $('.month-numbers').children,
    cursor = $('.month-cursor');
  const arrows = card.querySelectorAll('header button');
  let drag = null,
    gesture = null,
    rendered = null,
    painted = '';
  const viewport = () => host.clientWidth < host.clientHeight * 0.99;
  function draw(s, manual, reduced) {
    if (!host.clientWidth) return;
    const portrait = viewport();
    const zoom = manual || portrait || reduced ? 1 : s.zoom;
    const fit = Math.min(
      host.clientWidth / (portrait ? 560 : 960),
      host.clientHeight / (portrait ? 873 : 720),
      1.48,
    );
    frame.classList.toggle('tall', portrait);
    frame.style.transform = `translate(-50%,-50%) scale(${fit})`;
    frame.firstElementChild.style.transform = 'scale(' + zoom + ')';
    const m = Math.round(s.wheel);
    rail.setAttribute('aria-valuenow', m);
    rail.setAttribute('aria-valuetext', monthName(m) + ' ' + year(m));
    for (let i = 0; i < numbers.length; i++) {
      const index = m + i - 4,
        offset = index - s.wheel;
      const a = offset * 0.302,
        d = Math.abs(offset),
        v = 1 - ramp(d, 0, 0.93);
      const target = numbers[i];
      const x = -314 + 477 * Math.cos(a) + 20 * v;
      const y = 360 + 463 * Math.sin(a);
      target.textContent = short((index % 12) + 1);
      target.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${a}rad) scale(${0.415 + 0.585 * v})`;
      target.style.opacity = 1 - ramp(d, 0, 2.75);
      target.classList.toggle(
        'marked',
        index !== m && (monthOf(s.start) === index || (s.end !== null && monthOf(s.end) === index)),
      );
    }
    const dest = s.end ?? s.hover;
    const start = dest === null ? s.start : Math.min(dest, s.start);
    const end = dest === null ? s.start : Math.max(dest, s.start);
    const count = end - start + 1;
    const key = [m, s.grid, start, end, s.hover, s.end].join('/');
    if (rendered !== s.grid) {
      rendered = s.grid;
      card.querySelector('h2').textContent = monthName(rendered);
      card.querySelector('h2').classList.toggle('long', monthName(rendered).length > 8);
      card.querySelector('b').textContent = year(rendered);
      grid.innerHTML = monthDays(rendered)
        .map(
          (day) =>
            `<button data-date="${day}" class="${monthOf(day) !== rendered ? 'outside' : ''}" aria-label="${label(day)}, ${dateOf(day).getUTCFullYear()}"><span>${dateOf(day).getUTCDate()}</span></button>`,
        )
        .join('');
    }
    if (key !== painted) {
      painted = key;
      info[0].textContent = monthName(m);
      info[1].textContent = year(m);
      info[2].textContent = label(start) + (count > 1 ? ' to ' + label(end) : '');
      info[3].innerHTML =
        s.end === null && count === 1
          ? 'Pick an end date'
          : `<b>${count} day${count === 1 ? '' : 's'}</b> selected`;
      for (const cell of grid.children) {
        const d = +cell.dataset.date;
        const on = d >= start && d <= end;
        cell.setAttribute('aria-pressed', on);
        cell.classList.toggle('endpoint', d === s.start || d === s.end);
        cell.classList.toggle('over', d === s.hover);
        cell.classList.toggle('continues-left', on && d > start);
        cell.classList.toggle('continues-right', on && d < end);
      }
      [...$('.week-row').children].forEach((node, i) =>
        node.classList.toggle(
          'hot',
          s.hover !== null && (dateOf(s.hover).getUTCDay() + 6) % 7 === i,
        ),
      );
    }
    const intro = manual || reduced ? 1 : s.intro;
    rail.style.opacity = ramp(intro, 0.32, 1);
    card.style.opacity = 0.45 + 0.55 * intro;
    card.style.transform = 'translateY(' + (1 - intro) * 12 + 'px)';
    const blur = reduced ? 0 : s.blur;
    grid.style.filter = blur ? `blur(${blur * 7}px)` : 'none';
    grid.style.opacity = (1 - blur * 0.77) * intro;
    grid.style.transform = `translateY(${(s.wheel - s.grid) * -4}px)`;
    for (const a of arrows) a.style.opacity = intro;
    cursor.classList.toggle('show', !manual && !reduced && s.hover !== null);
    if (!manual && s.hover !== null)
      cursor.style.transform = `translate(${567 + (dateOf(s.hover).getUTCDate() - 4) * 60}px,335px)`;
  }
  const player = instrument(options, {
    demo,
    reset: initial,
    draw,
    hint: 'Spin the dial, then tap two dates or drag a range',
    advance(s, dt, reduced) {
      if (!s.turn) return false;
      const turn = s.turn;
      turn.t += dt;
      const p = reduced ? 1 : clamp(turn.t / turn.duration);
      s.wheel = mix(turn.from, turn.to, 1 - (1 - p) ** 3);
      s.blur = ramp(p, 0.28, 0.55) - ramp(p, 0.55, 0.96);
      if (p >= 0.55) s.grid = turn.to;
      if (p === 1) s.turn = null;
      return true;
    },
  });
  function rotate(to) {
    const s = player.control();
    s.hover = null;
    s.turn = { from: s.wheel, to: clamp(Math.round(to), 12000, 119999), t: 0, duration: 0.41 };
    player.update(0);
  }
  function step(n) {
    const s = player.control();
    rotate((s.turn?.to ?? Math.round(s.wheel)) + n);
  }
  arrows[0].onclick = () => step(-1);
  arrows[1].onclick = () => step(1);
  rail.onkeydown = (e) => {
    const shift = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -1,
      ArrowDown: 1,
      PageDown: 12,
      PageUp: -12,
    }[e.key];
    if (shift) {
      e.preventDefault();
      step(shift);
    }
  };
  rail.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return;
    const s = player.control();
    s.turn = null;
    s.blur = 0;
    drag = {
      id: e.pointerId,
      y: e.clientY,
      start: s.wheel,
      scale: frame.getBoundingClientRect().width / frame.offsetWidth,
    };
    rail.setPointerCapture(e.pointerId);
  };
  rail.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    const s = player.control();
    s.wheel = clamp(drag.start + (drag.y - e.clientY) / (112 * drag.scale), 12000, 119999);
    drag.moved = Math.abs(e.clientY - drag.y) > 4 || drag.moved;
    player.paint();
  };
  rail.onpointerup = (e) => {
    if (e.pointerId !== drag?.id) return;
    const h = e.clientY - $('.month-dot').getBoundingClientRect().top;
    rotate(drag.moved ? player.control().wheel : drag.start + Math.round(h / (137 * drag.scale)));
    drag = null;
  };
  rail.onlostpointercapture = () => {
    if (drag) rotate(drag.start);
    drag = null;
  };
  host.addEventListener(
    'wheel',
    (e) => {
      if (!e.deltaY || e.ctrlKey) return;
      e.preventDefault();
      const s = player.control();
      if (!s.turn || s.turn.t > 0.15) step(Math.sign(e.deltaY));
    },
    { passive: false },
  );
  function select(day) {
    const s = player.control();
    s.turn = null;
    s.blur = 0;
    s.wheel = s.grid;
    if (s.end === null) s.end = day;
    else {
      s.start = day;
      s.end = null;
    }
    s.hover = null;
    player.paint();
  }
  const hit = (e) =>
    Number(document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-date]')?.dataset.date);
  grid.onpointerdown = (e) => {
    if (e.button || !e.isPrimary) return;
    const day = hit(e);
    if (!day) return;
    const s = player.control();
    s.turn = null;
    s.wheel = s.grid;
    s.blur = 0;
    gesture = { day, id: e.pointerId };
    grid.setPointerCapture(e.pointerId);
  };
  grid.onpointermove = (e) => {
    if (!gesture && !player.manual) return;
    const day = hit(e);
    const s = player.control();
    if (gesture && day && day !== gesture.day) {
      s.start = gesture.day;
      s.end = null;
    }
    s.hover = day || null;
    player.paint();
  };
  grid.onpointerleave = () => {
    if (player.manual) {
      player.control().hover = null;
      player.paint();
    }
  };
  grid.onpointerup = (e) => {
    if (e.pointerId !== gesture?.id) return;
    select(hit(e) || gesture.day);
    gesture = null;
  };
  grid.onlostpointercapture = () => {
    gesture = null;
  };
  grid.onclick = (e) => {
    const day = Number(e.target.closest('[data-date]')?.dataset.date);
    if (e.detail === 0 && day) select(day);
  };
  grid.onkeydown = (e) => {
    const shift = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!shift) return;
    e.preventDefault();
    const day = +e.target.dataset.date + shift;
    const s = player.control();
    s.turn = null;
    s.grid = s.wheel = monthOf(day);
    s.hover = day;
    s.blur = 0;
    player.paint();
    grid.querySelector('[data-date="' + day + '"]')?.focus({ preventScroll: true });
  };
  return player;
}

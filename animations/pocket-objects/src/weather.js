import { clamp } from './timeline.js';
import { forecasts, cycle, offset, dialStop, weatherAt, transition } from './weather-motion.js';

const rays = Array.from(
  { length: 8 },
  (_, i) => `<path transform="rotate(${i * 45})" d="M0 -11V-13.7"/>`,
).join('');
const symbols = {
  sun: '<circle r="5.6"/>' + rays,
  night:
    '<path d="M1 -12v3m8-1-2 2m6 6h-3M2-5q3 1 4 4m-11-9a11 11 0 1 0 12 16A12 12 0 0 1-5-10Z"/>',
  snow: Array.from(
    { length: 6 },
    (_, i) => `<path transform="rotate(${60 * i})" d="M0 0V-13M-3.5-11 0-8l3.5-3"/>`,
  ).join(''),
};
const icon = (kind) =>
  `<svg aria-hidden="true" viewBox="-16 -16 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="${kind === 'snow' ? 2.2 : 2.6}">${symbols[kind]}</svg>`;
const tickMarks = Array.from({ length: 60 }, (_, i) => {
  const major = i % 6 === 0,
    length = major ? 15 : i % 3 === 0 ? 10 : 5;
  return `<path d="M${92 - length} 0H92" transform="rotate(${i * 6})" stroke="${major ? '#414141' : '#909090'}" stroke-width="${major ? 2.4 : 1.5}"/>`;
}).join('');
function caption([day, city, country, condition, , high, low]) {
  return `<span class="weather-day">${day}</span><span class="weather-city">${city}</span>
    <span class="weather-country">${country}</span><span class="weather-condition">${condition}</span>
    <span class="weather-range">H:${high} L:${low}</span>`;
}

export function createWeather(host, options) {
  host.innerHTML = `<div class="weather-dial" role="group" aria-label="Sample forecasts">
    <svg viewBox="0 0 472 480" aria-hidden="true">
      <defs><clipPath id="dial-window"><rect x="-9" y="-96" width="106" height="192"/></clipPath></defs>
      <g transform="translate(236 240)">
        <g clip-path="url(#dial-window)"><g class="weather-ticks">${tickMarks}</g></g>
        <path d="M0 -2 48 -3.5 70 0 48 3.5 0 2Z" fill="currentColor"/>
        <circle r="7.5"/><circle r="2.8" fill="white"/>
      </g>
    </svg>
    ${forecasts.map(([, city, , condition, temp, , , kind]) => `<button type="button" aria-label="${city}, ${condition}, ${temp} degrees">${icon(kind)}${temp}</button>`).join('')}
    <div class="weather-caption"></div><div class="weather-caption"></div>
    <div aria-hidden="true" class="weather-degrees"><span></span><span></span></div>
    <i class="weather-degree-mark"></i>
  </div>`;
  const ticks = host.querySelector('.weather-ticks');
  const buttons = [...host.querySelectorAll('button')];
  const captions = [...host.querySelectorAll('.weather-caption')];
  const digits = [...host.querySelectorAll('.weather-degrees span')];
  const contents = forecasts.map(caption);
  let pose = weatherAt(0),
    manual = false,
    reduced = options.reduced,
    drag = null,
    turn = null;
  let active = 0;
  const labels = [];
  function paint() {
    const { position, previous, current, reveal } = pose;
    active = reveal < 0.5 ? previous : current;
    ticks.setAttribute('transform', `rotate(${-36 * position})`);
    buttons.forEach((button, i) => {
      const { x, y, scale, opacity } = dialStop(i, position);
      button.style.left = x / 4.8 + '%';
      button.style.top = y / 4.8 + '%';
      button.style.opacity = opacity;
      button.style.transform = `translate(-50%,-50%) scale(${scale})`;
      button.setAttribute('aria-pressed', active === i);
    });
    [previous, current].forEach((index, i) => {
      if (labels[i] !== index) {
        captions[i].innerHTML = contents[index];
        digits[i].textContent = forecasts[index][4];
        labels[i] = index;
      }
      const a = i ? reveal : 1 - reveal;
      captions[i].style.opacity = a;
      captions[i].style.filter = a > 0 && a < 1 ? `blur(${(1 - a) * 0.63}cqw)` : 'none';
      captions[i].style.transform = `translateY(${(i - reveal) * 3.3}%)`;
      digits[i].style.transform = `translateY(${(i - reveal) * 105}%)`;
      captions[i].setAttribute('aria-hidden', i !== Number(reveal >= 0.5));
    });
  }
  function settle(n) {
    pose = { position: n, previous: cycle(n), current: cycle(n), reveal: 1 };
    turn = null;
    paint();
  }
  function control() {
    if (manual) return;
    const old = pose;
    options.requestManual();
    pose = old;
    paint();
  }
  function spin(to) {
    if (reduced) return settle(to);
    const distance = Math.abs(to - pose.position);
    turn = {
      from: pose.position,
      to,
      previous: active,
      age: 0,
      duration: clamp(distance * 0.32, 0.12, 0.8),
    };
    if (!distance && active === cycle(to)) settle(to);
  }
  host.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    control();
    turn = null;
    drag = {
      id: e.pointerId,
      y: e.clientY,
      start: pose.position,
      index: buttons.indexOf(e.target.closest('button')),
    };
    host.setPointerCapture(e.pointerId);
  };
  host.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    if (Math.abs(e.clientY - drag.y) < 4 && !drag.moved) return;
    drag.moved = true;
    const position =
      drag.start + ((drag.y - e.clientY) * 5.6) / host.getBoundingClientRect().height;
    pose = { position, previous: active, current: active, reveal: 1 };
    paint();
  };
  host.onpointerup = (e) => {
    if (e.pointerId !== drag?.id) return;
    const { index, moved } = drag;
    drag = null;
    if (moved) spin(Math.round(pose.position));
    else if (index !== -1) spin(Math.round(pose.position + offset(index, pose.position)));
    else spin(Math.round(pose.position) + 1);
  };
  host.onlostpointercapture = () => {
    if (drag) spin(Math.round(pose.position));
    drag = null;
  };
  host.onclick = (e) => {
    if (e.detail) return;
    const index = buttons.indexOf(e.target.closest('button'));
    if (index === -1) return;
    control();
    spin(Math.round(pose.position + offset(index, pose.position)));
  };
  function step(direction) {
    control();
    spin((turn?.to ?? Math.round(pose.position)) + direction);
  }
  host.onkeydown = (e) => {
    const dir = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (dir) {
      e.preventDefault();
      step(dir);
      buttons[cycle(turn?.to ?? pose.position)].focus({ preventScroll: true });
    }
  };
  host.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      if (!drag && (!turn || turn.age > 0.42)) step(Math.sign(e.deltaY));
    },
    { passive: false },
  );
  return {
    render(t) {
      pose = weatherAt(t);
      paint();
    },
    startManual() {
      manual = true;
      drag = null;
      settle(0);
      options.hint('Drag the dial or tap a forecast');
    },
    stopManual() {
      manual = false;
      drag = turn = null;
    },
    update(dt) {
      if (!turn) return;
      turn.age += dt;
      const { from, to, previous, age, duration } = turn;
      if (reduced || age >= duration + 0.39) return settle(to);
      pose = transition(from, to, previous, age, duration);
      if (previous === cycle(to)) pose.reveal = 1;
      paint();
    },
    setReducedMotion(value) {
      reduced = value;
    },
  };
}

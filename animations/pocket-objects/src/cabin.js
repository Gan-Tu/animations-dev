import ocean from './atlantic.webp';
import { instrument } from './instruments.js';
import { clamp, mix, ramp } from './timeline.js';

const columns = [59, 104, 149, 251, 296, 341];
const letters = 'ABCDEF';
const unavailable = (i) => i === 13 || i === 15;
const number = (i) => 29 + Math.floor(i / 6) + letters[i % 6];
const rowY = (i) => 42 + Math.floor(i / 6) * 72;
const duration = (m) =>
  [Math.floor(m / 60) ? Math.floor(m / 60) + ' h' : '', m % 60 ? (m % 60) + ' min' : '']
    .filter(Boolean)
    .join(' ');
const reset = () => ({ sun: 0, seat: -1, focus: 2, press: 0, confirmed: false, zoom: 0, pan: 0 });
function demo(t) {
  const sun = ramp(t, 0.18, 6.88) - ramp(t, 12.38, 15.98);
  return {
    ...reset(),
    sun,
    seat: t > 8.02 && t < 12.7 ? 17 : -1,
    press: ramp(t, 8.02, 8.3) - ramp(t, 12.38, 12.7),
    zoom: 1 - ramp(t, 9.45, 10.64) + ramp(t, 12.34, 13.53),
    pan: ramp(t, 2.76, 4.17) - ramp(t, 11.72, 12.26),
  };
}
function gradient(c, x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function rect(c, x, y, w, h, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function layer() {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 900;
  const c = canvas.getContext('2d');
  c.scale(2, 2);
  return c;
}
function cushion(c, i, lit, selected) {
  c.save();
  c.translate(columns[i % 6], rowY(i));
  const colors = selected
    ? lit
      ? ['#bfd8ff', '#9ebeee', '#3b64aa']
      : ['#2557ac', '#14448a', '#031935']
    : unavailable(i)
      ? lit
        ? ['#b37c48', '#895b37', '#180e09']
        : ['#0d0d10', '#09090c', '#040405']
      : lit
        ? ['#ffe2ca', '#ebc19e', '#755037']
        : ['#41444e', '#353741', '#101116'];
  const [light, mid, shadow] = colors;
  // Cushion, raised backrest and narrow polished armrests have different
  // highlights. Bake the materials once for each lighting condition.
  c.shadowColor = '#000d';
  c.shadowBlur = 12;
  c.shadowOffsetY = 4;
  rect(c, -20, -21, 40, 46, 8, shadow);
  c.shadowColor = 'transparent';
  c.shadowOffsetY = 0;
  const pillow = c.createRadialGradient(5, -6, 2, 4, -3, 30);
  pillow.addColorStop(0, light);
  pillow.addColorStop(0.58, mid);
  pillow.addColorStop(1, shadow);
  rect(c, -19.5, -25, 39, 47, [9, 9, 5, 5], pillow);
  rect(
    c,
    -19.5,
    -25,
    39,
    47,
    8,
    gradient(c, -13, -25, -13, 20, '#0004', '#0000', '#0000', '#0000', '#0005'),
  );
  rect(
    c,
    -19.5,
    -23,
    39,
    43,
    7,
    gradient(c, -20, 0, 20, 0, '#0003', '#0000', '#0000', '#0000', '#0001'),
  );
  c.shadowColor = '#0008';
  c.shadowBlur = 7;
  rect(c, -20, 15, 40, 13, 4, gradient(c, 0, 15, 0, 28, light, mid, mid, shadow));
  c.shadowColor = 'transparent';
  rect(c, -20, 15, 40, 13, 4, gradient(c, -20, 0, 20, 0, '#0003', '#0000', '#fff1', '#0002'));
  for (const x of [-22.6, 19.5]) {
    rect(c, x, -16, 3.1, 33, 1.5, gradient(c, x, 0, x + 3, 0, shadow, light, mid));
  }
  c.restore();
}
function furniture(selected) {
  const base = layer(),
    sun = layer();
  for (let i = 0; i < 36; i++) {
    cushion(base, i, false, i === selected);
    cushion(sun, i, true, i === selected);
  }
  return { base: base.canvas, lit: sun.canvas };
}
function cabinLight(canvas) {
  const c = canvas.getContext('2d'),
    rays = layer(),
    mask = layer();
  let chair, texture, prev;
  c.scale(2, 2);
  return (s) => {
    if (prev === s.sun && chair === s.seat) return;
    if (s.seat !== chair) {
      chair = s.seat;
      texture = furniture(chair);
    }
    prev = s.sun;
    c.clearRect(0, 0, 400, 450);
    const dusk = s.sun;
    const slope = mix(1.36, 0.663, dusk);
    const stripe = 48;
    const breadth = stripe / (1 + slope * slope);
    // Project light from each window along the rotating sun vector.
    const bands = mask.createLinearGradient(
      368 - 6 * slope * breadth,
      24 - 6 * breadth,
      368 + 10 * slope * breadth,
      24 + 10 * breadth,
    );
    for (let i = 0; i < 16; i++) {
      for (const [p, a] of [
        [0, 0],
        [0.22, 0],
        [0.31, 1],
        [0.78, 1],
        [0.86, 0],
        [1, 0],
      ]) {
        bands.addColorStop((i + p) / 16, 'rgba(255,255,255,' + a + ')');
      }
    }
    mask.clearRect(0, 0, 400, 450);
    mask.globalCompositeOperation = 'source-over';
    mask.fillStyle = bands;
    mask.fillRect(0, 0, 400, 450);
    mask.globalCompositeOperation = 'destination-in';
    mask.fillStyle = gradient(
      mask,
      203 - 105 * dusk,
      0,
      320 - 67 * dusk,
      0,
      '#0000',
      '#0004',
      '#000e',
      '#000',
    );
    mask.fillRect(0, 0, 400, 450);
    c.fillStyle = gradient(c, 26, 0, 380, 0, '#0a0b10', '#14151b', '#171519', '#17100c');
    c.fillRect(32, 0, 336, 450);
    c.globalAlpha = 0.075;
    c.drawImage(mask.canvas, 64, 0, 672, 900, 32, 0, 336, 450);
    c.globalAlpha = 1;
    c.drawImage(texture.base, 0, 0, 400, 450);
    rays.globalCompositeOperation = 'source-over';
    rays.clearRect(0, 0, 400, 450);
    rays.drawImage(texture.lit, 0, -1, 400, 450);
    if (dusk < 1) {
      rays.globalCompositeOperation = 'source-atop';
      rays.fillStyle = 'rgba(208,227,255,' + 0.46 * (1 - dusk) + ')';
      rays.fillRect(0, 0, 400, 450);
    }
    rays.globalCompositeOperation = 'destination-in';
    rays.drawImage(mask.canvas, 0, 0, 400, 450);
    c.drawImage(rays.canvas, 0, 0, 400, 450);
    for (const x of [30, 365]) {
      c.fillStyle = '#07070a';
      c.fillRect(x, 0, 5, 450);
      for (let i = 0; i < 10; i++) {
        const y = 2 + i * 48;
        c.fillStyle = gradient(
          c,
          x,
          y,
          x + 5,
          y,
          x === 30 ? '#666a7a' : '#c5a593',
          x === 30 ? '#a5b1c5' : '#ffdfc7',
        );
        c.fillRect(x, y, 5, 26);
      }
    }
  };
}
function flightMap() {
  // Small pools of light on land remain visible behind the moving night edge.
  const lights = Array.from({ length: 260 }, (_, i) => {
    const y = ((i * 109) % 104) + 148;
    const x = 371 + Math.sin(i * 1.04) * 14 + Math.sin(y * 0.095) * 9 + (i % 24);
    return '<circle cx="' + x + '" cy="' + y + '" r="' + (0.16 + (i % 9) * 0.056) + '"/>';
  });
  return `<div class="atlantic"><img alt="" src="${ocean}"><div></div>
    <svg aria-hidden="true" viewBox="0 0 400 355">
      <g fill="#ffd092">${lights.join('')}</g>
      <g stroke="white" fill="none" stroke-width="2" stroke-linecap="round">
        <path d="M43 201Q190 181 366 213" stroke-dasharray=".1 5.5"/>
        <path d="M43 201Q190 181 366 213" pathLength="1"/>
        <circle cx="43" cy="201" r="4.5" fill="#242835"/><circle cx="366" cy="213" r="4.5" fill="#242835"/>
      </g>
      <text x="43" y="229">JFK</text><text x="366" y="241">LIS</text>
      <path class="jet" d="M-15 0Q-15-2-11-2L-4-2 3-13H7L4-2H11L14-5H16L15 0 16 5H14L11 2H4L7 13H3L-4 2H-11Q-15 2-15 0"/>
    </svg></div>
    <input type="range" min="0" max="195" step="1" dir="rtl" aria-label="Flight progress">
    <header><a href="/" aria-label="All animations"><svg viewBox="0 0 24 24"><path d="M15 5L8 12l7 7"/></svg></a>
      <div>Lisbon to New York<small>Saturday 15 May</small></div>
      <button aria-label="Share Window Seat"><svg viewBox="0 0 24 24"><path d="M7 10H4v11h16V10h-3M12 15V2m-4 4 4-4 4 4"/></svg></button>
    </header>
    <aside><div><span></span><small></small></div><div><span></span><small>left to fly</small></div></aside>`;
}

export function createCabin(host, options) {
  host.innerHTML = `<div class="shell">
    <div class="screen">
      <div class="cabin-map">
        <canvas aria-hidden="true" width="800" height="900"></canvas>
        ${Array.from({ length: 30 }, (_, i) => `<button aria-label="Seat ${number(i)}" style="left:${columns[i % 6]}px;top:${rowY(i)}px" ${unavailable(i) ? 'disabled' : ''}>${unavailable(i) ? '×' : ''}</button>`).join('')}
      </div>
      ${flightMap()}
      <div class="seat-picker"><i></i>${[...letters].map((x) => '<button>' + x + '</button>').join('')}</div>
      <button class="choose"></button>

    </div></div>`;
  const phone = host.firstElementChild,
    screen = phone.firstElementChild;
  screen.append(document.getElementById('chrome').content.cloneNode(true));
  screen.querySelector('.status span').textContent = '17:41';
  screen.querySelector('.homebar').remove();
  const seats = [...screen.querySelectorAll('.cabin-map button')],
    pick = [...screen.querySelectorAll('.seat-picker button')];
  const marker = screen.querySelector('.seat-picker i'),
    choose = screen.querySelector('.choose');
  const sky = screen.querySelector('.atlantic div'),
    jet = screen.querySelector('.jet'),
    track = screen.querySelector('path[pathLength]');
  const [sun, eta] = screen.querySelectorAll('aside span'),
    sub = screen.querySelector('aside small');
  const route = screen.querySelector('input'),
    light = cabinLight(screen.querySelector('canvas'));
  let dragging = false,
    lastSeat;
  function draw(s, manual, reduced) {
    const fit = Math.min((host.clientWidth - 16) / 424, (host.clientHeight - 12) / 904, 1.25);
    const big = Math.min((host.clientWidth - 12) / 424, (host.clientHeight - 12) / 567, 1.9);
    const scale = mix(fit, big, reduced ? 0 : s.zoom);
    const offset = (0.5 - s.pan) * Math.max(0, scale * 904 - host.clientHeight + 18);
    phone.style.transform = `translate(-50%, -50%) translateY(${offset}px) scale(${scale})`;
    const f = 0.56 - s.sun * 0.426;
    jet.setAttribute(
      'transform',
      `translate(${43 + 294 * f + 29 * f * f} ${201 - 40 * f + 52 * f * f}) rotate(${-7.7 + 17 * f})`,
    );
    track.setAttribute('stroke-dasharray', '0 ' + f + ' 1 0');
    sky.style.transform = 'translateX(' + -230 * s.sun + 'px)';
    const left = 255 - 5 * Math.round(s.sun * 39);
    route.value = s.sun * 195;
    route.setAttribute('aria-valuetext', duration(left) + ' left to fly');
    sun.textContent = left <= 65 ? 'Sunset on the right' : 'Sun on the right';
    sub.textContent = left <= 65 ? 'Best from seat F' : 'Sunset in ' + duration(left - 45);
    eta.textContent = duration(left);
    light(s);
    if (lastSeat !== s.seat) {
      lastSeat = s.seat;
      seats.forEach((el, i) => el.setAttribute('aria-pressed', s.seat === i));
      pick.forEach((el, i) => {
        const index = s.focus * 6 + i;
        el.disabled = unavailable(index);
        el.setAttribute('aria-label', 'Choose ' + number(index));
        el.setAttribute('aria-pressed', index === s.seat);
      });
    }
    const active = s.seat !== -1;
    marker.style.opacity = active ? s.press : 0;
    marker.style.transform =
      'translateX(' + 44 * (s.seat % 6) + 'px) scale(' + (0.6 + 0.4 * s.press) + ')';
    choose.disabled = !active;
    choose.textContent = !active
      ? 'Choose a seat'
      : s.confirmed
        ? '✓ Seat ' + number(s.seat) + ' selected'
        : 'Choose seat ' + number(s.seat);
  }
  const player = instrument(options, {
    demo,
    reset,
    draw,
    hint: (s) =>
      s.confirmed ? 'Seat selected · Tap another to change' : 'Slide along the route · Pick a seat',
    advance(s, dt, reduced) {
      const next = s.seat >= 0 ? 1 : 0;
      if (s.press === next && (!s.zoom || dragging)) return false;
      s.press = reduced ? next : clamp(s.press + dt * (next ? 5 : -5));
      if (!dragging) s.zoom = reduced ? 0 : Math.max(0, s.zoom - 2 * dt);
      return true;
    },
  });
  function select(i) {
    if (unavailable(i)) return;
    const s = player.control();
    s.focus = Math.floor(i / 6);
    s.seat = i;
    s.confirmed = false;
    if (!s.press) s.press = player.reduced ? 1 : 0.01;
    player.paint();
  }
  seats.forEach((el, i) => (el.onclick = () => select(i)));
  pick.forEach((el, i) => (el.onclick = () => select(player.control().focus * 6 + i)));
  route.onpointerdown = (e) => {
    e.preventDefault();
    dragging = true;
    player.control();
    route.setPointerCapture(e.pointerId);
    scrub(e);
  };
  function scrub(e) {
    const b = route.getBoundingClientRect();
    const f = clamp((e.clientX - b.left) / b.width);
    player.control().sun = clamp((0.56 - f) / 0.426);
    player.paint();
  }
  route.onpointermove = (e) => {
    if (dragging) scrub(e);
  };
  route.onlostpointercapture = () => {
    dragging = false;
  };
  route.onkeydown = (e) => {
    if (e.key.startsWith('Arrow')) e.stopPropagation();
  };
  route.oninput = () => {
    if (!dragging) {
      const t = +route.value;
      player.control().sun = t / 195;
      player.paint();
    }
  };
  choose.onclick = () => {
    const s = player.control();
    s.confirmed = !s.confirmed;
    player.paint();
  };
  screen.querySelector('header button').onclick = options.share;
  return player;
}

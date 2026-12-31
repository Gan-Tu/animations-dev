import { drawing, instrument } from './instruments.js';
import { clamp, mix, ramp } from './timeline.js';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const day = (d) => weekdays[(d - 1) % 7] + ' ' + d;
const out = [404, 311, 302, 345, 378, 385, 407, 337, 317, 372, 441, 475];
const back = [
  326, 352, 382, 394, 425, 376, 312, 345, 365, 342, 382, 401, 323, 254, 241, 274, 311, 355, 382,
  345, 303, 318, 350, 404, 416, 436,
];
const flights = [
  ['JAL', '12:55 to 17:10 next day', '16:55 to 10:10'],
  ['ANA', '12:20 to 15:25 next day', '16:50 to 10:05'],
  ['United', '10:45 to 14:40 next day', '18:10 to 11:15'],
];
const nights = Array.from({ length: 26 }, (_, i) => i + 2);
// Stable sample fares, including a few promotional round trips. The grid,
// price bars and filter all use the same data when a date or range changes.
const promo = { '2-17': 538, '9-16': 561, '9-17': 573, '4-17': 567, '4-16': 612, '5-17': 654 };
const fares = out.flatMap((base, row) =>
  back.map((returnPrice, col) => {
    const leave = row + 1,
      arrive = col + 3,
      stay = arrive - leave;
    const cost =
      promo[leave + '-' + arrive] ??
      Math.max(
        581,
        Math.round(
          base +
            returnPrice +
            Math.min(45, Math.abs(stay - 13) * 4) +
            28 * Math.sin(row * 5 + col * 0.6),
        ),
      );
    return { row, col, leave, arrive, stay, cost };
  }),
);
const within = (d, low, high) => d.stay >= low && d.stay <= high;
const cheapest = (list) => list.reduce((a, b) => (a.cost <= b.cost ? a : b));
const byStay = nights.map((n) => cheapest(fares.filter((f) => f.stay === n)).cost);
const datePair = (a, b) => fares[(a - 1) * 26 + b - 3];
function rangeAt(t) {
  const offset = 11 * ramp(t, 8.1, 10.15) - 9 * ramp(t, 10.28, 12.4);
  return [
    2 + 6 * ramp(t, 6.33, 7.31) + offset,
    27 - 15 * ramp(t, 4.2, 5.35) - ramp(t, 5.46, 5.91) + offset,
  ];
}
function selection(low, high, pair, locked = false) {
  const best = cheapest(fares.filter((f) => within(f, low, high)));
  return { low, high, best, pick: pair && within(pair, low, high) ? pair : best, locked };
}
function demo(t) {
  const [low, high] = rangeAt(t);
  const [, a, b] = [
    [0, 2, 17],
    [0.57, 2, 19],
    [0.83, 3, 20],
    [1, 4, 20],
    [1.3, 5, 19],
    [1.55, 6, 17],
    [1.78, 8, 15],
    [2, 9, 14],
    [2.25, 8, 16],
    [2.46, 7, 18],
    [2.72, 6, 21],
    [3, 6, 23],
    [3.44, 2, 17],
    [4, 0, 0],
    [13.5, 5, 17],
    [14.2, 6, 18],
    [14.68, 5, 17],
    [15, 4, 17],
    [15.4, 4, 16],
  ]
    .filter((d) => t >= d[0])
    .pop();
  return {
    ...selection(Math.round(low), Math.round(high), a && datePair(a, b), t >= 15.8),
    l: low,
    r: high,
    t,
    zoom: ramp(t, 12.8, 14.1) - ramp(t, 15.4, 16.6),
  };
}

const ink = '#191919',
  muted = '#848484';
function box(c, x, y, w, h, r, fill) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}
function color(price) {
  const scale = [
    [11, 119, 83],
    [63, 174, 128],
    [149, 213, 176],
    [210, 232, 218],
    [237, 235, 231],
  ];
  const amount = clamp((price - 538) / 68, 0, 3.999);
  const k = Math.floor(amount);
  return (
    'rgb(' + scale[k].map((v, i) => Math.round(mix(v, scale[k + 1][i], amount - k))).join(',') + ')'
  );
}
const colors = fares.map((f) => color(f.cost));
function chart(c, s) {
  const { low, high, pick, l, r } = s;
  const small = c.canvas.clientWidth < 560;
  function text(str, x, y, align = 'center', color = muted, size = 11.5) {
    if (small) {
      size = 18;
      if (color === muted) color = '#616161';
    }
    c.fillStyle = color;
    c.textAlign = align;
    c.font = '460 ' + size + 'px Inter, sans-serif';
    c.fillText(str, x, y);
  }
  function bars(x, y, count, vertical) {
    for (let i = 0; i < count; i++)
      c.fillRect(
        x + (vertical ? 0 : i * 5),
        y - (vertical ? i * 5 : 0),
        vertical ? 18 : 3.4,
        vertical ? 3.1 : 12,
      );
  }
  text('March', 24, 80, 'left');
  text('Out', 670, 80, 'left');
  text('Back', 24, 372, 'left');
  out.forEach((price, i) => {
    const y = 99 + i * 22;
    const on = i === pick.row;
    if (on) box(c, 18, y - 9, 52, 18, 5, ink);
    text(small ? weekdays[i % 7][0] : weekdays[i % 7], 24, y + 4, 'left', on ? 'white' : muted);
    text(i + 1, 64, y + 4, 'right', on ? 'white' : muted);
    c.fillStyle = on ? ink : '#d7d6d3';
    bars(670, y - 6, Math.round((price - 185) / 30), false);
    if (on) text('$' + price, 776, y + 4, 'right', ink);
  });
  back.forEach((price, i) => {
    const x = 95 + 22 * i,
      on = i === pick.col;
    if (on) box(c, x - 10, 68, 21, 17, 5, ink);
    if (!small || on || (i % 2 === 1 && Math.abs(i - pick.col) > 1))
      text(i + 3, x, 80, 'center', on ? 'white' : i % 7 === 3 || i % 7 === 4 ? ink : muted);
    c.fillStyle = on ? ink : '#d7d6d3';
    bars(x - 9, 377, Math.max(1, Math.round((price - 222) / 37)), true);
    if (on) text('$' + price, 670, 372, 'left', ink);
  });
  fares.forEach((f, i) => {
    const x = 95 + 22 * f.col,
      y = 99 + 22 * f.row;
    if (f === pick) {
      box(c, x - 11.5, y - 11.5, 23, 23, 7, ink);
      box(c, x - 9.4, y - 9.4, 18.8, 18.8, 5, 'white');
    }
    const size = f === pick ? 16 : f.stay < 2 ? 1.7 : 4 + 14 * s.visible[i];
    box(c, x - size / 2, y - size / 2, size, size, 4, size <= 4 ? '#dad9d6' : colors[i]);
  });
  const x = 84 + (l - 2) * 22,
    w = (r - l + 1) * 22;
  box(c, x, 408, w, 62, 4, '#eef4f0');
  text('Nights', 24, 465, 'left');
  text(
    low === 2 && high === 27
      ? 'Any length'
      : low === high
        ? low + ' nights'
        : small
          ? low + '–' + high
          : low + ' to ' + high + ' nights',
    670,
    442,
    'left',
    ink,
  );
  nights.forEach((n, i) => {
    const center = 95 + i * 22;
    const on = n >= low && n <= high;
    c.fillStyle = pick.stay === n ? ink : on ? '#138c66' : '#d8d7d4';
    bars(center - 9, 448, clamp(Math.round((byStay[i] - 490) / 36), 2, 8), true);
    if (!small || (i % 2 === 0 && Math.abs(n - pick.stay) > 1) || n === pick.stay)
      text(n, center, 465, 'center', on ? '#454645' : muted);
  });
  for (const p of [x, x + w]) {
    box(c, p - 5, 407, 10, 64, 5, 'white');
    box(c, p - 3, 408, 6, 62, 3, ink);
  }
}
function flightInfo(el, carrier, departure, date) {
  const [name, there, back] = flights[carrier];
  el.className = 'route-' + carrier;
  el.children[0].textContent = ['鶴', 'ANA', '◩'][carrier];
  el.children[1].textContent = (departure ? 'Leave ' : 'Return ') + day(date) + ' March';
  el.children[2].textContent = name + ', ' + (departure ? there : back);
}
export function createFares(host, options) {
  host.innerHTML = `<div class="fare-wrap"><div class="fare-card">
    <header><div>San Francisco to Tokyo<small>Round trip for 1 adult</small></div><div><b></b><small></small></div></header>
    <canvas aria-hidden="true"></canvas>
    <button class="fare-pick" aria-description="Use arrow keys to explore fares. Press Enter to select."></button>
    <div class="fare-filter"><button aria-label="Move stay range"></button>
      <div role="slider" tabindex="0" aria-label="Minimum nights"></div>
      <div role="slider" tabindex="0" aria-label="Maximum nights"></div>
    </div>
    <footer>${'<div><i></i><span></span><small></small></div>'.repeat(2)}
      <div><span></span><small></small></div>
    </footer>
  </div></div>`;
  const card = host.querySelector('.fare-card'),
    canvas = card.querySelector('canvas'),
    paint = drawing(canvas, 800, 558);
  const grid = card.querySelector('.fare-pick'),
    filter = card.querySelector('.fare-filter');
  const [range, min, max] = filter.children;
  const [outbound, inbound, length] = card.querySelector('footer').children;
  const price = card.querySelector('header b');
  let drag = null,
    prev,
    summary = '';
  function draw(s, manual, reduced) {
    const { low, high, pick, best, locked } = s;
    const { leave, arrive, cost, stay } = pick;
    card.style.transform =
      'scale(' + (1 + (reduced || host.clientWidth < 660 ? 0 : s.zoom * 0.155)) + ')';
    if (!manual || !s.visible) {
      // Sample the filter at a row-dependent delay for the diagonal wipe, even on seek.
      const limits = out.map((_, i) => rangeAt(s.t - i * 0.015));
      s.visible = fares.map((f) => {
        if (manual || reduced) return Number(within(f, low, high));
        const [a, b] = limits[f.row];
        return ramp(f.stay, a - 0.95, a + 0.1) * ramp(f.stay, b + 0.95, b - 0.1);
      });
    }
    const key = [leave, arrive, locked, low, high].join();
    if (summary !== key) {
      summary = key;
      price.textContent = '$' + cost;
      price.nextElementSibling.textContent =
        cost > best.cost
          ? '$' + (cost - best.cost) + ' more than the cheapest'
          : low === 2 && high === 27
            ? 'Cheapest in March'
            : 'Cheapest for ' + (low === high ? low : low + ' to ' + high) + ' nights';
      flightInfo(outbound, [2, 0, 0, 0, 2, 1][pick.row % 6], true, leave);
      flightInfo(inbound, [1, 1, 2, 0][pick.col % 4], false, arrive);
      length.firstElementChild.textContent = stay + ' nights';
      length.lastElementChild.textContent = locked ? 'Selected' : 'in Tokyo';
      grid.setAttribute('aria-label', 'March ' + leave + ' to ' + arrive + ', $' + cost);
      grid.setAttribute('aria-pressed', locked);
      for (const [el, v, a, b] of [
        [min, low, 2, high],
        [max, high, low, 27],
      ]) {
        el.setAttribute('aria-valuenow', v);
        el.setAttribute('aria-valuemin', a);
        el.setAttribute('aria-valuemax', b);
      }
    }
    range.style.left = min.style.left = ((s.l - 2) / 26) * 100 + '%';
    max.style.left = ((s.r - 1) / 26) * 100 + '%';
    range.style.width = ((s.r - s.l + 1) / 26) * 100 + '%';
    const c = paint();
    if (c) chart(c, s);
  }
  const player = instrument(options, {
    demo,
    reset: () => demo(0),
    draw,
    hint: (s) =>
      s.locked ? 'Selected · Tap again to release' : 'Explore dates · Drag the nights filter',
    advance(s, dt, reduced) {
      let changed = false;
      s.visible.forEach((v, i) => {
        const target = Number(within(fares[i], s.low, s.high));
        if (v === target) return;
        changed = true;
        s.visible[i] = reduced ? target : clamp(v + (target - v > 0 ? 1 : -1) * dt * 7);
      });
      return changed;
    },
  });
  function restore(s) {
    s.pick = s.best;
    s.locked = false;
    player.paint();
  }
  function at(e) {
    const b = grid.getBoundingClientRect();
    const row = clamp(Math.floor(((e.clientY - b.top) * 12) / b.height), 0, 11);
    const col = clamp(Math.floor(((e.clientX - b.left) * 26) / b.width), 0, 25);
    return fares[row * 26 + col];
  }
  grid.onpointermove = (e) => {
    if (!e.isPrimary || (!player.manual && !e.buttons && e.movementX === 0 && e.movementY === 0))
      return;
    const s = player.control(),
      pick = at(e);
    if (!s.locked && within(pick, s.low, s.high) && pick !== s.pick) {
      s.pick = pick;
      player.paint();
    }
  };
  grid.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const s = player.control();
    prev = s.locked ? s.pick : null;
    grid.setPointerCapture(e.pointerId);
    s.locked = false;
    const f = at(e);
    if (within(f, s.low, s.high)) s.pick = f;
    player.paint();
  };
  grid.onpointerleave = () => {
    if (player.manual && !player.control().locked) restore(player.control());
  };
  grid.onclick = (e) => {
    const s = player.control();
    if ((e.detail && (!within(at(e), s.low, s.high) || at(e) === prev)) || (!e.detail && s.locked))
      return restore(s);
    if (e.detail) s.pick = at(e);
    s.locked = true;
    player.paint();
  };
  grid.onkeydown = (e) => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const s = player.control(),
      f = s.pick;
    const d = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1;
    const vertical = ['ArrowDown', 'ArrowUp'].includes(e.key);
    const row = clamp(f.row + (vertical ? d : 0), 0, Math.min(11, 27 - s.low));
    const stay = clamp(f.stay + (vertical ? -d : d), s.low, Math.min(s.high, 27 - row));
    s.pick = datePair(row + 1, row + 1 + stay);
    s.locked = false;
    player.paint();
  };
  function shift({ low, high, target }, delta) {
    const s = player.control();
    if (target === range) delta = clamp(delta, 2 - low, 27 - high);
    const a = target === max ? low : clamp(low + delta, 2, target === range ? 27 : high);
    const b = target === min ? high : clamp(high + delta, a, 27);
    Object.assign(s, selection(a, b), { l: a, r: b });
    player.paint();
  }
  filter.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const { low, high } = player.control();
    const x = e.clientX,
      b = filter.getBoundingClientRect(),
      step = b.width / 26;
    const n = (x - b.left) / step + 2;
    const target = n <= low + 0.45 ? min : n >= high + 0.55 ? max : range;
    drag = { low, high, x, step, target };
    filter.setPointerCapture(e.pointerId);
    if (e.target === filter) {
      shift(drag, Math.round(n - (target === min ? low : high + 1)));
      drag.low = player.control().low;
      drag.high = player.control().high;
    }
  };
  filter.onpointermove = (e) => {
    if (drag && filter.hasPointerCapture(e.pointerId))
      shift(drag, Math.round((e.clientX - drag.x) / drag.step));
  };
  filter.onlostpointercapture = () => {
    drag = null;
  };
  filter.onkeydown = (e) => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const { low, high } = player.control();
    shift({ low, high, target: e.target }, ['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1);
  };
  return player;
}

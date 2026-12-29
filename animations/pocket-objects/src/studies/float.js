// Isometric projector bases and floating, individually illustrated prints.
// The host supplies a shared animation clock, pause, and scene controls.
export function createFloat(root, labs, colors, interact) {
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const serial = (n) => String(n + 1).padStart(2, '0');
  const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const prints = labs.map((lab, i) => {
    const [base, rim, highlight, accent] = colors[lab.id];
    const bright = [1, 6, 8].includes(i);
    const paper = [
      '#f8905e',
      '#f9faf8',
      '#95d417',
      '#3689ff',
      '#3c3945',
      '#5297ff',
      '#ffdf60',
      '#637eff',
      '#fff1da',
    ][i];
    const ink = bright ? '#18161a' : '#fff';
    const line = bright ? '#' + accent : '#' + highlight;
    const art = [
      // Radiating bent lines.
      () =>
        repeat(24, (j) => `<path d="M${-120 + j * 23} 0 Q${250 + j * 9} 182 ${-170 + j * 25} 500" />`),
      // A folded, four-colour window.
      () =>
        ['#ff683c', '#9eca58', '#219aff', '#ffd53f']
          .map(
            (c, j) =>
              `<path transform="rotate(${j * 90} 200 192)" fill="${c}" stroke="none" d="M200 192 L-90 64 L55 -46Z"/>`,
          )
          .join(''),
      // Nested asymmetric frames.
      () =>
        repeat(
          17,
          (j) =>
            `<rect x="${-98 + j * 13}" y="${-80 + j * 11}" width="${610 - j * 25}" height="${520 - j * 22}" rx="72" transform="rotate(${j * 4} 200 188)"/>`,
        ),
      () =>
        repeat(
          28,
          (j) =>
            `<path d="M-40 ${300 - j * 13} C100 ${-150 + j * 12} 295 ${680 - j * 13} 460 ${94 + j * 9}"/>`,
        ),
      () =>
        repeat(
          29,
          (j) => `<ellipse cx="200" cy="189" rx="228" ry="140" transform="rotate(${j * 6.2} 200 189)"/>`,
        ),
      () => repeat(22, (j) => `<circle cx="${138 + j * 6}" cy="${118 + j * 6}" r="${165 + j * 3}"/>`),
      () =>
        repeat(
          15,
          (j) =>
            `<path transform="rotate(${24 * j} 200 191)" d="M190 60 Q136 -66 200 -68 Q264 -66 210 60 Z"/>`,
        ),
      () =>
        repeat(
          25,
          (j) =>
            `<path d="M-20 ${70 + j * 12} Q90 ${166 + j * 12} 200 ${60 + j * 12} T440 ${86 + j * 11}"/>`,
        ),
      () =>
        repeat(9, (j) =>
          repeat(
            7,
            (k) =>
              `<rect x="${-20 + k * 66}" y="${-58 + j * 66}" width="64" height="64" fill="${['#ff6633', '#ffac36', '#ffce81'][(k + j * 2) % 3]}" opacity="${0.23 + ((j * 3 + k) % 6) * 0.1}" stroke="none"/>`,
          ),
        ),
    ][i]();
    const mark = `<div class="fl-mark">${lab.svg}</div>`;
    const pattern = `<svg aria-hidden="true" class="fl-pattern" viewBox="0 0 400 500">
      <g fill="none" stroke="${line}" stroke-width="${i === 4 ? 1.6 : 3}">${art}</g>
      <circle cx="200" cy="189" r="129" fill="#${base}" opacity=".64"/>
    </svg>`;
    const lower = `<svg aria-hidden="true" class="fl-details" viewBox="0 0 400 500" fill="currentColor" font-family="Ins,system-ui">
      <text x="27" y="43" font-size="17" font-weight="600" letter-spacing="1">N° ${serial(i)}</text>
      <path stroke="currentColor" stroke-width="2" d="M355 35h19m-9.5-9.5v19"/>
      <path stroke="currentColor" stroke-width="1.4" opacity=".62" d="M27 380h346"/>
      <text x="24" y="445" font-size="${lab.name.length > 12 ? 42 : lab.name.length > 10 ? 51 : 61}" font-weight="600" letter-spacing="-2.6">${lab.name}</text>
      ${repeat(42, (j) => `<rect x="${27 + j * 8.36}" y="464" width="2" height="${j % 4 ? 5 : 10}" opacity=".69"/>`)}
    </svg>`;
    const style = `--ink:${ink};--base:#${base};--rim:#${rim};--paper:${paper}`;
    return { style, mini: pattern + mark, large: pattern + mark + lower };
  });
  const pedestal = `<svg class="fl-base" viewBox="-110 -65 220 148" aria-hidden="true">
    <g fill="#fffcfa" stroke-linejoin="round" stroke-width="2">
      <path d="M-104 0 L0 53 104 0 V13 L0 66 -104 13Z" fill="#d3beb9"/>
      <path d="M-104 0 L0 53 V66 L-104 13Z" fill="#eee0dc"/>
      <path d="M-104 0 L0 -53 104 0 0 53Z" stroke="#fff"/>
    </g>
    <g class="fl-tint">
      <path d="M-104 0 L0 53 104 0 V13 L0 66 -104 13Z" fill="#a64920"/>
      <path d="M-104 0 L0 53 V66 L-104 13Z" fill="#d76834"/>
      <path d="M-104 0 L0 -53 104 0 0 53Z" fill="#f08c50" stroke="#ffbd87" stroke-linejoin="round" stroke-width="2"/>
    </g>
    <ellipse cy="2" rx="35" ry="18" fill="#9d461c"/>
    <ellipse cy="-3" rx="35" ry="18" fill="#e86832"/>
    <ellipse cy="-4" rx="29" ry="14" fill="#ffb16d"/>
    <ellipse class="fl-light" cy="-5" rx="23" ry="11" fill="#fffdf5"/>
  </svg>`;
  root.innerHTML = `<style>
    .fl-deck{position:absolute;inset:0;overflow:hidden;isolation:isolate}
    .fl-deck button{position:absolute;left:0;top:0;display:block;padding:0;border:0;appearance:none;border-radius:0;font:inherit;background:none;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}
    .fl-deck button *{pointer-events:none}
    .fl-deck button:focus-visible{outline:2px solid #46251d;outline-offset:4px;border-radius:12px}
    .fl-deck .fl-preview{perspective:1200px;z-index:2}
    .fl-stack,.fl-preview .fl-art{position:absolute;inset:0;transform-style:preserve-3d}
    .fl-art{position:absolute;overflow:hidden;border-radius:9% / 7.2%;background:linear-gradient(145deg,var(--paper),var(--base) 55%,var(--rim) 145%);color:var(--ink)}
    .fl-pattern,.fl-details{position:absolute;inset:0;display:block;width:100%;height:100%}
    .fl-pattern{opacity:.36;mask-image:linear-gradient(#0003,#000 21%,#000 62%,transparent 82%)}
    .fl-mark{position:absolute;width:47%;height:37.6%;left:26.5%;top:19%}
    .fl-mark svg{display:block;width:100%;height:100%}
    .fl-art::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff48,inset 1px 2px 3px #fff3;background:linear-gradient(118deg,transparent 30%,#fff4 46%,#fff1 48%,transparent 66%);background-size:240% 100%;background-position:var(--shine,85%) center}
    .fl-preview .fl-art{box-shadow:2px 3px 0 var(--rim),3px 5px 0 var(--rim),0 2.6vh 5vh -1.1vh #65332259,0 1.3vh 1.7vh -1vh #36102545}
    .fl-deck .fl-tile{pointer-events:none}
    .fl-deck .fl-hit{position:absolute;inset:11% 0 9.6%;pointer-events:auto}
    .fl-tile .fl-art{left:22%;width:56%;top:27%;height:38%;border-radius:15% / 12%;box-shadow:calc(var(--u)*.046) calc(var(--u)*-.018) 0 var(--rim),0 calc(var(--u)*.08) calc(var(--u)*.13) #5b2d2429}
    .fl-tile .fl-art:before{position:absolute;content:"";inset:0;border-radius:inherit;box-shadow:inset 0 0 0 calc(.052 * var(--u)) #fff;opacity:var(--lift);z-index:1}
    .fl-tile .fl-mark{width:62%;height:49.6%;left:19%;top:25%}
    .fl-tile .fl-pattern{transform:translateY(11%);opacity:.45}
    .fl-base,.fl-ground,.fl-projector,.fl-beam{position:absolute;display:block}
    .fl-projector{inset:0}
    .fl-base{left:-5%;width:110%;height:40%;top:62%}
    .fl-tint{opacity:var(--lift)}
    .fl-light{filter:drop-shadow(0 0 8px #fff) drop-shadow(0 0 18px #ff8638)}
    .fl-beam{left:15%;width:70%;height:43%;bottom:12%;background:radial-gradient(ellipse closest-side at center 78%,#fff7e8af,#ff9a5290 44%,#ffb27200),radial-gradient(ellipse at center bottom,#ff944389,transparent 72%);mix-blend-mode:screen;opacity:calc(.56 + var(--lift)*.43)}
    .fl-ground{left:-20%;width:149%;height:51%;bottom:-15%;background:radial-gradient(ellipse closest-side,#54322f66,#5e3a3436 51%,transparent)}
  </style>
  <div class="fl-deck">
    <button class="fl-preview" aria-label="Show next print"><div class="fl-stack">
      ${prints.map((p) => `<div class="fl-art" style="${p.style}">${p.large}</div>`).join('')}
    </div></button>
    ${prints
      .map(
        (p, i) => `<button class="fl-tile" style="${p.style}" aria-label="${labs[i].name}">
      <div class="fl-ground"></div><div class="fl-projector">${pedestal}<div class="fl-beam"></div></div>
      <div class="fl-art">${p.mini}</div>
      <div class="fl-hit"></div>
    </button>`,
      )
      .join('')}
  </div>`;
  const deck = root.querySelector('.fl-deck');
  const preview = deck.querySelector('.fl-preview');
  const stack = preview.firstElementChild;
  let focus = 0,
    first = 0,
    age = 0,
    time = 0,
    W = 0,
    H = 0,
    unit = 0,
    px = 0,
    py = 0,
    tiltX = 0,
    tiltY = 0;
  let gesture = null,
    dragged = false;
  const tiles = [...deck.querySelectorAll('.fl-tile')].map((button, i) => ({
    button,
    hero: stack.children[i],
    card: button.querySelector('.fl-art'),
    base: button.querySelector('.fl-projector'),
    lift: 0,
    speed: 0,
    reveal: 0,
    side: 1,
  }));
  function layout() {
    const w = root.clientWidth,
      h = root.clientHeight;
    if (!w || !h) return false;
    if (w === W && h === H) return true;
    W = w;
    H = h;
    const stacked = w / h < 0.89,
      wide = w / h >= 1.34;
    const columns = wide ? 5 : 3,
      rows = Math.ceil(tiles.length / columns);
    const areaW = w * (stacked ? 0.95 : wide ? 0.65 : 0.562);
    const areaH = h * (stacked ? 0.438 : 0.697);
    const centerX = w * (stacked ? 0.5 : wide ? 0.646 : 0.689);
    const centerY = h * (stacked ? 0.586 : 0.445);
    const size = Math.min(w * (stacked ? 0.5 : wide ? 0.252 : 0.31), h * (stacked ? 0.182 : 0.462));
    const largeX = w * (stacked ? 0.5 : wide ? 0.168 : 0.192),
      largeY = h * (stacked ? 0.216 : 0.45);
    preview.style.width = size + 'px';
    preview.style.height = size * 1.25 + 'px';
    preview.style.transform = `translate3d(${largeX - size * 0.5}px,${largeY - size * 0.625}px,0)`;
    const pitch = 2.035,
      gap = 2.95,
      extra = wide ? 0 : 0.48;
    unit = Math.min(areaW / (pitch * (columns - 1 + extra) + 2.13), areaH / ((rows - 1) * gap + 3.4));
    deck.style.setProperty('--u', unit + 'px');
    tiles.forEach(({ button }, i) => {
      const row = Math.floor(i / columns),
        col = i % columns;
      const x =
        centerX +
        (col - (columns - 1) * 0.5 + (wide ? (row % 2) * 0.5 : ((row % 2) - 0.5) * extra)) *
          pitch *
          unit;
      const y = centerY + ((row - (rows - 1) * 0.5) * gap + 0.98) * unit;
      button.style.width = unit * 2 + 'px';
      button.style.height = unit * 3.7 + 'px';
      button.style.transform = `translate3d(${x - unit}px,${y - 2.945 * unit}px,0)`;
    });
    return true;
  }
  function choose(index, user = false) {
    const next = (index + labs.length) % labs.length;
    if (user) interact(next);
    if (next === focus && user) {
      tiles[next].speed = 3.4;
      return;
    }
    const side = next > focus ? 1 : -1;
    tiles[focus].side = -side;
    focus = next;
    tiles[next].side = side;
    preview.setAttribute('aria-label', labs[next].name + ' print. Show next print');
    tiles.forEach(({ button, hero }, i) => {
      button.setAttribute('aria-pressed', String(i === next));
      button.style.zIndex = i === next ? 1 : 0;
      hero.style.zIndex = i === next ? 2 : 1;
    });
  }
  function reset(index = 0) {
    age = time = 0;
    px = py = tiltX = tiltY = 0;
    gesture = null;
    dragged = false;
    first = index;
    choose(index);
    for (const [i, t] of tiles.entries()) {
      t.lift = t.reveal = +(i === index);
      t.speed = 0;
    }
  }
  function key(k) {
    if (k === 'ArrowRight' || k === 'Enter') choose(focus + 1, true);
    if (k === 'ArrowLeft') choose(focus - 1, true);
    if (k === 'Escape') choose(first, true);
  }
  tiles.forEach(({ button }, i) => {
    button.addEventListener('pointermove', (e) => {
      if (i !== focus && (e.movementX || e.movementY) && e.pointerType !== 'touch') choose(i, true);
    });
    button.addEventListener('click', () => choose(i, true));
  });
  preview.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    interact(focus);
    dragged = false;
    gesture = { id: e.pointerId, x: e.clientX };
    preview.setPointerCapture(e.pointerId);
  });
  preview.addEventListener('pointermove', (e) => {
    const rect = preview.getBoundingClientRect();
    px = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
    py = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
  });
  preview.addEventListener('pointerleave', () => {
    if (!gesture) px = py = 0;
  });
  preview.addEventListener('pointerup', (e) => {
    if (gesture?.id !== e.pointerId) return;
    const dx = e.clientX - gesture.x;
    dragged = Math.abs(dx) > 24;
    if (dragged) choose(focus + (dx < 0 ? 1 : -1), true);
    gesture = null;
    px = py = 0;
  });
  preview.addEventListener('lostpointercapture', () => {
    gesture = null;
    px = py = 0;
  });
  preview.addEventListener('click', (e) => {
    if (e.detail === 0 || !dragged) choose(focus + 1, true);
    dragged = false;
  });
  function frame(dt, elapsed, auto, reduce) {
    if (!layout()) return;
    dt = clamp(dt, 0, 0.055);
    age += dt;
    if (!reduce) time += dt;
    if (auto && !reduce) {
      const target =
        (first + (elapsed < 0.63 ? 0 : elapsed < 1.32 ? 2 : elapsed < 2.04 ? 7 : 4)) % tiles.length;
      if (target !== focus) choose(target);
    }
    const smooth = reduce ? 1 : 1 - Math.exp(-dt * 11);
    tiltX += (px - tiltX) * smooth;
    tiltY += (py - tiltY) * smooth;
    const bob = reduce ? 0 : Math.sin(time * 1.57) * unit * 0.077;
    const yaw = reduce ? 0 : tiltX * 17 + 4.1 * Math.sin(time * 0.89 + 0.3);
    const pitch = reduce ? 0 : -tiltY * 12 + 2.2 * Math.sin(time * 0.69);
    stack.style.transform = `translateY(${bob}px) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${reduce ? 0 : -1.6 + Math.sin(time) * 1.08}deg)`;
    stack.style.setProperty('--shine', 57 + yaw * 2.8 + '%');
    for (const [i, tile] of tiles.entries()) {
      const to = +(focus === i);
      if (reduce) {
        tile.lift = tile.reveal = to;
        tile.speed = 0;
      } else {
        for (let j = 0; j < 4; j++) {
          tile.speed += (((to - tile.lift) * 230 - 21 * tile.speed) * dt) / 4;
          tile.lift += (tile.speed * dt) / 4;
        }
        tile.reveal = clamp(tile.reveal + (to ? 4.6 : -4.2) * dt);
      }
      const fade = tile.reveal,
        hidden = !fade;
      const shift = Math.pow(1 - fade, 3);
      tile.hero.style.visibility = hidden ? 'hidden' : 'visible';
      if (!hidden) {
        tile.hero.style.opacity = String(1 - Math.pow(1 - fade, 2));
        tile.hero.style.transform = `translate3d(${tile.side * shift * 24}%,${shift * 8}%,0) rotateY(${tile.side * shift * 20}deg) rotateZ(${tile.side * shift * 9}deg) scale(${1 - 0.08 * shift})`;
      }
      const lift = tile.lift;
      const phase = i * 1.7 + time * 1.25;
      const entry = reduce ? 0 : Math.pow(1 - clamp((age - 0.023 * i) / 0.34), 3);
      const rise = lift * 0.39 + (reduce ? 0 : 0.113 * Math.sin(phase)) - entry * 0.54;
      const roll = reduce ? 0 : 1.9 * Math.sin(time * 0.9 + i * 2.1);
      const turn = reduce ? 0 : 6 * Math.sin(phase * 0.48) + entry * 52;
      tile.button.style.setProperty('--lift', clamp(lift));
      tile.button.style.setProperty('--shine', 61 + 31 * Math.sin(phase * 0.77) + '%');
      tile.base.style.transform = `translateY(${-lift * 0.15 * unit}px)`;
      tile.card.style.transform = `perspective(${unit * 8}px) translateY(${-rise * unit}px) rotateY(${turn}deg) rotateZ(${roll}deg) scale(${1 + 0.106 * lift - 0.27 * entry})`;
      tile.card.style.opacity = String(1 - entry);
    }
  }
  return { frame, reset, key };
}

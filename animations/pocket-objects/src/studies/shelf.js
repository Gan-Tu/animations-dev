// The rail and the moving hardcover share a spine. Its left edge is also the
// cover hinge, so that the book can swing forward without changing anchors.
export function createShelf(root, labs, colors, interact) {
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(n, b));
  const ease = (n) => ((n = clamp(n)), n * n * (3 - 2 * n));
  const mix = (a, b, t) => a + (b - a) * t;
  const wrap = (n, l) => ((n % l) + l) % l;
  const text = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const num = (n) => String(n + 1).padStart(2, '0');
  const books = labs.flatMap((lab, i) =>
    lab.items.map((title, j) => {
      const [base, rim, pale, accent] = colors[lab.id];
      const ink = [base, pale, '17171a', accent, 'fffaf2', base, rim, pale][j % 8];
      const light =
        [0, 2, 4].reduce((s, k, c) => s + parseInt(ink.slice(k, k + 2), 16) * [0.28, 0.57, 0.15][c], 0) >
        152;
      return {
        lab,
        i,
        j,
        title: text(title),
        css: `--cloth:#${ink};--ink:${light ? '#141419' : '#fff'};--edge:#${accent}`,
      };
    }),
  );
  // Orthographic miniatures. Draw each stack back to front, in its own local coordinates.
  function island(lab, i) {
    const [base, rim, pale, accent] = colors[lab.id];
    const primary = i === 1 || i === 8 ? accent : base;
    let out = '<svg viewBox="-100 -120 200 205" aria-hidden="true">';
    function block(x, y, r, h, c) {
      const t = r * 0.48;
      out += `<g transform="translate(${x} ${y})" fill="#${c}" stroke-linejoin="round">
        <path d="M0 0l${r} ${t}v${h}L0 ${2 * t + h}l${-r} ${-t}v${-h}z"/>
        <path fill="#221620" opacity=".11" d="M${-r} ${t}l${r} ${t}v${h}l${-r} ${-t}z"/>
        <path fill="#231525" opacity=".24" d="M${r} ${t}l${-r} ${t}v${h}l${r} ${-t}z"/></g>`;
    }
    block(0, -48, 98, 16, 'fffefa');
    block(0, -52, 98, 5, 'ffffff');
    [
      [0, -27],
      [-47, -5],
      [47, -5],
      [0, -4],
      [0, 18],
    ].forEach(([x, y], k) => {
      const depth = 2 + ((i * 19 + k * 11) % 7);
      out += `<path fill="#211727" opacity=".15" d="M${x - 21} ${y + 3}l26 -12 25 12 -26 12z"/>`;
      for (let s = 0; s < depth; s++) {
        const shift = Math.sin(i * 12 + s * 9 + k) * 2;
        const c = [primary, pale, 'ffffff', primary][s % 4];
        block(x + shift, y - s * 8 - 17, 22, 7, c);
        out += `<path opacity=".85" fill="#fffaf0" d="M${x + shift + 0.9} ${y - s * 8 + 6}l20 -9.6v3.4l-20 9.6z"/>`;
      }
    });
    return out + '</svg>';
  }
  root.innerHTML = `<style>
  .bk-stage{position:absolute;inset:0;overflow:hidden;touch-action:none;perspective:none;isolation:isolate}
  .bk-stage button{display:block;border:0;padding:0;min-width:0;min-height:0;background:none;font:inherit;transition:none;border-radius:0;transform-origin:center;touch-action:none;cursor:pointer}
  .bk-stage svg{display:block;width:100%;height:100%;pointer-events:none}
  .bk-isle{position:absolute;top:0;left:0;filter:drop-shadow(0 1.1vh .7vh #4e2c352e)}
  .bk-isle:focus-visible{outline-offset:-.7vh}
  .bk-strip{position:absolute;left:0;right:0;bottom:22%;height:39%;cursor:grab;isolation:isolate}
  .bk-strip:after{content:"";position:absolute;top:100%;left:0;right:0;height:1vh;background:#1d0e1633;filter:blur(.8vh);pointer-events:none}
  .bk-stage .bk-spine,.bk-side{position:absolute;bottom:0;left:0;color:var(--ink);background:linear-gradient(90deg,#0003,#fff1 14%,transparent 38%,#0001 85%,#0003),var(--cloth);border-radius:8% / 1.4%;box-shadow:inset 0 0 0 1px #0001,0 .8vh 1.4vh -.5vh #31152659}
  .bk-spine b,.bk-side b{position:absolute;top:5%;left:50%;transform:translateX(-50%);writing-mode:vertical-rl;text-align:left;font-weight:650;letter-spacing:-.025em;line-height:1.08;max-height:77%;overflow-wrap:anywhere}
  .bk-spine i,.bk-side i{position:absolute;bottom:4%;left:25%;width:50%;aspect-ratio:1}
  .bk-spine:hover:after{content:"";position:absolute;inset:0 0 -18%}
  .bk-veil{position:absolute;z-index:1;inset:0;background:radial-gradient(ellipse at 35% 24%,#ffefe7ee,#ffc5d8ed 60%,#eda8bfea)}
  .bk-room{position:absolute;z-index:2;inset:0;perspective:1800px;perspective-origin:50% 44%;pointer-events:none}
  .bk-body,.bk-hinge{position:absolute;left:0;top:0;width:360px;height:490px;transform-origin:left center;transform-style:preserve-3d;pointer-events:auto;cursor:pointer}
  .bk-back,.bk-page,.bk-jacket,.bk-inside{position:absolute;inset:0;border-radius:3px 11px 11px 3px}
  .bk-back{transform:translateZ(-52px);background:var(--cloth);box-shadow:6px 48px 62px -16px #3b172b70}
  .bk-fore,.bk-foot{position:absolute;background:repeating-linear-gradient(90deg,#e3d9ca 0 1px,#fcf8eb 1px 3px)}
  .bk-fore{right:7px;top:7px;height:476px;width:46px;transform-origin:right;transform:translateZ(-4px) rotateY(-90deg)}
  .bk-foot{left:0;bottom:7px;width:353px;height:46px;transform-origin:bottom;transform:translateZ(-4px) rotateX(90deg);background:repeating-linear-gradient(#dacdbc 0 1px,#fffbed 1px 3px)}
  .bk-side{width:52px;height:490px;transform-origin:left;transform:translateZ(-52px) rotateY(-90deg);font-size:19px}
  .bk-page{inset:7px 7px 7px 0;transform:translateZ(-4px);background:linear-gradient(90deg,#cbbfae,#f2eadd 5%,#fffdf5 20%,#fffdf8 95%,#eee8df);padding:38px;color:#171519}
  .bk-jacket,.bk-inside{backface-visibility:hidden;overflow:hidden}
  .bk-jacket{background:linear-gradient(90deg,#0004,#fff2 3%,#0002 4%,#fff1 6%,transparent 8%),var(--cloth);color:var(--ink);padding:36px 28px 25px 36px;box-shadow:inset 0 0 0 1px #0002}
  .bk-jacket b,.bk-page b{display:block;font-weight:650;line-height:1.02;letter-spacing:-.045em;overflow-wrap:anywhere}
  .bk-jacket small,.bk-page small{display:flex;justify-content:space-between;border-top:1.5px solid;padding:9px 0 27px;font-weight:600;font-size:16px}
  .bk-jacket i{position:absolute;bottom:26px;right:27px;width:111px;height:111px}
  .bk-jacket:after{content:"";position:absolute;inset:0;opacity:.14;background:repeating-linear-gradient(92deg,#0002 0 1px,transparent 1px 3px),repeating-linear-gradient(3deg,#fff3 0 1px,transparent 1px 2px)}
  .bk-inside{transform:rotateY(180deg);background:var(--edge);box-shadow:inset -16px 0 26px #0003,inset 0 0 0 7px var(--cloth),-6px 34px 46px -18px #4d193751}
  .bk-page i{display:block;width:54px;height:54px;margin:46px auto 28px}
  .bk-page b{text-align:center;text-wrap:balance;font-size:29px}
  .bk-page em{position:absolute;bottom:29px;right:32px;font-size:14px;font-style:normal;font-weight:550}
  .bk-flag{position:absolute;top:6px;right:35px;background:var(--edge);height:43px;width:16px;transform:translateZ(-3px);clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)}
  </style><div class="bk-stage">
  ${labs.map((lab, i) => `<button class="bk-isle" data-isle="${i}" aria-label="${lab.name}">${island(lab, i)}</button>`).join('')}
  <div class="bk-strip">${books.map(({ lab, title, css }, n) => `<button class="bk-spine" data-book="${n}" style="${css}" aria-label="${title}"><b>${title}</b><i>${lab.svg}</i></button>`).join('')}</div>
  <div class="bk-veil" hidden></div>
  <div class="bk-room" hidden><div class="bk-body" role="button" tabindex="0" aria-label="Turn cover"></div></div>
  </div>`;
  const stage = root.lastElementChild;
  const $ = (s) => stage.querySelector('.bk-' + s);
  const islands = [...stage.querySelectorAll('.bk-isle')];
  const strip = $('strip'),
    spines = [...strip.children],
    veil = $('veil'),
    room = $('room'),
    body = $('body');
  let W = 0,
    H = 0,
    selected = 0,
    hover = -1,
    target = 0,
    offset = 0,
    total = 0,
    drag = null,
    moved = false,
    isle = -1;
  let shown = -1,
    fly = 0,
    turn = 0,
    show = false,
    open = false,
    autoStart = false,
    autoEnd = false;
  const center = (n) => books[n].x + books[n].w / 2;
  function resize() {
    W = root.clientWidth;
    H = root.clientHeight;
    let cursor = 0;
    books.forEach((b, n) => {
      b.h = H * (0.302 + ((n * 13 + Math.floor(n / 4)) % 8) * 0.008);
      b.w = b.h * (b.title.length > 35 ? 0.163 : 0.134);
      b.x = cursor;
      cursor += b.w + Math.max(2, H * 0.004);
      const s = spines[n].style;
      s.width = b.w + 'px';
      s.height = b.h + 'px';
      s.fontSize = b.h * (b.title.length > 49 ? 0.039 : 0.046) + 'px';
    });
    total = cursor;
    target = offset = center(selected);
  }
  function choose(n) {
    selected = wrap(n, books.length);
    target = center(selected);
  }
  function populate(n) {
    shown = n;
    const { lab, title, css, j } = books[n];
    const size = title.length > 44 ? 33 : title.length > 29 ? 37 : 43;
    body.style.cssText = css;
    body.innerHTML = `<div class="bk-back"></div><div class="bk-foot"></div><div class="bk-fore"></div>
      <div class="bk-side"><b style="font-size:${title.length > 48 ? 17 : 20}px">${title}</b><i>${lab.svg}</i></div>
      <div class="bk-page"><small>${lab.name}</small><i>${lab.svg}</i><b>${title}</b><em>${num(j)}</em></div><div class="bk-flag"></div>
      <div class="bk-hinge"><div class="bk-jacket"><small>${lab.name}<span>${num(j)}</span></small><b style="font-size:${size}px">${title}</b><i>${lab.svg}</i></div>
      <div class="bk-inside"><svg viewBox="0 0 360 490" fill="none" stroke="#fff" opacity=".69">${Array.from({ length: 36 }, (_, k) => `<ellipse cx="180" cy="245" rx="${68 + k * 2.55}" ry="${22 + k * 4.25}" transform="rotate(${k * 5.3} 180 245)"/>`).join('')}</svg></div></div>`;
  }
  function reveal(n) {
    selected = n;
    populate(n);
    show = open = true;
  }
  function reset(labIndex = 0, bookIndex) {
    const li = wrap(labIndex, labs.length);
    selected = books.findIndex((b) => b.i === li) + wrap(bookIndex ?? 1, labs[li].items.length);
    show = open = autoStart = autoEnd = false;
    hover = isle = shown = -1;
    fly = turn = 0;
    drag = null;
    moved = false;
    room.hidden = veil.hidden = true;
    resize();
    if (Number.isInteger(bookIndex)) reveal(selected);
  }
  function distance(n) {
    const d = center(n) - offset;
    return d - total * Math.round(d / total);
  }
  function key(k) {
    if (!['ArrowRight', 'ArrowLeft', 'Enter', 'Escape'].includes(k)) return false;
    if (k === 'Escape') show = open = false;
    else if (k === 'Enter') {
      if (show) open = !open;
      else reveal(selected);
    } else {
      choose(selected + (k === 'ArrowRight' ? 1 : -1));
      if (show) reveal(selected);
    }
    interact(books[selected].i);
    return true;
  }
  stage.onpointerover = (e) => {
    if (e.pointerType === 'touch' || drag || show) return;
    const t = e.target.closest('button');
    hover = t?.dataset.book != null ? +t.dataset.book : -1;
    isle = t?.dataset.isle != null ? +t.dataset.isle : -1;
  };
  stage.onpointerleave = () => {
    hover = isle = -1;
  };
  strip.onpointerdown = (e) => {
    interact();
    drag = { x: e.clientX, o: offset };
    moved = false;
  };
  stage.onpointermove = (e) => {
    if (!drag) return;
    if (!e.buttons) {
      drag = null;
      return;
    }
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5 && !moved) {
      strip.setPointerCapture(e.pointerId);
      moved = true;
      hover = -1;
    }
    if (moved) offset = target = drag.o - dx;
  };
  stage.onpointerup = stage.onpointercancel = () => {
    drag = null;
  };
  strip.onwheel = (e) => {
    e.preventDefault();
    interact();
    hover = -1;
    target += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  };
  stage.onclick = (e) => {
    if (moved) {
      moved = false;
      if (strip.contains(e.target)) return;
    }
    const t = e.target.closest('button');
    if (show) {
      if (body.contains(e.target)) open = !open;
      else show = open = false;
    } else if (t?.dataset.book != null) reveal(+t.dataset.book);
    else if (t?.dataset.isle != null) choose(books.findIndex((b) => b.i === +t.dataset.isle));
    else return;
    interact(books[selected].i);
  };
  function frame(dt, time, auto, reduce) {
    if (W !== root.clientWidth || H !== root.clientHeight) resize();
    if (!W || !H) return;
    const tick = reduce ? 0 : time;
    const easeTo = reduce ? 1 : 1 - Math.exp(-dt * 12);
    const mobile = W / H < 1;
    const size = Math.min(W * (mobile ? 0.187 : 0.134), H * (mobile ? 0.148 : 0.201));
    const gap = Math.min(W * (mobile ? 0.098 : 0.105), size * (mobile ? 0.68 : 0.88));
    offset += distanceToTarget() * easeTo;
    const demo = auto && !reduce;
    if (demo) {
      if (!autoStart && time >= 1.12) {
        autoStart = true;
        reveal(selected);
      }
      if (time > 3.42) open = false;
      if (!autoEnd && time > 3.96) {
        autoEnd = true;
        show = false;
      }
    }
    if (reduce) {
      fly = Number(show);
      turn = Number(show && open);
    } else {
      if (show) fly = clamp(fly + dt / 0.66);
      else if (turn < 0.2) fly = clamp(fly - dt / 0.52);
      if (show && open && fly === 1) turn = clamp(turn + dt / 0.83);
      if (!open || !show) turn = clamp(turn - dt / 0.67);
    }
    const f = ease(fly),
      a = ease(turn);
    const active = demo && tick > 0.52 && !autoStart ? selected : hover;
    for (let i = 0; i < islands.length; i++) {
      const el = islands[i],
        on = isle === i;
      const appear = reduce ? 1 : ease((time - i * 0.035) / 0.45);
      const x = W / 2 + (i - 4) * gap - size / 2;
      const y =
        H * (mobile ? 0.244 : 0.247) + (i % 2 ? 1 : -1) * (mobile ? 0.06 : 0.042) * H - size * 0.48;
      const lift = (on ? 0.11 : 0) + 0.03 * Math.sin(tick * 2.8 - i * 0.6);
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.transform = `translate3d(${x}px,${y + size * ((1 - appear) * 0.45 - lift)}px,0) scale(${(on ? 1.09 : 1) * appear})`;
      el.style.opacity = appear;
    }
    for (let n = 0; n < books.length; n++) {
      const b = books[n],
        el = spines[n],
        d = distance(n);
      const visible = Math.abs(d) < W * 0.5 + b.w * 2 && !(n === shown && fly > 0);
      el.hidden = !visible;
      if (!visible) continue;
      const entrance = reduce ? 1 : ease((time - 0.05 - (d / W + 0.5) * 0.3) / 0.51);
      const hovered = n === active || el.matches(':focus-visible');
      b.pop = (b.pop ?? 0) + (+hovered - (b.pop ?? 0)) * easeTo;
      const x = W / 2 + d - b.w / 2;
      const rise = b.pop * 0.054 * H;
      const y = b.h * (1 - entrance) - rise;
      el.style.zIndex = b.pop > 0.02 ? 2 : 1;
      el.style.opacity = entrance;
      el.style.transform = `translate3d(${x}px,${y}px,0) perspective(750px) rotateX(${-6 * b.pop}deg) rotateY(${-16 * b.pop}deg) scale(${1 + b.pop * 0.13})`;
    }
    veil.hidden = room.hidden = fly === 0;
    if (!fly || shown < 0) return;
    const b = books[shown];
    const wide = Math.min((H * 0.61) / 490, (W * 0.67) / 360);
    const spread = Math.min((H * 0.52) / 490, (W * 0.412) / 360);
    const scale = mix(b.h / 490, mix(wide, spread, a), f);
    const angle = mix(90, mix(20, 5, a), f);
    const x = W / 2 + mix(distance(shown) + b.w / 2, (-157 + 153 * a) * scale, f);
    const y =
      mix(H * 0.78 - b.h / 2 - (b.pop || 0) * H * 0.054, H * 0.445, f) -
      Math.sin(Math.PI * f) * H * 0.055;
    veil.style.opacity = f;
    body.style.transform = `translate3d(${x}px,${y - 245}px,0) scale3d(${scale},${scale},${scale}) rotateZ(${-4 * Math.sin(Math.PI * f)}deg) rotateX(${f * (5 + 3 * a)}deg) rotateY(${angle}deg)`;
    $('hinge').style.transform = `rotateY(${-160 * a}deg)`;
    body.setAttribute('aria-expanded', String(open));
  }
  function distanceToTarget() {
    const d = target - offset;
    return d - total * Math.round(d / total);
  }
  return { frame, reset, key };
}

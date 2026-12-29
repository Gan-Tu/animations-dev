// Folding paperboard cartons. Geometry uses a 138 × 90 mm footprint, with
// independently hinged lids, dust flaps and an inset stack of paper inserts.
export function createBoxes(root, labs, colors, interact) {
  const editions = [
    ['anthropic', 'Claude<br>Cookbooks', 'Claude', 228, '#fffcf3', '#251814'],
    ['google-deepmind', 'Gemma 4<br>Technical<br>Report', 'Gemma', 262, '#b9d4ff', '#0a2759'],
    ['openai', 'GPT-5<br>System<br>Card', 'GPT-5', 300, '#281917', '#ffede0'],
    ['hugging-face', 'The Smol<br>Training<br>Playbook', 'SmolLM', 196, '#ffce4b', '#422315'],
    ['meta', 'Llama 4<br>Multimodal<br>Models', 'Llama', 238, '#ff9870', '#441905'],
  ];
  const smooth = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));
  const paper = ['#fffdf2', '#efe6d0', '#fffdfa'];
  const ink = ['#e6774b', '#2f6df0', '#ff936b', '#ed631b', '#b64824'];

  root.style.background =
    'radial-gradient(ellipse 77% 67% at 51% 46%,#8a432a 0%,#602e1e 50%,#431e14 86%,#361813 100%)';
  root.innerHTML = `<style>
    .cartons{position:absolute;inset:0;isolation:isolate;touch-action:none}
    .cartons .ct-zone{position:absolute;border:none;background:none;cursor:pointer;padding:0;text-align:left;color:var(--print);font:inherit;outline-offset:4px;overflow:visible}
    .ct-zone:focus-visible{outline:1px dashed #fffa}
    .ct-shadow{position:absolute;left:-24%;width:152%;height:24%;top:87%;border-radius:50%;background:radial-gradient(closest-side,#1c0500a6,transparent)}
    .cartons .ct-body{display:block;position:absolute;left:50%;top:100%;margin-left:-69px;width:138px;transform-origin:50% 50%;transform-style:preserve-3d;pointer-events:none}
    .ct-body>span{position:absolute;display:block;background:var(--paper);box-shadow:inset 0 0 0 .65px #210a060e}
    .ct-body .ct-front{inset:0;transform:translateZ(45px);border-radius:1px;padding:14px 12px;overflow:hidden;background:linear-gradient(118deg,#fff1,transparent 40%,#2a0d040a),var(--paper);box-shadow:inset 1.5px 0 1px #fff2,inset -1px 0 .8px #19040017,inset 0 1px .3px #fff4}
    .ct-front small{display:block;font-weight:550;font-size:12.5px;letter-spacing:-.015em;line-height:1.1}
    .ct-front strong{display:block;font-weight:650;font-size:21px;line-height:.99;letter-spacing:-.044em;margin-top:6px}
    .ct-front i{position:absolute;left:12px;bottom:12px;width:36px;height:36px}
    .ct-front svg,.ct-lid svg{display:block;width:100%;height:100%}
    .ct-front .ct-stamp{position:absolute;width:61px;height:61px;right:-7px;bottom:-8px;opacity:.63}
    .ct-body .ct-side{top:0;bottom:0;left:24px;width:90px;background:linear-gradient(83deg,#200b092c,#19050045),var(--paper);transform:rotateY(90deg) translateZ(69px)}
    .ct-side .ct-code{position:absolute;left:20px;top:14px;width:50px;height:17px;background:repeating-linear-gradient(90deg,currentColor 0 2px,transparent 2px 3px,currentColor 3px 4px,transparent 4px 6px,currentColor 6px 6.5px,transparent 6.5px 9px);opacity:.7}
    .ct-side i{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);writing-mode:vertical-rl;font-size:14px;letter-spacing:-.022em;font-weight:600;font-style:normal}
    .ct-body .ct-base{left:0;right:0;bottom:-45px;height:90px;transform:rotateX(90deg);background:linear-gradient(#29060550,#27060236),var(--paper)}
    .ct-body .ct-mouth{top:-45px;width:100%;height:90px;transform:rotateX(90deg) translateZ(-1px);background:linear-gradient(#120803db,#22110988),var(--paper);box-shadow:inset 0 0 0 2.5px #fff6,inset 0 0 18px #100604ce}
    .ct-body .ct-flap{width:34px;height:89px;top:-44px;background:linear-gradient(95deg,#381b0d33,#fff3),var(--paper);border-radius:0 9px 9px 0;transform-origin:0 50%}
    .ct-body .ct-flap.right{right:0;transform-origin:100% 50%;border-radius:9px 0 0 9px}
    .ct-body .ct-lid{left:0;right:0;top:0;height:90px;transform-origin:50% 0;background:linear-gradient(5deg,#fff2,transparent),var(--paper);border-radius:0 0 2px 2px;box-shadow:inset 0 1px 1px #19040344,inset 0 -1px #fff4,0 0 1px #19070438}
    .ct-lid i{position:absolute;width:35px;height:35px;top:28px;left:51px;opacity:.72}
    .ct-body .ct-insert{left:8px;right:8px;top:0;height:58px;border-radius:3px 3px 0 0;box-shadow:0 -1px 2px #2a09043b;transform-origin:50% 100%}
    .ct-insert:before{content:"";display:block;width:25px;height:3px;border-radius:2px;margin:7px 0 0 7px;background:var(--tab)}
    .ct-insert:after{content:"";display:block;width:86px;height:10px;margin:4px 7px;background:repeating-linear-gradient(180deg,#2c110c33 0 1px,transparent 1px 4px)}
  </style><div class="cartons"></div>`;
  const group = root.lastElementChild;
  const cartons = editions.map(([id, title, spine, h, paperColor, print], i) => {
    const lab = labs.find((l) => l.id === id);
    const button = document.createElement('button');
    button.className = 'ct-zone';
    button.setAttribute('aria-label', lab.name + ' · ' + title.replaceAll('<br>', ' '));
    button.style.cssText = `--paper:${paperColor};--print:${print};--tab:${ink[i]}`;
    const printMark = Array.from(
      { length: 10 },
      (_, j) =>
        `<ellipse cx="31" cy="31" rx="${10 + j * 2}" ry="${3 + j * 2}" transform="rotate(${i * 19 + j * 10} 31 31)"/>`,
    ).join('');
    button.innerHTML = `<span class="ct-shadow"></span>
      <span class="ct-body" aria-hidden="true" style="height:${h}px;margin-top:-${h}px">
        <span class="ct-base"></span><span class="ct-mouth"></span>
        <span class="ct-lid"><i>${lab.svg}</i></span>
        <span class="ct-flap"></span><span class="ct-flap right"></span>
        ${paper.map((t) => `<span class="ct-insert" style="background:${t}"></span>`).join('')}
        <span class="ct-front"><small>${lab.name}</small><strong>${title}</strong><i>${lab.svg}</i>
          <svg class="ct-stamp" viewBox="0 0 62 62" fill="none" stroke="currentColor" stroke-width=".72">${printMark}</svg>
        </span>
        <span class="ct-side"><span class="ct-code"></span><i>${spine}</i></span>
      </span>`;
    group.append(button);
    button.onpointermove = (e) => {
      if (e.pointerType !== 'touch' && hovered !== i && (e.movementX || e.movementY)) {
        hovered = i;
        selected = i;
        locked = -1;
        interact();
      }
    };
    button.onpointerleave = () => {
      if (hovered === i) hovered = -1;
    };
    button.onclick = () => {
      selected = i;
      hovered = -1;
      locked = locked === i ? -1 : i;
      interact();
    };
    const get = (cls) => button.querySelector('.ct-' + cls);
    return {
      button,
      h,
      shadow: get('shadow'),
      body: get('body'),
      lid: get('lid'),
      flaps: [...button.querySelectorAll('.ct-flap')],
      inserts: [...button.querySelectorAll('.ct-insert')],
      lift: 0,
      velocity: 0,
      open: 0,
      swing: 0,
    };
  });
  let hovered = -1,
    selected = 2,
    locked = -1,
    width = 0,
    height = 0,
    unit = 1;
  function resize() {
    width = root.clientWidth;
    height = root.clientHeight;
    const rows = width / height < 1.08;
    // Leave room above the tallest open carton for the mobile scene picker.
    unit = Math.min(width / (rows ? 640 : 1090), height / (rows ? 1460 : 722));
    cartons.forEach((box, i) => {
      const x = width / 2 + (rows ? (i < 3 ? i - 1 : i - 3.5) : i - 2) * unit * 206;
      const y = height * (rows ? (i < 3 ? 0.47 : 0.81) : 0.707);
      const s = box.button.style;
      s.left = x - 96 * unit + 'px';
      s.top = y - unit * (box.h + 34) + 'px';
      s.width = 192 * unit + 'px';
      s.height = (box.h + 34) * unit + 'px';
    });
  }
  function reset() {
    selected = 2;
    hovered = locked = -1;
    for (const box of cartons) box.lift = box.open = box.velocity = box.swing = 0;
    resize();
  }
  function key(k) {
    hovered = -1;
    if (k === 'ArrowRight' || k === 'ArrowLeft') {
      selected = (selected + (k === 'ArrowRight' ? 1 : 4)) % 5;
      locked = selected;
    } else if (k === 'Enter') locked = locked === selected ? -1 : selected;
    else if (k === 'Escape') locked = -1;
    else return false;
    interact();
    return true;
  }
  function frame(dt, time, auto, reduce) {
    if (width !== root.clientWidth || height !== root.clientHeight) resize();
    const t = reduce ? 0 : time;
    const demo = auto && !reduce;
    const phase = t % 4.8;
    const active = demo
      ? phase < 0.48
        ? -1
        : phase < 1.39
          ? 1
          : phase < 2.63
            ? 2
            : phase < 3.6
              ? 4
              : phase < 4.44
                ? 3
                : -1
      : hovered >= 0
        ? hovered
        : locked;
    if (active >= 0) selected = active;
    cartons.forEach((box, i) => {
      const { h, button, body, shadow, lid, flaps, inserts } = box;
      const target = Number(active === i);
      button.setAttribute('aria-pressed', String(!!target));
      button.style.zIndex = box.lift > 0.25 ? 2 : 1;
      if (reduce) {
        box.lift = box.open = target;
        box.velocity = box.swing = 0;
      } else {
        // Light lid overshoots its stop. The heavier carton settles more slowly.
        for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
          const s = Math.min(left, 1 / 120);
          box.velocity += s * (124 * (target - box.lift) - 18 * box.velocity);
          box.lift += s * box.velocity;
          box.swing += s * (203 * (target - box.open) - 18 * box.swing);
          box.open += s * box.swing;
          if (box.open < 0) {
            box.open = 0;
            box.swing = 0;
          }
        }
      }
      const entry = reduce ? 1 : smooth((t - i * 0.065) / 0.52);
      const drift = reduce ? 0 : 5 * Math.sin(2.4 * t - i * 0.76);
      const drop = (entry - 1) * 164 + drift - 21 * box.lift;
      const pitch = -12 - (reduce ? 0 : 1.65 * Math.sin(1.5 * t + i));
      const yaw = -29 + 13 * box.lift + (reduce ? 0 : 2.4 * Math.cos(t * 1.6 + i));
      const focus = 1 + 0.062 * box.lift;
      button.style.opacity = entry;
      body.style.transform = `translateY(${drop * unit}px) scale(${unit * focus}) perspective(1170px) rotateZ(${(1 - entry) * 7}deg) rotateX(${pitch}deg) rotateY(${yaw}deg)`;
      shadow.style.transform = `translateY(${24 * unit}px) scale(${1 + drop * 0.0014},.88)`;
      shadow.style.opacity = 0.94 + drop * 0.0034;
      // The hinge is the rear edge of the carton throughout the full swing.
      lid.style.transform = `translateZ(-45px) rotateX(${90 + 111 * box.open}deg)`;
      const wing = 80 * smooth((box.open - 0.08) / 0.92);
      flaps[0].style.transform = `rotateX(90deg) rotateY(${-wing}deg)`;
      flaps[1].style.transform = `rotateX(90deg) rotateY(${wing}deg)`;
      inserts.forEach((sheet, j) => {
        const rise = smooth((box.open - 0.3 - j * 0.05) / 0.68);
        sheet.style.transform = `translate3d(0,${3 - rise * (41 - j * 11)}px,${j * 16 - 16}px) rotateX(${(j - 1) * rise * 6}deg)`;
      });
    });
  }
  return { reset, key, frame };
}

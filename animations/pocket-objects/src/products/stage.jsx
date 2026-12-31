import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { instrument, drawing } from '../instruments.js';
import { art } from './art.js';

// Paint illustrations in design coordinates. Native controls share the same
// geometry, including when a target slides, grows or turns into another state.
function ProductStage({ controls }) {
  return (
    <>
      <canvas aria-hidden="true" />
      {controls.map(({ label, range, cursor }, i) =>
        range ? (
          <input
            key={i}
            aria-label={label}
            type="range"
            min={range[0]}
            max={range[1]}
            step={range[2] ?? 1}
            style={{ cursor: cursor || 'ew-resize' }}
          />
        ) : (
          <button type="button" key={i} aria-label={label} style={{ cursor }} />
        ),
      )}
    </>
  );
}

export function product({
  width = 560,
  height = 540,
  initial,
  film,
  update,
  paint,
  controls,
  hint,
}) {
  return (host, options) => {
    const root = createRoot(host);
    flushSync(() => root.render(<ProductStage controls={controls} />));
    const [canvas, ...targets] = host.children;
    const context = drawing(canvas, width, height);
    const stage = host.parentElement;
    let prevScale = 0;
    const player = instrument(options, {
      demo: film,
      reset: initial,
      hint,
      advance: update,
      draw(s, manual, reduced) {
        if (!stage.clientWidth) return;
        const scale = Math.min(stage.clientWidth / width, stage.clientHeight / height, 1.65);
        if (scale !== prevScale) {
          prevScale = scale;
          host.style.width = width * scale + 'px';
          host.style.height = height * scale + 'px';
        }
        const c = context();
        if (!c) return;
        c.save();
        paint(art(c), s, manual, reduced);
        c.restore();
        targets.forEach((el, i) => {
          const d = controls[i],
            box = typeof d.box === 'function' ? d.box(s) : d.box;
          el.hidden = !box;
          if (!box) return;
          const [x, y, w, h] = box;
          if (!el.style.left || typeof d.box === 'function')
            Object.assign(el.style, {
              left: (x / width) * 100 + '%',
              top: (y / height) * 100 + '%',
              width: (w / width) * 100 + '%',
              height: (h / height) * 100 + '%',
            });
          if (d.range) el.value = d.value(s);
          if (d.valueText) el.setAttribute('aria-valuetext', d.valueText(s));
          if (d.name) el.setAttribute('aria-label', d.name(s));
          if (d.pressed) el.setAttribute('aria-pressed', d.pressed(s));
        });
      },
    });
    targets.forEach((el, i) => {
      const d = controls[i];
      let start = null;
      function act(fn, arg) {
        if (!fn) return;
        fn(player.control(), arg, player.reduced);
        player.paint();
      }
      const point = (e) => {
        const rect = host.getBoundingClientRect();
        const x = ((e.clientX - rect.left) * width) / rect.width,
          y = ((e.clientY - rect.top) * height) / rect.height;
        return { x, y, dx: start ? x - start.x : 0, dy: start ? y - start.y : 0 };
      };
      if (d.range) {
        el.oninput = () => act(d.change, el.valueAsNumber);
        el.onkeydown = (e) => {
          if (e.key.startsWith('Arrow') || e.code === 'Space') e.stopPropagation();
        };
      }
      if (d.down) {
        el.onpointerdown = (e) => {
          if (e.button || !e.isPrimary) return;
          e.preventDefault();
          el.setPointerCapture(e.pointerId);
          start = point(e);
          act(d.down, start);
        };
        el.onpointermove = (e) => {
          if (start && el.hasPointerCapture(e.pointerId)) act(d.move, point(e));
        };
        el.onpointerup = (e) => {
          if (!start || !el.hasPointerCapture(e.pointerId)) return;
          const p = point(e);
          start = null;
          act(d.up, p);
        };
        el.onlostpointercapture = () => {
          if (start) {
            start = null;
            act(d.up, { cancelled: true });
          }
        };
        el.oncontextmenu = (e) => e.preventDefault();
      }
      if (d.tap) el.onclick = () => act(d.tap);
    });
    document.fonts.ready.then(() => {
      if (!stage.hidden) player.paint();
    });
    return player;
  };
}

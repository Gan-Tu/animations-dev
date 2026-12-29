// A small, self-contained constellation. Positions, hit tests and spring velocities
// live in unzoomed CSS pixels. Only the camera and the final draw use screen space.
export function createNetwork(root, labs, colors, interact) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  canvas.setAttribute(
    'aria-label',
    'Network of lab icons. Drag a node or pan the background. Scroll or pinch to zoom. Click a cluster to bring it to the center.',
  );
  root.style.background = '#150f13';
  root.append(canvas);
  const ctx = canvas.getContext('2d', { alpha: false });
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const mix = (a, b, k) => a + (b - a) * k;
  const tau = Math.PI * 2;
  let seed = 408;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
  let W = 0,
    H = 0,
    dpr = 1,
    unit,
    portrait,
    bg;
  let focus = 0,
    hover = null,
    drag = null,
    mouse = null,
    pinch = null;
  let age = 0,
    clock = 0,
    reduced = false;
  let collapsed = false,
    merge = 0;
  let z = 1,
    tx = 0,
    ty = 0,
    targetZ = 1,
    targetX = 0,
    targetY = 0;
  const pointers = new Map();
  const dot = () => ({ x: 0, y: 0, vx: 0, vy: 0, size: 0, hot: 0 });

  // Rasterize each icon and its light once, so hundreds of leaves can use drawImage.
  function sprite(size, paint) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    paint(c.getContext('2d'));
    return c;
  }
  function light(color) {
    return sprite(256, (g) => {
      const glow = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      glow.addColorStop(0, color);
      glow.addColorStop(0.36, color + '75');
      glow.addColorStop(0.72, color + '19');
      glow.addColorStop(1, color + '00');
      g.fillStyle = glow;
      g.fillRect(0, 0, 256, 256);
    });
  }
  const white = light('#fff9ec');
  const stars = Array.from({ length: 340 }, () => [random(), random(), random(), random() * tau]);
  const groups = labs.map((lab, index) => {
    const [base, rim, shine] = colors[lab.id];
    const ink = '#' + base;
    const hue =
      '#' +
      (lab.id === 'openai'
        ? 'bebbd1'
        : lab.id === 'microsoft'
          ? '92ceff'
          : lab.id === 'mistral'
            ? 'ffba6e'
            : base);
    const logo = new Image();
    const tiles = [0, 1, 2].map((type) =>
      sprite(160, (g) => {
        const gradient = g.createLinearGradient(25, 0, 124, 160);
        gradient.addColorStop(0, '#' + shine);
        gradient.addColorStop(0.11, ink);
        gradient.addColorStop(0.65, ink);
        gradient.addColorStop(1, '#' + rim);
        g.fillStyle = gradient;
        g.beginPath();
        if (type === 1) g.arc(80, 80, 75, 0, tau);
        else if (type === 2) g.roundRect(20, 4, 120, 152, [7, 18, 18, 7]);
        else g.roundRect(4, 4, 152, 152, 40);
        g.fill();
        g.lineWidth = lab.id === 'openai' ? 5 : 2;
        g.strokeStyle = lab.id === 'openai' ? '#ffffffaf' : '#ffffff70';
        g.stroke();
        if (type === 2) {
          g.fillStyle = '#0003';
          g.fillRect(31, 6, 5, 148);
        }
      }),
    );
    logo.onload = () =>
      tiles.forEach((tile, j) => {
        const size = j === 2 ? 86 : 101;
        tile.getContext('2d').drawImage(logo, (j === 2 ? 85 : 80) - size / 2, 80 - size / 2, size, size);
      });
    logo.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        lab.svg.replaceAll('currentColor', '#fff').replace(/(width|height)="1em"/g, '$1="256"'),
      );
    const hub = {
      ...dot(),
      index,
      lab,
      hue,
      tiles,
      glow: light(hue),
      phase: random() * tau,
      alpha: 1,
      weight: 0,
      rx: 0,
      ry: 0,
    };
    const count = [48, 24, 34, 29, 37, 33, 29, 25, 30][index] || 28;
    hub.leaves = Array.from({ length: count }, (_, i) => ({
      ...dot(),
      hub,
      i,
      angle: i * 2.39996323 + hub.phase,
      radius: Math.sqrt(0.145 + (0.855 * i) / count),
      phase: random() * tau,
      scale: 0.76 + random() * 0.51,
      type: random() < 0.47 ? 1 : 2,
      bend: (random() - 0.5) * 0.43,
    }));
    return hub;
  });
  const nodes = groups.flatMap((g) => g.leaves);
  const largeLayout = [
    [0, 0],
    [0.165, -0.217],
    [-0.167, -0.218],
    [0.15, 0.206],
    [-0.18, 0.193],
    [0.34, 0.035],
    [-0.345, 0.023],
    [0.397, -0.226],
    [-0.404, -0.21],
  ];
  const tallLayout = [
    [0, 0],
    [0, -0.252],
    [-0.317, -0.202],
    [0.316, 0.216],
    [-0.317, 0.205],
    [0.333, -0.025],
    [-0.33, 0.015],
    [0.307, -0.21],
    [0, 0.243],
  ];
  function home() {
    targetX = targetY = 0;
    targetZ = 1;
  }
  function resize() {
    const w = root.clientWidth,
      h = root.clientHeight;
    const density = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(5800000 / (w * h)));
    if (!w || !h) return false;
    if (w === W && h === H && dpr === density) return true;
    const scaleX = W ? w / W : 1;
    const scaleY = H ? h / H : 1;
    W = w;
    H = h;
    dpr = density;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    portrait = W / H < 1.08;
    unit = Math.min(1.8, Math.max(0.56, Math.min(W / 1250, H / 720)));
    bg = ctx.createRadialGradient(W * 0.48, H * 0.38, 0, W * 0.48, H * 0.4, Math.hypot(W, H) * 0.63);
    bg.addColorStop(0, '#49281e');
    bg.addColorStop(0.49, '#2b1a19');
    bg.addColorStop(1, '#0e0c13');
    // Preserve the spread and momentum when rotating a phone or changing window size.
    for (const n of [...groups, ...nodes]) {
      n.x *= scaleX;
      n.y *= scaleY;
      n.vx *= scaleX;
      n.vy *= scaleY;
    }
    tx *= scaleX;
    ty *= scaleY;
    targetX *= scaleX;
    targetY *= scaleY;
    return true;
  }
  function reset(index = 0) {
    focus = clamp(index, 0, groups.length - 1);
    age = clock = 0;
    collapsed = false;
    merge = 0;
    drag = mouse = hover = pinch = null;
    pointers.clear();
    canvas.style.cursor = 'grab';
    home();
    tx = ty = 0;
    z = 1;
    for (const n of [...groups, ...nodes]) {
      n.x = n.y = n.vx = n.vy = n.hot = 0;
      n.weight = n.index === focus ? 1 : 0;
      n.alpha = 1;
    }
  }
  function step(n, x, y, dt, k, damping) {
    if (drag?.node === n) {
      n.x = drag.x;
      n.y = drag.y;
      n.vx = n.vy = 0;
    } else if (reduced) {
      n.x = x;
      n.y = y;
      n.vx = n.vy = 0;
    } else {
      // Integrate the damped spring with small substeps, including after a slow frame.
      const count = Math.ceil(dt * 110);
      for (let i = 0; i < count; i++) {
        const s = dt / count;
        n.vx += ((x - n.x) * k - n.vx * damping) * s;
        n.vy += ((y - n.y) * k - n.vy * damping) * s;
        n.x += n.vx * s;
        n.y += n.vy * s;
      }
    }
    n.hot = mix(n.hot, hover === n ? 1 : 0, reduced ? 1 : 1 - Math.exp(-dt * 15));
  }
  function simulate(dt) {
    const layout = portrait ? tallLayout : largeLayout;
    const pointed = hover?.hub || hover;
    const rate = reduced ? 1 : 1 - Math.exp(-dt * 8);
    const cursor = mouse && world(mouse);
    for (const g of groups) {
      const slot = g.index === focus ? 0 : g.index === 0 ? focus : g.index;
      let [u, v] = layout[slot];
      const folded = portrait
        ? [
            [0, 0],
            [0.21, -0.21],
            [-0.27, -0.105],
            [-0.12, 0.215],
          ]
        : [
            [-0.045, 0.015],
            [0.262, -0.154],
            [-0.293, -0.082],
            [0.168, 0.157],
          ];
      g.slot = slot;
      g.visible = slot < 4 ? 1 : 1 - merge;
      if (slot < 4) {
        u = mix(u, folded[slot][0], merge);
        v = mix(v, folded[slot][1], merge);
      }
      const bloom = reduced ? 1 : smooth((age - 0.025 * slot) / 0.48);
      g.weight = mix(g.weight, slot === 0 ? 1 : 0, rate);
      g.alpha = mix(g.alpha, !pointed || pointed === g ? 1 : 0.37, rate);
      g.rx = Math.min(W * (portrait ? 0.121 : 0.105), H * 0.174) * (1 + 0.51 * g.weight);
      g.ry =
        Math.min(H * (portrait ? 0.087 : 0.111), W * (portrait ? 0.178 : 0.104)) * (1 + 0.54 * g.weight);
      g.size = Math.min((43 + 27 * g.weight) * unit, g.rx * 0.77, g.ry * 0.9) * (1 + 0.15 * g.hot);
      const swing = unit * (slot === 0 ? 5 : 10);
      let x = (u * W + swing * Math.sin(clock * 0.58 + g.phase)) * bloom;
      let y = (v * H + swing * Math.cos(clock * 0.47 + g.phase)) * bloom;
      // An approaching cluster pushes its neighbours away. Their own springs
      // pull them back into the composition when the user releases the hub.
      if (!reduced && age > 0.6)
        for (const other of groups) {
          if (g === other || !other.visible) continue;
          const dx = g.x - other.x,
            dy = g.y - other.y;
          const distance = Math.hypot(dx, dy) || 1;
          const clearance = (g.rx + other.rx) * 0.72;
          const force =
            (Math.max(0, clearance - distance) * 0.82 * g.visible * other.visible) / distance;
          x += dx * force;
          y += dy * force;
        }
      step(g, x, y, dt, 74, 12);
      const count = portrait ? Math.round(g.leaves.length * 0.61) : g.leaves.length;
      for (const leaf of g.leaves) {
        leaf.hidden = leaf.i >= count;
        if (leaf.hidden) continue;
        const angle =
          leaf.angle +
          clock * (g.index % 2 ? 0.092 : -0.077) +
          0.055 * Math.sin(clock * 0.91 + leaf.phase);
        const radius =
          leaf.radius * (portrait ? 1.21 : 1) * (0.98 + 0.048 * Math.sin(clock * 1.4 + leaf.phase));
        const scale = reduced ? 1 : smooth((age - 0.14 - leaf.radius * 0.29) / 0.54);
        let lx = g.x + Math.cos(angle) * g.rx * radius * scale;
        let ly = g.y + Math.sin(angle) * g.ry * radius * scale;
        if (cursor && !drag && !reduced && leaf !== hover) {
          const dx = lx - cursor.x,
            dy = ly - cursor.y;
          const repel = 0.62 * Math.exp(-(dx * dx + dy * dy) / (1800 * unit * unit));
          lx += repel * dx;
          ly += repel * dy;
        }
        step(leaf, lx, ly, dt, 62 + leaf.scale * 21, 11.6);
        leaf.size = (10 + 3 * g.weight) * unit * leaf.scale * (1 + leaf.hot * 1.27) * scale;
      }
    }
  }
  const image = (img, x, y, s) => ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
  function draw() {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffe7cc';
    for (const [x, y, r, p] of stars) {
      ctx.globalAlpha = (0.1 + 0.33 * r) * (0.72 + 0.28 * Math.sin(clock * 1.24 + p));
      const size = (0.6 + 1.15 * r) * unit;
      ctx.fillRect(
        (((x * W + tx * r * 0.2 + clock * r * 3) % W) + W) % W,
        (((y * H + ty * r * 0.19) % H) + H) % H,
        size,
        size,
      );
    }
    ctx.save();
    ctx.translate(W * 0.5 + tx, H * 0.445 + ty);
    ctx.scale(z, z);
    ctx.globalCompositeOperation = 'lighter';
    for (const g of groups) {
      ctx.globalAlpha = (0.34 + 0.13 * g.weight + 0.16 * g.hot) * g.alpha * (1 - merge * 0.81);
      image(g.glow, g.x, g.y, Math.max(g.rx, g.ry) * 3.2);
      if (merge > 0.01 && g.slot < 4) {
        ctx.globalAlpha = 0.27 * merge;
        image(white, g.x, g.y, g.size * 4.5);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    const center = groups[focus];
    for (const g of groups) {
      if (g === center) continue;
      const bend = (0.14 + merge * 0.28) * (g.index % 2 ? 1 : -1);
      const a = (g.x + center.x) / 2 + (g.y - center.y) * bend;
      const b = (g.y + center.y) / 2 + (center.x - g.x) * bend;
      ctx.strokeStyle = '#fff4e2';
      ctx.lineWidth = 1.15 * unit;
      ctx.globalAlpha = (0.33 + 0.44 * merge) * g.alpha * g.visible;
      if (merge > 0.45) ctx.setLineDash([1.4 * unit, 4.8 * unit]);
      ctx.beginPath();
      ctx.moveTo(center.x, center.y);
      ctx.quadraticCurveTo(a, b, g.x, g.y);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 2; i++) {
        const t = (clock * 0.245 + i * 0.5 + g.phase) % 1,
          v = 1 - t;
        const x = v * v * center.x + 2 * v * t * a + t * t * g.x,
          y = v * v * center.y + 2 * v * t * b + t * t * g.y;
        ctx.globalAlpha = 0.93 * Math.sin(t * Math.PI) * g.alpha * g.visible;
        if (merge > 0.01) {
          for (let j = 1; j <= 11; j++) {
            const q = t - j * 0.014;
            if (q < 0) break;
            const f = 1 - q;
            ctx.globalAlpha = (1 - j / 12) * merge * g.alpha * g.visible;
            image(
              white,
              f * f * center.x + 2 * f * q * a + q * q * g.x,
              f * f * center.y + 2 * f * q * b + q * q * g.y,
              8 * unit,
            );
          }
          ctx.globalAlpha = 0.93 * Math.sin(t * Math.PI) * g.alpha * g.visible;
        }
        image(white, x, y, 14 * unit);
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(x, y, 1.3 * unit, 0, tau);
        ctx.fill();
      }
    }
    for (const g of groups) {
      ctx.strokeStyle = g.hue;
      ctx.globalAlpha = (0.48 + 0.14 * g.weight + 0.2 * g.hot) * g.alpha * (1 - merge);
      ctx.lineWidth = 0.92 * unit;
      ctx.beginPath();
      for (const n of g.leaves) {
        if (n.hidden || !n.size) continue;
        ctx.moveTo(g.x, g.y);
        ctx.quadraticCurveTo(
          (g.x + n.x) / 2 + (n.y - g.y) * n.bend,
          (g.y + n.y) / 2 + (g.x - n.x) * n.bend,
          n.x,
          n.y,
        );
      }
      ctx.stroke();
      for (const n of g.leaves) {
        if (n.hidden || !n.size) continue;
        const size = n.size * (1 - merge * 0.77);
        ctx.globalAlpha = g.alpha * (0.47 + n.hot * 0.48) * (1 - merge * 0.32);
        image(merge > 0.65 ? white : g.glow, n.x, n.y, size * 2.25);
        ctx.globalAlpha = g.alpha * (1 - merge * 0.78);
        image(g.tiles[n.type], n.x, n.y, size);
      }
    }
    for (const g of groups) {
      const reveal = reduced || g.slot === 0 ? 1 : smooth((age - 0.15 - 0.018 * g.slot) / 0.27);
      ctx.globalAlpha = g.alpha * g.visible * reveal;
      image(g.tiles[0], g.x, g.y, g.size * g.visible);
      if (merge > 0.01 && g.slot < 4) {
        ctx.globalAlpha = merge * g.alpha;
        ctx.fillStyle = '#fffaf5';
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.size * 0.6, 0, tau);
        ctx.fill();
        image(g.tiles[0], g.x, g.y, g.size * 0.68);
      }
    }
    ctx.restore();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowBlur = 9 * dpr;
    ctx.shadowColor = '#10080b';
    for (const g of groups) {
      const x = W * 0.5 + tx + g.x * z;
      const y = H * 0.445 + ty + (g.y + mix(g.ry, g.size * 0.73, merge)) * z + 13 * unit;
      const font = clamp((14 + 5 * g.weight) * unit * Math.sqrt(z), portrait ? 10 : 11, 31);
      ctx.font = '600 ' + font + 'px Ins, system-ui';
      const labelAlpha = reduced ? 1 : smooth((age - 0.48 - 0.018 * g.slot) / 0.28);
      ctx.globalAlpha = g.alpha * g.visible * labelAlpha;
      ctx.fillStyle = '#fff8f3';
      ctx.fillText(portrait && g.index === 5 ? 'DeepMind' : g.lab.name, x, y);
      if (!portrait && H > 530 && z > 0.8) {
        ctx.globalAlpha = g.alpha * 0.73 * g.visible * labelAlpha;
        ctx.font = '500 ' + Math.max(10, font * 0.76) + 'px Ins, system-ui';
        ctx.fillText(g.leaves.length + ' nodes', x, y + font * 1.05);
      }
    }
    if (hover?.hub && !drag) {
      const n = hover,
        name = n.hub.lab.items[n.i % n.hub.lab.items.length];
      const font = clamp(14 * unit, 12, 19);
      ctx.font = '600 ' + font + 'px Ins, system-ui';
      const w = Math.min(W - 24, ctx.measureText(name).width + 26);
      const x = clamp(W * 0.5 + tx + n.x * z, w / 2 + 12, W - 12 - w / 2);
      const y = clamp(H * 0.445 + ty + n.y * z - n.size * z * 0.63 - font * 1.5, 32, H - 32);
      ctx.fillStyle = '#fff9f2';
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - font * 1.12, w, font * 2.24, 10);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#181216';
      ctx.fillText(name, x, y + font * 0.35, w - 20);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function world(point) {
    return { x: (point.x - W * 0.5 - tx) / z, y: (point.y - H * 0.445 - ty) / z };
  }
  function hit(point) {
    const { x, y } = world(point);
    const dist = (n) => Math.hypot(n.x - x, n.y - y);
    for (const g of groups) if (g.visible > 0.35 && dist(g) < Math.max(17 / z, g.size * 0.65)) return g;
    if (merge > 0.7) return null;
    let closest = null,
      score = Infinity;
    for (const n of nodes) {
      if (n.hidden) continue;
      const d = dist(n);
      if (d < Math.max(n.size * 0.8, 9 / z) && d < score) {
        score = d;
        closest = n;
      }
    }
    return closest;
  }
  function location(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * W) / rect.width,
      y: ((e.clientY - rect.top) * H) / rect.height,
    };
  }
  function zoomAt(p, value) {
    const anchor = world(p);
    targetZ = clamp(value, 0.62, 4);
    targetX = p.x - W * 0.5 - targetZ * anchor.x;
    targetY = p.y - H * 0.445 - targetZ * anchor.y;
  }
  function toggle() {
    collapsed = !collapsed;
    hover = null;
    home();
  }
  function distance() {
    const [a, b] = pointers.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    interact();
    const p = location(e);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) {
      const middle = distance();
      pinch = { anchor: world(middle), scale: z / middle.gap };
      drag = null;
      return;
    }
    if (pointers.size > 2) return;
    const node = hit(p);
    hover = node;
    drag = {
      node,
      start: p,
      px: tx,
      py: ty,
      id: e.pointerId,
      moved: false,
      x: node?.x,
      y: node?.y,
      anchor: world(p),
      ox: node?.x,
      oy: node?.y,
    };
    targetZ = z;
    targetX = tx;
    targetY = ty;
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = location(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
    if (pinch && pointers.size >= 2) {
      const middle = distance();
      z = targetZ = clamp(middle.gap * pinch.scale, 0.62, 4);
      tx = targetX = middle.x - W * 0.5 - pinch.anchor.x * z;
      ty = targetY = middle.y - H * 0.445 - pinch.anchor.y * z;
    } else if (drag && drag.id === e.pointerId) {
      const dx = p.x - drag.start.x,
        dy = p.y - drag.start.y;
      if (Math.hypot(dx, dy) > 5) drag.moved = true;
      if (drag.node) {
        const pos = world(p);
        drag.x = drag.ox + pos.x - drag.anchor.x;
        drag.y = drag.oy + pos.y - drag.anchor.y;
      } else {
        tx = targetX = drag.px + dx;
        ty = targetY = drag.py + dy;
      }
    } else if (e.pointerType !== 'touch') {
      mouse = p;
      hover = hit(p);
      canvas.style.cursor = hover ? 'pointer' : 'grab';
    }
  });
  function release(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag?.id !== e.pointerId) return;
    const node = drag.node;
    if (node && !drag.moved && e.type === 'pointerup') {
      if (node.hub) {
        if (z > 1.45) home();
        else zoomAt(location(e), 2.1);
      } else if (node.index === focus) toggle();
      else {
        focus = node.index;
        home();
      }
    }
    drag = hover = mouse = null;
    canvas.style.cursor = 'grab';
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, release);
  canvas.addEventListener('pointerleave', () => {
    if (!drag) hover = mouse = null;
  });
  canvas.addEventListener('dblclick', (e) => {
    if (!hit(location(e))) toggle();
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      interact();
      hover = mouse = null;
      zoomAt(location(e), targetZ * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.045 : 0.0024)));
    },
    { passive: false },
  );
  function key(k) {
    if (k === 'Escape') {
      collapsed = false;
      home();
    }
    if (k === 'Enter') toggle();
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      focus = (focus + (k === 'ArrowLeft' ? -1 : 1) + groups.length) % groups.length;
      home();
    }
    hover = mouse = null;
  }
  function frame(dt, time, auto, reduce) {
    if (!resize()) return;
    dt = clamp(dt, 0, 0.06);
    reduced = reduce;
    age += dt;
    if (!reduce) clock += dt;
    if (auto && !drag && !pinch) {
      collapsed = time >= 2.4 && time < 4.68;
      const sweep = reduce ? 0 : smooth((time - 0.55) / 1.2) * (1 - smooth((time - 1.85) / 0.87));
      targetZ = 1 + sweep * 0.28;
      targetX = -0.058 * W * sweep;
      targetY = 0.046 * H * sweep;
    }
    const k = reduce ? 1 : 1 - Math.exp(-dt * 10);
    merge = mix(merge, collapsed ? 1 : 0, reduce ? 1 : 1 - Math.exp(-dt * 5));
    z = mix(z, targetZ, k);
    tx = mix(tx, clamp(targetX, -W * 0.54 * z, W * 0.54 * z), k);
    ty = mix(ty, clamp(targetY, -H * 0.4 * z, H * 0.4 * z), k);
    simulate(dt);
    draw();
  }
  return { frame, reset, key };
}

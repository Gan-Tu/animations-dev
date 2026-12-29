import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const tau = 2 * Math.PI;
const mint = 0x67cfbf,
  ivory = 0xfffaec,
  ink = 0x123944;
function texture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function add(parent, node, x, y, z) {
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}
const group = (p, x = 0, y = 0, z = 0) => add(p, new T.Group(), x, y, z);
const metal = (color, metalness = 0.04, roughness = 0.3) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const mesh = (p, geo, m, x, y, z) =>
  add(p, new T.Mesh(geo, typeof m === 'number' ? metal(m) : m), x, y, z);
const box = (p, m, w, h, d, r, x, y, z) =>
  mesh(p, new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z);
function egg(p, m, w, h, d, x, y, z) {
  const ball = mesh(p, new T.SphereGeometry(1, 32, 20), m, x, y, z);
  ball.scale.set(w, h, d);
  return ball;
}
const ring = (p, m, r, tube, z) => mesh(p, new T.TorusGeometry(r, tube, 24, 96), m, 0, 0, z);
const sticker = (p, map, w, h, x, y, z) =>
  mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    }),
    x,
    y,
    z,
  );
function radial(c, x, y, r, colors) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach(([stop, color]) => g.addColorStop(stop, color));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// A small studio panorama. The tall white windows reflect in the chrome and
// wrap around the door as it moves past the light.
function studio(scene) {
  scene.environment = texture(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    for (const [stop, color] of [
      [0, '#fffdfa'],
      [0.46, '#bed4e4'],
      [0.5, '#354452'],
      [0.54, '#475360'],
      [0.56, '#b1b5b9'],
      [1, '#eee5d0'],
    ])
      g.addColorStop(stop, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#2a3540';
    c.fillRect(262, 18, 74, 151);
    c.fillRect(390, 37, 21, 132);
    c.fillStyle = '#fff';
    for (const x of [83, 246, 282, 325, 380, 432, 456]) c.fillRect(x, 30, x === 432 ? 21 : 9, 120);
    c.fillRect(4, 184, 500, 13);
  });
  scene.environment.mapping = T.EquirectangularReflectionMapping;
  scene.environmentIntensity = 0.84;
  scene.add(new T.HemisphereLight(0xfffff8, 0xc1cfde, 1.12));
  add(scene, new T.DirectionalLight(0xfff9ef, 2.18), -325, 456, 312);
  add(scene, new T.DirectionalLight(0xdaf4ff, 1.26), 264, 385, -382);
}

function dial(parent) {
  const map = texture(384, 160, () => {});
  const c = map.image.getContext('2d');
  const display = sticker(parent, map, 64, 27, 0, 0, 6);
  display.material.depthWrite = true;
  let previous = -1;
  const led = (x, y, w, h, on) => {
    c.fillStyle = on ? '#ffbe4e' : '#3c3932';
    c.shadowBlur = on ? 11 : 0;
    c.beginPath();
    c.roundRect(x, y, w, h, 4);
    c.fill();
  };
  return (percent) => {
    if (percent === previous) return;
    previous = percent;
    c.clearRect(0, 0, 384, 160);
    c.shadowColor = '#ff7200';
    const digits = String(percent).padStart(3, ' ');
    for (let i = 0; i < digits.length; i++) {
      const n = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111][parseInt(digits[i])] || 0;
      const x = 21 + i * 88;
      led(x + 10, 17, 51, 12, n & 1);
      led(x + 58, 29, 12, 44, n & 2);
      led(x + 58, 85, 12, 44, n & 4);
      led(x + 10, 130, 51, 12, n & 8);
      led(x, 85, 12, 44, n & 16);
      led(x, 29, 12, 44, n & 32);
      led(x + 10, 73, 51, 12, n & 64);
    }
    c.font = 'bold 93px monospace';
    c.fillStyle = '#ffbe4e';
    c.shadowBlur = 10;
    c.fillText('%', 300, 114);
    map.needsUpdate = true;
  };
}

function duck(parent, shadow) {
  sticker(parent, shadow, 89, 73, 51, 123.3, 19).rotation.x = -Math.PI / 2;
  const d = group(parent, 51, 123, 19);
  d.rotation.y = -0.48;
  const gold = metal(0xffbb12),
    orange = metal(0xff5f0f);
  egg(d, gold, 27, 15, 18, 0, 13, 0);
  egg(d, gold, 12, 7, 12, 20, 18, -2).rotation.z = 0.64;
  egg(d, 0xffa60d, 14, 7.5, 5.5, 5, 12, 14).rotation.z = 0.18;
  egg(d, gold, 17, 17, 17, -12, 31, 0);
  egg(d, orange, 10, 3.5, 10, -27, 27, 0);
  for (const side of [-1, 1]) {
    egg(d, 0x2c2221, 2, 2.35, 2, -22, 33, 13 * side);
    egg(d, ivory, 0.7, 0.7, 0.7, -23, 34, 14.5 * side);
  }
  return d;
}
function bubbleTexture() {
  return texture(128, 128, (c) => {
    radial(c, 64, 64, 64, [
      [0, '#ffffff09'],
      [0.6, '#95daff23'],
      [0.81, '#b3f3ff6f'],
      [0.94, '#ffe3ffe0'],
      [0.97, '#ffffff'],
      [1, '#5389b333'],
    ]);
    c.lineCap = 'round';
    for (const [a, b, w, color] of [
      [3.65, 4.45, 10, '#fff'],
      [0.2, 1.43, 6, '#faffffa0'],
      [1.43, 2.06, 5, '#65d6ef'],
      [3.14, 3.19, 8, '#fffc'],
    ]) {
      c.beginPath();
      c.arc(64, 64, 50, a, b);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    }
  });
}

// Build the sock from a series of cross-sections. The knee and foot use the
// same knitted UV grid, bending continuously through the heel.
function knit(color, accent, smile) {
  const map = texture(512, 768, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 512, 768);
    c.fillStyle = accent;
    c.fillRect(0, 0, 512, 90);
    c.fillRect(0, 620, 512, 148);
    c.beginPath();
    c.ellipse(130, 446, 79, 84, 0, 0, tau);
    c.fill();
    c.fillStyle = '#fff6e0';
    c.fillRect(0, 108, 512, 29);
    c.fillRect(0, 157, 512, 29);
    if (smile) {
      for (const x of [225, 287]) {
        c.fillStyle = '#491d30';
        c.beginPath();
        c.ellipse(x, 279, 10, 13, 0, 0, tau);
        c.fill();
        c.fillStyle = '#fffce9';
        c.beginPath();
        c.arc(x - 2, 275, 3.3, 0, tau);
        c.fill();
      }
      c.strokeStyle = '#491d30';
      c.lineCap = 'round';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(256, 291, 12, 0.13, Math.PI - 0.13);
      c.stroke();
    }
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    for (let x = 4; x < 512; x += 8) {
      for (let y = 0; y < 768; y += 9) {
        c.strokeStyle = '#4b28271f';
        c.beginPath();
        c.moveTo(x - 3, y);
        c.lineTo(x, y + 7);
        c.stroke();
        c.strokeStyle = '#ffffff3a';
        c.beginPath();
        c.moveTo(x + 3, y);
        c.lineTo(x, y + 7);
        c.stroke();
      }
    }
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.92, side: T.DoubleSide });
}

function sockMesh() {
  const p = [],
    uv = [],
    index = [],
    segments = 44;
  function row(x, y, angle, r, t) {
    const start = p.length / 3;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments - 0.5) * tau;
      const u = r * Math.sin(a);
      p.push(x - u * Math.cos(angle), y + u * Math.sin(angle), r * 0.69 * Math.cos(a));
      uv.push(i / segments, 1 - t);
      if (start && i) {
        const n = start + i,
          k = n - segments - 1;
        index.push(k - 1, n - 1, k, n - 1, n, k);
      }
    }
  }
  row(17, 46, 0, 0.01, 0.05);
  row(17, 50, 0, 16, 0.02);
  row(17, 51, 0, 20, 0);
  row(17, 50, 0, 22, 0.01);
  row(17, 48, 0, 22.5, 0.03);
  row(17, 36, 0, 22, 0.108);
  row(17, 34, 0, 20, 0.117);
  row(17, -10, 0, 19, 0.446);
  for (let j = 1; j <= 12; j++) {
    const a = (j * Math.PI) / 24;
    row(-4 + 21 * Math.cos(a), -10 - 21 * Math.sin(a), a, 19, 0.446 + j * 0.023);
  }
  for (let j = 0; j <= 10; j++) {
    const a = (j * Math.PI) / 20;
    row(-33 - 19 * Math.sin(a), -31, Math.PI / 2, 19 * Math.cos(a), 0.81 + j * 0.019);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function perforatedDrum(parent) {
  const map = texture(640, 640, (c) => {
    c.translate(320, 320);
    radial(c, 0, 0, 320, [
      [0, '#162e42'],
      [0.4, '#243d53'],
      [0.65, '#456276'],
      [0.74, '#22364e'],
      [0.8, '#648898'],
      [0.89, '#3b5466'],
      [1, '#13263a'],
    ]);
    for (let r = 66; r < 308; r += 20) {
      const count = Math.round((tau * r) / 24);
      for (let i = 0; i < count; i++) {
        const a = ((i + (r % 3) / 3) * tau) / count;
        const x = Math.sin(a) * r,
          y = Math.cos(a) * r;
        c.fillStyle = '#98dffc6b';
        c.beginPath();
        c.arc(x, y + 2, 5, 0, tau);
        c.fill();
        c.fillStyle = '#081b2ad1';
        c.beginPath();
        c.arc(x, y, 5, 0, tau);
        c.fill();
      }
    }
  });
  return mesh(parent, new T.CircleGeometry(73, 96), new T.MeshBasicMaterial({ map }), 0, 0, 2);
}

function glass(parent) {
  const map = texture(512, 512, (c) => {
    c.translate(256, 256);
    c.beginPath();
    c.arc(0, 0, 255, 0, tau);
    c.clip();
    radial(c, 0, 0, 256, [
      [0, '#abecff0c'],
      [0.7, '#79cfe92f'],
      [0.9, '#0946756c'],
      [1, '#00324f8a'],
    ]);
    c.rotate(-0.46);
    const g = c.createLinearGradient(0, -233, 0, 36);
    g.addColorStop(0, '#ffffff2b');
    g.addColorStop(1, '#fff0');
    c.fillStyle = g;
    c.fillRect(-256, -256, 512, 292);
    c.strokeStyle = '#ffffffe0';
    c.lineCap = 'round';
    for (const [a, b, w] of [
      [3.79, 4.6, 17],
      [4.77, 4.81, 15],
      [1.02, 2.04, 6],
    ]) {
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, 212, a, b);
      c.stroke();
    }
    c.fillStyle = '#ffffff26';
    c.beginPath();
    c.ellipse(-23, -110, 136, 39, 0, 0, tau);
    c.fill();
  });
  const window = sticker(parent, map, 133, 133, 0, 0, 7);
  window.material.side = T.DoubleSide;
  window.renderOrder = 4;
  egg(
    parent,
    new T.MeshStandardMaterial({
      color: 0xd9f6ff,
      transparent: true,
      opacity: 0.13,
      metalness: 0.88,
      roughness: 0.14,
      depthWrite: false,
    }),
    66,
    66,
    12,
    0,
    0,
    5,
  ).renderOrder = 5;
}

function controls(body, chrome) {
  const panel = group(body, 0, 84, 87);
  const face = metal(ivory, 0.12, 0.22);
  box(panel, 0x357470, 205, 52, 8, 4, 0, -1, 0);
  box(panel, chrome, 205, 51, 10, 5, 0, 0, 1);
  box(panel, face, 201, 47, 10, 5, 0, 0, 2);

  const tray = group(panel, -62, 0, 7);
  box(tray, 0x41615f, 68, 33, 2, 1, 0, 0, 0);
  box(tray, face, 66.6, 31.6, 4, 2, 0, 0, 0.9);
  box(tray, chrome, 42, 3, 5, 1.5, 0, -8, 3);
  const brand = texture(384, 120, (c) => {
    c.font = 'italic bold 107px Georgia, serif';
    c.textAlign = 'center';
    c.fillStyle = '#17665e';
    c.fillText('Suds', 192, 96);
  });
  sticker(tray, brand, 47, 14.7, 0, 5, 3.1);

  const knob = group(panel, -2, 0, 7);
  const ticks = texture(256, 256, (c) => {
    c.translate(128, 128);
    c.fillStyle = '#064940';
    for (let i = 0; i <= 18; i++) {
      c.save();
      c.rotate((i / 18 - 0.5) * 4.7);
      c.fillRect(-3, -122, 6, i % 3 === 0 ? 22 : 12);
      c.restore();
    }
  });
  sticker(knob, ticks, 44, 44, 0, 0, 0.3);
  ring(knob, ink, 13.4, 2.5, 1.2);
  ring(knob, chrome, 12.6, 3, 3.4);
  const turner = group(knob, 0, 0, 5);
  const grip = mesh(turner, new T.CylinderGeometry(11, 12, 7, 64), mint, 0, 0, 0.5);
  grip.rotation.x = Math.PI / 2;
  ring(turner, mint, 10, 1.4, 3.5);
  box(turner, ivory, 2.6, 8, 2, 1, 0, 6, 4.6);

  const display = group(panel, 59, 0, 7);
  box(display, chrome, 77, 36, 6, 3, 0, 0, 1);
  box(display, metal(0x141e22, 0.28, 0.33), 73, 32, 6, 3, 0, 0, 2.7);
  const update = dial(display);
  return (percentage) => {
    turner.rotation.z = 2.35 - percentage * 0.047;
    update(percentage);
  };
}

function bubbles(parent, bubble) {
  const foam = Array.from({ length: 26 }, () => {
    const plane = sticker(parent, bubble, 1, 1, 0, 0, 0);
    plane.renderOrder = 2;
    return plane;
  });
  return (angle, door) => {
    foam.forEach((sprite, i) => {
      const a = angle + 0.43 * Math.sin(i * 2 + angle) + i * 2.46;
      const inside = 0.5 + 0.5 * Math.sin(i * 5);
      const r = 56 - inside * 14 + Math.sin(a * 2) * 4;
      const size = 6 + 13 * Math.pow(0.5 + 0.5 * Math.cos(i * 7), 3);
      sprite.position.set(r * Math.sin(a), r * Math.cos(a), 22);
      sprite.scale.setScalar(Math.max(0.0001, size * (1 - door)));
      sprite.visible = door < 1;
    });
  };
}

function laundry(parent, fabric, coral, bubble) {
  const drum = perforatedDrum(parent);
  const foam = bubbles(parent, bubble);
  const socks = [
    coral,
    knit('#ffc622', '#ff7134'),
    knit('#6371ff', '#ffd78b'),
    knit('#ede6df', '#08ba9f'),
    knit('#bf69d4', '#ffb4ac'),
  ].map((m) => mesh(parent, fabric, m, 0, 0, 0));
  return ({ drum: angle, door, fly, replace }) => {
    drum.rotation.z = -angle;
    foam(angle, door);
    socks.forEach((sock, i) => {
      const a = angle + (i * tau) / socks.length;
      const r = i === 0 ? 25 : 34;
      const scale = (i === 0 ? 0.67 : 0.54) * (i ? 1 : 1 - fly + replace);
      sock.visible = scale > 0.001;
      sock.position.set(
        r * Math.sin(a) + 4 * Math.cos(a * 3),
        r * Math.cos(a) - 4 + 4 * Math.sin(a * 4),
        16 - i * 2,
      );
      sock.rotation.z = -a + 0.5 * Math.sin(2 * a) + i * 1.36;
      sock.scale.set(scale, scale, scale * 0.65);
    });
  };
}

function splash(scene, map) {
  const drops = Array.from({ length: 24 }, () => {
    const sphere = sticker(scene, map, 1, 1, 0, 0, 0);
    sphere.renderOrder = 8;
    return sphere;
  });
  return (impact) => {
    drops.forEach((drop, i) => {
      const a = (i + 0.4) * 2.39996;
      const u = impact / (0.56 + 0.04 * (i % 11));
      drop.visible = u > 0 && u < 1;
      if (!drop.visible) return;
      const r = 65 + (80 + (i % 9) * 6) * Math.pow(u, 0.52);
      drop.position.set(34 + Math.sin(a) * r, -24 + Math.cos(a) * r - 76 * u * u, 407);
      drop.scale.setScalar((17 + 11 * Math.sin(i * 13)) * Math.sin(Math.PI * Math.sqrt(u)));
    });
  };
}

export function createWasher(host) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-282, 282, 212, -212, 1, 1550);
  camera.position.z = 800;
  studio(scene);
  const shadow = texture(256, 256, (c) =>
    radial(c, 128, 128, 128, [
      [0, '#052447ab'],
      [0.43, '#1029458c'],
      [0.69, '#0b354e4a'],
      [1, '#0a315a00'],
    ]),
  );
  const world = group(scene, 10, -12, 0);
  world.rotation.x = 0.192;
  world.rotation.y = -0.284;
  const floor = sticker(world, shadow, 428, 368, 20, -136, -14);
  floor.rotation.x = -Math.PI / 2;
  const near = sticker(world, shadow, 304, 270, 0, -135.8, 0);
  near.rotation.x = -Math.PI / 2;
  const body = group(world);
  const chrome = metal(0xecf7fc, 0.92, 0.125);
  for (const x of [-86, 86])
    for (const z of [-67, 67]) {
      box(body, ink, 31, 17, 29, 6, x, -127, z);
      sticker(world, shadow, 67, 64, x, -135.2, z).rotation.x = -Math.PI / 2;
    }
  box(body, metal(mint, 0.12, 0.22), 227, 246, 178, 18, 0, 0, 0);
  box(body, 0x307976, 221, 9, 164, 4, 0, -116, 0);
  for (let i = -1; i <= 1; i++) {
    box(body, 0x56bcaf, 6, 146, 19, 3, 112, -8, i * 34);
  }
  const updatePanel = controls(body, chrome);
  const d = duck(body, shadow);
  const port = group(body, 0, -25, 89);
  ring(port, 0x337971, 77.7, 6.8, 1);
  ring(port, chrome, 75.3, 7.2, 4.6);
  ring(port, 0x173647, 68.7, 6.3, 6.5);

  const fabric = sockMesh();
  const coral = knit('#f44754', '#ffc127', true);
  const bubble = bubbleTexture();
  const load = laundry(port, fabric, coral, bubble);
  const hinge = group(port, -78, 0, 18);
  box(hinge, chrome, 12, 34, 14, 6, 0, 0, 0);
  const door = group(hinge, 78, 0, 1);
  ring(door, chrome, 73.5, 10, 0);
  ring(door, ivory, 73.7, 7.7, 4.4);
  ring(door, chrome, 65.6, 2.5, 4.8);
  box(door, chrome, 16, 43, 14, 7, 75, 0, 10);
  box(door, mint, 12, 36, 10, 5, 75, 0, 15);
  glass(door);

  const pop = mesh(scene, fabric, coral, 0, 0, 0);
  const under = sticker(scene, shadow, 235, 283, 0, 0, 0);
  under.renderOrder = 6;
  const splashAt = splash(scene, bubble);

  let last = 0;
  return function paint(state, pullX, pullY) {
    const pixels = Math.round(
      Math.max(720, Math.min(1860, host.clientWidth * window.devicePixelRatio)),
    );
    if (pixels !== last) {
      renderer.setSize(pixels, Math.round((pixels * 424) / 564), false);
      last = pixels;
    }
    const { shake, hop, drum, door: open, fly, slip, bounce, fall, impact, percentage } = state;
    body.rotation.z = shake * 0.037;
    body.position.set(5 * shake, 8 * hop, 0);
    near.material.opacity = 1 - 0.63 * hop;
    d.position.y = 123 + hop * 14;
    d.rotation.z = state.duck;
    d.rotation.y = -0.46 + Math.sin(drum * 0.5) * 0.09;
    hinge.rotation.y = -1.94 * open;
    updatePanel(percentage);
    load(state);
    pop.visible = under.visible = fly > 0 && fall < 1;
    if (pop.visible) {
      const k = fly * fly;
      const size = 0.61 + 1.78 * k;
      // Once released, the sock keeps travelling in the same direction.
      const distance = Math.hypot(pullX, pullY);
      const dx = distance ? (420 * pullX) / distance : 35;
      const dy = distance ? (420 * pullY) / distance : -332;
      const x = -20 + 57 * k + 27 * slip + dx * fall + pullX;
      const y = -33 + 36 * fly - 43 * slip + dy * fall * fall + pullY;
      const z = 136 + 220 * k;
      pop.position.set(x, y, z);
      pop.scale.set(
        size * (1 + bounce * 0.17),
        size * (1 - bounce * 0.14),
        size * (1 - bounce * 0.67),
      );
      pop.rotation.set(-0.06, 0.23, 6.7 * fly - 0.73 - 0.17 * slip - 0.85 * fall);
      under.position.set(x + 10, y - 14, z - 38);
      under.scale.setScalar(0.45 + k);
      under.material.opacity = 0.85 * fly;
    }
    splashAt(impact);
    renderer.render(scene, camera);
  };
}

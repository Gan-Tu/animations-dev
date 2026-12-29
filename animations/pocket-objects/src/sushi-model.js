import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function place(p, m, x = 0, y = 0, z = 0) {
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
const group = (p, ...v) => place(p, new T.Group(), ...v);
const paint = (color, roughness = 0.48, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
function mesh(p, g, m, x, y, z) {
  return place(p, new T.Mesh(g, m), x, y, z);
}
const box = (p, m, x, y, z, w, h, d, r) =>
  mesh(p, new RoundedBoxGeometry(w, h, d, r < 4 ? 1 : 3, r), m, x, y, z);
const rod = (p, m, x, y, z, a, b, h) => mesh(p, new T.CylinderGeometry(a, b, h, 36), m, x, y, z);
const sphere = new T.SphereGeometry(1, 20, 14);
function bead(p, m, x, y, z, w, h, d) {
  const shape = mesh(p, sphere, m, x, y, z);
  shape.scale.set(w, h, d);
  return shape;
}
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
const black = paint(0x251820, 0.32);
const nori = paint(0x18352b, 0.56);
const rice = paint(0xfff7e7, 0.68);
const blush = paint(0xff7d70);
const honey = paint(0xfcb029, 0.38);
const red = paint(0xb31619, 0.24);
const brass = paint(0xf9b858, 0.26, 0.38);
const cream = paint(0xfff3bd);
const shine = new T.MeshBasicMaterial({ color: 0xffffff });
const jadeware = paint(0x237974, 0.23);
const dark = paint(0x362331, 0.34);

// Paint the salmon grain in a single surface coordinate system so it
// wraps around the edges instead of restarting on each box face.
function fillet(p) {
  const flesh = paint(0xffffff, 0.29);
  flesh.map = canvasTexture(768, 256, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 110, h);
    gradient.addColorStop(0, '#ff653a');
    gradient.addColorStop(0.65, '#ff8550');
    gradient.addColorStop(1, '#f54228');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    for (let i = -3; i <= 8; i++) {
      const x = i * 105;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 160, 195, x + 17, 128, x + 144, 256);
      ctx.lineTo(x + 164, 256);
      ctx.bezierCurveTo(x + 32, 128, x + 203, 178, x + 12, 0);
      ctx.closePath();
      ctx.fillStyle = '#ffdcbd';
      ctx.fill();
      ctx.strokeStyle = '#ffaf86';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  });
  // A subdivided filet lets the center bow up and both tips drape
  // over the rice. Rotate the normals along that same curve.
  const fish = mesh(p, new T.BoxGeometry(114, 19, 64, 38, 8, 22), flesh, 0, 44, 0);
  const { position, uv, normal } = fish.geometry.attributes;
  const v = new T.Vector3(),
    ridge = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    ridge.set(
      T.MathUtils.clamp(v.x, -48, 48),
      T.MathUtils.clamp(v.y, -0.5, 0.5),
      T.MathUtils.clamp(v.z, -23, 23)
    );
    n.copy(v).sub(ridge).normalize();
    const { x, y, z } = ridge.addScaledVector(n, 9);
    uv.setXY(i, 0.5 + x / 116, 0.5 + (z - y * 0.6) / 77);
    position.setXYZ(i, x, y - 11 * (x / 57) ** 4 - 2 * (z / 32) ** 2, z);
    n.x += (44 / 57) * (x / 57) ** 3 * n.y;
    n.z += (4 / 32) * (z / 32) * n.y;
    n.normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    bead(
      p,
      i % 3 === 1 ? nori : cream,
      12 * Math.sin(a),
      53.4,
      9 * Math.cos(a),
      1.35,
      0.91,
      2.8
    ).rotation.y = a;
  }
}

function randomSeries(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function seaweed() {
  const m = paint(0xffffff, 0.48);
  const rand = randomSeries(13201);
  m.map = canvasTexture(512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#15352c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5500; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(116,148,66,.36)' : 'rgba(8,14,14,.62)';
      ctx.fillRect(w * rand(), h * rand(), 1 + rand() * 5, 1 + rand() * 2);
    }
  });
  m.bumpMap = m.map;
  m.bumpScale = 0.3;
  return m;
}

function riceBlock(p, w, h, d, r, face = false) {
  box(p, rice, 0, h / 2, 0, w, h, d, r);
  // Lay staggered rows of grains along the rounded edge. Align the
  // grains to the surface, with a small clear patch for the eyes.
  const grains = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), rice, 500);
  p.add(grains);
  const grain = new T.Object3D();
  const rand = randomSeries(18436);
  const front = new T.Vector3(0, 0, 1),
    normal = new T.Vector3(),
    tint = new T.Color();
  let count = 0;
  const half = w / 2 - r,
    depth = d / 2 - r;
  const rows = Math.round(h / 3.4);
  for (let row = 0; row < rows; row++) {
    const y = 2 + ((h - 5) * row) / (rows - 1);
    const ny = (y - T.MathUtils.clamp(y, r, h - r)) / r;
    const radial = Math.sqrt(1 - ny * ny),
      radius = radial * r;
    const edge = half + (radius * Math.PI) / 2 + depth;
    const columns = Math.floor((edge * 2) / 4.2);
    for (let i = 0; i < columns; i++) {
      const arc = ((i + 0.25 + (row % 2) * 0.5 + rand() * 0.33) * 2 * edge) / columns - edge;
      const a = T.MathUtils.clamp((Math.abs(arc) - half) / radius, 0, Math.PI / 2);
      normal.set(Math.sign(arc) * radial * Math.sin(a), ny, radial * Math.cos(a));
      const x = T.MathUtils.clamp(arc, -half, half) + normal.x * r;
      const z = Math.min(depth, edge - Math.abs(arc)) + normal.z * r;
      if (face && Math.abs(x) < 28 && y > 9 && y < 30) continue;
      if (!face && Math.abs(x) < 10) continue;
      grain.position.set(x, y + 1.6 * rand() - 0.8, z).addScaledVector(normal, -0.76);
      grain.scale.set(1.75 + rand() * 0.54, 2.9 + rand() * 0.7, 1.56);
      grain.quaternion.setFromUnitVectors(front, normal);
      grain.rotateZ(Math.PI * rand());
      grain.updateMatrix();
      grains.setMatrixAt(count, grain.matrix);
      grains.setColorAt(count++, tint.setScalar(0.78 + 0.22 * rand()));
    }
  }
  grains.count = count;
}

function conveyor(scene, shadow) {
  const housing = group(scene);
  const enamel = paint(0xb73222, 0.34),
    slates = paint(0x4c3840, 0.36);
  const panel = paint(0x871d17);
  shadow(scene, 0, 0, 9, 516, 167, 0.35);
  shadow(scene, 0, 0.05, 5, 474, 116, 0.61);
  box(housing, dark, 0, 5, 0, 449, 10, 104, 4);
  box(housing, enamel, 0, 22, 0, 464, 37, 116, 15);
  box(housing, brass, 0, 34, 0, 463, 4, 114, 2);
  box(housing, dark, 0, 39, 0, 460, 8, 111, 4);
  box(housing, panel, 0, 21, 57, 375, 15, 5, 2.4);
  const leds = [];
  const light = new T.MeshBasicMaterial({ color: 0xffd470 });
  for (let i = 0; i < 24; i++) {
    leds.push(box(housing, honey, (i - 11.5) * 15.1, 21, 60, 11, 6, 2, 1));
  }
  for (const side of [-1, 1]) {
    const x = side * 206;
    bead(housing, brass, x, 21, 58, 6, 6, 2.8);
    box(housing, panel, x, 21, 60.7, 6, 1.4, 0.6, 0.25).rotation.z = 0.56 * side;
  }
  const segments = Array.from({ length: 41 }, () =>
    box(housing, slates, 0, 45, 0, 12.66, 6, 103, 2.8)
  );
  return ({ belt, pct }) => {
    segments.forEach((slat, i) => {
      const offset = (i - 20) * 13.6 + (belt % 13.6);
      const turn = T.MathUtils.clamp(Math.abs(offset) - 214, 0, 19) / 12;
      slat.visible = turn < 1.54;
      slat.position.x = Math.sign(offset) * (Math.min(214, Math.abs(offset)) + 12 * Math.sin(turn));
      slat.position.y = 33 + 12 * Math.cos(turn);
      slat.rotation.z = -Math.sign(offset) * turn;
    });
    leds.forEach((item, i) => (item.material = i < Math.floor((24 * pct) / 100) ? light : panel));
  };
}
function tray(scene, shadow, type, wrap) {
  const p = group(scene, 0, 48, 0);
  shadow(p, 0, 0.15, 0, 159, 123, 0.65);
  rod(p, dark, 0, 1, 0, 40, 38, 2);
  rod(p, jadeware, 0, 6, 0, 60, 40, 9);
  rod(p, brass, 0, 10.4, 0, 60, 60, 1.7);
  rod(p, jadeware, 0, 11.5, 0, 59.6, 59.6, 0.8);
  mesh(p, new T.TorusGeometry(50, 0.55, 6, 80), cream, 0, 12, 0).rotation.x = Math.PI / 2;
  const dish = group(p, 0, 12, 0);
  if (type === 'maki') {
    dish.rotation.y = 0.14;
    for (const [x, z] of [
      [-19, -5],
      [20, 6],
    ]) {
      const roll = group(dish, x, 0, z);
      shadow(roll, 1, 0.3, 2, 74, 73, 0.91);
      rod(roll, wrap, 0, 20, 0, 20, 20, 40);
      rod(roll, rice, 0, 39, 0, 18.6, 18, 4);
      box(roll, paint(0xff702e), -4, 41, 0, 11, 5, 17, 2.4);
      box(roll, paint(0x90b92f), 5.8, 41, 0, 8, 4.6, 16, 2);
    }
  } else if (type === 'egg') {
    dish.rotation.y = -0.14;
    shadow(dish, 2, 0.3, 3, 137, 94, 0.92);
    riceBlock(dish, 78, 29, 44, 13);
    box(dish, honey, 0, 35, 0, 86, 20, 46, 7);
    box(dish, wrap, 0, 23, 0, 21, 46, 47, 7);
    for (let i = 0; i < 5; i++)
      bead(dish, cream, Math.sin(i * 4) * 5, 46, Math.cos(i * 4) * 8, 1, 0.8, 2.4).rotation.y =
        i * 2.1;
  }
  return p;
}

function mascot(scene, shadow) {
  const body = group(scene),
    eyes = [],
    legs = [],
    arms = [];
  riceBlock(body, 88, 40, 54, 17, true);
  fillet(body);
  const flash = group(scene);
  const spark = paint(0xffae1b);
  const drop = paint(0x57cfe2, 0.24);
  const sweat = [];
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const ray = bead(flash, honey, sign * (33 - i * 6), 11 + i * 12, 0, 2, 8, 2);
      ray.rotation.z = sign * (i * 0.43 + 0.72);
    }
    const tear = group(body, sign * 59, 57, 5);
    rod(tear, drop, 0, 4, 0, 0.1, 3.4, 9);
    bead(tear, drop, 0, 0, 0, 3.4, 3.8, 3.4);
    bead(tear, shine, -1, 1.2, 3, 0.7, 1.3, 0.5);
    tear.rotation.z = sign * 0.6;
    sweat.push(tear);
  }
  const sparks = [];
  for (let i = 0; i < 8; i++) {
    const star = group(scene);
    bead(star, spark, 0, 0, 0, 2, 10, 2);
    bead(star, spark, 0, 0, 0, 8, 2, 2);
    sparks.push(star);
  }
  const footShadow = shadow(scene, 0, 60.25, 0, 141, 102, 0.85);
  for (const s of [-1, 1]) {
    const eye = group(body, 16 * s, 21, 28);
    eyes.push(eye);
    bead(eye, black, 0, 0, 0, 4.3, 5.3, 3.1);
    bead(eye, shine, -1.1, 2.3, 2.4, 1.38, 1.38, 1);
    bead(body, blush, 24 * s, 15, 27.1, 4.1, 2.2, 1.2);
    const leg = group(body, 15 * s, 4, 0);
    rod(leg, black, 0, -8, 0, 2.4, 2.8, 16);
    bead(leg, black, 0, -16, 2.2, 4, 3.4, 6);
    legs.push(leg);
    const arm = group(body, 41 * s, 17, 5);
    bead(arm, black, 7 * s, -1, 0, 10, 3, 3);
    arms.push(arm);
  }
  const mouth = bead(body, black, 0, 17, 27, 3.1, 2, 1.5);
  const tongue = bead(body, blush, 0, 15.1, 28.1, 2.25, 0.9, 0.75);
  return ({ t, x, chase, step, lift, hop, grip, tilt, pinch, aim }) => {
    const run = step * Math.sin(t * 30);
    const kick = step * Math.sin(t * 23);
    const breathe = Math.sin(Math.PI * t * 2);
    // Jump in front of the descending tips, then return to the belt.
    body.position.set(
      x,
      60 + 4 * step + 40 * hop + 44 * lift + 3 * Math.abs(run) * (1 - grip),
      66 * hop
    );
    body.rotation.z = tilt + 0.041 * run * (1 - grip);
    body.rotation.y = -tilt * 0.98 + 0.12 * breathe * (1 - grip);
    body.scale.set(
      1 + 0.022 * breathe * (1 - grip) - 0.09 * grip,
      1 - 0.026 * breathe + 0.1 * grip,
      1
    );
    flash.position.set(aim, 67, 17);
    flash.visible = pinch > 0.5;
    flash.scale.setScalar(pinch);
    sparks.forEach((star, i) => {
      const a = (Math.PI * i) / 4 + 0.2;
      star.visible = lift > 0.001;
      star.position.set(x + (90 + 12 * lift) * Math.cos(a), 132 + 62 * Math.sin(a), 26);
      star.scale.setScalar((0.8 + 0.35 * Math.cos(8 * t + 2 * i)) * lift);
    });
    footShadow.position.set(x, chase > 0.6 ? 48.6 : 60.38, 3 + 16 * hop);
    footShadow.material.opacity = 0.9 - 0.29 * chase - 0.38 * hop - 0.41 * lift;
    const blink = Math.min(1, 0.1 + 22 * Math.abs(Math.cos(Math.PI * (t + 0.21))));
    eyes.forEach((eye, i) => {
      eye.scale.y = blink;
      const s = 2 * i - 1;
      sweat[i].scale.setScalar((1 - grip) * step * (0.88 + 0.24 * run));
      legs[i].rotation.z = (run * 0.8 + kick * 0.25) * s + 0.18 * s;
      legs[i].scale.y = step;
      arms[i].rotation.z = (-0.7 + 1.4 * chase) * s + kick * 0.7;
      arms[i].scale.setScalar(0.01 + 0.99 * step);
    });
    mouth.scale.y = 1.8 + chase * 2;
    tongue.position.y = 16 - chase * 1.5;
    return body.position.y;
  };
}
function chopsticks(scene) {
  const sticks = [];
  const wood = paint(0xf4b677, 0.4);
  const darkRed = paint(0x621321, 0.25);
  for (let i = 0; i < 2; i++) {
    const p = group(scene);
    sticks.push(p);
    rod(p, wood, 0, 33, 0, 5.4, 3, 66);
    bead(p, wood, 0, 0, 0, 3, 3, 3);
    rod(p, red, 0, 98, 0, 6.8, 5.4, 65);
    rod(p, darkRed, 0, 132, 0, 6.4, 6.8, 4);
    bead(p, red, 0, 134, 0, 6.3, 1.7, 6.3);
    for (const y of [66, 71, 124, 129]) {
      const r = 5.6 + 0.021 * (y - 66);
      rod(p, brass, 0, y, 0, r, r, 2.3);
    }
  }
  return ({ t, aim, grip, pinch, down }, baseHeight) => {
    // As the salmon compresses, both tips follow its edges. The handles
    // flare out so the shafts stay clear of the curved top of the fish.
    const gap = 82 - 76 * pinch - 29.7 * grip;
    const tip = T.MathUtils.lerp(
      121 - 51 * down + 2 * Math.sin(Math.PI * t),
      baseHeight + 24,
      grip
    );
    sticks.forEach((p, i) => {
      const side = 2 * i - 1;
      p.position.set(aim + side * gap, tip, 13 - 10 * grip);
      p.rotation.z = side * Math.atan2(gap - 21 - 68 * grip, 143);
    });
  };
}

export function createKitchen(host) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-282, 282, 212, -212, 1, 1800);
  camera.position.set(0, 430, 930);
  camera.lookAt(0, 67, 0);
  const sun = new T.DirectionalLight(0xfff0db, 2.35);
  sun.position.set(-340, 540, 340);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xfbcfc0, 1.64));
  const rim = new T.DirectionalLight(0xfff5c7, 1.5);
  rim.position.set(260, 200, -300);
  scene.add(rim);

  const feather = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.5, 'rgba(255,255,255,.64)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  function shadow(p, x, y, z, w, d, opacity) {
    const m = new T.MeshBasicMaterial({
      map: feather,
      color: 0x481610,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const s = mesh(p, new T.PlaneGeometry(w, d), m, x, y, z);
    s.rotation.x = -Math.PI / 2;
    return s;
  }
  const belt = conveyor(scene, shadow);
  const move = mascot(scene, shadow);
  const grab = chopsticks(scene);
  const wrap = seaweed();
  const plates = ['egg', 'salmon', 'maki', 'egg'].map((type) => tray(scene, shadow, type, wrap));
  let width;
  return (state) => {
    const target = Math.min(1980, Math.round(host.clientWidth * Math.max(1.4, devicePixelRatio)));
    if (target !== width) {
      width = target;
      renderer.setSize(width, Math.round((width * 424) / 564), false);
    }
    belt(state);
    const baseHeight = move(state);
    grab(state, baseHeight);
    plates.forEach((p, i) => {
      p.position.x = 136 * (i - 2) + state.belt;
      const hide = Math.min(1, Math.max(0, (222 - Math.abs(p.position.x)) / 77));
      const size = (1 - state.chase) * hide;
      p.scale.set(size, i === 1 ? hide : size, size);
      p.visible = p.scale.x > 0.005;
    });
    renderer.render(scene, camera);
  };
}

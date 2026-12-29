import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPasture, grain } from './pasture.js';
import { kennel } from './dog-motion.js';

const { PI, cos, sin } = Math;
export function mount(parent, part, x = 0, y = 0, z = 0) {
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}
export const group = (parent, ...xyz) => mount(parent, new T.Group(), ...xyz);
export const solid = (p, g, m, ...xyz) => mount(p, new T.Mesh(g, m), ...xyz);
export const matte = (color) => new T.MeshStandardMaterial({ color });
const sphere = new T.SphereGeometry(1, 22, 16);
export function oval(parent, m, x, y, z, a, b, c) {
  const ball = solid(parent, sphere, m, x, y, z);
  ball.scale.set(a, b, c);
  return ball;
}

export function shadowFactory(scene) {
  const canvas = document.createElement('canvas');
  canvas.height = canvas.width = 128;
  const brush = canvas.getContext('2d');
  const shade = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, a] of [
    [0, 1],
    [0.34, 0.85],
    [0.72, 0.27],
    [1, 0],
  ]) {
    shade.addColorStop(p, 'rgba(255,255,255,' + a + ')');
  }
  brush.fillStyle = shade;
  brush.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(canvas);
  const plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
  return function (x, z, rx, rz, opacity, y = 4.15) {
    const blob = solid(
      scene,
      plane,
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        color: 0x31190d,
        opacity,
      }),
      x,
      y,
      z
    );
    blob.scale.set(rx, 1, rz);
    blob.renderOrder = 1;
    return blob;
  };
}

// Local +Z is the outward normal of the little house. Its front and raised
// trim use the same arched cutout, so the retriever can actually walk in.
function cottage(scene) {
  const tilt = group(scene, kennel.x, 0, 0);
  tilt.rotation.order = 'YXZ';
  tilt.rotation.y = kennel.angle - PI / 2;
  const map = grain();
  const wood = (color) => new T.MeshStandardMaterial({ map, color });
  const honey = wood(0xeeb575),
    cedar = wood(0xda9754),
    shade = wood(0xb87341),
    cream = wood(0xffe9ba);
  const red = wood(0xbf4332),
    tile = wood(0xdf5540);
  const nail = matte(0x875335),
    rim = matte(0x913329);
  function board(m, x, y, z, w, h, d, round = 1.1) {
    return solid(tilt, new RoundedBoxGeometry(w, h, d, 2, round), m, x, y, z);
  }
  function cutout(m, points, z, d) {
    const path = new T.Shape();
    for (const [i, [x, y]] of points.entries())
      if (!i) path.moveTo(x, y);
      else path.lineTo(x, y);
    path.closePath();
    return solid(
      tilt,
      new T.ExtrudeGeometry(path, { depth: d, bevelSegments: 3, bevelSize: 1, bevelThickness: 1 }),
      m,
      0,
      0,
      z
    );
  }
  const arch = (r) =>
    Array.from({ length: 27 }, (_, i) => {
      const th = (i * PI) / 26;
      return [r * cos(th), 61 + r * sin(th)];
    });
  const r = kennel.opening;
  cutout(
    honey,
    [[-60, 0], [-60, 99], [0, 145], [60, 99], [60, 0], [r, 0], ...arch(r), [-r, 0]],
    -10,
    10
  );
  cutout(
    cream,
    [[-r - 6, 0], ...arch(r + 6).reverse(), [r + 6, 0], [r, 0], ...arch(r), [-r, 0]],
    1,
    3.5
  );
  // The interior gets darker towards the rear.
  board(matte(0x321a1a), 0, 56, -20, 113, 112, 4);
  board(shade, 0, 1.3, -19, 121, 4, 49);
  for (const k of [-1, 1]) {
    board(cream, k * 58, 47, 1, 6.2, 94, 6);
    for (let i = 0; i < 7; i++)
      board(i % 2 ? honey : cedar, k * 57, (i + 0.5) * 14, -26, 6, 14, 49, 0.8);
    for (const y of [12, 81]) oval(tilt, nail, k * 53.2, y, 2, 1.25, 1.25, 1.15);
    const a = -k * 0.62;
    board(rim, k * 33, 121, -21, 87, 7, 69, 1.4).rotation.z = a;
    for (let j = 0; j < 4; j++) {
      board(
        j % 2 ? red : tile,
        k * (10 + 16.5 * j),
        142.5 - 11.76 * j,
        -21,
        22,
        8,
        67,
        1.7
      ).rotation.z = a;
    }
    board(red, k * 34.5, 122.8, 14, 88, 11, 6, 1.6).rotation.z = a;
  }
  board(red, 0, 150, -21, 10, 6, 68, 2);
  // A carved bone above the door.
  board(cream, -2, 119, 5, 26, 6, 4, 2);
  for (const k of [-1, 1]) {
    for (const dy of [-2.9, 2.9]) oval(tilt, cream, 12.6 * k - 2, 119 + dy, 5.45, 4.85, 4.65, 2.42);
  }
  return tilt;
}

function daisies(scene) {
  const petals = [],
    colors = [];
  function bead(x, y, z, w, h, d, c, rotation = 0) {
    const g = new T.SphereGeometry(1, 8, 6);
    g.scale(w, h, d);
    g.rotateY(rotation);
    g.translate(x, y, z);
    petals.push(g);
    const tint = new T.Color(c).toArray();
    for (let i = 0; i < g.attributes.position.count; i++) colors.push(...tint);
  }
  for (const [x, z, s] of [
    [88, 24, 0.75],
    [101, 31, 1],
    [120, 30, 0.6],
    [177, -36, 0.82],
    [308, 34, 0.76],
    [321, 32, 0.53],
    [386, -21, 0.7],
    [412, 28, 1],
  ]) {
    for (let j = 0; j < 7; j++) {
      const angle = (j * 2 * PI) / 7;
      bead(
        x + 3.2 * s * cos(angle),
        6.2 * s,
        z - 3.2 * s * sin(angle),
        s * 2.72,
        s * 0.82,
        s * 1.55,
        0xfff9e3,
        angle
      );
    }
    bead(x, 7 * s, z, 2.64 * s, s * 1.63, 2.64 * s, 0xffb10b);
  }
  const merged = mergeGeometries(petals);
  merged.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  solid(scene, merged, new T.MeshLambertMaterial({ vertexColors: true }));
}

export function createYard(scene, shadow) {
  const soil = solid(
    scene,
    new T.PlaneGeometry(1900, 1800),
    new T.MeshBasicMaterial({ colorWrite: false }),
    282,
    -0.6,
    0
  );
  soil.rotation.x = -PI / 2;
  soil.renderOrder = -10;
  createPasture(scene, { withFence: false });
  daisies(scene);
  const house = cottage(scene);
  shadow(485, 6, 143, 156, 0.46, -0.35);
  shadow(475, -6, 135, 125, 0.65, -0.27);
  shadow(441, -15, 101, 121, 0.47).rotation.y = kennel.angle;
  return (s) => {
    const shake = s.hit < 0 ? 0 : Math.sin(37 * s.hit) * Math.exp(-s.hit * 8);
    house.rotation.x = -shake * 0.059;
    house.rotation.z = 0.027 * shake;
  };
}

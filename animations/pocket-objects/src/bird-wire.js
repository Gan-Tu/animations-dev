import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { randomSequence } from './surface.js';
import { createBirds } from './bird-model.js';

function wood() {
  const random = randomSequence(99);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#936c50';
  ctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2800; i++) {
    const x = random() * 512,
      y = random() * 1150 - 420;
    ctx.beginPath();
    for (let j = 0; j < 31; j++) {
      const h = y + j * 19;
      const d = (h - 410) / 100;
      const knot = (x - 214) * 0.9 * Math.exp(-d * d - (x - 214) ** 2 / 380);
      ctx.lineTo(x + Math.sin(x * 0.07 + h * 0.014) + random() + knot, h);
    }
    ctx.strokeStyle = random() < 0.45 ? '#35191620' : '#ffe1b81c';
    ctx.lineWidth = random() * 4;
    ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, '#ffddaa33');
  g.addColorStop(0.18, '#0000');
  g.addColorStop(0.23, '#3621185f');
  g.addColorStop(0.34, '#0000');
  g.addColorStop(1, '#28191540');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 1024);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: texture, roughness: 0.86 });
}

function posts(scene) {
  const timber = wood();
  const poles = [];
  const steel = new T.MeshStandardMaterial({ color: 0x526274, metalness: 0.33, roughness: 0.45 });
  const iron = new T.MeshStandardMaterial({ color: 0x29292c, roughness: 0.6 });
  const ceramic = new T.MeshStandardMaterial({ color: 0xc5d3d3, roughness: 0.23 });
  const cap = new T.LatheGeometry(
    [
      [0, 0],
      [11, 0],
      [11, 7],
      [17, 9],
      [17, 12],
      [15, 14],
      [10, 15],
      [10, 25],
      [17, 26],
      [17, 29],
      [11, 32],
      [8, 39],
      [6, 41],
      [0, 41],
    ].map(([x, y]) => new T.Vector2(x, y)),
    32,
  );
  for (const side of [-1, 1]) {
    const add = (geo, mat, x, y, z) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x * side, y, z);
      scene.add(m);
      return m;
    };
    const cylinder = (r, h, mat, x, y, z, segments = 32) =>
      add(new T.CylinderGeometry(r, r, h, segments), mat, x, y, z);
    const bolt = (x, y, z) => {
      cylinder(7, 4, steel, x, y, z).rotation.x = Math.PI / 2;
      cylinder(4, 5, iron, x, y, z + 2, 6).rotation.x = Math.PI / 2;
      cylinder(3, 5, steel, x, y, z + 3, 6).rotation.x = Math.PI / 2;
    };
    const pole = add(new T.CylinderGeometry(32, 40, 795, 34), timber, 508, -300, -61);
    poles.push(pole);
    pole.rotation.y = side * 0.51;
    cylinder(31, 4, timber, 503, 98, -61);
    cylinder(34, 9, steel, 504, 65, -58);
    cylinder(34.1, 1, iron, 504, 60, -58);
    bolt(490, 65, -30);
    add(new RoundedBoxGeometry(23, 151, 30, 3, 3), timber, 540, -44, -14).rotation.z = Math.PI / 2;
    add(new T.BoxGeometry(7, 99, 5), steel, 566, -73, -26).rotation.z = -side * 0.79;
    bolt(531, -108, -25);
    for (const x of [505, 587]) {
      bolt(x, -44, 2);
      cylinder(6, 51, iron, x, -6, -10);
      cylinder(4, 4, steel, x, 19, -10);
      cylinder(10, 5, steel, x, -30, -10);
      add(cap, ceramic, x, -25, -10).scale.setScalar(x === 587 ? 0.93 : 1);
      cylinder(12, 5, steel, x, -27, -10);
      if (x === 505) {
        cylinder(13, 6, iron, x, -5, -10);
        for (let i = 0; i < 4; i++)
          cylinder(4.2, 1.4, steel, x - 14 - i * 3, -1, 0).rotation.z = Math.PI / 2;
      }
    }
  }
  return poles;
}

// The wire is a narrow tube with a fixed x axis. Reuse the topology on
// every frame and sample the same deflection function used by the feet.
function cable(scene) {
  const sections = 150,
    sides = 8;
  const geometry = new T.CylinderGeometry(3.35, 3.35, 1010, sides, sections, true);
  geometry.rotateZ(Math.PI / 2);
  const material = new T.MeshStandardMaterial({ color: 0x342824, roughness: 0.64 });
  const wire = new T.Mesh(geometry, material);
  scene.add(wire);
  const positions = geometry.attributes.position;
  const base = positions.array.slice();
  return (heightAt) => {
    for (let n = 0; n <= sections; n++) {
      const first = n * (sides + 1);
      const y = heightAt(positions.getX(first));
      for (let j = first; j <= first + sides; j++) positions.setY(j, base[j * 3 + 1] + y);
    }
    positions.needsUpdate = true;
  };
}

export function aviary(host) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-750, 750, 460, -384, 1, 4000);
  camera.position.z = 1600;
  const sun = new T.DirectionalLight(0xfff1db, 2.47);
  sun.position.set(-2, 3, 2);
  const rim = new T.DirectionalLight(0xffcd8d, 2.8);
  rim.position.set(-3, 2, -3);
  scene.add(new T.HemisphereLight(0xe8f2ff, 0xe7cfcf, 1.61), sun, rim);
  const poles = posts(scene);
  const line = cable(scene);
  const flock = createBirds(scene);
  let width = 0,
    height = 0;

  return (pose) => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (width !== w || height !== h) {
      width = w;
      height = h;
      const ratio = Math.min(2.4, Math.max(1.3, devicePixelRatio), Math.sqrt(3100000 / (w * h)));
      renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
      const zoom = Math.min(w / (w < 640 ? 1260 : 1500), h / 825);
      // Extend the posts below the viewport on tall phones.
      const stretch = Math.max(1, (h * 0.5) / (zoom * 690));
      for (const pole of poles) {
        pole.scale.y = stretch;
        pole.position.y = 97.5 - 397.5 * stretch;
        pole.rotation.z = (Math.sign(pole.position.x) * 0.013) / stretch;
      }
      camera.left = -w / (2 * zoom);
      camera.right = -camera.left;
      camera.top = (h * 0.543) / zoom;
      camera.bottom = camera.top - h / zoom;
      camera.updateProjectionMatrix();
      host.style.setProperty('--perch', zoom * 432 + 'px');
      host.style.setProperty('--baseline', zoom * 142 + 'px');
      host.style.setProperty('--type', Math.max(14, zoom * 26) + 'px');
    }
    line(pose.wire);
    const sky = Math.max(0, camera.top - 450);
    flock.forEach((apply, i) => apply(pose.birds[i], sky));
    renderer.render(scene, camera);
  };
}

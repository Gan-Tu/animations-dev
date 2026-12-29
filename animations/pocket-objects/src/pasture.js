import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const radius = 49;
const left = 104;
const right = 415;
const railLength = Math.hypot(80, 35);
const rotation = Math.atan2(35, 80);
const clamp = (x) => Math.max(0, Math.min(1, x));

function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// The rim is wider at the back, where we can see into the shallow recess.
// The front edge catches a sliver of light from behind the fence.
function turfBed() {
  const pos = [],
    colors = [],
    index = [];
  const rings = [52, 50.4, 49.25, 48.65, 47.5, 45.5, 42, 36, 0];
  const n = 40;
  const stride = (n + 1) * 2;
  rings.forEach((r, row) => {
    for (let side = 0; side < 2; side++) {
      for (let j = 0; j <= n; j++) {
        const angle = PI * (side + j / n - 0.5);
        const x = (side ? left : right) + r * Math.cos(angle);
        const z = r * Math.sin(angle);
        const back = (1 - Math.sin(angle)) * 0.5;
        const shade = 0.65 + 0.35 * back;
        const palette = [
          [0.16, 0.12, 0.08, 0],
          [0.19, 0.14, 0.1, 0.12 * back],
          [1 - 0.92 * back, 0.97 - 0.91 * back, 0.84 - 0.8 * back, 0.55],
          [0.17 * shade, 0.12 * shade, 0.064 * shade, 0.82],
          [0.062, 0.047, 0.013, 1],
          [0.072, 0.071, 0.016, 1],
          [0.098, 0.101, 0.02, 1],
          [0.125, 0.14, 0.028, 1],
          [0.125, 0.14, 0.028, 1],
        ];
        const a = pos.length / 3;
        pos.push(x, -0.3, z);
        colors.push(...palette[row]);
        if (row) {
          const b = row * stride + ((a + 1) % stride);
          index.push(a - stride, b - stride, b, a - stride, b, a);
        }
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(index);
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = -3;
  return mesh;
}

// Each tuft shares a base color and growth direction. One tapered triangle per
// blade keeps the rounded silhouette and individual tips visible on close-up.
function turf() {
  const random = seeded(76125);
  const tufts = 12300,
    blades = 5;
  const pos = new Float32Array(tufts * blades * 9);
  const color = new Uint8Array(pos.length);
  let p = 0;
  for (let i = 0; i < tufts; i++) {
    const x = 55 + 409 * random(),
      z = 98 * random() - radius;
    const d = radius - Math.hypot(x - Math.max(left, Math.min(right, x)), z);
    const clearance = d + Math.min(0, z) * 0.127 - 0.9;
    if (clearance <= 0) continue;
    const growth = Math.sin(x * 0.084 + z * 0.17) * Math.sin(z * 0.08 - x * 0.065);
    const lean = 0.35 + 0.42 * growth + random() * 0.45;
    const shade = (0.66 + 0.46 * random() + growth * 0.15) * (0.3 + 0.7 * clamp(clearance / 8));
    const dry = random();
    for (let j = 0; j < blades; j++) {
      const angle = (2 * PI * (j + random() * 0.72)) / blades;
      const dx = Math.cos(angle),
        dz = Math.sin(angle);
      const cx = x + 0.79 * dx,
        cz = z + 0.79 * dz;
      const w = 0.19 + random() * 0.36;
      const rise = (1.5 + 2.5 * random()) * (0.49 + 0.51 * clamp(clearance / 2.7));
      const spread = 0.38 + random() * 1.45;
      const v = shade * (0.43 + 0.87 * random());
      const root = 4 + 15 * random();
      // The root is shaded by its neighbors. The tip is sunlit and a little yellower.
      pos[p] = cx - w;
      pos[p + 1] = -0.23;
      pos[p + 2] = cz;
      pos[p + 3] = cx + w;
      pos[p + 4] = -0.23;
      pos[p + 5] = cz + 0.35 * dx;
      pos[p + 6] = cx + lean + dx * spread;
      pos[p + 7] = rise;
      pos[p + 8] = cz + dz * spread;
      color[p] = root * v;
      color[p + 1] = root * v * 1.08;
      color[p + 2] = root * v * 0.18;
      color[p + 3] = root * v * 0.64;
      color[p + 4] = root * v * 0.67;
      color[p + 5] = root * v * 0.08;
      color[p + 6] = Math.min(255, (84 + 51 * dry) * v);
      color[p + 7] = Math.min(255, (151 - 17 * dry) * v);
      color[p + 8] = (14 - 8 * dry) * v;
      p += 9;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, p), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color.subarray(0, p), 3, true));
  return new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide,
      vertexColors: true,
    })
  );
}

export function grain() {
  const w = 128,
    h = 256;
  const data = new Uint8Array(w * h * 4);
  const random = seeded(171);
  for (let j = 0, p = 0; j < h; j++) {
    const v = (j / h) * PI * 2;
    for (let i = 0; i < w; i++) {
      const u = (i / w) * PI * 2;
      const ring = 9 * u + 0.86 * Math.sin(v) + 1.35 * Math.sin(2 * u + Math.sin(v));
      const veins = Math.sin(3 * ring + Math.sin(3 * v));
      const stripe = 213 + 17 * Math.sin(ring) + 11 * veins + 12 * Math.sin(3 * u + Math.cos(v));
      const tone = Math.min(255, stripe + 31 * (random() - 0.5) - 37 * Math.max(0, veins) ** 8);
      data[p++] = tone;
      data[p++] = tone;
      data[p++] = tone;
      data[p++] = 255;
    }
  }
  const map = new THREE.DataTexture(data, w, h);
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

function fence() {
  const pieces = [];
  function timber(width, height, depth, x, y, z, tint, bevel) {
    const box = new RoundedBoxGeometry(width, height, depth, 2, bevel);
    const { position, uv } = box.attributes;
    const vertex = new Float32Array(position.count * 3);
    const color = new THREE.Color(tint);
    const upright = height > depth;
    for (let i = 0; i < position.count; i++) {
      const px = position.getX(i),
        py = position.getY(i),
        pz = position.getZ(i);
      const length = upright ? py : pz;
      const across = upright ? pz : py;
      uv.setXY(i, (px + across * 0.8) / 15 + y + z, length / 59);
      const foot = (py + y) / 34;
      const shade = upright ? 0.43 + 0.62 * foot : 0.93 + 0.06 * py;
      const gain = shade * (0.97 + 0.035 * Math.sin(px * 2 + across * 1.2));
      color.toArray(vertex, i * 3);
      for (let k = 0; k < 3; k++) vertex[i * 3 + k] *= gain;
      // Slightly uneven sawn ends, most visible in the two post caps.
      position.setY(i, py + (upright ? (0.056 * px - 0.072 * pz) * foot : 0.008 * pz));
    }
    box.setAttribute('color', new THREE.BufferAttribute(vertex, 3));
    box.translate(x, y, z);
    pieces.push(box);
  }
  for (const sign of [-1, 1]) {
    const z = sign * railLength * 0.5;
    const h = sign < 0 ? 34.6 : 33.6;
    timber(8.5, h, 7.8, 0, h / 2 - 0.6, z, '#c38f61', 0.86);
    for (const y of [15.5, 25]) {
      timber(0.6, 1.45, 1.45, -4.23, y, z, '#654b33', 0.3);
    }
  }
  timber(3.8, 5.7, railLength + 13, 5.4, 25, 0, '#ce9965', 0.54);
  timber(3.9, 5.2, railLength + 11, 5.4, 15.5, 0, '#b78454', 0.5);
  const mesh = new THREE.Mesh(
    mergeGeometries(pieces),
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      map: grain(),
    })
  );
  mesh.position.x = 492.5;
  mesh.rotation.y = rotation;
  return mesh;
}

// Project the static fence onto a small alpha texture. Penumbra increases
// with height, keeping the shadow attached to the feet of the posts.
function fenceShadow() {
  const w = 192,
    h = 288;
  const data = new Uint8Array(w * h * 4);
  const stroke = (x, z, x0, z0, dx, dz, r, blur, growth = 0) => {
    const t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz));
    const dist = Math.hypot(x - x0 - t * dx, z - z0 - t * dz);
    const a = clamp(0.5 + (r - dist) / (blur + t * growth));
    return a * a * (3 - 2 * a);
  };
  for (let j = 0; j < h; j++) {
    const z = 80 - (j + 0.5) / 2;
    for (let i = 0; i < w; i++) {
      const x = 454 + (i + 0.5) / 2;
      let alpha = 0;
      for (const s of [0, 1]) {
        const px = 475 + s * 35,
          pz = -40 + s * 80;
        const contact = Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / 44);
        alpha += 0.57 * contact + 0.34 * stroke(x, z, px, pz, 17, 15, 4.3, 3, 14);
      }
      for (const y of [25, 15.5]) {
        alpha += 0.2 * stroke(x, z, 478 + y * 0.5, -47 + y * 0.44, 39, 91, 3, 0.55 * y);
      }
      const p = (j * w + i) * 4;
      data[p] = data[p + 1] = data[p + 2] = 255;
      data[p + 3] = Math.round(255 * Math.min(0.83, alpha));
    }
  }
  const map = new THREE.DataTexture(data, w, h);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w / 2, h / 2),
    new THREE.MeshBasicMaterial({
      map,
      color: '#392b20',
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -PI / 2;
  mesh.position.set(502, -0.32, 8);
  mesh.renderOrder = -2;
  return mesh;
}

export function createPasture(scene, { withFence = true } = {}) {
  const group = new THREE.Group();
  group.name = 'Pasture';
  group.add(turfBed(), turf());
  if (withFence) group.add(fence(), fenceShadow());
  scene.add(group);
  return group;
}

// Both pasture scenes move past the 4:3 design bounds as the camera pans.
// Extend the drawing buffer to the edge of the window to avoid a visible crop.
export function pastureViewport(host, renderer, camera) {
  const canvas = renderer.domElement;
  let lastWidth = 0,
    lastScreen = 0;
  return () => {
    // Keep the 4:3 composition but draw right up to wide screen edges.
    // This also lets the flock enter from outside the design rectangle.
    const w = host.clientWidth,
      screen = document.documentElement.clientWidth;
    if (w && (w !== lastWidth || screen !== lastScreen)) {
      lastWidth = w;
      lastScreen = screen;
      const crop = Math.min(2.21, screen / w);
      const width = w * crop;
      const pixels = Math.round(
        Math.min(2290, Math.max(840, width * Math.max(1.23, window.devicePixelRatio)))
      );
      canvas.style.width = width + 'px';
      canvas.style.left = (w - width) / 2 + 'px';
      renderer.setSize(pixels, Math.round((pixels * 424) / 564 / crop), false);
      camera.left = -282 * crop;
      camera.right = 282 * crop;
      canvas.style.setProperty(
        '--sides',
        screen > width + 1
          ? 'linear-gradient(to right,transparent,black 8%,black 92%,transparent)'
          : 'linear-gradient(black,black)'
      );
    }
  };
}

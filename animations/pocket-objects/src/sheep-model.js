import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp } from './flock.js';

const { PI, sin, cos, sqrt } = Math;
const tau = 2 * PI;
export function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const radians = (28 * PI) / 180;
export const down = sin(radians),
  forward = cos(radians);
const buff = (points, dim) => new T.Float32BufferAttribute(points, dim);

function geometry(radii, center, segments = 16, rings = 11) {
  const g = new T.SphereGeometry(1, segments, rings);
  g.scale(...radii);
  g.translate(...center);
  return g;
}
function attach(parent, child, x = 0, y = 0, z = 0) {
  parent.add(child);
  child.position.set(x, y, z);
  return child;
}
function group(parent, x, y, z) {
  return attach(parent, new T.Group(), x, y, z);
}
function mesh(parent, g, m, x, y, z) {
  return attach(parent, new T.Mesh(g, m), x, y, z);
}

// The innermost coat provides the silhouette. The second layer is a spiral
// packing of locks with the normals softened where they grow out of the coat.
// A fine layer of actual hair catches the light around their edges.
function fleece(rx, ry, rz, n, radius, seed, fibers) {
  const rng = seeded(seed),
    shells = [],
    strands = [],
    colors = [];
  const lock = (x, y, z, r, dx, dy, dz, base = false) => {
    const g = base
      ? geometry([rx * 0.998, ry * 0.998, rz * 0.998], [0, 0, 0], 23, 15)
      : geometry([r, r * (0.9 + 0.18 * rng()), r * (0.95 + 0.15 * rng())], [x, y, z], 9, 7);
    const pos = g.attributes.position,
      norm = g.attributes.normal;
    const tint = [],
      ext = new T.Vector3(dx, dy, dz).normalize();
    const p = new T.Vector3(),
      dir = new T.Vector3(),
      axis = new T.Vector3();
    const tone = 0.877 + rng() * 0.151;
    for (let j = 0; j < pos.count; j++) {
      p.fromBufferAttribute(pos, j);
      dir.fromBufferAttribute(norm, j);
      axis.set(p.x / rx, p.y / ry, p.z / rz).normalize();
      const noise = sin(p.x * 1.6 + p.y) * cos(p.z * 1.35 - p.x) + 0.49 * sin(2.45 * p.y + 1.76 * p.z);
      const distance = base ? 0 : dir.dot(ext);
      if (!base) {
        p.addScaledVector(dir, noise * r * 0.087);
        pos.setXYZ(j, p.x, p.y, p.z);
        dir.lerp(axis, 0.413).normalize();
        norm.setXYZ(j, dir.x, dir.y, dir.z);
      }
      const ao = base ? 0.53 : 0.385 + 0.699 * clamp((distance + 0.1) * 0.96) + 0.079 * noise;
      const val = ao * tone * (0.899 + 0.106 * axis.y);
      tint.push(val, val * 0.984, val * 0.94);
    }
    g.setAttribute('color', buff(tint, 3));
    shells.push(g);
    if (!base)
      for (let j = 0; j < fibers; j++) {
        const a = rng() * tau,
          b = 2 * rng() - 1,
          m = sqrt(1 - b * b);
        dir.set(cos(a) * m, b, sin(a) * m);
        if (dir.dot(ext) < -0.07) continue;
        p.set(x, y, z).addScaledVector(dir, r * 0.865);
        const l = (0.19 + 0.26 * rng()) * r;
        const brightness = 0.51 + 0.41 * dy + 0.26 * rng() - 0.17 * dz;
        strands.push(
          ...p.toArray(),
          p.x + dir.x * l + 0.75 * (rng() - 0.5),
          p.y + dir.y * l + 0.85 * (rng() - 0.5),
          p.z + dir.z * l + 0.85 * (rng() - 0.5)
        );
        for (let k = 0; k < 2; k++) colors.push(brightness, brightness * 0.982, brightness * 0.934);
      }
  };
  lock(0, 0, 0, 1, 0, 0, 0, true);
  for (let j = 0; j < n; j++) {
    const angle = j * 2.39996323 + 0.21 * rng();
    const b = 1 - (2 * (j + 0.45)) / n,
      ring = sqrt(1 - b * b),
      dx = cos(angle) * ring,
      dz = sin(angle) * ring;
    const r = radius * (0.745 + 0.478 * rng());
    const h = 0.94 + rng() * 0.099;
    lock(dx * rx * h, b * ry * h, dz * rz * h, r, dx, b, dz);
  }
  const hair = new T.BufferGeometry();
  hair.setAttribute('position', buff(strands, 3));
  hair.setAttribute('color', buff(colors, 3));
  return { g: mergeGeometries(shells), hair };
}

function nap() {
  const rng = seeded(9822),
    data = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.round(255 * rng());
    data.set([v, v, v, 255], i);
  }
  const map = new T.DataTexture(data, 128, 128, T.RGBAFormat);
  map.wrapT = map.wrapS = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
function shadowTexture() {
  const size = 128,
    c = document.createElement('canvas');
  c.width = c.height = size;
  const b = c.getContext('2d');
  const r = b.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [
    [0, 1],
    [0.32, 0.91],
    [0.57, 0.65],
    [0.75, 0.32],
    [0.9, 0.055],
    [1, 0],
  ])
    r.addColorStop(at, 'rgba(32,22,12,' + a + ')');
  b.fillStyle = r;
  b.fillRect(0, 0, size, size);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function buildFace() {
  // A tapered charcoal muzzle, broader at the temples, with a slight smile.
  const g = new T.SphereGeometry(1, 28, 20);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    p.setXYZ(i, x * 13.1 - 6.8, y * (7.5 + 0.76 * x) + x * 4 - 3 + 0.9 * x * x, z * (7.19 + 0.91 * x));
  }
  g.computeVertexNormals();
  return g;
}

function pieces() {
  const wool = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.99,
    bumpMap: nap(),
    bumpScale: 0.32,
  });
  // Microstructure remains local to the moving geometry, including on turns.
  wool.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vCoat;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vCoat=position;'
      );
    shader.fragmentShader =
      'varying vec3 vCoat;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec3 p = vCoat * vec3(.028,.021,.018);
      float locks=texture2D(bumpMap,p.xy+p.z).r;
      float fibers=texture2D(bumpMap,p.zy*1.7+p.x).r;
      diffuseColor.rgb *= .97+.42*(locks-.5)+.34*(fibers-.5);
    `
      );
  };
  const hair = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.565,
    depthWrite: false,
  });
  const dark = new T.MeshStandardMaterial({ color: 0x40393a, roughness: 0.9 });
  const pad = new T.MeshStandardMaterial({ color: 0x76605d, roughness: 0.94 });
  const hoof = new T.MeshStandardMaterial({ color: 0x312b2b, roughness: 0.9 });
  const face = buildFace();
  const leg = new T.CapsuleGeometry(2.04, 14.86, 4, 9);
  leg.translate(0, -8, 0);
  const ear = geometry([3.1, 1.75, 7.5], [0, 0, 5.91]);
  const inner = geometry([2.7, 1.18, 6.25], [0, 0.72, 6]);
  const body = [0, 1, 2].map((i) => fleece(32, 22.9, 23.85, 89, 7.61, 4218 + i * 39, 104));
  const top = fleece(8.7, 5.48, 8.3, 33, 3.25, 6702, 17);
  const tuft = fleece(4.4, 4, 4.3, 12, 2.36, 8, 9);
  const eye = new T.MeshStandardMaterial({ color: 0xfffcf2, roughness: 0.52 });
  const pupil = new T.MeshStandardMaterial({ color: 0x151211, roughness: 0.4 });
  const gleam = new T.MeshBasicMaterial({ color: 0xffffff });
  const eyeG = new T.SphereGeometry(3.84, 14, 9),
    dotG = new T.SphereGeometry(1.976, 10, 7),
    spotG = new T.SphereGeometry(0.68, 7, 6);
  const nostril = geometry([0.39, 0.73, 0.96], [0, 0, 0], 8, 5);
  const shadow = shadowTexture();
  const quad = new T.PlaneGeometry(1, 1);
  quad.rotateX(-PI / 2);
  function shade(scene, order) {
    const m = new T.MeshBasicMaterial({
      map: shadow,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    });
    const plane = mesh(scene, quad, m);
    plane.renderOrder = order;
    return plane;
  }
  function coat(parent, coatData, x = 0, y = 0, z = 0) {
    const ball = mesh(parent, coatData.g, wool, x, y, z);
    const threads = attach(ball, new T.LineSegments(coatData.hair, hair));
    threads.renderOrder = 5;
    return ball;
  }
  function animal(scene, id) {
    const size = [1, 0.972, 0.98, 1, 0.995, 1.006][id];
    const root = group(scene, 0, 0, 0);
    const rump = coat(root, body[id % 3]);
    coat(root, tuft, 35.8, 3.5, -0.6);
    const neck = group(root, -28, 14, 6);
    const skull = group(neck, -5, 3, 0);
    mesh(skull, face, dark);
    coat(skull, top, -2, 5, 0);
    const legs = [],
      ears = [],
      eyes = [];
    for (const side of [-1, 1]) {
      const earHinge = group(skull, 1, 1, side * 6.2);
      const flap = mesh(earHinge, ear, dark);
      flap.scale.z = side;
      mesh(flap, inner, pad);
      ears.push(earHinge);
      const socket = group(skull, -8.62, 1.05, side * 5.81);
      mesh(socket, eyeG, eye);
      const iris = mesh(socket, dotG, pupil, -2.348, 0.66, side * 1.18);
      mesh(iris, spotG, gleam, -1.13, 1.366, 0.32 * side);
      eyes.push(socket);
      mesh(skull, nostril, hoof, -18.85, -5, side * 2.18);
      for (const front of [-1, 1]) {
        const joint = group(root, front * 17, -16.76, side * 11.36);
        mesh(joint, leg, hoof);
        legs.push({ joint, side, front });
      }
    }
    const shadeFar = shade(scene, 2),
      shadeNear = shade(scene, 3);
    return (s, t) => {
      const visible = !!s && (s.size ?? 1) > 0.001 && s.x < 960;
      root.visible = shadeFar.visible = shadeNear.visible = visible;
      if (!visible) return;
      const h = Math.max(0, s.height);
      const visibleScale = s.size ?? 1;
      const sit = clamp((s.pitch - 0.36) / 0.85);
      const stretch = s.stretch,
        press = s.squeeze;
      const breath = sin(t * 2.53 + id * 1.915);
      root.scale.setScalar(size * visibleScale);
      root.position.set(s.x, size * (36.9 + 2 * sit - 9.7 * press + h) + 0.25 * breath, s.z);
      root.rotation.set(s.spin, s.yaw + 0.034 * sin(id * 13.99), -s.pitch + s.roll, 'YXZ');
      rump.scale.set(1 + 0.5 * press + 0.036 * stretch, 1 - press - 0.02 * stretch, 1 + press * 0.33);
      const gait = sin(s.walk);
      legs.forEach(({ joint, side, front }) => {
        joint.rotation.z =
          front * (0.041 + 0.75 * stretch) + 0.74 * s.run * gait * side * front + 0.23 * s.pitch;
        joint.rotation.x = -side * (0.05 + 0.072 * stretch);
      });
      neck.position.set(-28 - 0.8 * press, 14.73 + breath * 0.59 + press * 4, 6 + s.turn * 7.5);
      neck.rotation.set(
        -0.055 + 0.07 * breath,
        0.152 + s.turn * 1.234,
        s.nod - 0.065 - 0.06 * breath - 0.138 * s.pitch,
        'YXZ'
      );
      skull.position.x = -5.4 - s.turn * 1.56;
      for (let j = 0; j < 2; j++) {
        const sign = j === 0 ? -1 : 1;
        ears[j].rotation.set(
          sign *
            (0.55 -
              0.456 * s.turn -
              0.275 * stretch +
              0.099 * sin(3 * t + 4 * id) +
              s.run * 0.26 * cos(s.walk)),
          sign * (0.4 - 0.32 * s.turn),
          0.11
        );
        const blink = Math.abs(((t + 0.413 * id + 1.02 + 2.405) % 2.405) - 1.2);
        eyes[j].scale.y = 0.095 + 0.905 * clamp((blink - 0.018) / 0.067);
      }
      const onGrass = s.x > 50 && s.x < 473 && Math.abs(s.z) < 55;
      const y = onGrass ? 4.2 : -0.21;
      shadeNear.position.set(s.x + 4.3 * sit, y + 0.12, s.z + 4.2);
      shadeNear.scale.set((92 + press * 19 - 32 * sit) * size, 1, 64);
      shadeNear.material.opacity = (0.67 * visibleScale) / (1 + 0.109 * h);
      shadeFar.position.set(s.x + 17 + 0.235 * h, y, s.z + 12 + 0.173 * h);
      shadeFar.scale.set(
        (119 - 25 * sit + Math.min(13, h * 0.247)) * size,
        1,
        92 + Math.min(20, h * 0.43)
      );
      shadeFar.material.opacity = (0.49 * visibleScale) / (1 + 0.0056 * h);
    };
  }
  const fluffMaterial = new T.MeshLambertMaterial({ vertexColors: true });
  function storm(scene) {
    const flock = new T.InstancedMesh(tuft.g, fluffMaterial, 74);
    flock.frustumCulled = false;
    scene.add(flock);
    const rng = seeded(38);
    const particle = Array.from({ length: flock.count }, (_, i) => ({
      start: 8.48 + 0.36 * rng(),
      x: 75 + 355 * rng(),
      vx: (rng() - 0.5) * 191,
      vz: (rng() - 0.5) * 190,
      height: 55 + 161 * rng(),
      life: 1.21 + 1.84 * rng(),
      size: 0.26 + 0.72 * rng(),
      rate: 2.1 + rng() * 3.9,
      angle: i * 2.38,
    }));
    const m = new T.Object3D();
    return (time) => {
      flock.visible = time >= 8.47 && time < 11.95;
      if (!flock.visible) return;
      let count = 0;
      particle.forEach((p) => {
        const d = time - p.start,
          q = d / p.life;
        if (q <= 0 || q >= 1) return;
        const k = 1 - Math.exp(-2.07 * d);
        const size = p.size * clamp((1 - q) * 3.45) * clamp(q * 21);
        m.scale.set(size, size * 0.867, size);
        m.rotation.set(p.rate * d, p.angle + d * 3, p.angle + 2.73 * d);
        m.position.set(
          p.x + k * p.vx + 12 * sin(d * 4 + p.angle),
          25 * (1 - q) + p.height * 4 * q * (1 - q),
          p.vz * k + 6 * cos(p.angle * 2 + d * 3)
        );
        m.updateMatrix();
        flock.setMatrixAt(count++, m.matrix);
      });
      flock.count = count;
      flock.instanceMatrix.needsUpdate = true;
    };
  }
  return { animal, storm };
}
export function createFlock(scene) {
  const parts = pieces();
  return {
    sheep: Array.from({ length: 6 }, (_, id) => parts.animal(scene, id)),
    wool: parts.storm(scene),
  };
}

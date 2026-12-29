import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mount, solid, group, oval, matte } from './dog-yard.js';
import { clamp, mix } from './flock.js';
import { grain } from './pasture.js';
import { kennel } from './dog-motion.js';

const { sin, cos, PI } = Math;

// Lay short guard hairs over a plush undercoat, combed back from the muzzle.
// All fibers in a patch share a buffer and travel with their joint.
function groom() {
  let seed = 799;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const threads = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const undercoat = new T.MeshLambertMaterial({ vertexColors: true });
  return (p, color, x, y, z, rx, ry, rz, length = 1.8, flow = [-0.5, -0.4, 0]) => {
    const parent = group(p, x, y, z);
    const base = new T.SphereGeometry(1, 30, 21);
    const v = base.attributes.position;
    const tint = new T.Color(color);
    const colors = [];
    for (let i = 0; i < v.count; i++) {
      const light = (0.835 + 0.18 * v.getY(i)) * (0.96 + random() * 0.09);
      colors.push(tint.r * light, tint.g * light, tint.b * light);
    }
    base.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    solid(parent, base.scale(rx, ry, rz), undercoat);
    const strands = [],
      tones = [];
    const count = Math.ceil(3.2 * (rx * ry + ry * rz + rz * rx));
    for (let j = 0; j < count; j++) {
      const a = 2.399963 * j + random() * 0.2;
      const ny = (2 * (j + 0.5)) / count - 1;
      const ring = Math.sqrt(1 - ny * ny);
      const nx = cos(a) * ring,
        nz = sin(a) * ring;
      const ox = nx * rx,
        oy = ny * ry,
        oz = nz * rz;
      const l = length * (0.44 + 0.85 * random());
      const w = 0.32 * sin(ox * 0.82 + oy * 0.55 - oz * 0.26);
      const dx = l * (0.76 * nx + flow[0] + 0.58 * (random() - 0.5)),
        dy = l * (0.76 * ny + flow[1] + w + 0.48 * (random() - 0.5)),
        dz = l * (0.76 * nz + flow[2] + 0.61 * (random() - 0.5));
      strands.push(ox * 0.97, oy * 0.97, oz * 0.97, ox + dx, oy + dy, oz + dz);
      const c = 0.65 + 0.39 * ny - 0.065 * nz + 0.17 * sin(oy * 0.53 + ox * 0.29) + 0.32 * random();
      tones.push(
        c * tint.r * 0.6,
        c * tint.g * 0.6,
        c * tint.b * 0.6,
        c * tint.r * 1.25,
        c * tint.g * 1.3,
        c * tint.b * 1.46
      );
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(strands, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
    const hair = mount(parent, new T.LineSegments(g, threads));
    hair.renderOrder = 3;
    return parent;
  };
}

function stick(root) {
  const branch = group(root);
  const bark = new T.MeshStandardMaterial({ color: 0x99502a, map: grain() });
  const knot = matte(0x743419),
    cut = matte(0xf5c277),
    green = matte(0x708b19);
  function twig(parent, p, q, r, s) {
    const a = new T.Vector3(...p),
      b = new T.Vector3(...q);
    const stem = solid(parent, new T.CylinderGeometry(s, r, a.distanceTo(b) + 0.35, 12), bark);
    stem.position.lerpVectors(a, b, 0.5);
    stem.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  }
  const outer = group(branch);
  twig(branch, [0, -1.3, -90], [0.35, 0.05, -49], 4.1, 4.6);
  twig(branch, [0.35, 0.05, -49], [0, 0, 31], 4.6, 4.92);
  twig(branch, [0, 0, 31], [-0.93, 3, 67], 5.04, 5.21);
  twig(branch, [-0.93, 3, 67], [0, 2.74, 92], 5.2, 5.37);
  for (const [w, z, m] of [
    [4.6, 92.23, cut],
    [3.35, 92.47, knot],
    [2.98, 92.67, cut],
    [1.14, 92.86, knot],
  ]) {
    oval(branch, m, 0, 2.74, z, w, w, 0.24);
  }
  twig(branch, [0, 2.74, 58], [-2.1, 14, 68], 3.16, 1.96);
  twig(branch, [-2.1, 14, 68], [-2.4, 19, 78], 2.2, 1.36);
  twig(branch, [0, -1, -64], [1, 12, -74], 3.14, 1.77);
  oval(branch, green, -2, 21.6, 83, 4.55, 2.23, 8.3).rotation.x = -0.43;
  oval(branch, matte(0x99b828), -1.4, 23.2, 73, 2.56, 6.6, 3.83).rotation.z = 0.26;
  twig(outer, [0, -1, -89], [1, 5, -120], 3.87, 3);
  twig(outer, [0, 1, -92], [2, 20, -107], 2.7, 1.62);
  for (const [i, y, z] of [
    [0, 23, -112],
    [1, 25, -103],
    [2, 7, -121],
  ]) {
    oval(outer, matte([0x9fa626, 0x71a429, 0x7d9614][i]), 1, y, z, 2.8, 4.75, 10.1).rotation.x =
      i === 1 ? -1.04 : 0.42;
  }
  return { branch, outer };
}

function biscuit(root) {
  const b = group(root);
  const dough = matte(0xd88c45);
  solid(b, new RoundedBoxGeometry(23, 7, 4, 2, 1.8), dough);
  for (const s of [-1, 1]) for (const k of [-1, 1]) oval(b, dough, s * 10, k * 2.7, 0, 4, 4, 2);
  for (let i = -1; i <= 1; i++) oval(b, matte(0x734224), i * 4, 0, 2, 0.66, 0.66, 0.24);
  return b;
}

export function puppy(scene, shadow) {
  const root = group(scene),
    body = group(root),
    neck = group(body, 23, 12, 0);
  const head = group(neck, 5, 14, 0);
  const fur = groom(),
    gold = 0xffbb54,
    toast = 0xe28626,
    cream = 0xffe1a0;
  const brown = matte(0x3a1b17),
    nose = matte(0x322222),
    iris = matte(0x512719);
  const pupil = new T.MeshStandardMaterial({ color: 0x191315, roughness: 0.23 });
  const shine = new T.MeshBasicMaterial({ color: 0xfffcf4 });
  const torso = fur(body, gold, -2, 0, 0, 37, 20, 19, 3);
  fur(body, cream, 15, -1, 0, 19, 21, 18, 2.74);
  fur(neck, gold, 0, -4, 0, 16, 17, 17, 2.91);
  const collar = solid(
    neck,
    new T.CylinderGeometry(18.6, 19.3, 7.5, 36),
    matte(0x168b8b),
    -1,
    -1,
    0
  );
  collar.rotation.z = -0.39;
  const tag = group(neck, 11, -9, 13.2);
  oval(tag, matte(0xb86b1b), 0, 0, 0, 5.69, 5.69, 1.4);
  oval(tag, matte(0xffcd43), 0, 0, 0.51, 5.1, 5.1, 1.36);
  oval(tag, matte(0xffeb83), 0, 4, 0.95, 1.45, 1.47, 1.08);
  fur(head, gold, 0, 0, 0, 23.7, 23.9, 24.9, 2.23, [-0.42, -0.15, 0]);
  fur(head, 0xffcf79, 0, 20, -2, 9.6, 4.53, 9.9, 3.37, [-1, 0.52, 0.12]);
  const ears = [],
    eyes = [],
    legs = [];
  for (const k of [-1, 1]) {
    const ear = group(head, -6, 12, k * 20);
    fur(ear, toast, -1.8, -14, k * 3.8, 11.95, 18, 5.72, 3.12, [-0.47, -0.85, 0.12 * k]);
    fur(ear, 0xd8781b, -2, -24, k * 4.8, 11.3, 10.29, 5.91, 3.97, [-0.24, -0.95, 0]);
    ears.push({ ear, k });
    const eye = group(head, 19.72, 4.1, k * 12.65);
    eye.rotation.y = -k * 0.46;
    oval(eye, brown, -0.1, 0, 0, 3.04, 5.59, 5.29);
    oval(eye, iris, 0.58, 0, 0, 2.95, 5.12, 4.95);
    oval(eye, pupil, 1.87, 0.49, -k * 0.05, 2.45, 4.5, 4.28);
    oval(eye, shine, 3.77, 2.49, 1, 1.29, 1.29, 1.29);
    oval(eye, shine, 3.98, -1.14, -1.16, 0.53, 0.53, 0.53);
    eyes.push(eye);
    const brow = oval(head, matte(0xffda88), 16.16, 12, k * 11.84, 3.54, 2.04, 5.21);
    brow.rotation.y = -k * 0.48;
    fur(head, cream, 23.4, -5.84, k * 5.38, 9.47, 7.46, 8.19, 1.24, [0, -0.19, 0]);
    for (const [a, b] of [
      [26, -8],
      [24, -5.7],
      [27.3, -4.4],
    ]) {
      oval(head, matte(0xa45b2a), a, b, k * 12.82, 0.62, 0.56, 0.53);
    }
    for (const front of [-1, 1]) {
      const joint = group(body, front * 21, -5, k * 11.5);
      fur(
        joint,
        front > 0 ? gold : 0xf4a537,
        0,
        -6,
        0,
        front > 0 ? 7.66 : 10.68,
        front > 0 ? 11.9 : 14,
        8.5,
        1.82
      );
      fur(joint, 0xffc366, 0.6, -16, 0, 6.14, 10.28, 6.1, 1.23);
      const paw = group(joint, 3, -24, 0);
      fur(paw, cream, 0, 0, 0, 9, 5.44, 7, 1.02);
      for (let i = -1; i <= 1; i++)
        oval(paw, matte(0xffdc9a), 5, -0.72, i * 3.85, 4.68, 3.67, 3.19);
      const shade = shadow(0, 0, 36, 26, 0.66);
      legs.push({ joint, paw, front, k, shade });
    }
  }
  oval(head, nose, 31.1, -1.39, 0, 5.4, 4.47, 7.08);
  for (const k of [-1, 1]) oval(head, pupil, 35.54, -1.75, k * 2.98, 1.09, 1.05, 1.32);
  oval(head, matte(0xa38a7b), 34.54, 1.62, 1.67, 1, 0.61, 2.48);
  const jaw = group(head, 20, -12.25, 0);
  oval(jaw, brown, 2, -1.25, 0, 8.51, 3.86, 9.2);
  fur(jaw, 0xffcf80, 1.62, -4.62, 0, 8.63, 3.83, 9.55, 1);
  const tongue = oval(jaw, matte(0xf27481), 8.6, -1.2, 0, 8.08, 2.05, 5.27);
  const tail = group(body, -32, 4, 0);
  fur(tail, gold, -10, 4, 0, 15.57, 7.67, 7.38, 3.84, [-1, -0.6, 0]).rotation.z = -0.39;
  fur(tail, 0xffc056, -23, 10, 0, 15.41, 8.2, 7.54, 4.14, [-1, -0.7, 0]).rotation.z = -0.58;
  fur(tail, 0xffce77, -33, 19, 0, 11.56, 7, 6.3, 4.5, [-0.69, -0.19, 0]).rotation.z = -0.99;

  const { branch, outer } = stick(root);
  const snack = biscuit(root);
  const mouth = new T.Vector3(),
    foot = new T.Vector3();
  const dark = shadow(0, 3, 106, 67, 0.69),
    broad = shadow(0, 12, 144, 97, 0.33);
  const stickShade = shadow(0, 4, 18, 176, 0.16);
  // The walls hide the leading end of the branch as it slides indoors.
  const plane = new T.Plane(
    new T.Vector3(-cos(kennel.angle), 0, sin(kennel.angle)),
    kennel.x * cos(kennel.angle) + 8
  );
  root.traverse((obj) => {
    if (obj.material) obj.material.clippingPlanes = [plane];
  });

  return (s) => {
    const { t, run, phase, bump, sit, turn, angle, alive } = s;
    const stride = sin(phase),
      spring = run * (0.5 + 0.5 * cos(2 * phase));
    const breathe = sin(3.9 * t),
      wag = sin((s.leave > 0 ? 16 : 11) * t);
    root.position.set(s.x, 1.95, -s.solve * 11);
    root.scale.setScalar(Math.max(0.001, alive));
    root.visible = alive > 0.01;
    body.position.set(0, 34 + spring * 3.4 - 9.5 * sit + 7 * bump + 5 * s.delight, 0);
    body.rotation.set(
      0.031 * stride * run,
      0.05 * run * stride - 0.22 * sit,
      0.049 * run * stride - 0.36 * bump + 0.36 * sit,
      'YXZ'
    );
    torso.scale.set(1 - 0.086 * bump, 1 + 0.017 * breathe + 0.045 * bump, 1 + 0.012 * breathe);
    tail.rotation.set(
      0,
      (0.52 - 0.19 * turn + 0.17 * s.sit) * wag,
      0.18 * sin(9 * t) + 0.34 * sit - 0.46 * bump
    );
    tag.rotation.x = 0.27 + 0.22 * stride;
    neck.position.x = 23 - 2 * sit;
    head.position.set(
      4.71 + 2.2 * cos(angle),
      14 + 0.62 * breathe + 1.35 * run * stride,
      4.86 * turn
    );
    head.rotation.set(
      s.tilt,
      -angle - body.rotation.y,
      0.17 + 0.26 * turn + 0.085 * run * stride + 0.14 * bump - 0.23 * sit - 0.227 * s.solve,
      'YZX'
    );
    const blink = clamp((Math.abs(((t + 12.7) % 2.3) - 1.15) - 0.026) / 0.073);
    eyes.forEach(
      (eye) => (eye.scale.y = 0.06 + 0.94 * blink * (1 - bump) * (1 - 0.88 * s.delight))
    );
    ears.forEach(({ ear, k }) => {
      ear.rotation.set(
        -k * (0.06 + 0.34 * spring + 0.74 * bump + 0.11 * turn * sin(t * 7)),
        k * 0.12,
        -0.16 - 0.49 * run * (0.55 + 0.45 * sin(phase - 0.67)) - 0.44 * bump
      );
    });
    jaw.rotation.z = -0.21 - 0.13 * sit + 0.28 * s.delight;
    tongue.visible = s.drop > 0.55;
    tongue.rotation.z = -0.14 - 0.17 * breathe;
    legs.forEach(({ joint, paw, front, k, shade }) => {
      const cycle = phase + (k * front > 0 ? 0 : PI);
      const lift = run * Math.max(0, cos(cycle));
      const rear = front < 0;
      joint.position.y = -5 + 6.2 * lift - 1.29 * spring;
      joint.rotation.z =
        0.56 * run * sin(cycle) + (rear ? 1.36 : 0.18) * sit + (rear ? -0.68 : 0.16) * bump + 0.024;
      joint.rotation.x = -k * (0.055 + 0.29 * bump);
      paw.rotation.z = -joint.rotation.z - body.rotation.z + 0.24 * lift;
      paw.getWorldPosition(foot);
      shade.position.set(foot.x, 4.23, foot.z);
      shade.material.opacity =
        0.66 * alive * clamp((20 - foot.y) / 13) * clamp((464 - foot.x) / 40);
    });
    head.localToWorld(mouth.set(26, -13.76, 0));
    root.worldToLocal(mouth);
    const drop = s.drop * s.drop;
    branch.position.set(mix(mouth.x, 32, drop), mix(mouth.y, 7, drop), mix(mouth.z, 46, drop));
    branch.rotation.set(
      (1 - drop) * (0.04 * run * stride - 0.223 * s.tilt - 0.1 * bump),
      -mix(angle, 1.55, drop),
      0,
      'YXZ'
    );
    outer.scale.setScalar(Math.max(0.0001, s.big));
    outer.position.z = -89 * (1 - s.big);
    outer.visible = s.big > 0.01;
    snack.visible = s.snack > 0 && s.snack < 1;
    snack.position.set(mouth.x + 19 * (1 - s.snack), mouth.y + 86 * (1 - s.snack), mouth.z);
    snack.rotation.set(-0.37, 0.22, s.snack * PI * 1.22);
    snack.scale.setScalar(1 - 0.8 * s.snack);
    const fade = alive * clamp((484 - s.x) / 63);
    dark.position.set(s.x, 4.23, root.position.z);
    broad.position.set(s.x + 18, 4.11, root.position.z + 14);
    dark.material.opacity = fade * (0.63 - 0.19 * bump);
    broad.material.opacity = fade * 0.35;
    stickShade.rotation.y = branch.rotation.y;
    stickShade.position.set(
      s.x + branch.position.x + 6,
      4.15,
      branch.position.z + root.position.z + 6
    );
    stickShade.material.opacity = (0.15 + 0.28 * drop) * fade;
  };
}

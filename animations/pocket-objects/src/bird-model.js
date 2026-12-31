import * as T from 'three';
import { randomSequence } from './surface.js';
import down from './down.glsl';

const { PI, sin, cos, sqrt } = Math;
const tau = PI * 2;

function coatGeometry() {
  const fluff = new T.InstancedBufferGeometry();
  fluff.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  const random = randomSequence(721);
  const count = 19500;
  const roots = new Float32Array(3 * count),
    randoms = new Float32Array(4 * count);
  for (let i = 0; i < count; i++) {
    const y = ((i + 0.5) * 2) / count - 1,
      r = sqrt(1 - y * y);
    const a = i * 2.399963229728653 + random() * 0.021;
    roots.set([r * cos(a), y, r * sin(a)], i * 3);
    for (let j = 0; j < 4; j++) randoms[i * 4 + j] = random();
  }
  fluff.setAttribute('root', new T.InstancedBufferAttribute(roots, 3));
  fluff.setAttribute('randoms', new T.InstancedBufferAttribute(randoms, 4));
  fluff.instanceCount = count;
  return fluff;
}

function coatMaterial(orange, strands) {
  return new T.ShaderMaterial({
    vertexShader: down,
    fragmentShader: 'varying vec3 tint; void main(){ gl_FragColor=vec4(tint,1.); }',
    uniforms: { apricot: { value: Number(orange) } },
    defines: strands ? { FILAMENT: 1 } : {},
    side: strands ? T.DoubleSide : T.FrontSide,
  });
}

// Layer primary feathers, secondaries and coverts on the same curved fan.
// A second set of positions folds the individual feathers against the flank.
function wingGeometry() {
  const vertices = [],
    folded = [],
    colors = [],
    vanes = [],
    triangles = [];
  const random = randomSequence(42);
  for (let layer = 0; layer < 3; layer++) {
    const count = [11, 10, 8][layer];
    for (let f = 0; f < count; f++) {
      const k = f / (count - 1),
        base = vertices.length / 3;
      const theta = 0.21 - 1.2 * k,
        length = (102 - 26 * layer) * (1 - 0.21 * k);
      const tone = 0.81 + 0.26 * random();
      for (let j = 0; j <= 9; j++) {
        const u = 0.5 - 0.5 * cos((PI * j) / 9);
        const radius = length * u;
        const vane = (8.2 + 3 * k - layer) * Math.pow(sin(PI * u), 0.36);
        for (let l = -1; l <= 1; l++) {
          const x = radius * cos(theta) - l * vane * sin(theta);
          const y = radius * sin(theta) + l * vane * cos(theta) + 14 * sin(PI * u);
          vanes.push(u, l);
          vertices.push(x, y, layer * 4 + k * 2 + sin(PI * u) * 7 - Math.abs(l) * 2.8);
          folded.push(
            4 + 20 * sin(PI * u) + l * vane * 0.66 - 6 * k - layer,
            7 - (58 - 13 * layer) * u - 11 * k,
            -26 + 58 * k + vane * l * 0.83,
          );
          const lift = (0.54 + 0.43 * u + 0.36 * Math.abs(l) + 0.52 * Math.pow(u, 5)) * tone;
          colors.push(0.34 * lift, 0.266 * lift, 0.232 * lift);
          if (j > 0 && l < 1) {
            const a = base + (j - 1) * 3 + l + 1;
            triangles.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
          }
        }
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('folded', new T.Float32BufferAttribute(folded, 3));
  geometry.setAttribute('tone', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('vane', new T.Float32BufferAttribute(vanes, 2));
  geometry.setIndex(triangles);
  return geometry;
}

function wingMaterial(side) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { open: { value: 0 }, beat: { value: 0 }, side: { value: side } },
    vertexShader: `
      attribute vec3 folded, tone;
      attribute vec2 vane;
      varying vec2 feather;
      uniform float open,beat,side;
      varying vec3 tint;
      void main(){
        feather=vane;
        float tip=position.x/100.;
        float angle=.18*open+beat*(.68+.42*tip);
        float co=cos(angle),si=sin(angle);
        vec3 outstretched=vec3(mat2(co,si,-si,co)*position.xy,position.z-18.+beat*tip*12.);
        vec3 p=mix(folded,outstretched,open);
        float sun=smoothstep(.60,1.,tip)*open;
        tint=tone*vec3(1.,1.035,1.075)+vec3(.47,.355,.19)*sun;
        tint+=vec3(.22,.15,.092)*max(0.,-side)*(.26+.74*open);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying vec2 feather;
      void main(){
        float shaft=1.-smoothstep(.0,.09,abs(feather.y));
        float edge=smoothstep(.73,1.,abs(feather.y));
        float barbs=sin(250.*feather.x-14.*abs(feather.y));
        float rim=smoothstep(.68,.96,feather.x);
        gl_FragColor=vec4(tint*(.83+.19*rim)+.13*edge+.076*shaft+.016*barbs,1.);
      }`,
  });
}

function place(parent, object, x, y, z) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
const copper = new T.MeshStandardMaterial({ color: 0x563321, roughness: 0.58 });
const dark = new T.MeshStandardMaterial({ color: 0x201715, roughness: 0.34 });
const eyeMat = new T.MeshStandardMaterial({ color: 0x130d10, roughness: 0.21 });
const glint = new T.MeshBasicMaterial({ color: 0xfffefc });
const sphere = new T.SphereGeometry(1, 16, 12);

function oval(parent, mat, x, y, z, w, h, d) {
  const mesh = place(parent, new T.Mesh(sphere, mat), x, y, z);
  mesh.scale.set(w, h, d);
  return mesh;
}

function claw(parent) {
  const foot = place(parent, new T.Group(), 0, 0, 0);
  const leg = oval(foot, copper, 0, 14, -3, 2.1, 18, 2.2);
  const toes = place(foot, new T.Group(), 0, 0, 0);
  const curled = place(foot, new T.Group(), 0, 0, 0);
  const nail = new T.TorusGeometry(4.7, 1.8, 7, 14, Math.PI * 1.45);
  for (let i = -1; i <= 1; i++) {
    const toe = place(toes, new T.Mesh(nail, copper), i * 4, 0, 0);
    toe.rotation.set(0.75, Math.PI / 2, i * 0.09);
    const tip = oval(curled, dark, i * 3.4, 0, 0, 2.1, 5, 2.1);
    tip.rotation.z = -i * 0.85;
  }
  return (y, extension, air) => {
    leg.scale.y = 18 + extension * 0.5;
    leg.position.y = 14 + extension * 0.5;
    foot.position.y = y - extension;
    toes.visible = air < 0.5;
    curled.visible = !toes.visible;
  };
}

function face(body) {
  const eyes = [-1, 1].map((side) => {
    const group = place(body, new T.Group(), side * 17.6, 22, 52.7);
    oval(group, eyeMat, 0, 0, 0, 5.9, 6, 5.8);
    oval(group, glint, -1.6, 2.3, 5.1, 1.16, 1.16, 1.16);
    oval(group, glint, 1.48, 1.34, 5.6, 0.49, 0.49, 0.49);
    return group;
  });
  const bill = new T.Shape();
  bill.moveTo(-7, 2);
  bill.quadraticCurveTo(0, 5, 7, 2);
  bill.quadraticCurveTo(8, 0, 0, -6);
  bill.quadraticCurveTo(-8, 0, -7, 2);
  const beak = place(
    body,
    new T.Mesh(
      new T.ExtrudeGeometry(bill, {
        depth: 5,
        bevelThickness: 2,
        bevelSize: 1,
        bevelSegments: 3,
        curveSegments: 5,
      }),
      new T.MeshStandardMaterial({ color: 0x38221b, roughness: 0.78 }),
    ),
    0,
    12,
    54,
  );
  beak.rotation.x = -0.13;
  return (blink) =>
    eyes.forEach((eye, i) => {
      eye.scale.set(1 + 0.17 * blink, 1 - 0.88 * blink, 1);
      eye.children[1].visible = eye.children[2].visible = blink < 0.65;
      eye.rotation.z = (i ? 1 : -1) * 0.14 * blink;
    });
}

export function createBirds(scene) {
  const fluff = coatGeometry();
  const core = new T.SphereGeometry(1, 48, 32);
  const plumage = [false, true].map((orange) => [
    coatMaterial(orange, false),
    coatMaterial(orange, true),
  ]);
  const fan = wingGeometry();
  const tailMaterials = [0x5a4537, 0x735946, 0x634933].map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.9 }),
  );
  return Array.from({ length: 7 }, (_, i) => {
    const root = place(scene, new T.Group(), 0, 0, 0);
    const bird = place(root, new T.Group(), 0, 76, 0);
    const body = place(bird, new T.Group(), 0, 0, 0);
    const [skin, hair] = plumage[Number(i === 6)];
    for (const [geo, material] of [
      [core, skin],
      [fluff, hair],
    ]) {
      const mesh = place(body, new T.Mesh(geo, material), 0, 0, 0);
      mesh.frustumCulled = false;
    }
    const blink = face(body);
    const tail = place(bird, new T.Group(), 0, -42, -33);
    for (let n = -3; n <= 3; n++) {
      const feather = oval(
        tail,
        tailMaterials[Math.abs(n) % 3],
        n * 2.7,
        -31,
        -Math.abs(n),
        5,
        42 - Math.abs(n) * 3.7,
        3,
      );
      feather.rotation.z = n * 0.033;
    }
    const wings = [-1, 1].map((side) => {
      const material = wingMaterial(side);
      const wing = place(bird, new T.Mesh(fan, material), side * 49, 6, -5);
      wing.scale.x = side;
      wing.frustumCulled = false;
      return (open, beat) => {
        material.uniforms.open.value = open;
        material.uniforms.beat.value = beat;
      };
    });
    const feet = [-1, 1].map((side) => {
      const ankle = place(root, new T.Group(), side * 19, 0, 10);
      return claw(ankle);
    });
    return (s, sky) => {
      root.visible = !!s;
      if (!s) return;
      root.position.set(s.x, s.y + sky * s.flight, s.spread * 115);
      root.scale.setScalar(s.size);
      bird.position.y = 77 * s.height + 8 * s.spread;
      bird.scale.set(s.width, s.height, 1);
      bird.rotation.z = s.tilt * 0.43;
      body.rotation.set(s.pitch, s.yaw, s.tilt * 0.57, 'ZXY');
      tail.rotation.z = s.tail + 0.23 * s.yaw;
      tail.scale.x = 0.88 + 0.66 * s.spread;
      tail.scale.y = 1 - 0.17 * s.spread;
      wings[0](s.spread, s.flap);
      wings[1](s.right, s.flap);
      feet[0](-19 * s.slope, 19 * s.feet, s.spread);
      feet[1](19 * s.slope, 0, s.spread);
      blink(s.blink);
    };
  });
}

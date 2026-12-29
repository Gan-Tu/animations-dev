import * as T from 'three';
import { clamp, mix, ramp } from './timeline.js';
import { randomSequence } from './surface.js';
import { tasks, paperDemo, flight, hold, next, finish, spots } from './paper-motion.js';

function ruledPaper() {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1760;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  let label;
  function write(task) {
    if (label === task) return;
    label = task;
    ctx.fillStyle = '#fafafb';
    ctx.fillRect(0, 0, 400, 880);
    ctx.fillStyle = '#bddaf4';
    for (let y = 78; y < 880; y += 32) ctx.fillRect(0, y, 400, 1);
    ctx.fillStyle = '#ec8d91';
    ctx.fillRect(45, 0, 1.2, 880);
    for (const y of [129, 437, 745]) {
      const hole = ctx.createLinearGradient(14, y - 10, 25, y + 9);
      hole.addColorStop(0, '#87888b');
      hole.addColorStop(1, '#dbdcdd');
      ctx.fillStyle = hole;
      ctx.beginPath();
      ctx.arc(21, y, 10, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = '#101013';
    ctx.font = '860 96px Inter, sans-serif';
    ctx.letterSpacing = '-3.5px';
    task.split(' ').forEach((word, i) => ctx.fillText(word, 51, 301 + i * 96, 323));
    map.needsUpdate = true;
  }
  return { map, write };
}

// Give each triangle its own normal. Folds propagate away from the contact
// point and wrap the irregular sheet around a rough, creased spherical shell.
function sheet(material) {
  const geometry = new T.PlaneGeometry(404, 884, 17, 34);
  const { position, uv } = geometry.attributes;
  const random = randomSequence(311);
  const vertices = [];
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i),
      y = position.getY(i);
    if (Math.abs(x) < 202) x += 14 * (random() - 0.5);
    if (Math.abs(y) < 442) y += 16 * (random() - 0.5);
    uv.setXY(i, x / 404 + 0.5, y / 884 + 0.5);
    const a = (x / 404) * 6.29,
      b = (y / 884) * 3.14;
    const radius = 27 + random() * 17;
    vertices.push({
      x,
      y,
      tx: radius * Math.sin(a) * Math.cos(b),
      ty: radius * Math.sin(b),
      tz: radius * Math.cos(a) * Math.cos(b),
      crease: random() - 0.5,
    });
  }
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  function crumple(fold, cx, cy) {
    const grabX = cx - 200,
      grabY = 440 - cy;
    for (let i = 0; i < vertices.length; i++) {
      const { x, y, tx, ty, tz, crease } = vertices[i];
      const distance = Math.hypot(x - grabX, y - grabY);
      const front = ramp(
        fold,
        Math.min(0.64, distance * 0.0011),
        Math.min(0.99, 0.3 + distance * 0.00112),
      );
      const u = mix(fold * fold, front, 0.81);
      const stress = 4 * u * (1 - u);
      const twist = 0.14 * stress + crease * stress * 0.12;
      const dx = x - grabX,
        dy = y - grabY;
      const px = grabX * (1 - fold) + (dx * Math.cos(twist) - dy * Math.sin(twist)) * (1 - u);
      const py = grabY * (1 - fold) + (dy * Math.cos(twist) + dx * Math.sin(twist)) * (1 - u);
      position.setXYZ(
        i,
        px + tx * u,
        py + ty * u,
        tz * u + stress * (38 * crease + 28 * Math.sin(distance * 0.03)),
      );
    }
    position.needsUpdate = true;
  }
  return { mesh, crumple };
}

function basket() {
  const group = new T.Group();
  const metal = new T.MeshStandardMaterial({ color: 0x353439, roughness: 0.57, metalness: 0.22 });
  const rim = new T.Mesh(new T.TorusGeometry(137, 5.7, 12, 120), metal);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 278;
  const foot = new T.Mesh(new T.CylinderGeometry(108, 107, 13, 96), metal);
  // Two families of slanted wires wrap around the tapered basket. Discard
  // the air gaps so paper passing behind either wall remains visible.
  const weave = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 v;
      void main(){
        vec2 phase=vec2(87.*v.x)+vec2(19.,-19.)*v.y;
        vec2 dist=abs(fract(phase)-.5);
        vec2 width=fwidth(phase)*.48;
        vec2 coverage=1.-smoothstep(.072-width,.072+width,dist);
        float alpha=max(coverage.x,coverage.y);
        if(alpha<.01) discard;
        float shade=.135+.058*sin(v.x*12.56)+.04*v.y;
        gl_FragColor=vec4(vec3(shade,shade,shade+.018),alpha*.92);
      }`,
  });
  const wire = new T.Mesh(new T.CylinderGeometry(135, 107, 278, 112, 1, true), weave);
  wire.position.y = 139;
  group.add(rim, foot, wire);
  return group;
}

function shadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#11111adb');
  g.addColorStop(0.49, '#12121c74');
  g.addColorStop(1, '#19192400');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(403, 152),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.position.set(200, -681, -340);
  mesh.renderOrder = -1;
  return mesh;
}

function wads(scene) {
  const random = randomSequence(31);
  return spots.map(([x, y, z], i) => {
    const geo = new T.IcosahedronGeometry(39, 3);
    const pos = geo.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const v = new T.Vector3().fromBufferAttribute(pos, j);
      const noise = Math.sin(v.x * 1.15 + v.y * 4.06 + v.z * 2.351 + i * 23);
      v.multiplyScalar(0.94 + 0.18 * noise);
      pos.setXYZ(j, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const ball = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color: 0xf5f5f7, flatShading: true }),
    );
    const spin = random() * 7;
    scene.add(ball);
    return (bin, done, age, landed) => {
      ball.visible = done < tasks.length && i < done + Number(landed);
      if (!ball.visible) return;
      const spill = done === 4 ? ramp(age, 2.84 + 0.084 * i, 3.61 + 0.084 * i) : 0;
      ball.position.set(x, y, z).applyMatrix4(bin.matrixWorld);
      ball.position.z += 300 * ramp(spill, 0, 0.53);
      ball.position.lerp(new T.Vector3(86 + 87 * i, -943, 410), spill * spill);
      ball.rotation.set(spin + spill * 10, i * 1.3 + spill * 3, bin.rotation.z);
    };
  });
}

function paperWorld(host) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(800, 1760, false);
  host.append(renderer.domElement);
  const camera = new T.OrthographicCamera(0, 400, 0, -880, 1, 2500);
  camera.position.z = 1300;
  const scene = new T.Scene();
  const light = new T.DirectionalLight(0xffffff, 2.05);
  light.position.set(-0.3, 0.62, 1);
  const bin = basket(),
    ground = shadow();
  const texture = ruledPaper();
  const { mesh, crumple } = sheet(
    new T.MeshStandardMaterial({
      map: texture.map,
      side: T.DoubleSide,
      flatShading: true,
      roughness: 1,
    }),
  );
  scene.add(light, new T.HemisphereLight(0xffffff, 0xceccd5, 1.52), bin, ground, mesh);
  const balls = wads(scene);
  return (state) => {
    const { age, done, x, y, enter } = state;
    const pose = flight(state);
    const { fold, thrown, landed, tilt } = pose;
    bin.rotation.set(0.311 + tilt * 1.08, tilt * 0.41, 0, 'YXZ');
    bin.position.set(200 - 63 * tilt, -676 + 88 * tilt, 0);
    bin.updateMatrixWorld();
    ground.position.x = 200 + 27 * tilt;
    for (const ball of balls) ball(bin, done, age, landed);
    mesh.visible = done < tasks.length && !landed && enter < 1;
    if (mesh.visible) {
      texture.write(tasks[state.index]);
      crumple(fold, x, y);
      mesh.position.set(pose.x, -pose.y, pose.z);
      mesh.rotation.set(
        5.1 * thrown,
        0.98 * fold * fold + 4 * thrown,
        0.09 * enter - 0.14 * Math.sin(fold * Math.PI) + 2 * thrown,
      );
      mesh.scale.setScalar(pose.scale);
    }
    renderer.render(scene, camera);
    return pose.count;
  };
}

export async function createPaper(host, options) {
  const count = document.createElement('p');
  count.setAttribute('aria-live', 'polite');
  const button = document.createElement('button');
  host.append(count, button);
  await document.fonts.load('900 96px Inter');
  const draw = paperWorld(button);
  let manual = false,
    reduced = options.reduced,
    pointer = null;
  let state = paperDemo(0);
  function paint() {
    const done = draw(state);
    const label =
      done === tasks.length ? 'All done' : done + ' down\n' + (tasks.length - done) + ' to go';
    if (count.textContent !== label) count.textContent = label;
    const again = state.done === tasks.length;
    button.setAttribute(
      'aria-label',
      again ? 'Start a new list' : 'Crumple and toss: ' + tasks[state.index],
    );
    if (manual) options.hint(again ? 'Tap to start again' : 'Hold to crumple, release to toss');
  }
  function reset() {
    manual = true;
    pointer = null;
    state = { done: 0, index: 0, age: -1, x: 283, y: 621, enter: 0 };
    paint();
  }
  function begin(e) {
    if (!manual) {
      const current = state;
      options.requestManual();
      state.index = current.index;
      state.done = current.done;
    }
    if (state.done === tasks.length) {
      reset();
      return;
    }
    if (state.age >= 0 || state.enter > 0) return;
    if (e) {
      pointer = e.pointerId;
      button.setPointerCapture(pointer);
      move(e);
    }
    state.age = 0;
  }
  function move(e) {
    if (pointer !== e.pointerId) return;
    const box = button.getBoundingClientRect();
    state.x = clamp((400 * (e.clientX - box.left)) / box.width, 57, 343);
    state.y = clamp((880 * (e.clientY - box.top)) / box.height, 145, 759);
  }
  button.onpointerdown = (e) => {
    if (e.isPrimary && e.button === 0) begin(e);
  };
  button.onpointermove = move;
  button.onlostpointercapture = () => {
    pointer = null;
  };
  button.onclick = (e) => {
    if (!e.detail) begin();
  };
  return {
    render(t) {
      state = paperDemo(t);
      paint();
    },
    startManual: reset,
    update(dt) {
      if (state.age < 0 && dt > 0 && !state.enter) return;
      if (state.enter > 0) {
        state.age += dt;
        state.enter = reduced ? 0 : 1 - ramp(state.age, -0.48, -0.04);
        if (!state.enter) state.age = -1;
      }
      if (state.age >= 0) {
        state.age += dt;
        if (pointer !== null) state.age = Math.min(state.age, hold);
        const end = state.done === 4 ? finish : next;
        if (reduced || state.age >= end) {
          state.done++;
          state.index = (state.index + 1) % tasks.length;
          state.enter = Number(!reduced && state.done < tasks.length);
          state.age = state.enter ? -0.48 : -1;
        }
      }
      paint();
    },
    stopManual() {
      manual = false;
      pointer = null;
    },
    setReducedMotion(value) {
      reduced = value;
    },
  };
}

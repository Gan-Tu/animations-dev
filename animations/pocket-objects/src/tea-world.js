import * as THREE from 'three';
import water from './water.glsl';
import gauze from './sachet.glsl';
import atlasURL from './leaves.webp';

const TAU = 2 * Math.PI;
const v2 = (x = 0, y = 0) => new THREE.Vector2(x, y);
const planeVertex = `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

function noiseTexture() {
  const N = 256,
    data = new Uint8Array(N * N * 4);
  // Sum periodic divergence-free waves. Different scales can be sampled
  // from this tile without a discontinuity across texture boundaries.
  const waves = Array.from({ length: 20 }, (_, i) => {
    const a = i * 2.39996,
      f = 2 + (Math.sin(i * 13.39) * 0.5 + 0.5) * 5;
    const x = Math.round(f * Math.cos(a)),
      y = Math.round(f * Math.sin(a));
    return { x, y, w: 1 / Math.hypot(x, y), p: i * i * 0.767 };
  });
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let dx = 0,
        dy = 0;
      for (const k of waves) {
        const s = Math.cos(((i * k.x + j * k.y) * TAU) / N + k.p) * k.w;
        dx += k.y * s;
        dy -= k.x * s;
      }
      const p = (j * N + i) * 4;
      data[p] = Math.round(127.5 + 127 * Math.tanh(dx * 0.155));
      data[p + 1] = Math.round(127.5 + 127 * Math.tanh(dy * 0.155));
      data[p + 3] = 255;
    }
  const map = new THREE.DataTexture(data, N, N);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}
const sachetVertex = `
varying vec2 vUv;
varying float fold,lightness;
uniform float wet, clock;
void main(){
  vUv=uv;
  vec2 p=uv-.5;
  float d=max(abs(p.x),abs(p.y));
  float soft=pow(max(0.,(1.-p.x*p.x*4.)*(1.-p.y*p.y*4.)),.65);
  fold=.22*sin(21.*p.x+19.*p.y+.9*soft)+.26*sin(p.y*31.-soft*1.4)+.11*cos(p.x*49.+p.y*41.);
  fold*=.4+.6*smoothstep(.23,.47,d);
  vec3 v=position;
  v.z+=soft*(14.+3.*wet)+fold*5.+wet*1.6*sin(uv.x*4.+clock*4.);
  v.x+=p.x*(p.y*p.y*34.-4.)+fold+.74*sin(38.*p.y);
  v.y+=p.y*(p.x*p.x*31.-3.)+fold+.39*sin(39.*p.x);
  lightness=dot(normalize(normalMatrix*vec3(2.*p,1.)),normalize(vec3(-.42,.58,.7)));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
}`;

function tagTexture(id) {
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  const g = c.getContext('2d');
  g.scale(4, 4);
  g.fillStyle = '#fffdf5';
  g.fillRect(3, 3, 42, 42);
  g.fillStyle = '#e6e2d9';
  g.fillRect(3, 44, 42, 1);
  for (let i = 0; i < 520; i++) {
    g.fillStyle = 'rgba(120,94,58,.04)';
    g.fillRect(3 + ((i * 71.63) % 41), 3 + ((i * 72.43) % 41), 0.6, 0.5);
  }
  g.strokeStyle = ['#283b99', '#95542d', '#9d1845'][id];
  g.lineWidth = 1.7;
  g.lineCap = 'round';
  g.fillStyle = g.strokeStyle;
  g.beginPath();
  g.moveTo(23, 35);
  g.quadraticCurveTo(28, 27, 23, 20);
  g.stroke();
  g.save();
  g.translate(24, 24);
  if (id === 1) {
    for (let y = -1; y <= 1; y++)
      for (let s of [-1, 1]) {
        g.beginPath();
        g.ellipse(s * 4.5, y * 4 + 2, 1.15, 5, s * 0.78, 0, TAU);
        g.fill();
      }
    g.beginPath();
    g.ellipse(0, -7, 1.5, 4, 0, 0, TAU);
    g.fill();
  } else {
    for (let n = 0; n < 6; n++) {
      g.rotate(TAU / 6);
      g.beginPath();
      g.ellipse(0, 5, 3.8, 5.1, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#fff2cb';
    g.beginPath();
    g.arc(0, 0, 2.4, 0, TAU);
    g.fill();
  }
  g.restore();
  g.fillStyle = '#aaa497';
  g.beginPath();
  g.arc(24, 7.5, 1.55, 0, TAU);
  g.fill();
  return new THREE.CanvasTexture(c);
}

// A cubic ribbon in screen space, with a round highlight and shadow. Only
// its control points change as the wet bag and its tag move separately.
function stringMesh() {
  const g = new THREE.PlaneGeometry(1, 1, 56, 1);
  const uniforms = { a: { value: v2() }, b: { value: v2() }, c: { value: v2() }, d: { value: v2() } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
    uniform vec2 a,b,c,d;
    varying float widthAt;
    void main(){
      float t=uv.x,u=1.-t;
      vec2 p=u*u*u*a+3.*t*u*u*b+3.*t*t*u*c+t*t*t*d;
      vec2 tangent=normalize((b-a)*u*u+2.*u*t*(c-b)+(d-c)*t*t);
      vec2 normal=vec2(-tangent.y,tangent.x);
      widthAt=uv.y*2.-1.;
      p+=normal*widthAt*7.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,-p.y,0.,1.);
    }`,
    fragmentShader: `
    varying float widthAt;
    void main(){
      float d=widthAt*7.;
      float a=1.-smoothstep(.65,1.53,abs(d));
      float shadow=.32*exp(-pow(abs(d-1.75)*.48,2.));
      vec3 cotton=mix(vec3(.98,.968,.935),vec3(.58,.53,.46),smoothstep(.05,1.37,d));
      gl_FragColor=vec4(mix(vec3(.16,.14,.125),cotton,a),a+(1.-a)*shadow);
    }`,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
  });
  const obj = new THREE.Mesh(g, material);
  obj.frustumCulled = false;
  return obj;
}

export async function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setClearColor(0, 0);
  renderer.setSize(800, 1360, false);
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(0, 400, -200, -880, 1, 1500);
  camera.position.z = 600;
  function plane(geometry, fragmentShader, params, order, vertexShader = planeVertex) {
    const uniforms = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, { value: v }]));
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geometry, material);
    m.renderOrder = order;
    m.material.forceSinglePass = true;
    scene.add(m);
    return m;
  }
  const square = (n) => new THREE.PlaneGeometry(n, n);
  const atlas = await new THREE.TextureLoader().loadAsync(atlasURL);
  const liquid = plane(
    square(276),
    water,
    {
      age: 0,
      clock: 0,
      pour: 0,
      drain: 0,
      spin: 0,
      tea: 0,
      disturbance: 0,
      bag: v2(),
      origin: v2(),
      focus: v2(),
      noiseMap: noiseTexture(),
    },
    4
  );
  liquid.position.set(200, -444, 0);
  const u = liquid.material.uniforms;
  const bag = plane(
    new THREE.PlaneGeometry(92, 92, 36, 36),
    gauze,
    {
      textureAtlas: atlas,
      tea: 0,
      wet: 0,
      depth: 0,
      clock: 0,
    },
    6,
    sachetVertex
  );
  const tags = [0, 1, 2].map(tagTexture);
  const label = plane(
    square(48),
    `
    varying vec2 vUv;
    uniform sampler2D tag;
    void main(){gl_FragColor=texture2D(tag,vUv);}
  `,
    { tag: tags[0] },
    8
  );
  const cord = stringMesh();
  scene.add(cord);
  const shadowSource = `
    uniform float shade,blur;
    varying vec2 vUv;
    void main(){
      vec2 d=max(abs(vUv-.5)-vec2(.224),vec2(0.));
      float strength=shade*exp(-dot(d,d)/(blur*blur));
      float edge=max(abs(vUv.x-.5),abs(vUv.y-.5));
      strength*=1.-smoothstep(.365,.496,edge);
      gl_FragColor=vec4(.115,.092,.08,strength);
    }`;
  const softShadow = plane(square(188), shadowSource, { shade: 0.33, blur: 0.1 }, 5);
  const paperShadow = plane(square(89), shadowSource, { shade: 0.147, blur: 0.072 }, 7);
  const edge = plane(
    square(305),
    `
    varying vec2 vUv;
    void main(){
      vec2 p=(vUv-.5)*2.;
      float r=length(p);
      float alpha=(1.-smoothstep(.967,.98,r))*smoothstep(.873,.918,r);
      float d=dot(p,vec2(-.38,.62));
      float z=.959+.026*d+.033*exp(-pow(abs(r-.945)*80.,2.));
      z-=.07*smoothstep(.949,.98,r)*(.5-d);
      gl_FragColor=vec4(z,z,z+.004,alpha);
    }`,
    {},
    4.5
  );
  edge.position.set(200, -444, 0);
  return function paint(s) {
    const b = s.bag;
    u.age.value = s.age;
    u.clock.value = s.clock;
    u.tea.value = s.type;
    u.pour.value = s.pour;
    u.drain.value = s.drain;
    u.spin.value = s.spin;
    u.disturbance.value = s.disturbance;
    u.origin.value.set(...s.origin);
    u.focus.value.set(...s.focus);
    u.bag.value.set((b.x - 200) / 138, (b.y - 444) / 138);
    const behind = b.behind;
    for (const m of [bag, cord, label, softShadow, paperShadow]) m.visible = b.size > 0.01;
    if (b.size > 0.01) {
      bag.renderOrder = behind ? 2 : 6;
      softShadow.renderOrder = behind ? 1 : 5;
      cord.renderOrder = behind ? 3 : 9;
      bag.position.set(b.x, -b.y, b.alt);
      bag.rotation.set(b.tilt, b.roll, -b.angle, 'ZYX');
      bag.scale.setScalar(b.size);
      const m = bag.material.uniforms;
      m.tea.value = s.type;
      m.clock.value = s.clock;
      m.wet.value = b.wet;
      m.depth.value = b.depth;
      const drop = 3 + b.alt * 0.26;
      softShadow.position.set(b.x + drop * 0.61, -b.y - drop, 0);
      softShadow.scale.setScalar(b.size);
      softShadow.rotation.copy(bag.rotation);
      softShadow.material.uniforms.shade.value = 0.24 - b.depth * 0.16 - 0.0013 * b.alt;
      softShadow.material.uniforms.blur.value = 0.058 + 0.00149 * b.alt;
      label.position.set(b.tagX, -b.tagY, 1);
      label.rotation.z = -b.tagAngle;
      label.material.uniforms.tag.value = tags[s.type];
      paperShadow.position.set(b.tagX + 2, -b.tagY - 3.4, 0);
      paperShadow.rotation.z = label.rotation.z;
      const thread = cord.material.uniforms;
      const corner = new THREE.Vector3(-41 * b.size, 0, 0).applyEuler(bag.rotation);
      const ax = b.x + corner.x,
        ay = b.y - corner.y;
      const dx = b.tagX + Math.sin(b.tagAngle) * 16,
        dy = b.tagY - Math.cos(b.tagAngle) * 16;
      thread.a.value.set(ax, ay);
      thread.b.value.set(ax - 37, ay + (dy - ay) * 0.19);
      thread.c.value.set(dx - 6 - 15 * Math.sin(b.angle), dy - (dy - ay) * 0.49);
      thread.d.value.set(dx, dy);
    }
    renderer.render(scene, camera);
  };
}

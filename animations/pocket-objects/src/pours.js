import * as THREE from 'three';

const TAU = Math.PI * 2;
const halfFrame = 1 / 0.7;
const spoutRadius = 1.25,
  spoutHeight = 1.04;

// A reproducible cross-section. The rind is a separate curved mesh, so the
// cut surface disappears behind the rind as the fruit rolls over.
function lemonFlesh() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.translate(256, 256);
  let seed = 11237;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function oval(x, y, rx, ry, angle, paint) {
    g.fillStyle = paint;
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#f8c317';
  g.fillRect(-256, -256, 512, 512);
  oval(0, 0, 251, 251, 0, '#fff1b2');
  oval(0, 0, 243, 244, 0, '#fff8d6');
  for (let i = 0; i < 930; i++) {
    const a = rand() * TAU,
      r = 224 + rand() * 31;
    oval(Math.cos(a) * r, Math.sin(a) * r, rand() * 4, rand() * 2, a, '#d7971f37');
  }
  const divisions = [0, 0.64, 1.29, 1.87, 2.59, 3.19, 3.88, 4.51, 5.1, 5.74, TAU];
  for (let j = 1; j < divisions.length; ++j) {
    g.save();
    g.rotate(0.14 + (divisions[j] + divisions[j - 1]) / 2);
    const a = (divisions[j] - divisions[j - 1]) / 2 - 0.006;
    const y = Math.sin(a) * 221,
      r = 234 + rand() * 6;
    // Each segment has its own rounded corners, membrane and cell directions.
    g.beginPath();
    g.moveTo(25, -4);
    g.bezierCurveTo(57, -15, 148, -y * 0.76, 211, -y);
    g.quadraticCurveTo(r, -y - 4, r, 2);
    g.quadraticCurveTo(r, y + 2, 208, y - 2);
    g.bezierCurveTo(155, y * 0.75, 75, 22, 28, 7);
    g.quadraticCurveTo(17, 2, 25, -4);
    g.closePath();
    const flesh = g.createLinearGradient(0, 0, r, 0);
    flesh.addColorStop(0, '#ffd957');
    flesh.addColorStop(0.48, j % 3 ? '#f5b70c' : '#fbbc20');
    flesh.addColorStop(1, '#fbd342');
    g.fillStyle = flesh;
    g.fill();
    g.clip();
    for (let i = 0; i < 420; ++i) {
      const x = Math.sqrt(rand()) * r,
        angle = (rand() * 2 - 1) * a;
      const v = x * Math.tan(angle),
        length = rand() * 9 + 3,
        h = 1 + rand() * 3;
      oval(x, v, length, h, angle, rand() < 0.46 ? '#d1700040' : '#fff8af5c');
      if (rand() < 0.22) oval(x - 1, v - h * 0.5, length * 0.55, 1, angle, '#fffec1a8');
    }
    if ([1, 5, 8].includes(j)) {
      oval(97, -8, 16, 7.5, -0.12, '#bd7a2499');
      oval(95, -10, 16, 6.5, -0.12, '#fff4bc');
    }
    g.restore();
  }
  oval(0, 0, 22, 21, 0, '#fffcdb');
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 4;
  return map;
}

// Closed rings wound from the base, around the outside, and back down the
// inner wall. Each profile knot stores radius, height, occlusion and cavity.
function surface(profile, fruit = false) {
  const xyz = [],
    uv = [],
    indices = [],
    sides = 112;
  profile.forEach(([radius, z, light = 1, inner = 0, flare = 0], k) => {
    for (let i = 0; i < sides; ++i) {
      const a = (TAU * i) / sides,
        u = Math.cos(a),
        v = Math.sin(a);
      const point = flare * Math.exp(-Math.pow((a - Math.PI) * 4, 2));
      const rind = fruit ? 0.006 * Math.cos(a * 7 + z) + 0.003 * Math.sin(a * 13 - 5 * z) : 0;
      const r = radius * (1 + rind) + point * (spoutRadius - 0.8);
      xyz.push(r * u, r * v, z + point * (spoutHeight - 0.8));
      uv.push(light, inner);
      if (k) {
        const a = (k - 1) * sides + i,
          b = (k - 1) * sides + ((i + 1) % sides);
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function pitcherGeometry() {
  // Tangent-continuous belly and foot. The fluted lip peaks at local -X.
  return surface([
    [0, -0.75, 0.92],
    [0.49, -0.75, 0.92],
    [0.55, -0.74],
    [0.595, -0.715],
    [0.63, -0.67],
    [0.68, -0.63],
    [0.79, -0.55],
    [0.877, -0.46],
    [0.936, -0.37],
    [0.975, -0.27],
    [0.995, -0.17],
    [1, -0.09],
    [0.995, 0.01],
    [0.976, 0.11],
    [0.95, 0.2],
    [0.91, 0.29],
    [0.865, 0.38, 1, 0, 0.014],
    [0.82, 0.46, 1, 0, 0.082],
    [0.79, 0.54, 1, 0, 0.21],
    [0.777, 0.62, 1, 0, 0.42],
    [0.78, 0.682, 1, 0, 0.64],
    [0.792, 0.733, 1, 0, 0.83],
    [0.81, 0.77, 1, 0, 0.95],
    [0.81, 0.788, 1, 0, 0.985],
    [0.8, 0.8, 1, 0, 1],
    [0.777, 0.807, 1, 0, 1],
    [0.75, 0.801, 1, 0, 0.99],
    [0.733, 0.785, 0.97, 0, 0.967],
    [0.722, 0.75, 0.94, 1, 0.91],
    [0.705, 0.69, 0.88, 1, 0.725],
    [0.696, 0.61, 0.84, 1, 0.46],
    [0.71, 0.54, 0.81, 1, 0.237],
    [0.74, 0.45, 0.77, 1, 0.073],
    [0.81, 0.31, 0.74, 1],
    [0.88, 0.1, 0.7, 1],
    [0.9, -0.13, 0.69, 1],
    [0.82, -0.33, 0.69, 1],
    [0.61, -0.54, 0.67, 1],
    [0, -0.6, 0.69, 1],
  ]);
}

function rindGeometry() {
  const profile = [];
  for (let i = 0; i <= 43; ++i) {
    const a = (i * Math.PI) / 86,
      r = Math.sin(a);
    profile.push([r, -1.025 * Math.cos(a) - 0.103 * Math.exp(-r * r * 34)]);
  }
  profile.push([0.995, 0.01], [0.982, 0.011]);
  return surface(profile, true);
}

const vertexShader = `
  varying vec3 n, p;
  varying vec2 data;
  varying float altitude;
  void main() {
    n = normalMatrix * normal;
    p = position;
    data = uv;
    altitude = (modelMatrix * vec4(position, 1.)).z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

// Small, baked-in studio light rig. RGB values here are display referred.
const fragmentShader = `
  varying vec3 n, p;
  varying vec2 data;
  varying float altitude;
  uniform float materialID, milkLevel;
  uniform sampler2D flesh;

  vec3 random3(vec3 x) {
    x = fract(x * vec3(.1031,.1030,.0973));
    x += dot(x,x.yxz+33.33);
    return fract((x.xxy+x.yxx)*x.zyx)-.5;
  }
  float highlight(vec3 r, vec3 source, float sharpness) {
    return pow(max(0.,dot(r,normalize(source))),sharpness);
  }
  void main() {
    vec3 N = normalize(n);
    vec3 key = normalize(vec3(-.70, .82, .81));
    vec3 c;
    if (materialID < .5) {
      c = texture2D(flesh, data).rgb;
      c *= .94 + .094 * dot(N,key) + .035 * dot(p.xy,key.xy);
    } else if (materialID < 1.5) {
      vec3 grain = random3(floor(p*63.));
      vec3 pores = random3(floor(p*115.));
      vec3 M = normalize(N + .11 * grain + .075 * pores);
      vec3 R = reflect(vec3(0.,0.,-1.), M);
      float d = dot(M,key);
      c = mix(vec3(.89, .49, .005), vec3(1.,.84,.045), .5+.5*d);
      c += .052 * grain.x + .04 * pores.y + .072 * max(0.,d);
      c += vec3(.44,.43,.38) * highlight(R,key,10.);
      c += vec3(.26,.23,.18) * highlight(R,vec3(.9,.15,-.43),18.);
      c += .18 * pow(1.-clamp(N.z,0.,1.), 3.);
    } else {
      vec3 R = reflect(vec3(0.,0.,-1.), N);
      float d = dot(N,key);
      float softbox = highlight(R,key, 4.);
      float backlight = highlight(R,vec3(.9,.5,-.62), 11.);
      float glazing = smoothstep(.96,.982,dot(R,normalize(vec3(-.66,.486,.814))));
      c = vec3(.871,.866,.858) + .132*d + .013*N.z;
      c *= data.x;
      c += .086 * softbox + .129 * backlight + .18 * glazing;
      c += vec3(.069,.075,.082) * pow(1.-clamp(N.z,0.,1.), 3.);
      // In orthographic top view each cavity ray intersects the horizontal
      // milk plane if its first wall intersection is below the free surface.
      if (data.y > .5 && altitude < milkLevel) {
        float depth = milkLevel - altitude;
        float rim = exp(-depth*7.);
        c = vec3(.989,.972,.908) - rim*.093 + .032*dot(p.xy,key.xy);
        c += .072*exp(-pow(abs((depth-.06)*22.),2.));
      }
    }
    gl_FragColor = vec4(c,1.);
  }
`;

export function createPours(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setClearColor(0, 0);
  const camera = new THREE.OrthographicCamera(-halfFrame, halfFrame, halfFrame, -halfFrame, 0.1, 10);
  camera.position.z = 4;
  const scene = new THREE.Scene();
  const flesh = { value: lemonFlesh() },
    milkLevel = { value: 0.47 };
  function mesh(geometry, id) {
    return new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { flesh, milkLevel, materialID: { value: id } },
      })
    );
  }
  const fruit = new THREE.Group(),
    face = mesh(new THREE.CircleGeometry(0.989, 112), 0);
  face.position.z = 0.0115;
  fruit.add(face, mesh(rindGeometry(), 1));
  const pitcher = mesh(pitcherGeometry(), 2);
  scene.add(fruit, pitcher);

  return function render(kind, turn = 0, squeeze = 0) {
    fruit.visible = kind === 'lemon';
    pitcher.visible = !fruit.visible;
    if (fruit.visible) {
      const tilt = 2.3 * turn;
      fruit.rotation.set(tilt, 0, -0.16 * turn, 'XYZ');
      fruit.scale.set(1 - 0.1 * squeeze, 1 + 0.035 * squeeze, 1 + 0.06 * squeeze);
      fruit.position.y = -0.5 * (1 - Math.abs(Math.cos(tilt))) - 0.026 * Math.sin(tilt);
    } else {
      const tilt = (turn * 84 * Math.PI) / 180,
        azimuth = turn * Math.atan2(3, 4);
      const shift = 0.26 * Math.sin(2 * tilt);
      pitcher.rotation.set(0, -tilt, azimuth, 'ZYX');
      pitcher.position.set(shift * Math.cos(azimuth), shift * Math.sin(azimuth), 0);
      milkLevel.value = Math.min(0.47, spoutHeight * Math.cos(tilt) - spoutRadius * Math.sin(tilt));
    }
    renderer.render(scene, camera);
  };
}

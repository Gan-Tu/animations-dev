import * as T from 'three';

// Use a repeatable tile for fine grain, turbulent flow and flicker. Linear
// interpolation in the texture sampler keeps the noise continuous in motion.
export function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function noiseMap() {
  const random = randomSequence(7);
  const bytes = Uint8Array.from({ length: 256 * 256 }, () => random() * 256);
  const map = new T.DataTexture(bytes, 256, 256, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Shader and transparent 2D details share a clock and drawing coordinates.
export function surface(host, shader, parameters) {
  const renderer = new T.WebGLRenderer({ alpha: false });
  const art = document.createElement('canvas');
  const ctx = art.getContext('2d');
  for (const canvas of [renderer.domElement, art]) {
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
  }
  const size = new T.Vector2();
  const uniforms = {};
  for (const [key, value] of Object.entries({ size, grain: noiseMap(), time: 0, ...parameters })) {
    uniforms[key] = { value };
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: 'void main() {gl_Position = vec4(position.xy, 0., 1.);}',
    fragmentShader: `
      uniform vec2 size;
      uniform sampler2D grain;
      uniform float time;
      float noise2d(vec2 p) { return texture2D(grain, (p + .5) / 256.).r; }
      float turbulence(vec2 p) {
        return .52*noise2d(p) + .27*noise2d(p*2.14) + .14*noise2d(p*4.43) + .07*noise2d(p*9.13);
      }
      ${shader}`,
    depthTest: false,
    depthWrite: false,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  const camera = new T.Camera();
  plane.frustumCulled = false;

  return (values, zoom) => {
    const w = host.clientWidth,
      h = host.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2300000 / (w * h)));
    const width = Math.round(w * dpr),
      height = Math.round(h * dpr);
    if (size.x !== width || size.y !== height) {
      renderer.setSize(width, height, false);
      art.width = width;
      art.height = height;
      size.set(width, height);
    }
    for (const key in values) uniforms[key].value = values[key];
    if (zoom) uniforms.scale.value = (zoom * width) / w;
    renderer.render(plane, camera);
    ctx.setTransform(width / w, 0, 0, height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return ctx;
  };
}

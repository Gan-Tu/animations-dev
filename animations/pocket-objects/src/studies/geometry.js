import {
  BoxGeometry,
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { spring, TAU } from './motion.mjs';

const width = 250;
const height = 352;
const eyelet = 156;
const laminate = 4.8;
const ink = '#101014';
const paper = '#ffffff';

function surface(w, h, density = 1) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * density);
  c.height = Math.round(h * density);
  const ctx = c.getContext('2d');
  ctx.scale(density, density);
  return ctx;
}

function print(ctx, anisotropy = 1) {
  const texture = new CanvasTexture(ctx.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const fill = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [position, color] of stops) fill.addColorStop(position, color);
  return fill;
}

// The color icons keep their own inks. The other marks get a white and black
// proof up front so a last-second cover change never waits on image decoding.
async function proofs(svg) {
  const raster = async (tint) => {
    const image = new Image();
    const sized = svg.replace(/\b(width|height)="1em"/g, '$1="512"').replaceAll('currentColor', tint);
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sized);
    await image.decode();
    return image;
  };
  const white = await raster(paper);
  return { white, black: svg.includes('currentColor') ? await raster(ink) : white };
}

function type(ctx, size, tracking = 0) {
  ctx.font = '600 ' + size + 'px Ins, sans-serif';
  ctx.letterSpacing = tracking + 'px';
}

function darkInk(base) {
  const rgb = new Color(base);
  return rgb.r * 0.213 + rgb.g * 0.715 + rgb.b * 0.072 > 0.58;
}

function badgeArt(lab, index, swatches, marks, quality) {
  const ctx = surface(width, height, 3);
  const [base, , shine] = swatches;
  const dark = darkInk(base);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = gradient(ctx, 0, 0, width, height, [
    [0, shine + '23'],
    [0.29, shine + '00'],
    [0.69, '#ffffff06'],
    [1, '#13083310'],
  ]);
  ctx.fillRect(0, 0, width, height);

  // Sweep a set of engraved lines across the logo, fading out before the type.
  ctx.save();
  const vignette = ctx.createRadialGradient(0, 0, 20, 0, 0, 116);
  const stroke = dark ? '#734224' : '#ffffff';
  vignette.addColorStop(0, stroke + '32');
  vignette.addColorStop(0.62, stroke + '6a');
  vignette.addColorStop(1, stroke + '00');
  ctx.strokeStyle = vignette;
  ctx.lineWidth = 1.05;
  ctx.translate(125, 143);
  ctx.rotate(((index * 0.92) % 1.65) - 0.82);
  for (let row = -18; row <= 18; row++) {
    ctx.beginPath();
    for (let x = -120; x <= 120; x += 3) {
      const wave = Math.sin(0.042 * x + 0.11 * row + index) * 11 + Math.cos(0.057 * x - row * 0.14) * 6;
      ctx.lineTo(x, 6.3 * row + wave);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.drawImage(dark ? marks.black : marks.white, 61, 74, 128, 128);
  ctx.fillStyle = dark ? ink : paper;
  type(ctx, 10.5, -0.18);
  ctx.fillText('Lab pass', 18, 50);
  const lines = lab.name.length > 10 ? lab.name.split(' ') : [lab.name];
  let size = 35;
  type(ctx, size, -1.5);
  while (size > 21 && lines.some((line) => ctx.measureText(line).width > 214)) type(ctx, --size, -1.5);
  lines.forEach((line, i) => ctx.fillText(line, 17, 310 - (lines.length - i - 1) * size * 0.96));
  type(ctx, 11, -0.1);
  ctx.fillText('No. ' + String(index + 1).padStart(2, '0') + '   /   09', 18, 333);
  return print(ctx, quality);
}

function setTitle(ctx, title, top, room) {
  // Allow breaks at existing hyphens without inserting spaces into model names.
  const words = title.trim().replaceAll('-', '- ').split(/\s+/);
  let lines, size;
  for (size = 13; size >= 5; size -= 0.25) {
    type(ctx, size, -size * 0.037);
    lines = [];
    let line = '';
    for (const word of words) {
      const next = !line || line.endsWith('-') ? line + word : line + ' ' + word;
      if (line && ctx.measureText(next).width > 75) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    if (lines.length * size * 1.05 <= room && lines.every((text) => ctx.measureText(text).width <= 75))
      break;
  }
  lines.forEach((text, i) => ctx.fillText(text, 8, top + size * (0.82 + 1.05 * i), 75));
}

function bookArt(lab, k, swatches, marks, quality) {
  const ctx = surface(92, 125, 3);
  const [base, rim, shine, accent] = swatches;
  const edition = k % 4;
  const solid = darkInk(base) && lab.id !== 'hugging-face' ? accent : base;
  const ground = [solid, shine, ink, paper][edition];
  const split = edition === 3;
  const lightText = !darkInk(ground);
  const band = split ? accent : ground;
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 92, 125);
  if (edition === 1) {
    ctx.fillStyle = gradient(ctx, 92, 0, 0, 124, [
      [0, paper],
      [0.38, shine],
      [0.74, base + '54'],
      [1, rim + '82'],
    ]);
    ctx.fillRect(0, 0, 92, 125);
  }
  if (split) {
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 92, 61);
  }
  const mark = darkInk(band) ? marks.black : marks.white;
  if (split) ctx.drawImage(mark, 26, 9, 43, 43);
  else ctx.drawImage(mark, 8, 73, 44, 44);
  ctx.fillStyle = lightText ? paper : ink;
  setTitle(ctx, lab.items[k % lab.items.length], split ? 67 : 7, split ? 53 : 63);
  // An embossed cloth groove on the hinge catches the light during a flip.
  ctx.fillStyle = gradient(ctx, 0, 0, 8, 0, [
    [0, '#260e2045'],
    [0.3, '#ffffff18'],
    [0.61, '#170e2248'],
    [0.79, '#ffffff4a'],
    [1, '#ffffff00'],
  ]);
  ctx.fillRect(0, 0, 8, 125);
  const cover = print(ctx, quality);
  cover.userData.spine = edition === 1 ? rim : band;
  return cover;
}

// Round each corner analytically. Both sides of the badge and the extruded
// edge share this contour, including an actual through-slot at the hinge.
function dies() {
  function outline(path, w, h, r, y) {
    const halfW = w / 2 - r,
      halfH = h / 2 - r;
    for (let quadrant = 0; quadrant < 4; quadrant++) {
      const cx = quadrant === 0 || quadrant === 3 ? halfW : -halfW;
      const cy = y + (quadrant < 2 ? halfH : -halfH);
      path.absarc(cx, cy, r, (quadrant * TAU) / 4, ((quadrant + 1) * TAU) / 4, false);
    }
    path.closePath();
    return path;
  }
  const shape = outline(new Shape(), width, height, 23, 0);
  shape.holes.push(outline(new Path(), 44, 10, 5, eyelet));
  const face = new ShapeGeometry(shape, 9);
  const { position, uv } = face.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / width, 0.5 + position.getY(i) / height);
  const core = new ExtrudeGeometry(shape, { depth: laminate, bevelEnabled: false, curveSegments: 9 });
  core.translate(0, 0, -laminate / 2);
  const edge = core.groups.find((group) => group.materialIndex === 1);
  core.setDrawRange(edge.start, edge.count);
  return {
    face,
    core,
    clip: new RoundedBoxGeometry(31, 10, 8, 2, 1.2),
    strap: new BoxGeometry(26, 1600, 2.2),
    ring: new TorusGeometry(10.2, 2.35, 12, 36),
    shade: new PlaneGeometry(390, 492),
    jacket: new BoxGeometry(92, 125, 2),
    pages: new BoxGeometry(86, 119, 13),
    binding: new RoundedBoxGeometry(5, 125, 17, 2, 1.2),
  };
}

function ribbon(color) {
  const g = surface(52, 800);
  g.fillStyle = color;
  g.fillRect(0, 0, 52, 800);
  g.fillStyle = gradient(g, 0, 0, 52, 0, [
    [0, '#28091842'],
    [0.08, '#ffffff22'],
    [0.15, '#28091815'],
    [0.64, '#ffffff0b'],
    [1, '#28091847'],
  ]);
  g.fillRect(0, 0, 52, 800);
  for (let y = 0; y < 800; y += 4) {
    g.fillStyle = '#ffffff19';
    g.fillRect(2, y, 48, 1);
  }
  return print(g);
}

function silver() {
  // A small studio environment for the brushed steel ferrule and split rings.
  const c = surface(128, 128);
  c.fillStyle = gradient(c, 12, 0, 115, 128, [
    [0, '#727784'],
    [0.19, '#d5d7d4'],
    [0.32, '#ffffff'],
    [0.4, '#9c9da1'],
    [0.62, '#d1d4d6'],
    [0.7, '#73777e'],
    [0.78, '#fffbef'],
    [1, '#989694'],
  ]);
  c.fillRect(0, 0, 128, 128);
  return print(c);
}

function penumbra() {
  // Layered silhouettes keep the same shadow softness on browsers without
  // CanvasRenderingContext2D.filter support.
  const c = surface(390, 492);
  c.fillStyle = '#20121f';
  for (let r = -46; r <= 46; r += 2) {
    c.globalAlpha = 0.046 * Math.exp(-(r * r) / 680);
    c.beginPath();
    c.roundRect(70 - r, 70 - r, width + 2 * r, height + 2 * r, Math.max(6, 24 + r));
    c.fill();
  }
  return print(c);
}

function gloss(map, clock, uy, fade, phase) {
  return new ShaderMaterial({
    transparent: true,
    uniforms: { map: { value: map }, clock, uy, fade, phase: { value: phase } },
    vertexShader: `
      varying vec2 surfaceUV;
      void main() {
        surfaceUV=uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform float clock, uy, fade, phase;
      varying vec2 surfaceUV;
      void main() {
        vec3 printColor = texture2D(map,surfaceUV).rgb;
        vec2 p = surfaceUV - 0.5;
        float stripe = p.x + 0.33*p.y - uy*0.62 + 0.34*sin(phase + clock*0.7);
        float softBox = exp(-25.0*stripe*stripe);
        float key = exp(-420.0*(stripe-0.12)*(stripe-0.12));
        float fresnel = smoothstep(0.32,1.0,abs(uy));
        float light = softBox*0.047 + key*0.018 + fresnel*0.032;
        vec3 coat = mix(printColor,vec3(1.0,0.993,0.99),light);
        gl_FragColor = vec4(coat,1.0-fade);
        #include <colorspace_fragment>
      }`,
  });
}

function part(group, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

export async function createGeometry(canvas, labs, palette) {
  const [, logos] = await Promise.all([
    document.fonts.load('600 36px Ins'),
    Promise.all(labs.map((lab) => proofs(lab.svg))),
  ]);
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0, 0);
  const quality = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new Scene();
  const camera = new PerspectiveCamera(22, 1, 100, 9000);
  const clock = { value: 0 };
  const colors = labs.map((lab) => palette[lab.id].map((hex) => '#' + hex));
  const geometry = dies();
  const matcap = silver(),
    shadowMap = penumbra();
  function shadow(strength) {
    const material = new MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: strength,
    });
    return part(scene, geometry.shade, material);
  }

  const passes = labs.map((lab, index) => {
    const root = new Group(),
      arm = new Group(),
      hang = new Group(),
      body = new Group();
    scene.add(root);
    root.add(arm);
    arm.add(hang);
    hang.add(body);
    body.position.y = -eyelet;
    const sh = shadow(0.32);
    const uy = { value: 0 };
    const [, rim, , accent] = colors[index];
    const plastic = new MeshBasicMaterial({ color: rim, transparent: true });
    const fabric = new MeshBasicMaterial({ map: ribbon(accent), transparent: true });
    const metal = new MeshMatcapMaterial({ matcap, transparent: true });
    let amount = 0;
    const fade = {
      get value() {
        return amount;
      },
      set value(v) {
        amount = v;
        sh.material.opacity = 0.32 * (1 - v);
        plastic.opacity = fabric.opacity = metal.opacity = 1 - v;
      },
    };
    const art = badgeArt(lab, index, colors[index], logos[index], quality);
    const coating = gloss(art, clock, uy, fade, 1.73 * index);
    part(body, geometry.core, plastic);
    part(body, geometry.face, coating, 0, 0, laminate / 2);
    part(body, geometry.face, coating, 0, 0, -laminate / 2).rotation.y = Math.PI;
    part(hang, geometry.strap, fabric, 0, 821);
    part(hang, geometry.clip, metal, 0, 21);
    for (const x of [-8, 8]) part(hang, geometry.ring, metal, x, 10.4).rotation.y = TAU / 4;
    return { root, arm, hang, sh, fade, uy };
  });
  const covers = new Map();
  function coverTexture(index, k) {
    const key = index + '/' + k;
    if (!covers.has(key)) covers.set(key, bookArt(labs[index], k, colors[index], logos[index], quality));
    return covers.get(key);
  }
  const pages = new MeshBasicMaterial({ color: '#f7f1df' });
  const books = Array.from({ length: 8 }, (_, k) => {
    const m = new Group();
    scene.add(m);
    const sh = shadow(0.28);
    const front = new MeshBasicMaterial();
    const cloth = new MeshBasicMaterial();
    part(m, geometry.jacket, [cloth, cloth, cloth, cloth, front, cloth], 0, 0, 7.5);
    part(m, geometry.jacket, cloth, 0, 0, -7.5);
    part(m, geometry.pages, pages, 1);
    part(m, geometry.binding, cloth, -44);
    return {
      m,
      sh,
      front,
      cloth,
      k,
      x: spring(0, 34, 7.5),
      y: spring(0, 30, 7.2),
      z: spring(0.8, 40, 10),
      r: spring(0, 30, 5),
      lab: -1,
      due: 0,
    };
  });
  return { passes, books, coverTexture, renderer, scene, camera, clock };
}

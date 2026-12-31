import { randomSequence } from './random.js';
import { bladeAngle } from './wiper-motion.js';
import { createRain } from './wiper-rain.js';

const margin = 40;
const width = 256 + 2 * margin, height = 232 + 2 * margin;

function gradient(g, colors) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

const linear = (c, x, y, u, v, ...colors) => gradient(c.createLinearGradient(x, y, u, v), colors);
const radial = (c, x, y, r, ...colors) => gradient(c.createRadialGradient(x, y, 0, x, y, r), colors);

// Slightly flatter corners than a quarter circle, like a molded keycap.
function panel(c, x, y, w, h, r, paint) {
  const k = r * 0.37;
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.bezierCurveTo(x + w - k, y, x + w, y + k, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - r);
  c.lineTo(x, y + r);
  c.bezierCurveTo(x, y + k, x + k, y, x + r, y);
  c.closePath();
  c.fillStyle = paint;
  c.fill();
}

function pill(c, x, y, w, h, r, paint) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = paint;
  c.fill();
}

function shadow(c, color, blur, x, y) {
  const scale = c.getTransform().a;
  c.shadowColor = color;
  c.shadowBlur = blur * scale;
  c.shadowOffsetX = x * scale;
  c.shadowOffsetY = y * scale;
}

// Paint the heavy bevels, soft shadows and fine grain just once per resolution.
function finish(c, w, h, amount) {
  const pixels = c.getImageData(0, 0, w, h);
  const data = pixels.data, random = randomSequence(840);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 254) continue;
    const n = (random() + random() - 1) * amount;
    data[i] += n;
    data[i + 1] += n;
    data[i + 2] += n;
  }
  c.putImageData(pixels, 0, 0);
}

function housing(c) {
  c.translate(margin, margin);
  c.save();
  shadow(c, '#161c2430', 19, 2, 10);
  panel(c, 7, 8, 242, 223, 47, '#121415');
  shadow(c, '#15191b35', 4, 0.6, 2);
  panel(c, 2, 3, 252, 229, 50, '#060707');
  c.restore();
  panel(c, 0, 0, 256, 232, 53, linear(c, 46, 1, 133, 232, '#2d2e30', '#0a0a0b', '#050606'));
  panel(c, 1, 1, 254, 229.5, 52, linear(c, 137, 180, 244, 222, '#101111', '#050606', '#595959'));
  panel(c, 0.5, 0.35, 255, 229, 52, linear(c, 40, 0, 90, 222, '#515254', '#292a2b', '#070808'));
  panel(c, 1.5, 1.45, 253, 226, 51, linear(c, 35, 0, 104, 225, '#47484a', '#252628', '#0a0b0b'));
  panel(c, 3, 3, 249, 222, 49, linear(c, 0, 0, 126, 219, '#404143', '#292a2b', '#101112'));
  panel(c, 4.5, 5, 246, 219, 48, linear(c, 56, 0, 173, 223, '#3a3b3c', '#28292a', '#151617'));
  c.save();
  c.clip();
  c.fillStyle = radial(c, 23, 20, 153, '#ffffff19', '#ffffff03', '#ffffff00');
  c.fillRect(0, 0, 256, 232);
  c.fillStyle = linear(c, 220, 0, 252, 0, '#00000000', '#0000001a', '#00000066');
  c.fillRect(0, 0, 256, 232);
  // A grazing reflection on the shoulder of the case.
  c.scale(1, 0.56);
  c.fillStyle = radial(c, 25, 24, 25, '#ffffff24', '#ffffff00');
  c.fillRect(0, 0, 50, 50);
  c.restore();

  panel(c, 14.5, 14, 227, 133, 36, linear(c, 87, 19, 107, 147, '#222328', '#08090a', '#060707'));
  panel(c, 15.5, 15.5, 225, 130, 35, linear(c, 39, 16, 85, 149, '#34353a', '#0d0e12', '#020205'));
  panel(c, 17, 17, 221.5, 126, 33, linear(c, 35, 37, 159, 146, '#858991', '#363a41', '#04060b'));
  panel(c, 18.4, 18.3, 219.2, 123.6, 31, linear(c, 86, 15, 149, 145, '#414652', '#1e2430', '#0e141b'));
  c.save();
  c.clip();
  // The diagonal edge of a large light source reflected in smoked glass.
  c.fillStyle = radial(c, 46, 32, 190, '#c7cdd540', '#939cac19', '#878d9800');
  c.fillRect(14, 14, 228, 132);
  c.fillStyle = linear(c, 106, 77, 133, 136, '#c3cde110', '#818da711', '#05091305');
  c.fillRect(14, 14, 228, 132);
  c.fillStyle = linear(c, 119, 99, 121, 103, '#becae308', '#1015220c', '#07091128');
  c.fillRect(14, 14, 228, 132);
  c.fillStyle = linear(c, 128, 18, 128, 28, '#03041066', '#03041016', '#03041000');
  c.fillRect(14, 14, 228, 132);
  c.fillStyle = linear(c, 128, 128, 128, 143, '#00000000', '#00000025', '#000000b0');
  c.fillRect(14, 14, 228, 132);
  c.restore();

  for (const x of [18, 132]) {
    c.save();
    shadow(c, '#000b', 2, 0.4, 1);
    panel(c, x - 1.6, 151, 109.5, 63, 24.5, '#08090a');
    c.restore();
    panel(c, x - 1, 151, 108, 62, 24, '#050506');
  }
}

function keycap(c, auto) {
  c.translate(4, 4);
  panel(c, 0, 0, 106, 60, 22, linear(c, 28, 0, 54, 58, '#656669', '#303133', '#101111'));
  panel(c, 0.6, 0.8, 105, 58.5, 22, linear(c, 28, 0, 57, 58, '#535456', '#2d2e30', '#18191b'));
  panel(c, 1.8, 1.7, 103, 56.5, 21, linear(c, 28, 0, 52, 58, '#454648', '#292a2b', '#222325'));
  panel(c, 3, 3, 100.5, 54, 20, linear(c, 30, 0, 47, 57, '#3b3c3d', '#2b2c2d', '#272829'));
  c.save();
  c.clip();
  c.fillStyle = radial(c, 35, -20, 59, '#ffffff14', '#ffffff00');
  c.fillRect(0, 0, 106, 60);
  c.fillStyle = linear(c, 72, 0, 105, 20, '#00000000', auto ? '#00000055' : '#00000024');
  c.fillRect(0, 0, 106, 60);
  c.restore();
  if (auto) {
    pill(c, 41, 13, 24, 9, 4, '#141515');
    pill(c, 41.7, 13.6, 22.6, 8.1, 3.6, '#090a0b');
    pill(c, 42.6, 14.35, 20.8, 6.4, 2.8, linear(c, 52, 14, 52, 21, '#6f7071', '#484949'));
    c.textAlign = 'center';
    c.font = 'bold 15.5px Arial, sans-serif';
    c.fillStyle = '#f1f3f6';
    c.fillText('AUTO', 53, 46.5);
  } else {
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = '#eef1f0';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(27.8, 22);
    c.quadraticCurveTo(52, 8, 78.2, 21.5);
    c.lineTo(69.5, 41);
    c.quadraticCurveTo(53, 33.7, 37.2, 41);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(53, 41.5);
    c.lineTo(43, 25.4);
    c.stroke();
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(40.8, 28);
    c.lineTo(55.6, 20.1);
    c.stroke();
    pill(c, 50.6, 39.3, 4.8, 4.8, 2.4, '#eef1f0');
  }
}

function light(c) {
  c.translate(34, 24);
  c.save();
  c.scale(1.37, 1);
  c.fillStyle = radial(c, 0, 0, 18, '#67ff7390', '#6bff6030', '#7bff7000');
  c.fillRect(-23, -23, 46, 46);
  c.restore();
  shadow(c, '#4eff4d', 5, 0, 0);
  pill(c, -10.6, -3.4, 21.2, 6.8, 3, '#56ff48');
  shadow(c, '#c8ff49cc', 3, 0, 0);
  pill(c, -10.3, -3.25, 20.6, 6.5, 3, linear(c, 0, -3.2, 0, 3.2, '#aaff61', '#76ff54', '#acff7c'));
}

function blade(c) {
  // The blade points up in local space. Separate the thin steel linkage
  // from the rubber shoe and the ribbed collar that fastens them together.
  c.translate(11, 109);
  pill(c, -2.8, -101.8, 5.6, 102, 1.6, '#050608');
  pill(c, -3.65, -102, 7.3, 59, 1.5, '#07090b');
  pill(c, -2.9, -101.4, 5.8, 57, 1.7, linear(c, -3, 0, 3, 0, '#595c61', '#08090c', '#222326', '#101317'));
  pill(c, -1, -100, 2, 52, 1, linear(c, -1, 0, 1, 0, '#808381', '#393c40', '#1f2022'));
  for (let y = -99; y < -62; y += 3.4) {
    pill(c, -2.8, y, 5.6, 0.5, 0.1, '#08090a60');
  }
  pill(c, 1.3, -100, 0.6, 40, 0.2, '#8b8f9570');
  pill(c, -2.6, -100, 5, 1.2, 0.35, '#434547');
  pill(c, -2.3, -55, 4.6, 52, 1, linear(c, -2, 0, 2, 0, '#838584', '#56585a', '#484a4f', '#22252b'));
  pill(c, -1.6, -50, 0.5, 44, 0.25, '#abadab70');
  pill(c, -4, -61.5, 8, 16, 1, '#111315');
  pill(c, -3.5, -60.8, 7, 14.7, 1, linear(c, -3.5, 0, 3.5, 0, '#7b7c7b', '#5c5c5c', '#353739'));
  for (let y = -59.6; y < -46; y += 2.25) {
    pill(c, -3.35, y, 6.7, 0.7, 0.2, '#13131392');
    pill(c, -3.35, y + 0.7, 6.7, 0.42, 0.2, '#fff3');
  }
}

function pivot(c) {
  c.translate(13, 13);
  shadow(c, '#000d', 3, 0.8, 2);
  pill(c, -8.1, -8.1, 16.2, 16.2, 8.1, '#101012');
  c.shadowColor = 'transparent';
  pill(c, -7, -7, 14, 14, 7, linear(c, -4, -5, 5, 5, '#dadad8', '#838786', '#4b4e51', '#a7a9aa'));
  pill(c, -5.8, -5.8, 11.6, 11.6, 5.8, linear(c, -2, -6, 1, 6, '#494b4d', '#626466'));
  pill(c, -4.9, -4.9, 9.8, 9.8, 4.9, radial(c, -3, -5, 11, '#6a6b6c', '#404244'));
}

function cursor(c) {
  c.translate(10, 3);
  c.lineJoin = c.lineCap = 'round';
  const hand = new Path2D(
    'M-1 19C-3 16-8 13-7 11Q-6 9-2 12V2a1.8 1.8 0 0 1 3.6 0V7' +
    'a1.8 1.8 0 0 1 3.6 0V8a1.8 1.8 0 0 1 3.6 0V9a1.7 1.7 0 0 1 3.4 0' +
    'Q13 15 11 19Z M1.6 7V10M5.2 8V10.5M8.8 9V11',
  );
  shadow(c, '#0007', 2, 0, 1);
  c.strokeStyle = '#fff';
  c.lineWidth = 2.8;
  c.stroke(hand);
  c.shadowColor = 'transparent';
  c.fillStyle = '#fff';
  c.fill(hand);
  c.strokeStyle = '#111';
  c.lineWidth = 1.15;
  c.stroke(hand);
}

export function createWiperArt(canvas, scale) {
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  function layer(w, h, draw, grain = 0) {
    const image = document.createElement('canvas');
    image.width = w * scale;
    image.height = h * scale;
    const ctx = image.getContext('2d');
    ctx.scale(scale, scale);
    draw(ctx);
    if (grain) finish(ctx, image.width, image.height, grain);
    return (x, y, dw = w, dh = h) => c.drawImage(image, x, y, dw, dh);
  }
  const base = layer(width, height, housing, 6);
  const keys = [false, true].map((auto) => layer(114, 68, (ctx) => keycap(ctx, auto), 5));
  const glow = layer(68, 48, light);
  const arm = layer(22, 119, blade, 9);
  const cap = layer(26, 26, pivot, 10);
  const hand = layer(27, 27, cursor);
  const rain = createRain(c, layer);

  return (state) => {
    c.clearRect(0, 0, width, height);
    base(0, 0);
    c.save();
    c.translate(margin, margin);
    for (const [i, depth] of [state.singlePress, state.autoPress].entries()) {
      c.save();
      c.translate(71 + i * 114, 182 + 1.4 * depth);
      c.scale(1 - 0.024 * depth, 1 - 0.036 * depth);
      keys[i](-57, -34);
      if (i && state.glow > 0) {
        c.globalAlpha = state.glow;
        glow(-34, -36.5);
      }
      c.restore();
    }
    c.save();
    c.translate(128, 130.5);
    const angle = bladeAngle(state.age);
    rain(state, angle);
    c.save();
    shadow(c, '#000c', 3, 1.3, 2.3);
    c.rotate(angle);
    arm(-11, -109);
    c.restore();
    cap(-13, -13);
    c.restore();
    if (state.hand?.opacity > 0) {
      c.globalAlpha = state.hand.opacity;
      c.translate(state.hand.x, state.hand.y);
      const size = 1 - 0.1 * (state.singlePress + state.autoPress);
      c.scale(size, size);
      hand(-10, -3);
    }
    c.restore();
  };
}

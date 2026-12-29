import scenesURL from './scenes.webp';
import { cropFor } from './film.js';
import { clamp } from './timeline.js';

export function loadImage(url) {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}
const tau = Math.PI * 2;
function twinkle(g, x, y, size, glow) {
  g.fillStyle = 'rgba(255,255,236,' + glow + ')';
  g.beginPath();
  g.moveTo(x - size, y);
  g.lineTo(x - size * 0.19, y - size * 0.18);
  g.lineTo(x, y - size * 0.94);
  g.lineTo(x + size * 0.17, y - size * 0.15);
  g.lineTo(x + size, y);
  g.lineTo(x + size * 0.2, y + size * 0.19);
  g.lineTo(x, y + size);
  g.lineTo(x - size * 0.16, y + size * 0.2);
  g.fill();
}
function coast(g, t) {
  for (let j = 0; j < 22; j++) {
    const x = 490 + ((57.87 * j) % 225),
      y = 373 + ((99 * j * j + 41 * j) % 126);
    const brightness = Math.pow(0.5 + 0.5 * Math.sin(t * 5.2 + j * 9.1), 3);
    twinkle(g, x, y, 2 + brightness * 10, brightness * 0.98);
  }
  // A flock of gulls against the clouds, on a twelve-second cycle.
  for (let k = 0; k < 4; k++) {
    const time = (t + 12) % 12;
    const x = 760 - time * 58 + k * 36;
    const y = 148 + 21 * Math.sin(time * 0.66 + k * 0.8) + k * 9;
    const wing = Math.sin(t * tau + k * 4.4) * 5;
    g.beginPath();
    g.moveTo(x - 12, y + wing);
    g.quadraticCurveTo(x - 5, y - 7, x, y + 3);
    g.quadraticCurveTo(x + 4, y - 7, x + 12, y + wing);
    g.strokeStyle = 'rgba(22,60,87,.73)';
    g.lineCap = 'round';
    g.lineWidth = 2.5;
    g.stroke();
  }
}
function lake(g, t) {
  for (let i = 0; i < 40; i++) {
    const x = 95 + ((i * 131.45) % 494);
    const y = 504 + ((i * i * 91) % 96);
    const l = 4 + Math.sin(i * 4.2 + t * 5.8) * 3.6;
    g.fillStyle = 'rgba(255,221,171,' + (0.5 + 0.4 * Math.cos(t * 4.3 + i * 17.02)) + ')';
    g.fillRect(x - l, y, l * 2, 1.9);
  }
}
function snow(g, t) {
  for (let j = 0; j < 122; j++) {
    const x = (j * 232.653 + 34 * Math.sin(t * 0.7 + j * 43.13) + 724) % 724;
    const y =
      (((j + 0.38) * 469.73 + (t + 50) * (15 + 32 * (0.5 + 0.5 * Math.sin(j * 3.13)))) % 740) - 7;
    const s = 0.63 + 2.43 * (0.5 + 0.5 * Math.cos(j * 4.54));
    g.fillStyle = 'rgba(255,255,255,' + (0.34 + 0.15 * s) + ')';
    g.beginPath();
    g.arc(x, y, s, 0, tau);
    g.fill();
  }
  for (let i = 0; i < 7; i++)
    twinkle(g, 40 + i * 96, 48 + ((i * 37) % 148), 6.6, 0.62 + 0.38 * Math.sin(i * 8 + t * 2));
}

export async function createExposure() {
  const scenes = await loadImage(scenesURL);
  const effects = [coast, lake, snow];
  return function draw(g, shot, t, progress = 1, offset = 0) {
    const canvas = g.canvas;
    const { x, y, w, h } = cropFor(shot);
    const width = canvas.width,
      height = canvas.height;
    g.save();
    g.translate(offset * width, 0);
    g.beginPath();
    g.rect(0, 0, width, height);
    g.clip();
    if (progress < 1) {
      const fog = g.createLinearGradient(0, 0, width, height);
      fog.addColorStop(0, '#676462');
      fog.addColorStop(0.47, '#514f50');
      fog.addColorStop(1, '#413e42');
      g.fillStyle = fog;
      g.fillRect(0, 0, width, height);
    }
    g.save();
    g.scale(width / w, height / h);
    g.translate(-x, -y);
    g.globalAlpha = clamp(progress * 1.12);
    g.drawImage(scenes, shot.index * 724, 0, 724, 724, 0, 0, 724, 724);
    effects[shot.index](g, t);
    g.restore();
    if (progress < 1) {
      // The leading edge clears before the end still under the rollers.
      const chemical = g.createLinearGradient(0, 0, 0, height);
      const a = clamp(Math.sin(progress * Math.PI));
      chemical.addColorStop(0, 'rgba(255,240,199,' + a * 0.12 + ')');
      chemical.addColorStop(0.58, 'rgba(235,224,211,' + a * 0.62 + ')');
      chemical.addColorStop(1, 'rgba(178,176,172,' + a * 0.75 + ')');
      g.fillStyle = chemical;
      g.fillRect(0, 0, width, height);
    }
    const vignette = g.createRadialGradient(
      width * 0.5,
      height * 0.46,
      width * 0.31,
      width * 0.5,
      height * 0.46,
      width * 0.73
    );
    vignette.addColorStop(0, '#17132800');
    vignette.addColorStop(1, '#18102438');
    g.fillStyle = vignette;
    g.fillRect(0, 0, width, height);
    g.restore();
  };
}

// Save a full, square-edged paper print without the viewfinder overlay.
export function exportPrint(snapshot) {
  const page = document.createElement('canvas');
  page.width = 1024;
  page.height = 988;
  const g = page.getContext('2d');
  g.fillStyle = '#fbfaf4';
  g.fillRect(0, 0, page.width, page.height);
  g.drawImage(snapshot, 56, 60, 912, 700);
  const link = document.createElement('a');
  link.href = page.toDataURL('image/png');
  link.download = 'Instant-' + ['Coast', 'Alps', 'Aurora'][Number(snapshot.dataset.scene)] + '.png';
  link.click();
}

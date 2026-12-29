import { clamp, ramp, mix } from './timeline.js';

export const titles = ['The Coast', 'Above the Alps', 'Northern Lights'];
export function frameFor(index) {
  return { index, zoom: 1, x: 0.5, y: [0.525, 0.418, 0.52][index] };
}

// Stay within the chosen negative, even when zooming near a corner.
export function cropFor(shot) {
  const w = 710 / clamp(shot.zoom, 1, 2.5),
    h = (w * 175) / 228;
  const x = clamp(shot.x * 724 - w / 2, 5, 719 - w),
    y = clamp(shot.y * 724 - h / 2, 5, 719 - h);
  return { x, y, w, h };
}
export function setZoom(shot, amount, fx = 0.5, fy = 0.5) {
  const source = cropFor(shot);
  shot.zoom = clamp(amount, 1, 2.5);
  const dest = cropFor(shot);
  shot.x = (source.x + fx * source.w + (0.5 - fx) * dest.w) / 724;
  shot.y = (source.y + fy * source.h + (0.5 - fy) * dest.h) / 724;
  const adjusted = cropFor(shot);
  shot.x = (adjusted.x + adjusted.w * 0.5) / 724;
  shot.y = (adjusted.y + adjusted.h * 0.5) / 724;
}
export function compose(shot, dx, dy) {
  const { x, y, w, h } = cropFor(shot);
  shot.x = (clamp(x - dx * w, 5, 719 - w) + w / 2) / 724;
  shot.y = (clamp(y - dy * h, 5, 719 - h) + h / 2) / 724;
}

// Fast rollers, then a small bounce after the sheet clears the feed slot.
export function printPose(t, boost = 0) {
  const fed = clamp((t - 0.185) / 0.89);
  const f = mix(fed, ramp(fed, 0, 1), 0.48);
  const clear = Math.max(t - 1.075, 0);
  const develop = ramp(t + boost, 0.86, 2.59);
  const spring = Math.exp(-6.5 * clear) * Math.sin(13.3 * clear);
  return {
    y: 248 * (1 - f) - 25 * ramp(t, 1.035, 1.385) - spring * 13,
    angle: 1.4 * spring,
    bend: 6.8 * Math.sin(f * Math.PI) - 4 * spring,
    develop,
    old: ramp(t, -0.014, 0.55),
    flash: 1 - ramp(t, 0.005, 0.2),
    press: ramp(t, -0.128, 0) * (1 - ramp(t, 0.055, 0.18)),
  };
}
export function filmPreview(t) {
  const i = Math.floor(t / 4) % 3,
    tau = t % 4;
  const exposure = tau - 0.52;
  const move = ramp(tau, 3.48, 3.91);
  const shot = frameFor(i);
  const previous = frameFor((i + 2) % 3);
  const next = frameFor((i + 1) % 3);
  return {
    shot: move === 1 ? next : shot,
    next,
    move: move === 1 ? 0 : move,
    photo: shot,
    previous,
    exposure,
    advance: ramp(tau, 3.29, 3.45) * (1 - ramp(tau, 3.46, 3.61)),
    elapsed: tau,
  };
}

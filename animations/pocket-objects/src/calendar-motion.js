import { clamp, mix, ramp } from './timeline.js';
import { cellWidth, cellHeight, width, height } from './calendar-shape.js';

export const startingDays = [9, 10, 17];
export const center = (day) => ({
  x: (((day - 1) % 7) + 0.5) * cellWidth,
  y: (Math.floor((day - 1) / 7) + 0.5) * cellHeight,
});

export function dateAt(x, y) {
  if (x < 0 || y < 0 || x >= width || y >= height) return 0;
  const day = 1 + Math.floor(x / cellWidth) + 7 * Math.floor(y / cellHeight);
  return day <= 31 ? day : 0;
}

// Sample the whole stroke, even when a fast pointer skips a column between
// events. A stroke either adds or removes days, never toggles on a revisit.
export function paintBetween(a, b, visit) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 24));
  for (let i = 1; i <= n; i++) {
    const x = mix(a.x, b.x, i / n),
      y = mix(a.y, b.y, i / n);
    const day = dateAt(x, y);
    if (day) visit(day, { x, y });
  }
}

export function month(initial = startingDays) {
  return Array.from({ length: 31 }, (_, i) => ({
    on: initial.includes(i + 1),
    from: 0,
    at: -1,
    dx: 0,
    dy: 0,
  }));
}

function sizeAt(cell, t, hover = false) {
  const age = (t - cell.at) * (hover ? 1.7 : 1);
  if (age >= 0.42) return Number(cell.on);
  if (!cell.on) return cell.from * (1 - ramp(age, 0, 0.235));
  // A fast bloom followed by a long, gentle approach to the straight edge.
  const u = age * 22;
  return 1 - (1 - cell.from) * (1 + u) * Math.exp(-u);
}

export function setDay(days, day, on, t, point = center(day), hover = false) {
  const cell = days[day - 1];
  if (!cell || cell.on === on) return;
  cell.from = sizeAt(cell, t, hover);
  cell.on = on;
  cell.at = t;
  const origin = center(day);
  if (on) {
    cell.dx = clamp(point.x - origin.x, -60, 60);
    cell.dy = clamp(point.y - origin.y, -46, 46);
  }
}

export function clearMonth(days, t) {
  for (let day = 1; day <= days.length; day++) setDay(days, day, false, t);
}

export function shapes(days, t, hover = false) {
  return days.map((cell, i) => {
    const size = sizeAt(cell, t, hover);
    if (!size || size === 1) return { size, dx: 0, dy: 0 };
    const offset = (1 - size) ** 2;
    if (cell.on) return { size, dx: cell.dx * offset, dy: cell.dy * offset };
    // Retract towards the surviving mass. Opposite pulls cancel, and
    // clearing the month leaves each island to shrink around its center.
    const right = i % 7 !== 6 && days[i + 1]?.on;
    const left = i % 7 !== 0 && days[i - 1]?.on;
    const x = (right ? 1 : 0) - (left ? 1 : 0);
    const y = (days[i + 7]?.on ? 1 : 0) - (days[i - 7]?.on ? 1 : 0);
    return { size, dx: x * offset * cellWidth * 0.51, dy: y * offset * cellHeight * 0.51 };
  });
}

// Events and pointer waypoints from the one-month example. Date zero is
// Clear. The final stroke returns to the opening selection for the loop.
const events = [
  [0.985, 12, 8, 12],
  [1.69, 11, 10, 11],
  [2.73, 10],
  [3.88, 18, -17, 8],
  [4.08, 19, -41, 16],
  [4.29, 20, -48, 9],
  [4.73, 27, 5, -44],
  [4.98, 26, 42, -7],
  [5.19, 25, 49, 9],
  [6.17, 19],
  [7.745, 0],
  [8.78, 17, -31, 7],
  [8.98, 10, -19, 36],
  [9.24, 9, 44, 6],
];

const path = [
  [0, 1198, 841],
  [0.48, 1198, 841],
  [0.73, 1089, 664],
  [0.91, 907, 485],
  [1.41, 896, 489],
  [1.69, 730, 482],
  [2.35, 731, 483],
  [2.68, 545, 484],
  [3.47, 540, 476],
  [3.88, 704, 624],
  [4.33, 1100, 622],
  [4.56, 1106, 628],
  [4.79, 1077, 762],
  [5.3, 712, 770],
  [5.81, 721, 763],
  [6.17, 900, 620],
  [6.7, 897, 619],
  [7.39, 1234, 160],
  [7.94, 1234, 160],
  [8.57, 520, 625],
  [8.77, 517, 623],
  [9.02, 522, 475],
  [9.34, 370, 476],
  [9.99, 365, 483],
  [10.79, 1198, 841],
  [12, 1198, 841],
];

export function pointerAt(t) {
  const i = path.findIndex(([at]) => at > t);
  if (i < 1) return { x: path[0][1], y: path[0][2] };
  const [a, x, y] = path[i - 1],
    [b, x2, y2] = path[i];
  const u = ramp(t, a, b);
  return { x: mix(x, x2, u), y: mix(y, y2, u) };
}

export function demoAt(t) {
  const days = month();
  for (const [at, day, x = 0, y = 0] of events) {
    if (at > t) break;
    if (!day) clearMonth(days, at);
    else {
      const origin = center(day);
      setDay(days, day, !days[day - 1].on, at, { x: origin.x + x, y: origin.y + y });
    }
  }
  return days;
}

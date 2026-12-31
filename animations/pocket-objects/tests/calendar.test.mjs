import assert from 'node:assert/strict';
import test from 'node:test';
import {
  center,
  clearMonth,
  dateAt,
  demoAt,
  month,
  paintBetween,
  setDay,
  shapes,
} from '../src/calendar-motion.js';
import { createContours, width, height } from '../src/calendar-shape.js';

const trace = createContours();
function outlines(days, t = 1) {
  const loops = [];
  trace(shapes(days, t), {
    moveTo(x, y) {
      loops.push([[x, y]]);
    },
    lineTo(x, y) {
      assert.ok(x > 0 && x < width && y > 0 && y < height);
      loops.at(-1).push([x, y]);
    },
    closePath() {},
  });
  return loops;
}

test('Shared edges fuse, diagonals stay separate and the week does not wrap', () => {
  assert.equal(outlines(month([9, 10, 17])).length, 1);
  assert.equal(outlines(month([9, 17])).length, 2);
  assert.equal(outlines(month([7, 8])).length, 2);
  assert.equal(
    outlines(month([2, 3, 4, 9, 11, 16, 17, 18])).length,
    2,
    'outer boundary and a hole',
  );
  assert.equal(outlines(month(Array.from({ length: 31 }, (_, i) => i + 1))).length, 1);
});

test('A fast sweep fills every crossed date and retracing is idempotent', () => {
  assert.equal(dateAt(width, height), 0);
  assert.equal(dateAt(center(32).x, center(32).y), 0, 'April is inactive');
  const days = month([]);
  const paint = (on) => (day, point) => setDay(days, day, on, 0, point);
  paintBetween(center(1), center(7), paint(true));
  paintBetween(center(7), center(1), paint(true));
  assert.equal(days.filter((d) => d.on).length, 7);
  paintBetween(center(6), center(2), paint(false));
  assert.equal(days.filter((d) => d.on).length, 2);
  assert.equal(outlines(days).length, 2);
});

test('A growing date connects through a narrow bridge that thickens into a straight edge', () => {
  const days = month([9, 11]);
  setDay(days, 10, true, 0);
  assert.equal(outlines(days, 0.04).length, 3);
  function thickness(t) {
    const paths = outlines(days, t);
    assert.equal(paths.length, 1);
    const ys = paths[0].filter(([x]) => Math.abs(x - 360) < 1).map((p) => p[1]);
    return Math.max(...ys) - Math.min(...ys);
  }
  const [neck, growing, solid] = [0.09, 0.15, 0.4].map(thickness);
  assert.ok(0 < neck && neck < growing && growing < solid);
  setDay(days, 10, false, 0.5);
  assert.equal(outlines(days, 0.67).length, 3, 'the center separates into a drop');
  assert.equal(outlines(days, 0.75).length, 2, 'only the two neighbors remain');
});

test('Clear breaks the selection into drops, then the demo loops', () => {
  const days = demoAt(7.6);
  clearMonth(days, 8);
  assert.equal(outlines(days, 8).length, 2);
  assert.equal(outlines(days, 8.17).length, 9);
  assert.equal(outlines(days, 8.25).length, 0);
  assert.deepEqual(outlines(demoAt(12), 12), outlines(demoAt(0), 0));
});

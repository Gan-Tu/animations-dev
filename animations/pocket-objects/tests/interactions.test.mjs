import assert from 'node:assert/strict';
import test from 'node:test';
import { alarmText } from '../src/alarms.js';
import { dayNumber, monthDays } from '../src/months.js';
import { flight, hold, paperDemo, spots, tasks } from '../src/paper-motion.js';
import {
  crossing,
  endTime,
  formatTime,
  morning,
  returnTrip,
  tideAt,
  tideDemo,
} from '../src/tide.js';
import { matchPose, solarPose, switchCue } from '../src/switch-motion.js';

test('Paper crumples at the grab point before clearing the rim and landing in the basket', () => {
  assert.equal(tasks.length, spots.length);
  for (const [done, [x]] of spots.entries()) {
    for (const [grabX, grabY] of [
      [57, 145],
      [305, 648],
      [343, 759],
    ]) {
      const at = (age) => flight({ done, age, x: grabX, y: grabY, enter: 0 });
      const held = at(hold);
      assert.equal(held.fold, 1);
      assert.equal(held.x, grabX);
      assert.equal(held.y, grabY);
      assert.ok(at(1.55).y < 360);
      assert.equal(at(1.55).count, done);
      const after = at(2.5);
      assert.equal(after.x, 200 + x);
      assert.equal(after.count, done + 1);
      assert.equal(after.landed, true);
      assert.equal(at(3.08).tilt, done === 4 ? 1 : 0);
    }
  }
});

test('Paper reel finishes three tasks and loops back to the original sheet', () => {
  assert.deepEqual(
    [0, 2.5, 6.5, 10.4, 12].map((t) => flight(paperDemo(t)).count),
    [2, 3, 4, 5, 2],
  );
  assert.equal(paperDemo(12).index, paperDemo(0).index);
  assert.equal(paperDemo(12).enter, 0);
});

test('Gull Island follows both tide windows across midnight', () => {
  assert.equal(tideAt(morning).high, 1);
  assert.equal(tideAt(crossing - 1).walk, null);
  assert.equal(tideAt(crossing).walk, 0);
  assert.equal(tideAt(crossing + 90).high, 0);
  assert.equal(tideAt(crossing + 180).walk, 1);
  assert.equal(tideAt(crossing + 181).walk, null);
  assert.equal(formatTime(1440), '12:00 AM');
  assert.equal(tideAt(returnTrip).walk, 1);
  assert.equal(tideAt(returnTrip + 90).dark, 1);
  assert.equal(tideAt(endTime).walk, 0);
  assert.equal(tideAt(endTime).subtitle, 'Open until 4:34 AM');
  assert.deepEqual(
    [0, 3, 7, 10, 12].map((t) => tideAt(tideDemo(t)).heading),
    ['Opens at 1:08', 'Walk across', 'Staying over', 'Walk back', 'Opens at 1:08'],
  );
});

test('The solar transition collapses the sun before moving and expands on return', () => {
  assert.equal(solarPose(false, 0).daylight, 1);
  assert.equal(solarPose(false, 0.56).collapse, 1);
  assert.equal(solarPose(false, 2).slide, 0);
  assert.equal(solarPose(true, 0.58).daylight, 0);
  assert.equal(solarPose(true, 2).daylight, 1);
  assert.equal(solarPose(true, 2).slide, 1);
  assert.deepEqual(
    [0, 4, 9, 12].map((t) => switchCue(false, t).on),
    [true, false, true, true],
  );
});

test('The match sparks before ignition, then smokes and gets replaced twice per reel', () => {
  assert.ok(matchPose(true, 0.29).spark > 0);
  assert.equal(matchPose(true, 0.29).burn, 0);
  assert.equal(matchPose(true, 1).burn, 1);
  assert.equal(matchPose(false, 0.35).burn, 0);
  assert.equal(matchPose(false, 0.35).smoke, 1);
  assert.equal(matchPose(false, 0.35).charred, 1);
  assert.equal(matchPose(false, 2).charred, 0);
  assert.equal(matchPose(false, 2).slide, 0);
  for (const t of [0, 0.8, 2, 4, 5.5])
    assert.equal(switchCue(true, t).on, switchCue(true, t + 6).on);
});

test('Alarm shifts and calendar ranges wrap across day and year boundaries', () => {
  assert.equal(alarmText(-5), '11:55 PM');
  assert.equal(alarmText(720), '12:00 PM');
  assert.equal(alarmText(1440), '12:00 AM');
  const january = 2027 * 12;
  assert.equal(dayNumber(january, 3) - dayNumber(january - 1, 31) + 1, 4);
  const february = january + 13;
  assert.equal(monthDays(february).at(-1), dayNumber(february, 29));
});

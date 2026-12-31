# Designing motion people can use

Start with a question someone has about an action. “If I move this, what else moves?” is the question behind [Alarm Shift](https://animation.gan.dev/alarm-shift). The one wheel and three connected times answer it before anyone taps Done. The useful idea travels to any product where a single edit has several consequences.

## What to borrow from the gallery

| Principle | Evidence in the gallery | Apply it elsewhere |
| --- | --- | --- |
| Keep one reference point still | In [Weather Dial](https://animation.gan.dev/weather-dial) the needle stays put as the readings rotate. In [Fare Grid](https://animation.gan.dev/fare-grid) unavailable trips shrink to dots in the same positions. | Keep the axes fixed when filtering a chart. Someone comparing two states can look in the same place. |
| Preserve identity | In [Instant Camera](https://animation.gan.dev/instant-camera) the image in the viewfinder becomes the print. In [Paper Toss](https://animation.gan.dev/paper-toss) the task itself crumples. | The card someone taps in a wallet can become the card they inspect. Retain its color, last four digits and tilt through the move. |
| Show the rule through the material | [Liquid Calendar](https://animation.gan.dev/calendar) joins adjacent cells. Remove the middle and the bridge splits. [Opening Hours](https://animation.gan.dev/opening-hours) brings the handles together at the minimum interval. | Let the seam of a ticket fold when a booking turns into a boarding pass. |
| Let one cause drive several effects | [Window Seat](https://animation.gan.dev/window-seat) ties the aircraft, light angle and seat reflections to the same flight progress. [Windshield Wiper](https://animation.gan.dev/windshield-wiper) clears a droplet when the blade reaches it. | In a lighting control, one dimmer value should drive the bulb, pool of light and shadow contrast. Scrub backward to catch anything that disagrees. |
| Let the hand lead | In [Opening Hours](https://animation.gan.dev/opening-hours) the time changes in half-hour steps. The bubble catches up. [Swinging Passes](https://animation.gan.dev/swinging-passes) carries velocity across reversals. | Move a drag handle with the finger. Let a tag, cable or reflection follow. Keep the value accurate even during a fast reversal. |
| Separate preview, commitment and recovery | [Hold to Delete](https://animation.gan.dev/hold-to-delete) fills over 1.5 seconds and drains in at most about 0.31 seconds on an early release. [Cable Workout](https://animation.gan.dev/workout) counts a rep only after a substantial pull and return. | Let users explore a flight before committing. A confirmed ticket should appear only after confirmation succeeds. In a real product, include failure and retry. |
| Save the surprise for a meaningful moment | In [Birds on a Wire](https://animation.gan.dev/birds-on-a-wire) the flock makes room for the last bird. In [Matchstick](https://animation.gan.dev/matchstick) the flame dies quickly and smoke lingers. | A small physical reaction at the moment a task finishes can reward the action. Never hold a finished task at 99% to land a joke. |

## A practical sequence

1. **Write the rule in one sentence.** “As I ___, ___ follows, ___ stays fixed, and at ___ the control ___.” If the sentence has no useful consequence, a plain state change may be enough.
2. **Sketch three frames.** Rest, halfway and settled. At halfway, can a viewer tell what caused the change and where it is going? At rest, is the outcome readable without replay?
3. **Choose one expressive detail.** A taut line, moving reflection, displaced neighbor or ripple is often enough. Keep labels, alignment and nearby controls calm. Use contrast to direct attention to the active edge.
4. **Give each part its own timing.** Start the response on input. Use direct tracking during a drag, linear motion for measured time, a short ease-out for release and a spring only where weight matters. As a starting point try 120–200 ms for small feedback and 200–300 ms for settling. Adjust by feel and frequency.
5. **Make reversal a first-class action.** Grab it halfway, reverse twice, tap rapidly, release outside and come back. Resume from the visible pose. Keep completion tied to a real event or threshold so a bounce cannot trigger it twice.
6. **Cut for daily use.** A demo can introduce an object with a camera move. A returning user should get the control immediately. Try ten repetitions, then check touch, keyboard and reduced motion. Remove unnecessary movement while preserving the value, focus and outcome.

## Worked example · Tracking a delivery

The customer wants to know how far the package has traveled. In [Parcel Track](https://animation.gan.dev/parcel-track), the map and destination stay still. Moving the timeline drives the van, draws the completed route and highlights the current delivery stage. Reverse direction halfway through a turn and all three should agree. The same approach works for following a train or replaying a recorded run.

## Reusable design brief

> The person is trying to **[task]**. The uncertainty is **[question]**. They **[gesture]** the **[object]**. Keep **[anchor]** fixed. Drive **[consequence]** from **[one value]**. At **[boundary]**, show **[constraint]**. Commit only when **[event]** occurs. If interrupted, **[recovery]**. Add one expressive detail, **[detail]**. For repeated use or reduced motion, keep **[essential feedback]**.

# Animations

[Open the interactive gallery](https://animations-dev-seven.vercel.app/) to try five animations and browse the original CSS exercises. Choose **Try it** to control a scene, or drag the timeline to see how it moves.

[![The animation gallery with a flock of sheep, a tea cup, an instant camera, a claw machine and a pill organizer](docs/gallery.jpg)](https://animations-dev-seven.vercel.app/)

## Interactive scenes

| Open a demo | Try this |
| --- | --- |
| [Counting Sheep](https://animations-dev-seven.vercel.app/counting-sheep) | Tap to add sheep. Help the last one over the fence at 99%, then scatter the flock. |
| [Tea Timer](https://animations-dev-seven.vercel.app/tea-timer) | Pick a tea, stir the liquid and add lemon or milk. Tap the cup to finish. |
| [Instant Camera](https://animations-dev-seven.vercel.app/instant-camera) | Frame an illustrated landscape, press the shutter, shake the print and flip it to save a PNG. |
| [Lucky Claw](https://animations-dev-seven.vercel.app/lucky-claw) | Tap a plush or move the joystick to aim, then press **DROP**. |
| [Pill Organizer](https://animations-dev-seven.vercel.app/pill-organizer) | Tilt the case by dragging. Tap a lid to empty or refill a compartment. |

On a larger screen, use **Show pair** for [Tea & Pills](https://animations-dev-seven.vercel.app/tea-timer?pair) or [Camera & Claw](https://animations-dev-seven.vercel.app/instant-camera?pair). The [standalone sheep loader](https://animations-dev-seven.vercel.app/pocket-objects/sheep.html) plays without the gallery controls.

**Space** pauses or plays the demo when a button is not focused. **R** restarts it or resets the active scene. Reduced motion starts playback paused. The tea and sheep scenes need WebGL 2. The camera uses illustrated landscapes and requires no camera permissions. The loading percentage, timers and pill counts are simulated.

## Exercises

The original [animations.dev](https://animations.dev/) practice collection is still available.

- [Stacked Cards](https://animations-dev-seven.vercel.app/stacked-cards)
- [CSS Transitions](https://animations-dev-seven.vercel.app/css-transitions) includes simple transforms, hover cards, a download arrow and a toast.
- [Keyframe Animations](https://animations-dev-seven.vercel.app/keyframe-animations) includes a text reveal, an orbit and a rotating coin.

## Run locally

With Node.js 22 or 24 and npm installed, run these commands from the repository root.

```sh
cd animations
npm ci
npm run dev
```

Visit [localhost:3000](http://localhost:3000). See the [development guide](animations/README.md) for the source layout, tests and production build.

## Credits

The tea and organizer are web interpretations of [Rehan Ahmed’s interaction study](https://x.com/rehanxahmed/status/2137625132889997430). Counting Sheep takes inspiration from [Rohan Gotwal’s sheep loader](https://x.com/rohangotwal/status/2137534045320086006). Instant Camera and Lucky Claw are original concepts. The scenes run in real time. The camera housing, illustrated landscapes, tea leaves and plush textures use generated artwork.

[MIT license](LICENSE)

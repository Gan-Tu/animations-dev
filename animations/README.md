# Animation gallery development

[Live gallery](https://animations-dev-seven.vercel.app/) · [Demo links and controls](../README.md)

The Next.js App Router serves the gallery and the original exercises. The gallery shows still previews of 38 demos. Next.js rewrites each scene URL to one of two standalone players built with esbuild. The seven motion studies share a player with a **Play all** sequence. The other 31 demos use a player with a seekable timeline. Each player loads in its own document when a visitor opens a scene.

## Commands

Run these commands inside `animations/` with Node.js 22 or 24 and npm.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the versions recorded in the lockfile. |
| `npm run dev` | Build both players and start Next.js at [localhost:3000](http://localhost:3000). |
| `npm run build:objects` | Rebuild the players after editing their source. Reload the open page to see the change. |
| `npm test` | Test timelines, animation loops, interactions and reduced-motion behavior. |
| `npm run build` | Bundle the players and create the production Next.js build. |
| `npm start` | Serve that production build locally. |

## Source map

- [Homepage](src/app/page.js) and [gallery styles](src/app/page.module.css) control the previews and exercise links.
- [Catalog](pocket-objects/catalog.mjs) supplies the names and slugs for the homepage, [route configuration](next.config.mjs) and players. The `studies` order sets the number keys. The first six entries in `demos` form three desktop pairs. The homepage arranges previews independently of these controls.
- [Bundler](pocket-objects/build.mjs) writes both players, the standalone sheep loader, content-hashed assets and dependency licenses to `public/pocket-objects/`. Git ignores these generated files. The gallery thumbnails in [public/previews](public/previews/) are checked in as `<slug>.jpg`.
- [Share metadata](share.mjs) uses `https://animation.gan.dev` and a 1200 × 630 JPEG in [public/share](public/share/) for each page. The bundler gives each scene its own HTML file so link previews work without JavaScript. Add the scene description in [metadata.mjs](pocket-objects/metadata.mjs) and save the image as `<slug>.jpg`. Full and paired views use the preview for the primary URL.

## Product interactions

The four [product scenes](pocket-objects/src/products/) combine a [React control layer](pocket-objects/src/products/stage.jsx) with Canvas 2D illustrations. Each scene defines its timeline, manual state, controls and drawing routine. Native buttons and range inputs use the same coordinates as the illustration. The player loads each scene on demand. The [motion guide](../docs/motion-guide.md) covers the interaction principles and a reusable design brief.

## Illustrated objects

The [original player](pocket-objects/src/main.js) advances a seekable clock. It defaults to 12 seconds, with scene-specific durations in the catalog. Manual mode gives each scene its own state. The [source directory](pocket-objects/src/) holds the editable HTML, styles, JavaScript, shaders and artwork. The illustrated objects, interactive controls, calendars, weather dial, switches, pinball and six animated loaders share this player.

| Scene | Implementation |
| --- | --- |
| [Tea Timer](pocket-objects/src/tea.js) | A [GLSL water shader](pocket-objects/src/water.glsl) traces swirling currents backward through time. Three.js renders the sachet, lemon and milk jug. |
| [Pill Organizer](pocket-objects/src/pills.js) | CSS rotates the hinged lids. A fixed-step simulation moves capsules and tablets beneath them. |
| [Instant Camera](pocket-objects/src/camera.js) | A canvas freezes the illustrated view at exposure time. The paper feeds out, develops, turns over and exports a bordered PNG. |
| [Lucky Claw](pocket-objects/src/claw.js) | Canvas draws the cabinet and mechanical claw. Joystick position determines which toy is captured. |
| [Paper Toss](pocket-objects/src/paper.js) | A textured sheet folds into a ball around the pointer. A [timed arc](pocket-objects/src/paper-motion.js) carries it into a tapered wire basket. |
| [Gull Island](pocket-objects/src/island.js) | A [shader](pocket-objects/src/island.glsl) floods the sandbar and shifts the light as the [tide clock](pocket-objects/src/tide.js) advances. |
| [Cable Workout](pocket-objects/src/workout.js) | A [canvas machine](pocket-objects/src/workout-art.js) moves the selected plates and grip by the same distance. The [motion model](pocket-objects/src/workout-motion.js) counts returned pulls and tracks sets in memory. Use the arrow keys on the pin and Enter on the grip. |

## Interactive controls

[Alarm Shift](pocket-objects/src/alarms.js), [Window Seat](pocket-objects/src/cabin.js), [Month Wheel](pocket-objects/src/months.js), [Circular Widgets](pocket-objects/src/widgets.js), [Opening Hours](pocket-objects/src/hours.js), [Fare Grid](pocket-objects/src/fares.js) and [Hold to Delete](pocket-objects/src/hold.js) use the [shared interaction helper](pocket-objects/src/instruments.js). A gesture takes control at the visible frame. **Try it** and **Reset** start from each scene’s initial state. All seven run locally with simulated data.

The player uses the Web Share API when available and falls back to copying the link. Localhost links stay local for review. Published pages use the canonical scene URL.

## Liquid Calendar

[Liquid Calendar](pocket-objects/src/calendar.js) overlays 31 native buttons on a canvas. The [motion model](pocket-objects/src/calendar-motion.js) handles date selection and the March 2027 demo. The [contour renderer](pocket-objects/src/calendar-shape.js) traces a shared boundary around neighboring dates as they grow and shrink.

## Weather Dial

The [weather widget](pocket-objects/src/weather.js) places five interactive readings on a rotating scale. [Dial motion](pocket-objects/src/weather-motion.js) keeps the needle fixed while the readings move past it and the temperature rolls to the selected value.

## Animated switches

[Windshield Wiper](pocket-objects/src/wiper.js) uses a [cosine curve](pocket-objects/src/wiper-motion.js) to turn the blade. The [rain layer](pocket-objects/src/wiper-rain.js) calculates when the blade last crossed each droplet so you can scrub the 8.8-second loop in either direction. In [full view](https://animation.gan.dev/windshield-wiper?full), tap the left button for one sweep or **Auto** for repeated sweeps.

[Playful Switches](pocket-objects/src/faces.js) pairs two independent controls with a shared [timeline](pocket-objects/src/faces-motion.js) and [canvas illustrations](pocket-objects/src/faces-art.js). Delete and Undo affect only the animation.

[Solar Switch](pocket-objects/src/solar.glsl) and [Matchstick](pocket-objects/src/match.glsl) combine procedural shaders with a canvas particle layer. The [switch controller](pocket-objects/src/switch.js) and [motion functions](pocket-objects/src/switch-motion.js) drive both timeline scrubbing and manual input. Open `/solar-switch?full` or `/matchstick?full` to hide the controls.

## Elastic Pinball

[Elastic Pinball](pocket-objects/src/pinball.js) uses the same [fixed-step simulation](pocket-objects/src/pinball-motion.js) for timeline playback and live play. The [canvas renderer](pocket-objects/src/pinball-art.js) stretches the cabinet on hard side shots. Use the two buttons or the left and right arrow keys to work the flippers.

## Motion studies

[Player entry](pocket-objects/src/studies.js) · [HTML template](pocket-objects/src/studies.html) · [Scene modules](pocket-objects/src/studies/)

The seven silent studies take inspiration from [@N01ennn’s 0toAI video](https://x.com/N01ennn/status/2137739225508221076). **Play all** runs the sequence in keyboard order. Each study has a direct route and a **Gallery** link.

| Key | Route | Implementation |
| --- | --- | --- |
| 1 | `/swinging-passes` | A [spring simulation](pocket-objects/src/studies/motion.mjs) drives the hanging badges and book covers. This study requires WebGL 2. |
| 2 | `/isometric-path` | Selecting a platform sends a wave through the [isometric scene](pocket-objects/src/studies/assembly.js). |
| 3 | `/bookshelf` | Each [book](pocket-objects/src/studies/shelf.js) pivots around its spine as it leaves the shelf. |
| 4 | `/floating-cards` | The [print deck](pocket-objects/src/studies/float.js) responds to pointer movement and swipes. |
| 5 | `/unboxing` | The [cartons](pocket-objects/src/studies/boxes.js) have hinged lids, side flaps and paper inserts. |
| 6 | `/assembly` | The [connected modules](pocket-objects/src/studies/assembly.js) share drawing routines with Isometric Path. |
| 7 | `/network` | The [network](pocket-objects/src/studies/network.js) supports dragging nodes, panning and pinch zoom. |

For a quick check, open [Bookshelf without controls](http://localhost:3000/bookshelf?full) and press **H** to restore the controls. Use **1–7** to switch studies, **←** or **→** to select and **Enter** to interact. **R** restarts the current study, **Space** toggles playback and **A** starts or stops the sequence.

## Animated loaders

| Scene | Implementation |
| --- | --- |
| [Birds on a Wire](pocket-objects/src/birds.js) | A 9.75-second [flight sequence](pocket-objects/src/bird-motion.js) drives the perches and deflection of the wire. The [bird models](pocket-objects/src/bird-model.js) use articulated wings and [instanced down](pocket-objects/src/down.glsl). |
| [Runaway Sushi](pocket-objects/src/sushi.js) | Three.js draws the individual rice grains, glazed plates and conveyor. The [catch test](pocket-objects/src/sushi-motion.js) accounts for the time the chopsticks take to close. |
| [Beam Me Up](pocket-objects/src/ufo.js) | Canvas 2D draws the stars, pasture and tractor beam. The [flight sequence](pocket-objects/src/ufo-motion.js) adapts to the order in which the player chooses the cows. |
| [Spin Cycle](pocket-objects/src/laundry.js) | A [Three.js washer](pocket-objects/src/laundry-art.js) with a rotating drum and hinged glass door launches a sock. Drag the drum to wind the cycle forward. |
| [Good Boy](pocket-objects/src/good-boy.js) | An [articulated retriever](pocket-objects/src/retriever.js) carries a branch through a wooden arch. The [choreography](pocket-objects/src/dog-motion.js) controls the impacts, head tilt, camera and stick clearance. |
| [Counting Sheep](pocket-objects/src/sheep.js) | Three.js models with articulated limbs, wool strands, a grass bed, a moving orthographic camera and instanced tufts. [Flock choreography](pocket-objects/src/flock.js) controls the jump timing and counter. |

### Loader controls

The loaders accept `?full` on their regular routes to hide the player. Counting Sheep also has its original standalone page at `/pocket-objects/sheep.html`. Tab to the scene and press Enter to interact. The left and right arrows aim the sushi chopsticks and saucer. For Good Boy, press an arrow repeatedly to turn the stick or press Enter to offer a treat. For Spin Cycle, repeated taps or Enter work in place of circular drags.

## Exercise previews

The homepage links directly to eight exercises. Each preview uses CSS and inline SVG, responds to hover and keyboard focus, and disables transitions when reduced motion is enabled.

- [Stacked Cards](src/app/stacked-cards/)
- CSS transitions include [Simple Transform](src/app/css-transitions/simple-transform/), [Card Hover](src/app/css-transitions/card-hover/), [Download Arrow](src/app/css-transitions/download-arrow/) and [Toast](src/app/css-transitions/toast/).
- Keyframes include [Text Reveal](src/app/keyframe-animations/text-reveal/), [Orbit Animation](src/app/keyframe-animations/orbit-animation/) and [Rotating Coin](src/app/keyframe-animations/rotating-coin/).

## Deployment

The Vercel project `animations-dev` builds from this directory on the `main` branch. Use the Next.js preset and the package’s `npm run build` script so the player assets are generated before Next.js packages the site. No application secrets are required.

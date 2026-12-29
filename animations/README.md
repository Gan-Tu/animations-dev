# Animation gallery development

[Live gallery](https://animations-dev-seven.vercel.app/) · [Demo links and controls](../README.md)

The Next.js App Router serves the gallery and the original exercises. The nine interactive scenes share a standalone web player built with esbuild. Next.js rewrites each scene URL to that player, keeping its full-screen styles separate from the rest of the site. The homepage uses stills from the scenes. A scene’s JavaScript and artwork load when the scene opens.

## Commands

Run these commands inside `animations/` with Node.js 22 or 24 and npm.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the versions recorded in the lockfile. |
| `npm run dev` | Build the player and start Next.js at [localhost:3000](http://localhost:3000). |
| `npm run build:objects` | Rebuild the player after editing its source. Reload the open page to see the change. |
| `npm test` | Test the player timelines, animation loops, interactions and reduced-motion behavior. |
| `npm run build` | Bundle the player and create the production Next.js build. |
| `npm start` | Serve that production build locally. |

## Source map

- [Homepage](src/app/page.js) and [gallery styles](src/app/page.module.css) control the previews and exercise links.
- [Catalog](pocket-objects/catalog.mjs) supplies the scene names and slugs to the homepage, [route configuration](next.config.mjs) and [player](pocket-objects/src/main.js). The first two entries and the next two entries form the desktop pairs.
- [Player templates and scenes](pocket-objects/src/) hold the editable HTML, styles, JavaScript, shaders and artwork. The player advances a seekable 12-second clock. Manual mode gives each scene its own state.
- [Bundler](pocket-objects/build.mjs) writes the player, the standalone sheep loader, content-hashed assets and dependency licenses to `public/pocket-objects/`. Git ignores these generated files. The gallery thumbnails in [public/previews](public/previews/) are checked in.

| Scene | Implementation |
| --- | --- |
| [Runaway Sushi](pocket-objects/src/sushi.js) | Three.js draws the individual rice grains, glazed plates and conveyor. The [catch test](pocket-objects/src/sushi-motion.js) accounts for the time the chopsticks take to close. |
| [Beam Me Up](pocket-objects/src/ufo.js) | Canvas 2D draws the stars, pasture and tractor beam. The [flight sequence](pocket-objects/src/ufo-motion.js) adapts to the order in which the player chooses the cows. |
| [Spin Cycle](pocket-objects/src/laundry.js) | A [Three.js washer](pocket-objects/src/laundry-art.js) with a rotating drum and hinged glass door launches a sock. Drag the drum to wind the cycle forward. |
| [Good Boy](pocket-objects/src/good-boy.js) | An [articulated retriever](pocket-objects/src/retriever.js) carries a branch through a wooden arch. The [choreography](pocket-objects/src/dog-motion.js) controls the impacts, head tilt, camera and stick clearance. |
| [Counting Sheep](pocket-objects/src/sheep.js) | Three.js models with articulated limbs, wool strands, a grass bed, a moving orthographic camera and instanced tufts. [Flock choreography](pocket-objects/src/flock.js) controls the jump timing and counter. |
| [Tea Timer](pocket-objects/src/tea.js) | A [GLSL water shader](pocket-objects/src/water.glsl) traces swirling currents backward through time. Three.js renders the sachet, lemon and milk jug. |
| [Instant Camera](pocket-objects/src/camera.js) | A canvas freezes the illustrated view at exposure time. The paper feeds out, develops, turns over and exports a bordered PNG. |
| [Lucky Claw](pocket-objects/src/claw.js) | Canvas draws the cabinet and mechanical claw. Joystick position determines which toy is captured. |
| [Pill Organizer](pocket-objects/src/pills.js) | CSS rotates the hinged lids. A fixed-step simulation moves capsules and tablets beneath them. |

## Player controls

The four newer loaders accept `?full` on their regular routes to hide the player. Counting Sheep also has its original standalone page at `/pocket-objects/sheep.html`. Tab to the scene and press Enter to interact. The left and right arrows aim the sushi chopsticks and saucer. For Good Boy, press an arrow repeatedly to turn the stick or press Enter to offer a treat. For Spin Cycle, repeated taps or Enter work in place of circular drags.

## Deployment

The Vercel project `animations-dev` builds from this directory on the `main` branch. Use the Next.js preset and the package’s `npm run build` script so the player assets are generated before Next.js packages the site. No application secrets are required.

# Animation gallery development

[Live gallery](https://animations-dev-seven.vercel.app/) · [Demo links and controls](../README.md)

The Next.js App Router serves the gallery and the original exercises. The five interactive scenes share a standalone web player built with esbuild. Next.js rewrites each scene URL to that player, keeping its full-screen styles separate from the rest of the site. The homepage uses stills from the scenes. A scene’s JavaScript and artwork load when the scene opens.

## Commands

Run these commands inside `animations/` with Node.js 22 or 24 and npm.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the versions recorded in the lockfile. |
| `npm run dev` | Build the player and start Next.js at [localhost:3000](http://localhost:3000). |
| `npm run build:objects` | Rebuild the player after editing its source. Reload the open page to see the change. |
| `npm test` | Test the tea timeline, organizer lids, camera framing, print development and sheep choreography. |
| `npm run build` | Bundle the player and create the production Next.js build. |
| `npm start` | Serve that production build locally. |

## Source map

- [Homepage](src/app/page.js) and [gallery styles](src/app/page.module.css) control the previews and exercise links.
- [Catalog](pocket-objects/catalog.mjs) supplies the scene names and slugs to the homepage, [route configuration](next.config.mjs) and [player](pocket-objects/src/main.js). The first two entries and the next two entries form the desktop pairs.
- [Player templates and scenes](pocket-objects/src/) hold the editable HTML, styles, JavaScript, shaders and artwork. The player advances a seekable 12-second clock. Manual mode gives each scene its own state.
- [Bundler](pocket-objects/build.mjs) writes the player, the bare sheep loader, content-hashed assets and dependency licenses to `public/pocket-objects/`. Git ignores these generated files. The gallery thumbnails in [public/previews](public/previews/) are checked in.

| Scene | Implementation |
| --- | --- |
| [Counting Sheep](pocket-objects/src/sheep.js) | Three.js models with articulated limbs, wool strands, a grass bed, a moving orthographic camera and instanced tufts. [Flock choreography](pocket-objects/src/flock.js) controls the jump timing and counter. |
| [Tea Timer](pocket-objects/src/tea.js) | A [GLSL water shader](pocket-objects/src/water.glsl) traces swirling currents backward through time. Three.js renders the sachet, lemon and milk jug. |
| [Instant Camera](pocket-objects/src/camera.js) | A canvas freezes the illustrated view at exposure time. The paper feeds out, develops, turns over and exports a bordered PNG. |
| [Lucky Claw](pocket-objects/src/claw.js) | Canvas draws the cabinet and mechanical claw. Joystick position determines which toy is captured. |
| [Pill Organizer](pocket-objects/src/pills.js) | CSS rotates the hinged lids. A fixed-step simulation moves capsules and tablets beneath them. |

## Deployment

The Vercel project `animations-dev` builds from this directory on the `main` branch. Use the Next.js preset and the package’s `npm run build` script so the player assets are generated before Next.js packages the site. No application secrets are required.

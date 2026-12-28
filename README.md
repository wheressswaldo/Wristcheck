# Wristcheck

[Try on a watch](https://wheressswaldo.github.io/Wristcheck/)

Interactive 3D wrist shots of real watches, from Casio, Seiko and Swatch to Rolex, Omega and Patek Philippe. Choose a wrist size, skin tone, outfit and scene. Drag to rotate the wrist and scroll or pinch to zoom. Each scene controls its own lighting.

![A Rolex Submariner on the wrist at golden hour, with the watch list on the right](docs/screenshots/desktop.jpg)

| ![Close-up of a Patek Philippe Nautilus on a yacht](docs/screenshots/close-up.jpg) | ![A Cartier Tank with a dress shirt at a Paris café](docs/screenshots/paris-cafe.jpg) |
| --- | --- |
| ![The underside of the wrist, showing the clasp of a Datejust](docs/screenshots/clasp.jpg) | ![An Omega Seamaster glowing at night](docs/screenshots/night.jpg) |

On a phone, the controls sit below the watch:

| Watches | Wrist size | Scenes |
| --- | --- | --- |
| <img src="docs/screenshots/phone-watches.jpg" alt="Choosing a watch on a phone" width="250"> | <img src="docs/screenshots/phone-wrist.jpg" alt="Setting the wrist size on a phone" width="250"> | <img src="docs/screenshots/phone-scenes.jpg" alt="Choosing a scene on a phone" width="250"> |

Watches stand at ten past ten until you switch on Local time. Then they show the time in your time zone, and the date and weekday turn to today. [src/clock.ts](src/clock.ts) turns the hands, and [src/time.ts](src/time.ts) corrects the device's clock by the clock of the server that hosts the site.

This independent visual study estimates fit. Dimensions and finishes are approximate. No affiliation with any of the brands.

## Project layout

- [src/](src/) contains the viewer, catalogue, wrist rotation and scene code.
- [src/ui/](src/ui/) contains the interface, its icons and the bundled Archivo font (SIL Open Font License).
- [src/catalog/](src/catalog/) lists the watches, one file per brand.
- [src/arm/](src/arm/) contains the arm, skin, outfits and sleeves.
- [src/watches/](src/watches/) contains shared geometry, materials and dial lettering, and the watch models in `models/`.
- [public/](public/) holds the arm, sleeves, textures and scene photos.
- [tests/](tests/) contains the unit tests and browser checks.
- [scripts/](scripts/) contains the catalogue review, Blender and publishing tools.
- [AGENTS.md](AGENTS.md) tells coding agents how to add, check and publish a watch. `CLAUDE.md` and `GEMINI.md` only point to it.
- [docs/WATCH-MODELLING.md](docs/WATCH-MODELLING.md) covers the universal watch modelling workflow, engineering rules, and automated checks; [docs/WATCH-REVIEW.md](docs/WATCH-REVIEW.md) is the per-watch review template; [docs/WATCH-CATALOGUE.md](docs/WATCH-CATALOGUE.md) holds dimensions and notes for existing watches.

## Local development

Use Node.js 24. Run `npm ci` and `npm run dev`. Run `npm test` for fit, camera, frame rate, band and clock checks. Run `npm run build` to create the static site in `dist/`. With Chrome installed, run `node tests/preview.mjs` after building for a browser smoke test. Run `node tests/scale.mjs` after changing the catalogue code or the watch list: it adds 3,000 stand-in watches and fails if the first load or the controls suffer. Run `node tests/swap.mjs` after changing the swap animation, a bracelet or a clasp: it takes every watch off and puts it on, in a wide window and on a phone, and fails if a band flies up or passes through the wrist, a watch gets stuck and holds up the hand, or the hand goes missing. Run `node tests/still.mjs` after changing how the viewer draws: it lets the hands run on a resting wrist and fails if that leaves lines or old hands in the picture. For the swap test, set `SPEED` (1 to 3), `CM` (wrist size), `VIEW` (window size, such as `390x844`) `WAIT` (milliseconds that a watch takes to load) or `ONLY` (one watch) to narrow it.

Add `?fps` to the address, before any `#`, to see the frame rate on a device. Its Test button turns the wrist, steps through the views and changes the watch, then lists the frame rate of each. [src/pace.ts](src/pace.ts) leaves out the extra pixels of moving pictures when a device falls behind, but never draws below the screen's own resolution: the watch has to stay sharp while it turns, so the frame rate gives way instead. A wrist at rest is always drawn in full.

After pushing source changes to main, run `npm run deploy` to test, build and publish the static files to the gh-pages branch.

## Assets

The arms use the realistic male and female bodies in the [Human Base Meshes](https://www.blender.org/download/demo-files/#assets) bundle by Blender Studio, released under CC0. Their skin, hair, bones, knit textures and draped sleeves are made by the Python scripts in [scripts/arm/](scripts/arm/), which need Blender's `bpy` module.

The daylight scene uses [Autumn Park](https://polyhaven.com/a/autumn_park) and the shirts use [Stretch Poplin](https://polyhaven.com/a/stretch_poplin), both from Poly Haven under CC0.

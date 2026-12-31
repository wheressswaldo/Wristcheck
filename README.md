# Wristchecker

[Try on a watch](https://wheressswaldo.github.io/Wristchecker/)

Interactive 3D wrist shots of real watches: more than 130 of them from 40 brands, from Casio, Seiko and Swatch to Rolex, Omega and Patek Philippe. New ones are added all the time. Pick a watch, set your wrist size and see how it wears.

![A Rolex Submariner on the wrist at golden hour, with the watch list on the right](docs/screenshots/desktop.jpg)

## What you can do

- **Find a watch.** Search, filter by brand and case size, and switch between sizes of the same model. Each shows its US retail price.
- **Match your wrist.** Set its size in inches or centimeters and see how much room the watch leaves.
- **Make the arm yours.** Choose a man's or woman's arm, six skin tones, arm hair or nail color, and a sleeve in several colors.
- **Change the setting.** 100 scenes with their own lighting, including a yacht deck, a Paris café and a night scene that shows the lume.
- **Watch it being changed.** The other hand opens the clasp, takes the watch off and puts the next one on, at 1x, 2x or 3x speed. You can turn this off.
- **Look closely.** Drag to turn the wrist, scroll or pinch to zoom, jump to the front, close-up, side or clasp view, or let it turn slowly. Double-click or double-tap to face front again.
- **Tell the time.** Watches stand at ten past ten until you switch on Local time. Then they show the time in your time zone, and the date and weekday turn to today.
- **Keep and share.** Save a photo, hide the controls, or copy the address to link to the watch you are wearing. Your choices are remembered on your device.

![The other hand opening the clasp of a Submariner and taking it off](docs/screenshots/watch-change.jpg)

| ![Close-up of a Patek Philippe Nautilus on a yacht](docs/screenshots/close-up.jpg) | ![A Cartier Tank Louis with a dress shirt at a Paris café](docs/screenshots/paris-cafe.jpg) |
| --- | --- |
| ![The underside of the wrist, showing the clasp of a Datejust](docs/screenshots/clasp.jpg) | ![An Omega Seamaster glowing at night](docs/screenshots/night.jpg) |

![A Cartier Panthère on a woman's wrist in a Kyoto garden](docs/screenshots/female.jpg)

On a phone, the controls sit below the watch:

| Watches | Wrist size | Scenes |
| --- | --- | --- |
| <img src="docs/screenshots/phone-watches.jpg" alt="Choosing a watch on a phone" width="250"> | <img src="docs/screenshots/phone-wrist.jpg" alt="Setting the wrist size on a phone" width="250"> | <img src="docs/screenshots/phone-scenes.jpg" alt="Choosing a scene on a phone" width="250"> |

This independent visual study estimates fit. Dimensions and finishes are approximate. No affiliation with any of the brands.

## Project layout

- [src/](src/) contains the viewer, catalogue, wrist rotation and scene code.
- [src/ui/](src/ui/) contains the interface, its icons and the bundled Archivo font (SIL Open Font License).
- [src/catalog/](src/catalog/) lists the watches, one file per brand.
- [src/arm/](src/arm/) contains the arms, skin, outfits and sleeves.
- [src/watches/](src/watches/) contains shared geometry, materials and dial lettering, and the watch models in `models/`.
- The watch change is timed in [src/swap.ts](src/swap.ts), with the fingers placed by [src/grip.ts](src/grip.ts). [src/clock.ts](src/clock.ts) turns the hands, and [src/time.ts](src/time.ts) corrects the device's clock by the clock of the server that hosts the site.
- [facts/](facts/) holds the measurements of the real watches that the automatic checks compare each model with.
- [public/](public/) holds the arm, sleeves, textures and scene photos.
- [tests/](tests/) contains the unit tests and browser checks.
- [scripts/](scripts/) contains the catalogue review, Blender and publishing tools.
- [AGENTS.md](AGENTS.md) tells coding agents how to add, check and publish a watch. `CLAUDE.md` and `GEMINI.md` only point to it.
- [docs/WATCH-CHEATSHEET.md](docs/WATCH-CHEATSHEET.md) is the short version for adding a watch; [docs/WATCH-MODELLING.md](docs/WATCH-MODELLING.md) covers the universal watch modelling workflow, engineering rules, and automated checks; [docs/WATCH-REVIEW.md](docs/WATCH-REVIEW.md) is the per-watch review template; [docs/WATCH-CATALOGUE.md](docs/WATCH-CATALOGUE.md) holds dimensions and notes for existing watches.

## Local development

Use Node.js 24. Run `npm ci` and `npm run dev`. Run `npm test` for fit, camera, frame rate, band and clock checks. Run `npm run build` to create the static site in `dist/`. With Chrome installed, run `node scripts/check-watch.mjs <id>` to run every check for one watch. After changing the app, run `node tests/preview.mjs` after building for a browser smoke test (`SHOTS=1` saves pictures). Run `node tests/scale.mjs` after changing the catalogue code or the watch list: it adds 3,000 stand-in watches and fails if the first load or the controls suffer. Run `node tests/swap.mjs` after changing the swap animation, a bracelet or a clasp: it takes every watch off and puts it on, in a wide window and on a phone, and fails if a band flies up or passes through the wrist, a watch gets stuck and holds up the hand, or the hand goes missing. Run `node tests/still.mjs` after changing how the viewer draws: it lets the hands run on a resting wrist and fails if that leaves lines or old hands in the picture. For the swap test, set `SPEED` (1 to 3), `CM` (wrist size), `VIEW` (window size, such as `390x844`) `WAIT` (milliseconds that a watch takes to load) or `ONLY` (one watch) to narrow it.

Add `?fps` to the address, before any `#`, to see the frame rate on a device. Its Test button turns the wrist, steps through the views and changes the watch, then lists the frame rate of each. [src/pace.ts](src/pace.ts) leaves out the extra pixels of moving pictures when a device falls behind, but never draws below the screen's own resolution: the watch has to stay sharp while it turns, so the frame rate gives way instead. A wrist at rest is always drawn in full.

After pushing source changes to main, run `npm run deploy` to test, build and publish the static files to the gh-pages branch.

## Assets

The arms use the realistic male and female bodies in the [Human Base Meshes](https://www.blender.org/download/demo-files/#assets) bundle by Blender Studio, released under CC0. Their skin, hair, bones, knit textures and draped sleeves are made by the Python scripts in [scripts/arm/](scripts/arm/), which need Blender's `bpy` module.

The daylight scene uses [Autumn Park](https://polyhaven.com/a/autumn_park), the Shanghai Bund, St Peter's Square, Italian piazza and Moonlit golf scenes are cut from [Shanghai Bund](https://polyhaven.com/a/shanghai_bund), [St. Peter's Square Night](https://polyhaven.com/a/st_peters_square_night), [Vignaioli Night](https://polyhaven.com/a/vignaioli_night) and [Moonlit Golf](https://polyhaven.com/a/moonlit_golf), and the shirts use [Stretch Poplin](https://polyhaven.com/a/stretch_poplin), both from Poly Haven under CC0.

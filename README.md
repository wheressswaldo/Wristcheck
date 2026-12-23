# Wristcheck

[Try on a watch](https://wheressswaldo.github.io/Wristcheck/)

Interactive 3D wrist shots of the Submariner and Submariner Date. Choose a wrist size, skin tone, outfit and scene. Drag to rotate the wrist and scroll or pinch to zoom. Each scene controls its own lighting.

This independent visual study estimates fit. Dimensions and finishes are approximate. No affiliation with Rolex.

## Project layout

- [src/](src/) contains the viewer, catalogue, wrist fit and scene code.
- [src/watches/](src/watches/) contains the watch models, shared geometry, materials and dial lettering.
- [public/](public/) holds hand meshes, textures and the hand license.
- [tests/](tests/) contains the unit tests and browser checks.
- [scripts/](scripts/) contains the catalogue review, Blender and publishing tools.
- [docs/WATCH-MODELLING.md](docs/WATCH-MODELLING.md) covers the universal watch modelling workflow, engineering rules, and automated checks; [docs/WATCH-REVIEW.md](docs/WATCH-REVIEW.md) is the per-watch review template; [docs/WATCH-CATALOGUE.md](docs/WATCH-CATALOGUE.md) holds dimensions and notes for existing watches.

## Local development

Use Node.js 24. Run `npm ci` and `npm run dev`. Run `npm test` for fit and camera checks. Run `npm run build` to create the static site in `dist/`. With Chrome installed, run `node tests/preview.mjs` after building for a browser smoke test.

After pushing source changes to main, run `npm run deploy` to test, build and publish the static files to the gh-pages branch.

## Assets

The hand poses are derived from the [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles) generic left hand under the [MIT license](public/hand-license.txt). Run `blender -b --factory-startup -P scripts/hand.py` to rebuild the poses.

The scene and fabric textures use [Yaris Interior Garage](https://polyhaven.com/a/yaris_interior_garage), [Autumn Park](https://polyhaven.com/a/autumn_park), [Brick Pavement 03](https://polyhaven.com/a/brick_pavement_03), [Knitted Fleece](https://polyhaven.com/a/knitted_fleece) and [Rough Linen](https://polyhaven.com/a/rough_linen) from Poly Haven under CC0.

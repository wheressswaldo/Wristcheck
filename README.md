# Wristcheck

[Try on a watch](https://wheressswaldo.github.io/Wristcheck/)

Interactive 3D wrist shots of the Submariner and Submariner Date. Choose a wrist size, skin tone, outfit and scene. Drag to rotate the wrist and scroll or pinch to zoom. Each scene controls its own lighting.

This independent visual study estimates fit. Dimensions and finishes are approximate. No affiliation with Rolex.

## Local development

Use Node.js 24. Run `npm ci` and `npm run dev`. Run `npm test` for fit and camera checks. Run `npm run build` to create the static site in `dist/`. With Chrome installed, run `node preview.mjs` after building for a browser smoke test.

After pushing source changes to main, run `npm run deploy` to test, build and publish the static files to the gh-pages branch.

## Assets

The hand poses are derived from the [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles) generic left hand under the [MIT license](public/hand-license.txt). Run `blender -b --factory-startup -P hand.py` to rebuild the poses.

The scene textures use [Yaris Interior Garage](https://polyhaven.com/a/yaris_interior_garage), [Autumn Park](https://polyhaven.com/a/autumn_park) and [Brick Pavement 03](https://polyhaven.com/a/brick_pavement_03) from Poly Haven under CC0.

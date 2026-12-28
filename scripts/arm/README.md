# The arm and its sleeves

These scripts make `public/arm.bin`, `public/hair.bin`, `public/sleeve-*.bin`, `public/skin-*.webp` and the knit textures. You only need them to change the shape, skin, hair or clothes. Poses, colours and sizes are set in [src/arm/](../../src/arm/).

## Run them

1. Use Python 3.13 and run `pip install bpy numpy scipy pillow`. `bpy` is Blender as a Python module.
2. Download the [Human Base Meshes](https://www.blender.org/download/demo-files/#assets) bundle (CC0) and unpack it.
3. Run `python scripts/arm/build.py path/to/human_base_meshes_bundle.blend`.

For `public/arm-female.bin` and `public/skin-female-*.webp`, run `python scripts/arm/build.py path/to/human_base_meshes_bundle.blend --female` with bundle v1.4.0. This extracts `GEO-body_female_realistic` and binds a separate skeleton. The finger positions in `joints-female.json` are estimates from corresponding landmarks on the two sculpts. The bodies share the UV layout and sleeves. Each sculpt gets its own normal, tint and mask maps so the vein relief can vary independently of pores and creases. The wrist ellipse stays fixed for a given circumference. The female hand tapers beyond the band. The export uses the atlas to find each nail bed, fits the plate to the width and tip of the finger, and binds it to the distal bone. The `_NAIL` attribute is zero on skin and ranges from 0.5 to 1 on the plate, marking the natural free edge. The female shader uses this attribute for polish. Nail dimensions and the hand taper are visual estimates.

The files between the steps go to `scripts/arm/work/`, so you can run a single step again after a change. Don't commit that folder. `ARM_WORK` and `ARM_PUBLIC` set other folders, which lets you compare a new arm with the current one.

## Steps

| Script | What it does |
| --- | --- |
| `extract.py` | Cuts the left arm out of the body and lays it along X, in millimetres |
| `rig.py` | Places the bones and shares the skin out between them |
| `atlas.py` | Lays out the texture and records which place on the arm each pixel shows |
| `skin.py` | Paints pores, creases, veins, nails and palm |
| `hair.py` | Grows the hairs |
| `export.py` | Writes `arm.glb` |
| `knit.py` | Draws the knit and rib textures from loops of yarn |
| `drape.py` | Drapes one sleeve over the arm with Blender's cloth simulation |
| `tailor.py` | Gives a draped sleeve its cuff, hem, ribs or stitches, and shade |
| `pack.py` | Writes `sleeves.bin` |
| `squeeze.py` | Splits `arm.glb` and `sleeves.bin` into the files that the app loads, compressed without loss |

`shape.py` turns the sculpture into the arm of the app, and `common.py` holds paths and helpers. `joints.json` holds the finger joints in the coordinates of the sculpture.

## Space

X runs along the forearm toward the fingers, Z out of the back of the hand, and the thumb is at -Y. The bracelet sits at X = 0 on an exact ellipse. Its half width is 29.5 mm and its depth is 0.72 of its width.

## After a change

- The poses in `src/arm/rig.ts` and the grips of the swap animation depend on the shape of the hand. Check both.
- Look at the arm from the Side view and at every step of the rotation, not only from above.
- `shape.py` raises the hand to the line of the forearm. `atlas.py` leaves that out, because the masks in `skin.py` use the places of the sculpted hand.

The two `cloth-cotton` textures are not made here. They come from [Stretch Poplin](https://polyhaven.com/a/stretch_poplin) by Poly Haven (CC0).

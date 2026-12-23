# Watch Modelling & Review Guide

Universal workflow and engineering checklist for modelling any new watch in Wristcheck. Existing watch dimensions, photo sources, and model-specific quirks live separately in [WATCH-CATALOGUE.md](WATCH-CATALOGUE.md). Per-watch review sheets are generated from [WATCH-REVIEW.md](WATCH-REVIEW.md).

---

## 1. End-to-End Workflow for Any New Watch

### Step 1 — Collect and verify references for the exact SKU
- Record the exact reference number, case size, dial/bezel/band variant, and what distinguishes it from sibling models or other sizes.
- Gather straight-on official product shots (for measurements and typography), side profiles (for thickness, lug droop, underside tuck, and crystal height), three-quarter angles (for bevels, end-links, and reflections), wrist shots (for apparent size and real-light reflections — never for measuring print, because perspective distorts layout), and macro close-ups of dial, bezel, and bracelet.
- **Reject mismatched photos.** Verify the date position, seconds hand, bezel markings, and dial text before measuring from any image; search results routinely mix up references and complications. Keep private or working photos local (`*.local.*`, `sources/`, `reviews.local/`).

### Step 2 — Measure before modelling
- **Measure every size independently.** Never assume smaller or larger sizes of the same model scale linearly — bezel width, date placement, texture pitch, lug length, and band taper often change per size.
- **Use a consistent dimension datum.** Exclude crowns, pushers, projecting guards, and magnifiers from case width. Measure total height from the caseback to the top of the crystal (and note if lug tips drop below the caseback).
- **Measure in mm from straight-on photos.** Divide known case width (mm) by pixel width to measure bezel OD, visible dial opening, case length, lug/attachment width, first visible band width, taper, subdial radii/centres, and window positions directly in the dial plane.
- **Separate facts from estimates.** Keep published or caliper-measured dimensions explicitly separate from visual estimates (corner radii, local slopes, texture scale, colour tint, reflection strength) in the review record.

### Step 3 — Build silhouette first, then details
- Check recognisability with the brand name mentally hidden: verify case outline, bezel-to-dial ratio, lug sweep, crown/pusher profile, total height, and underside tuck before polishing micro-details.
- Add the watch to [catalog.ts](../src/catalog.ts) with an accurate `pinionHeight` and `beatRate` (`28800`, `21600`, `'continuous'` or `null`), the `case` width, length and height, a `title` (the everyday name, brand first, on one line), the `metal` in plain words, and a `caption` of two short lines for the picker (about 13 letters each, and different from every other watch). Then add it to the `watches` table in [index.ts](../src/watches/index.ts). A catalogue entry without a builder is a type error.

### Step 4 — Generate a per-watch review pack and compare against photos
Run the single-watch review command:

```sh
node scripts/review-watches.mjs --watch <catalogue-id>
```

This creates a local folder under `reviews.local/<id>-*/` containing:
- `dial.png` — 2160 × 2160 px at a 38.4 mm span (10× the pixel density of overview tiles).
- `fit.png` — Front, Angle, Profile, Lugs, Strap end and Clasp at the minimum, default (17 cm) and maximum wrist sizes.
- `review.md` — copied from [WATCH-REVIEW.md](WATCH-REVIEW.md) with `Status **Pending comparison**`.

Distinguish three separate states: **render generated**, **visual/runtime check**, and **photo comparison completed**. A passing test or clean contact sheet cannot establish visual accuracy. Leave `Status` as **Pending comparison** until the exact variant's renders have been compared side-by-side against verified photos.

### Step 5 — Refresh thumbnails, check shared code, and run gates
- Run `node scripts/review-watches.mjs --thumbnails` to generate `public/watches/<id>.webp` and commit the affected WebP file(s).
- If you modified shared geometry, materials, lettering, or bracelet code, save a baseline first and recheck every other model that uses that code.
- Check the watch at phone and desktop sizes, search for the full reference in the picker, and verify PNG export.
- Run `npm test`, `npm run build`, and `node tests/preview.mjs`.
- Record the verified dimensions, photo sources, and any model-specific quirks in [WATCH-CATALOGUE.md](WATCH-CATALOGUE.md).

---

## 2. Dial, Layout & Typography Review (10×)

1. **Match the visible openings.** Align the pinions and scale the visible dial edges of the straight-on photo and `dial.png` to the same width and height (excluding bezel, crystal seal, and concealed texture edges). Check both axes on non-round watches. Compare at wrist size first to catch a cramped centre or oversized numeral band.
2. **Measure layout as % of the visible opening.** Record minute/railway track span, numeral/marker height, wordmark width, line heights, and offsets from the pinion on both photo and render. Record actual differences and fix proportional errors before tuning colour or lighting.
3. **Inspect clockwise at 10×.** Start at 12 and move clockwise around `dial.png` beside a high-resolution reference crop (enlarging a low-resolution photo cannot recover missing detail):
   - Numeral strokes, slant, serifs, thick-to-thin transitions, spacing, and corner joins. On rectangular/shaped dials, align serifs along each side and shear off-center numerals toward the pinion; verify `IIII` vs `IV`, inverted lower numerals, and micro-signatures.
   - Minute divisions, flush rail terminations (no strokes protruding past either rail edge), and clearance between tracks, markers, and text.
   - Every date/day aperture, bevelled frame, marker facet, hand tip reach, counter scale, and relief groove.
   - **Six o'clock transcription.** Transcribe the complete inscription verbatim, checking baseline curvature, spacing, and clearance from the ticks. Never substitute a case number for a dial code. If markings are unreadable in available photos, find a clearer photo or record them as **open** in `review.md`.
4. **Recheck hand positions and movement.** Inspect a second hand position whenever a hand covers text or a counter. Tag the true running-seconds group with `name = 'seconds-hand'` and `userData.baseAngle` (on chronographs, tag the running-seconds subdial while parking the central chrono hand at 12).
5. **Typography and canvas pitfalls.**
   - Use [dial-print.ts](../src/watches/dial-print.ts) for measured letterforms. Verify every required character exists in a glyph set before sharing it, and use a dedicated outline for distinctive wordmarks.
   - Skip omitted minute marks *before* saving or rotating the 2D canvas context so an early loop exit never shifts subsequent dial text.
   - Keep the dial plate, printed ink, and 3D reflective applied furniture separate; verify that heavy dial textures (waffle, tapisserie, hobnail, sunburst) do not swallow thin printed strokes.

---

## 3. Geometry & Construction Rules

### Cases, Lugs & Bezels
- **Cut dial openings cleanly.** Parameterize flat case top decks radially from the aperture outward, cap lathe/polar case cylinders strictly below `dialZ`, and start solid inner lug walls (`x = ±lugW/2`) outside the dial perimeter (`yWallStart = sqrt((R * 1.02)^2 - xIn^2)`), never at `y = 0`. On cases whose lug deck sits above `dialZ`, an unclipped inner lug wall slices two vertical lines across the dial.
- **Avoid inward bevel shrinkage on `ExtrudeGeometry`.** `ExtrudeGeometry` with `bevelSize > 0` expands outer edges outward *and* inner holes inward, shrinking the dial opening and inflating outer contours. Subtract bevel allowance or build outer chamfers and inner crystal seats explicitly with `grid()` / `polar()` at exact radii. Re-measure finished mesh dimensions after any width or bevel change.
- **Trace flanks, guards, and underside.** Sculpted crown guards should be smooth integrated swells with concave scallops rather than rectangular blocks attached to the flank. Measure full height from caseback to crystal; a thin-looking case often owes as much to underside tuck and lug droop as to total height.
- **Curved and polygonal bezels/decks.** On polygonal bezels, bow the sides consistently across gasket, skirt, and top, roll both bevel edges, and sample circular dial apertures independently of bezel screw positions. Subdivide long triangles before bending a polished deck: for a drop of `k * y^2`, add `2 * k * y * nz` to `ny`, normalize, and tilt screws by the local slope so diagonal shading stripes never appear on triangle boundaries.
- **Crowns, pushers, and crystal seats.**
  - Stop crown flutes/knurling at the grip and give the face a separate smooth cap; never cut flutes deeper than the local radius (which folds the mesh through its axis).
  - Restrict bezel fluting or coin-edging to the skirt and turn the insert and inner crystal seat separately so the crystal has a continuous circular edge. Use a single glass surface rather than stacking a second mirror ring that creates competing highlights.
  - Set `rotation.order = 'ZYX'` when orienting `+Z` radial cylinders (such as angled chronograph pushers) via `ry = pi/2` then `rz = angle`, since Three.js defaults to `'XYZ'`.
- **Recessed registers and shared height datum.** Cut real apertures for recessed subdials, seat each register below the main dial, and project dial coordinates consistently across recessed surfaces. Keep caseback, dial, hand tips, screw heads, and crystal on one common height datum; update `pinionHeight` in [catalog.ts](../src/catalog.ts) whenever the hand stack moves.
- **Normals, seams, and mirroring.**
  - Weld `polar()` / lathe seam normals by averaging `u = 0` and `u = 1` vertex normals at each profile height to eliminate vertical reflection pinches at 12 o'clock. Match adjacent segment counts on thin concentric parts.
  - Check face winding with a one-sided material; a two-sided mirror hides reversed faces.
  - Never mirror organic or procedural geometry with negative scale (`scale.set(-1, 1, 1)`), which flips winding and creates Rorschach symmetry on organic textures. Emit signed vertex coordinates directly.

### Bracelets, Straps & End-Links
- **Solid end links.** The end link starts hidden under the bezel (`start`) and follows the lugs (`top`) before it bends down to the first link. It has to fill the space between the lugs at every wrist size, with no skin showing from the strap end.
- **Staggered rows.** `buildBracelet` clips each row to the band, so a row that trails by half a link starts and ends with a half link. Set `lag` on the column instead of writing another loop.
- **Start from the shared band builders** (section 4). Each link is one continuous surface with rolled ends, so its highlight moves the way it does on the real bracelet. A flat plate over a rounded core shows a bright line where the two meet.
- **Integrated bracelets and straps.** Trace the visible outer surface around the wrist with `integratedCurve`, place each hinge along that curve, and offset the link centre inward along its local normal. A tilted link's top shifts horizontally by `0.5 * thickness * sin(tilt)` — align tongues and notches at that visible surface. Inspect the first three seams at minimum, default (17 cm), and maximum wrist sizes.
- **Multi-size wrap checks.** Inspect the full wrap at minimum, default, and maximum wrists for skin showing through hinges, links clipping into the wrist, detached straps, or rigid overhang. Preserve measured case dimensions even when lugs extend beyond a small wrist.

---

## 4. Shared Builders

One unit is a millimetre. X runs across the watch toward the crown, Y toward 12 o'clock and Z away from the wrist. The caseback rests at Z = 0. `a` and `b` are the half axes of the wrist.

| File | What it gives you |
| --- | --- |
| [geometry.ts](../src/watches/geometry.ts) | `grid`, `polar`, `slab`, `facets`, `coin`, `wire` and `put` for cases, bezels, hands and markers |
| [case.ts](../src/watches/case.ts) | `buildLugs` and `crownGuard`. They cover round cases with separate lugs |
| [links.ts](../src/watches/links.ts) | `Links` collects link geometry into one mesh per material. `BandPath` places links around the wrist |
| [bracelet.ts](../src/watches/bracelet.ts) | `buildBracelet` for rows of links, `buildPlates` for links that span the full width |
| [bracelet-styles.ts](../src/watches/bracelet-styles.ts) | Finished bracelets: Oyster, Jubilee, President, riveted, Moonwatch, Grand Seiko, PRX, Royal Oak, Santos |
| [strap.ts](../src/watches/strap.ts) | Leather and rubber straps with buckle, pin, keepers, holes and tail |
| [clasp.ts](../src/watches/clasp.ts) | `ClaspSpace` and `Piece` for clasps with hinged parts, and every finished clasp |
| [metal.ts](../src/watches/metal.ts), [materials.ts](../src/watches/materials.ts) | Metals, ceramic, crystal, lume and leather |
| [reflections.ts](../src/reflections.ts) | The studio that metals reflect. A change here affects every watch |

**Wrist size.** Build the band inside `fitBand(root, a, b, build)`. The app then calls `refit` for a new wrist size and rebuilds the band alone. Nothing outside that callback may depend on `a` or `b`.

**Band layout.** The swap animation bends bands and opens clasps, so every band has the same structure:

- Groups `band-12` and `band-6`, each with its `BandPath` in `userData.path`. `band-6` is modelled like `band-12` and turned 180° about Z.
- A `station` attribute on every vertex: millimetres along the path, constant within a link, by row on a strap and 0 on an end link. The builders write it.
- A group `clasp` whose moving children are named `clasp-cover`, `clasp-lock`, `clasp-link`, `clasp-base` or `buckle-pin`. Each has its origin on its hinge and turns about X. `userData.open` is the open angle and `userData.half` is the side it stays on.
- Release buttons are meshes named `pusher`, with `userData.side` as -1 or 1. They push in along X.
- `clasp.userData.fold` lists the pins of the folding blades from the 12 o'clock side to the 6 o'clock side, in the closed position. Two blades fold under a cover. A clasp that parts in the middle has a centre plate, which also carries `clasp-base`, and a blade at each end. The animation draws the blades.
- A strap has no `fold`. Its buckle, pin and keepers sit on the 12 o'clock half and the holes on the 6 o'clock half.

**Clasps.** Use macro photos of the closed clasp from outside for its length, steps, engraving and buttons. A clasp hides part of the band on each side, which its `half` states. Links under it are left out, because their edges would show through the cover.

---

## 5. Materials, Lighting, Lume & Anti-Aliasing

- **Flat dial furniture.** Flat hands and markers share one normal, so they flip between dark grey and white as a whole. Give them the `hand` finish, which tilts the normals slightly outward and lets a highlight sweep across.
- **Brushing.** `satin` brushes along the bracelet and `satinAcross` along X. The shader spreads the reflection across the grain and fades the lines once they are finer than a pixel. Do not add a brushed texture on top.
- **Alloys.** Pick the alloy and finish with `metal(alloy, finish)` from [metal.ts](../src/watches/metal.ts). Reuse an existing alloy, so solid gold and two-tone models match. Judge colour on a brushed face, in the default wearing pose as well as at an angle, and in the Studio and Bright daylight scenes.

| Material | Code | Used for |
| --- | --- | --- |
| Stainless steel | `metal('steel', …)` | Every steel model |
| White gold | `metal('whiteGold', …)` | Fluted bezels on steel Rolex models |
| High-intensity titanium | `metal('titanium', …)` | Grand Seiko, PRX 38 |
| Rolex 18k yellow gold | `metal('yellowGold', …)` | Day-Date 36 and yellow Rolesor |
| Rolex 18k Everose gold | `metal('everose', …)` | Day-Date 40, Root Beer |
| Patek Philippe 18k rose gold | `metal('roseGold', …)` | Calatrava 6119R |
| Gilt | `metal('gilt', …)`, `MAT.giltHand` | Black Bay markers and hands |
| Heat-blued steel | `MAT.bluedHand` | Tank, Santos, Snowflake seconds hand |
| Black PVD | `MAT.pvd` | PRX Carbon |
| Ceramic or anodised aluminium | `ceramic(color, upper)` | Bezel inserts. The second colour covers the upper half |
| **Rolex Chromalight (icy blue)** | `MAT.chromalight`, `MAT.lumeBlue` | Day `0xeaf2f0` → Night `0x94f3ff` / emissive `0x1cd4ff`. |
| **BGW9 Super-LumiNova (cyan)** | `MAT.lumeCyan` | Day `0xeaf1ed` → Night `0x9cf8ff` / emissive `0x2ce6f0` (Tissot PRX). |
| **C3 / green Super-LumiNova** | `MAT.lumeGreen`, `MAT.creamLume` | Bright white/vintage cream day → green night glow (`0x46ff52` / `0x48ff62`). |

- **Lighting-reactive discs and 3D lume.** Make all date/day discs lighting-reactive (`MeshStandardMaterial`) so they dim naturally in Evening lounge and Night scenes instead of glowing in the dark. Match lume colour and placement to the reference (zero lume on non-lumed dress watches), and model every luminous feature (dots, tips, pips) as 3D geometry with a lume material, not 2D dial paint alone.
- **Diagnosing moving highlights.** The viewer uses multisampling with 4-sample subpixel SSAA during idle mechanical ticks and 8-sample subpixel SSAA on settled views, captures, and review sheets. Compare moving and settled frames at identical zoom while rotating a few degrees each way:
  - A persistent polygon points to the outline geometry.
  - A single vertical pinch points to unwelded seam normals.
  - White flecks that disappear after settling come from subpixel polished edges (hands, marker rims, crystal seat, centre links), unresolved grain, or overlapping surfaces. Filter reflected light strips using screen-space derivatives so strips thinner than one pixel lose intensity smoothly.

---

## 6. Automated Checks & Commands

Run from the project root with Chrome installed and a Node version that imports TypeScript directly:

```sh
npm test
npm run build
node tests/preview.mjs
node scripts/review-watches.mjs --watch <catalogue-id>
```

| Command | What it enforces automatically |
| --- | --- |
| `npm test` | Catalogue structure, unique IDs, valid `pinionHeight` / `beatRate`, matching `public/watches/<id>.webp` thumbnails, dial viewport centring, and wrist circumference geometry. |
| `npm run build` | TypeScript compilation (`tsc --noEmit`) and production Vite bundle (`dist/`). |
| `node tests/preview.mjs` | Headless Chromium smoke test across desktop, mobile, picker search, scenes, and PNG export with zero page, console, or WebGL errors. |
| `node scripts/review-watches.mjs --watch <id>` | Generates `reviews.local/<id>-*/dial.png`, `fit.png`, and `review.md` (**Pending comparison**) and checks the built 3D mesh for a live `seconds-hand` (when `beatRate !== null`), finite vertex positions (no `NaN`), and non-negative scales. |
| `node scripts/review-watches.mjs [cm]` | Full-catalogue comparison sheets (`review-<cm>-<view>.local.png`) for cross-model and regression checks. |
| `node scripts/review-watches.mjs --check [id …]` | Bands, clasp and seconds hand present, finite vertices, no negative scales, and nothing sinking into a 13, 17 or 22 cm wrist. |
| `node scripts/review-watches.mjs --thumbnails [id …]` | Regenerates picker WebP thumbnails under `public/watches/`. |

Inspect every view in `fit.png` and `dial.png` before marking a review complete:

| View | What to verify |
| --- | --- |
| **Front** | Silhouette, bezel-to-dial ratio, lug shape, crown/pusher angles, dial layout, typography, subdial/date placement, hand proportions. |
| **Three-quarter** | End-link fit against case and inner lug walls, bracelet link seams (zero stagger gaps), brushed vs. polished contrast, crystal glare. |
| **Side profile** | Total thickness, caseback contact on wrist, downward lug droop, crown/pusher clearance, crystal dome/box height. |
| **Strap end** | Underside tuck, support blocks under end-links, zero skin gaps from the strap side. |
| **10× dial** | Clockwise glyph, track, marker, aperture, relief, and exact six o'clock transcription against a high-res photo. |
| **Multi-size & scenes** | Min, 17 cm, and max wrist wrap; lighting presets (daylight, evening, night/lume); phone and desktop framing. |

GitHub Pages serves `origin/gh-pages`, so run `npm run deploy` after pushing to `main` to publish live updates.

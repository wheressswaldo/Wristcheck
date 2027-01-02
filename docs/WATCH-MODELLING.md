# Watch Modelling & Review Guide

Universal workflow and engineering checklist for modelling any new watch in Wristchecker. Existing watch dimensions, photo sources, and model-specific quirks live separately in [WATCH-CATALOGUE.md](WATCH-CATALOGUE.md). Per-watch review sheets are generated from [WATCH-REVIEW.md](WATCH-REVIEW.md).

---

## 1. End-to-End Workflow for Any New Watch

### Step 1 — Collect and verify references for the exact SKU
- Record the exact reference number, case size, dial/bezel/band variant, and what distinguishes it from sibling models or other sizes.
- **A tilted macro is often the best source for the dial.** The five-minute ticks lie on one circle in the plane of the dial, so `scripts/straighten.py` turns a macro into a straight picture at 60 px/mm when you give it their middles. Read markers, hands and print there, and take only outline and bezel from the front photo. Parts above the dial shift by a tenth of a millimetre. On a blue dial trace the red channel of the photo, where the dial is black: that separates framed numerals and print even in the bright part of a sunray.
- **Find out how the clasp opens.** On a strap, look up whether that exact reference is sold with a pin buckle or a deployant: from the front they look the same, and one model line can have both. Put it under `clasp` in the facts with its source. For a deployant, find a photo of the open clasp, and note how often it folds and whether it has buttons. See [How clasps open](#how-clasps-open).
- Gather straight-on official product shots (for measurements and typography), side profiles (for thickness, lug droop, underside tuck, and crystal height), three-quarter angles (for bevels, end-links, and reflections), wrist shots (for apparent size and real-light reflections — never for measuring print, because perspective distorts layout), and macro close-ups of dial, bezel, and bracelet.
- **Look for the bare dial.** Some makers show the dial without hands and crystal for their configurators. Text, tracks and registers measured there need no guess about what a hand covers. Rolex calls it `raw-dial`, see the [catalogue](WATCH-CATALOGUE.md).
- **Cover every part before you model it.** Collect: straight-on front (2000 px or more), dial macro, 9 o'clock profile, crown side, three-quarter from above and from below, first links, clasp closed and open, clasp engraving, caseback, and one wrist shot. A part without a photo is a guess, so write it down as one.
- **Keep a photo index.** Save the photos in one local folder with a short README: what each file shows, its exact reference, its source link, and for the front photo the pinion position and pixels per mm. Mark photos of sibling models and use them for shape hints only. Dealer and auction sites often show macros that the maker does not.
- **Product pages hold more than they show.** Tissot, Grand Seiko, Rolex and Patek link the front, profile, back and details as separate files in the page source. A picture of the head without its bracelet shows the end of the case, which no other view does. Dealers that run on Shopify list every full-size photo of a product at its address with `.json` added. Casio's photos lose their size limit when the `.transform/…` ending is removed.
- **More places to look.** `images.europeanwatch.com` shows an exact reference from the front, back, both sides and at the clasp. For a watch that entered the GPHG prize, gphg.org has the maker's own pictures, up to 8000 px and often with the whole band laid flat, which gives every link width. The [catalogue](WATCH-CATALOGUE.md) names the sources that worked for each brand, so read a sibling's notes first.
- **No straight-on photo?** Discontinued watches often have only oblique ones. `python3 scripts/straighten.py` turns a sharp oblique photo into a straight one from a few marks that lie on circles (markers on the dial, bars on the bezel), and corrects bezel and dial apart. Save the result as `reviews.local/photos/<id>.png`, set `tilted` in `front`, and write the marks in the catalogue.
- **A straight photo in which the watch leans** only needs turning. Put the degrees under `turn` in `front` of the facts, and count `x` and `y` in the turned photo.
- **Many maker photos look down on the watch by 5 to 12°.** The minute circle is then a little flatter than wide, and dial, bezel and lugs have different middles along Y. Put `stretch` (width over height of a circle on the dial) under `front` in the facts, count `x` and `y` in the stretched photo, and divide all lengths along Y by the same factor.
- **Reject mismatched photos.** Verify the date position, seconds hand, bezel markings, and dial text before measuring from any image; search results routinely mix up references and complications. Keep working photos in `reviews.local/` or name them `*.local.*`, which git ignores.

### Step 2 — Measure before modelling
- **Measure every size independently.** Never assume smaller or larger sizes of the same model scale linearly — bezel width, date placement, texture pitch, lug length, and band taper often change per size.
- **Use a consistent dimension datum.** Exclude crowns, pushers, projecting guards, and magnifiers from case width. Measure total height from the caseback to the top of the crystal (and note if lug tips drop below the caseback).
- **Measure in mm from straight-on photos.** Divide the width in pixels by the known width in mm. This is the `scale` for `--pair`. Divide other pixel distances by it to measure bezel OD, visible dial opening, case length, lug/attachment width, first visible band width, taper, subdial radii/centres, and window positions directly in the dial plane.
- **Know what the published size measures.** Some makers measure an octagonal or cushion case across the diagonal (the Nautilus: 10 to 4 o'clock) and leave out the crown. Scale the photo by the true definition, then check it against a second known size.
- **Print too small to trace?** Below about 25 px per mm a traced word loses the holes in its letters. Measure the box of each letter instead and fit the outlines of a free font of the same style into the boxes, as in `reverso-tribute-print.ts`.
- **A ring of numerals between track circles.** Before tracing, make a black copy of the photo that keeps only the print colour inside the numerals' annulus, then trace it in one box. Lines, hands and counters stay out.
- **Print behind a hand.** Mend the photo before you trace it. Paint blue hands in the color of the dial, take the hidden half from a second photo at the same scale, or paste the same digit from another numeral.
- **Luminous numerals in a metal rim.** Both are pale in a photo. Trace the lume from red minus blue, where only the lume stands out, and the rim from the brightness, as in `fifty-fathoms-print.ts`. If the pen of the numerals is even, draw its middle line over the photo and widen it twice, once for the lume and once for the rim (`aquanaut-print.ts`): corners stay clean at 30 px/mm. Look into the hooks of 6 and 9, where the rim can close by mistake.
- **Print that hardly stands out.** For grey print on a black dial, stretch the contrast and enlarge the photo three times before you trace it. For colored print, such as red or teal on black, trace a picture of the brightest color channel.
- **Engraved patterns.** Unroll the dial photo around the pinion. The arches and the distance between the rings of a guilloché can then be read at once.
- **Check the scale of `measure-watch.py`** against a second known size. A soft shadow on a white background can make it take the case for wider than it is. Then lay a mm grid over the photo by hand.
- **Undo a sideways camera.** If the front photo shows one flank, deeper parts are shifted toward it. Compare the middle of the dial print, the bezel and the case with the pinion, and take each shift back. Give the middle of the dial print as `x` in the facts, so that the check compares the dial.
- **A tilted product photo gives the heights.** Once the tilt is known, the sideways shift between two centres (bezel, dial, pinion) divided by its tangent is their difference in height. On the Duro, 8° and 0.5 mm put the dial 3.4 mm below the insert.
- **Read the tilt from the photo.** On a front photo, compare the middle of the dial, the pinion, the bezel and the ends of the case: parts at different heights shift by the tangent of the tilt, and lengths shrink by its cosine.
- **Cancel camera tilt.** Measure the 12 and 6 o'clock sides separately and use their average. A front photo also foreshortens links that curve away, so read their length from a photo of the closed clasp.
- **A sibling can carry the ruler.** Makers place versions of one model in the same picture. When the exact reference is only shown small, measure on a sibling's larger picture, then lay both over each other to confirm.
- **Unroll the bezel.** Sample the photo by angle and radius, so that each ring becomes a straight band. Read the radius of every edge there and average it over the turn.
- **Check a rotating bezel against the dial.** Compare the pearl and several five-minute marks with the dial ticks. If they all shift by the same angle, measure the insert from its own zero. Keep the dial upright.
- **Read a profile at its own scale.** A crown and lug tips stand nearer to the camera than the bezel and look larger. Scale by the published height, then check the length against the front photo.
- **Unroll shapes that are not round.** Compare radius against angle for the photo and the render. This shows a 0.3 mm error at a corner that a side-by-side view hides.
- **Separate facts from estimates.** Keep published or caliper-measured dimensions explicitly separate from visual estimates (corner radii, local slopes, texture scale, colour tint, reflection strength) in the review record.

- **Write the sizes down first.** Put them in `facts/<id>.json` before you build, see [section 6](#facts). The checks compare the model with this file, so numbers copied from the model would prove nothing.

### Step 3 — Build silhouette first, then details
- Check recognisability with the brand name mentally hidden: verify case outline, bezel-to-dial ratio, lug sweep, crown/pusher profile, total height, and underside tuck before polishing micro-details.
- Create `src/watches/models/<name>.ts` that exports `models`, a table from catalogue id to `(a, b) => Group`. Versions of one watch share a file. Start from the closest relative in section 4.
- Add an entry to the file of its brand in [src/catalog/](../src/catalog/), and name the file of its builder in `model`. A new brand is a new file there. A new `type` needs a name in `src/ui/watches.ts`. The first watch of another type in a brand also needs that type in the brand's line of `tests/fit.test.mjs`, if it has one. Give an accurate `pinionHeight` and `beatRate` (`28800`, `25200`, `21600`, `19800`, `3600` for quartz and digital, `'continuous'` or `null`), the `case` width, length and height, a `title` (the everyday name, brand first, on one line), the `metal` in plain words, and a `caption`, the name in the picker. The caption is the model without brand or color (`Speedmaster`), or the nickname if collectors really use one (`Batman`), in about 13 characters, 18 at most with spaces. No two watches may share a caption. When a model comes in several sizes, put the size in each one's caption, also in the one already there (`Aqua Terra 38`, `Aqua Terra 41`). When the size is the same too, add what sets them apart (`Submariner Date`). If that is too long, shorten the model the way collectors do (`OP 41` for Oyster Perpetual 41). `npm test` checks both rules. Add the US retail `price` from the brand's own site, or the price at release if the watch is no longer made. Note the source in section 2 of [WATCH-CATALOGUE.md](WATCH-CATALOGUE.md).
- Paint textures only with `canvasTex`, and use seeded random numbers. Textures are freed two watches after they were worn and painted again when needed, so the same code has to give the same picture. A pattern that takes more than a tenth of a second goes in [pattern-math.ts](../src/watches/pattern-math.ts), and the model file exports `prepare` to have it made in the background.
- Brands sort themselves from A to Z in the picker. Make the thumbnail before you run `npm test`, which checks that it exists.

### Step 4 — Compare with the photos

```sh
node scripts/review-watches.mjs --watch <id>
node scripts/review-watches.mjs --pair <id> front.jpg x=976 y=982 scale=31.4 span=30
node scripts/review-watches.mjs --look <id> front angle clasp -.6:-1.2:20:0:6
```

- `--watch` creates `reviews.local/<id>-*/` with `dial.png` (2160 px, 38.4 mm), `fit.png` (six views at the minimum, default and maximum wrist) and `review.md`, copied from [WATCH-REVIEW.md](WATCH-REVIEW.md).
- `--pair` puts a straight-on photo and the model side by side at one scale. `x` and `y` are the pinion in photo pixels and `scale` is pixels per mm. Move with `down` and `right` in mm.
- `--look` takes close-ups from half a metre away, like a product photo, so sizes in a close-up stay true. A view is one of `front wear angle profile left links inside back clasp` or `roll:tilt:span:down:right`, with roll and tilt in radians and the rest in mm. Use at most six views per call. Options: `cm=17`, `span=50`, `px=900`, `bare` to hide the arm, `head` to hide the arm and the band (for the caseback), `lens=1` for the app's own camera, and `scene=0` to `scene=5` for Studio, Porsche 911, Bright daylight, Golden hour, Evening lounge and Night.
- All pictures go to `reviews.local/`.

A passing test or a clean contact sheet does not establish accuracy. Leave `Status` as **Pending comparison** until the renders have been compared with verified photos.

### Step 5 — Run the checks, then have it reviewed

```sh
node scripts/validate-watch.mjs <id>
```

It takes 10 to 30 seconds and says PASS, LOOK or FAIL with reasons. Fix every FAIL. For a LOOK, open `reviews.local/validation/<id>.jpg`, where the doubtful places are framed in the photo and in the model. Fix the model, or put the finding under `accepted` in the facts with the reason. Ask the owner only when the picture does not settle it. Run it again after every round of fixes, and with `--all` after a change to shared code.

Start the review below when nothing fails. For a sibling from a finished builder, a PASS and your own look at the picture replace it.

The person or agent that built the model stops seeing its faults, so a fresh reviewer makes the final check. `node scripts/review-pack.mjs <id> <photos …>` gathers what it needs, with its brief, and [AGENTS.md](../AGENTS.md#what-to-refine) says how to start it. Keep the reviewer to that folder: exploring the repository costs more than the review.

1. Fix from the top. Check each finding against the photo yourself first, because a reviewer can misread a reflection as a shape. Render the same views again.
2. Start a second reviewer only if the first found a fault of high severity.
3. Put lessons that apply to other watches in this guide and facts about this watch in the catalogue.

### Step 6 — Refresh thumbnails, check shared code, and run gates
- Run `node scripts/review-watches.mjs --thumbnails` to generate `public/watches/<id>.webp` and commit the affected WebP file(s).
- Before you change shared geometry, materials, lettering or bracelet code, run `node scripts/review-watches.mjs 17` and copy the three `review-17-*.local.png` files to another folder. Run it again afterwards, compare, and run `--check` for all watches. The other checks for shared code run once, afterwards: see "What to test" in [AGENTS.md](../AGENTS.md#what-to-test).
- Check the watch at phone and desktop sizes, search for the full reference in the picker, and verify PNG export.
- Run `node scripts/check-watch.mjs <id>`. It runs the tests of the app (`preview.mjs`, `scale.mjs`) only when the app changed.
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
4. **Recheck hand positions and movement.** Every small hand must lie inside its own scale, at a reading the scale has. Inspect a second hand position whenever a hand covers text or a counter. Build the hour, minute, running seconds and 24-hour hands with `handAt`, each pointing to 12 at angle 0. The app turns them to the viewer's local time, and only their pose at ten past ten comes from the photo. On chronographs the running seconds are the hand of a subdial, and the central chrono hand stays at 12. The checks turn every one of these hands all the way round and fail when it touches anything.
5. **Typography and canvas pitfalls.**
   - Letter widths, spacing and pen width identify a wordmark. A line can have the right total width and still be wrong inside, so measure the clear gap between every pair of letters. Draw each letter from its skeleton, scale the path, then stroke it with a pen of even width in mm. Stroking inside a stretched canvas makes stems and bars unequal.
   - With a sharp front photo of 40 px/mm or more, trace the print instead of drawing it: `python3 scripts/trace-print.py` writes every word, numeral and crest in a box as a path in mm. Paint it in place with `Path2D`, as in `bambino.ts`. Bold print also traces well at 16 px/mm (`speedtimer.ts`): enlarge the photo four times, paint out everything around the print, such as lines and markers, and pass `level=135`, because the automatic level is misled by large plain areas. Print that touches the edge of its box is dropped without a warning, so leave room and count the letters.
   - Use [dial-print.ts](../src/watches/dial-print.ts) for measured letterforms. Verify every required character exists in a glyph set before sharing it, and use a dedicated outline for distinctive wordmarks.
   - Skip omitted minute marks *before* saving or rotating the 2D canvas context so an early loop exit never shifts subsequent dial text.
   - Keep the dial plate, printed ink, and 3D reflective applied furniture separate; verify that heavy dial textures (waffle, tapisserie, hobnail, sunburst) do not swallow thin printed strokes.

---

## 3. Geometry & Construction Rules

### Cases, Lugs & Bezels

- Don't leave a broad case flank as the flat cap of an `ExtrudeGeometry`: seen from the side it reads as flat grey. Loft the rail as `grid` bands and give a polished flank a slight crown (`rails` in `francaise.ts`).
- **Round the screen mesh under curved glass.** When a display reaches the corners, trim both the panel and any full-screen field to the glass outline. Keep the original pixel scale in the UVs. Black pixels outside a rounded canvas clip can still show as square corners in profile.
- **Cut dial openings cleanly.** Parameterize flat case top decks radially from the aperture outward, cap lathe/polar case cylinders strictly below `dialZ`, and start solid inner lug walls (`x = ±lugW/2`) outside the dial perimeter (`yWallStart = sqrt((R * 1.02)^2 - xIn^2)`), never at `y = 0`. On cases whose lug deck sits above `dialZ`, an unclipped inner lug wall slices two vertical lines across the dial.
- **Avoid inward bevel shrinkage on `ExtrudeGeometry`.** `ExtrudeGeometry` with `bevelSize > 0` expands outer edges outward *and* inner holes inward, shrinking the dial opening and inflating outer contours. Subtract bevel allowance or build outer chamfers and inner crystal seats explicitly with `grid()` / `polar()` at exact radii. Re-measure finished mesh dimensions after any width or bevel change.
- **Trace flanks, guards, and underside.** Sculpted crown guards should be smooth integrated swells with concave scallops rather than rectangular blocks attached to the flank. Measure full height from caseback to crystal; a thin-looking case often owes as much to underside tuck and lug droop as to total height.
- **Curved and polygonal bezels/decks.** On polygonal bezels, bow the sides consistently across gasket, skirt, and top, roll both bevel edges, and sample circular dial apertures independently of bezel screw positions. Subdivide long triangles before bending a polished deck: for a drop of `k * y^2`, add `2 * k * y * nz` to `ny`, normalize, and tilt screws by the local slope so diagonal shading stripes never appear on triangle boundaries.
- **Crowns, pushers, and crystal seats.**
  - Stop crown flutes/knurling at the grip and give the face a separate smooth cap; never cut flutes deeper than the local radius (which folds the mesh through its axis).
  - Restrict bezel fluting or coin-edging to the skirt and turn the insert and inner crystal seat separately so the crystal has a continuous circular edge. Use a single glass surface rather than stacking a second mirror ring that creates competing highlights.
  - Set `rotation.order = 'ZYX'` when orienting `+Z` radial cylinders (such as angled chronograph pushers) via `ry = pi/2` then `rz = angle`, since Three.js defaults to `'XYZ'`.
- **A domed dial.** Give it one height function of the radius and place everything with it: the plate, applied markers lying on its slope (`seat` in `bambino.ts`) and the walls of the date window, which is cut out of the texture with `alphaTest`. A camera slightly off the axis shifts each part by its height, so the offsets of the center, the numerals and the outer track in the front photo show how far the dial falls.
- **Recessed registers and shared height datum.** Cut real apertures for recessed subdials, seat each register below the main dial, and project dial coordinates consistently across recessed surfaces. Keep caseback, dial, hand tips, screw heads, and crystal on one common height datum; update `pinionHeight` in [src/catalog/](../src/catalog/) whenever the hand stack moves.
- **Normals, seams, and mirroring.**
  - Weld `polar()` / lathe seam normals by averaging `u = 0` and `u = 1` vertex normals at each profile height to eliminate vertical reflection pinches at 12 o'clock. Match adjacent segment counts on thin concentric parts.
  - Check face winding with a one-sided material; a two-sided mirror hides reversed faces.

- **Draw a scoop, notch or cut as one line in plan.** Let every height follow that line and drop the wall from it. Interpolating a different outline at each height leaves fins and black slivers.
- **Sink holes, screws and pins into the surface.** Cut the opening with `pierced`, build its wall with `bore` and put the screw head on the floor. A disc laid on the surface reads as a button. Keep `MAT.darkVoid` for gaps of about 0.15 mm and give wider gaps shaded steel walls. Give the wall of a `bore` both faces: it winds inward on one side of a case and outward on the other, and the skin shows through the culled side.
- **Ceramic bezel numerals are recessed.** They are moulded into the ceramic and only the recess keeps its metal. Pass the outlines to `engravedInsert` in [engraving.ts](../src/watches/engraving.ts), which cuts them 0.13 mm deep by default. Rolex uses `depth` .18 (Daytona .16) with a `sputtered` metal.
- **Engraved steel bezels** (Doxa SUB 300) use `engravedInsert` too: a metal top, lacquer as `fill` and the metal again as `walls`, so that each recess has a lit rim and the paint lies only on its floor. Never print such figures on a flat ring.
- **Polished ceramic is not glossy aluminium.** `ceramic()` mirrors little and reads as anodised aluminium while the watch turns. For a polished insert use `polishedCeramic()`, or `printedCeramic()` over a painted one: a deep colour with sharp, bright reflections. Look up the real finish first. Matte ceramic (Pelagos, bioceramic) and satin ceramic (Big Bang) stay matte or satin. Keep a flat insert flat (two points): on Rolex a reflection lies evenly across its width and changes around the ring. A dome added for effect reads as a rounded bezel like the Fifty Fathoms (Kong, 2026-12-30). Judge it at several angles, because the front view hardly shows the difference. Look up the metal for each reference: platinum on the steel Rolex models, pink gold on the Root Beer. Aluminium inserts (Black Bay, Speedmaster) are printed, so leave those flat.
- **Enamel fills a ceramic bezel to the brim.** Omega bakes white enamel into the recesses. Pass a white material to `engravedInsert` with a `depth` of .015. Draw the numerals as strokes with one pen (`stroke` in `seamaster.ts`) when their lines are even.
- **Domed inserts.** Pass `engravedInsert` the profile as several points from the inner edge outward (`smooth([...])`): the marks then follow the curve. For gloss over the paint too, turn the same profile once more in `MAT.crystal`, .015 higher (`blancpain/fifty-fathoms.ts`).
- **Markings must not overlap.** Where a numeral stands on the place of a minute mark, leave that mark out, as the real bezel does. Overlapping outlines break the insert's top, which then cuts into the print. `validate-watch` fails on it (`markings`).
- **Second crowns and valves.** Name their group `buttons`, so that they do not count toward the width, and set `rows` in the facts when they stand out on the left of the photo.
- **Flutes are flat facets.** The valley and ridge lines of one flute have to meet on the axis, or its two triangles split along the diagonal. `flutes` takes the valley and ridge radius at each height. Keep the ends of crown and pusher flutes slanted, as cut by the tool.
- **Split `polar` at hard edges.** One profile through a corner averages the normals, so a stepped pusher or crown looks like an hourglass. Give each cylinder and each step its own `polar`.
- **A counter can cross the raised ring of a dial.** Cutting its hole through the edge of the dial's outline makes `ShapeGeometry` fill it. Let the flat plate run on under the ring until the hole fits.
- **A flat polished top looks grey from the front.** It reflects the dark room behind the camera. Real hands and markers are ridged or chamfered, and those slopes catch the light. Slopes of 25 to 40° shine from the front and slopes near 45° go black, so lower the drop of a chamfer before you change its width. A case front that really is flat gets its normals turned 27 to 38° outward instead (`lit` in `reverso-tribute.ts`). Steep cuts on markers and hands get their normals capped at about 33°, and level tops leaned by 14 to 26° (`lit` and `lean` in `grand-seiko/white-birch.ts`). Hands and markers get about 30° (`ridged` in [day-date.ts](../src/watches/day-date.ts), `chamfered`).
- **Offset facetted bezels as true parallels.** Reduce the radius of every side and corner arc by the same amount and split the mesh at the corners. The mitres then stay sharp on every ring. Most bezels also have a stepped ring between the opening and the dial. Leaving it out makes the dial look too deep.
- **Model the backs that you can see from the front.** The gap behind a crown, the neck and the start of its scallops show in the plain front view.
- **`polar` faces up from the inside out.** On a one-sided material, list the profile from the axis outward and down. Listed the other way it is invisible from the front. The metals are two-sided and hide the mistake.
- **Mirrored parts must face outward.** Never mirror with a negative scale. Compute the mirrored points and wrap the sheet in `facing`, because reversing one axis turns it inside out. A sheet that faces inward looks right until shadows fall on it, because the shadow offset follows the normal.
- **Polished surfaces show every shortcut.** Give domes and cushions normals from their formula, add points along straight edges of a swelling part, and give each rolled edge its own four or five rows. Averaged normals on long triangles show as creases.
- **Rolled corners.** The corner radius of an outline has to be larger than the roll or bevel that runs around it, or the edge folds over itself. In `ExtrudeGeometry`, a corner radius smaller than an inward `bevelOffset` even lays a triangle across the hole: draw the outline of the flat top instead and leave the offset at zero.
- **Put a row of points on every fold.** When a surface changes slope along a curve, let the grid start or have a row there. A fold that crosses the cells shows as a white sawtooth.

### Bracelets, Straps & End-Links
- **Look at one joint in an oblique macro.** Real joints usually step down to a rounded knuckle that tucks under the next link. Two equal rounded ends read as a hairline.
- **Straps.** Use `buildStrap` with `new BandPath(wristCurve(a, b, y, z, clearance))` between lugs, or `integratedCurve` when the strap continues the case. Set the width at lugs and buckle, thickness, padding, `round` (small values give flat faces) and `rolled` for the loop around the spring bar. See `calatrava.ts` for grained leather, `tank.ts` for calf on a rectangular case and `prx.ts` for textured rubber.
- **Check that nothing pokes through.** The first link needs room inside the lugs. Look at the side of each lug at all three wrist sizes, and at the pin or screw in it.
- **Ends that slope.** An integrated case often falls away before the bracelet starts, and the first link enters it through a notch. Measure where the flat top ends and how far the tip drops. A band that starts at the crease looks too high from the side.
- **A molded strap that fills the space between the lugs** is held level by the bar. Start the path under the bezel, lead it straight through the bar, and only then let it bend, or a small wrist shows the bar. See `root` in `skx.ts`.
- **Taper.** Many integrated bracelets lose most of their width in the first four or five links and then stay level. Measure the width at every joint in the photo. When a centre row keeps its width, use the same taper calculation for the link over a hidden clasp. Check both edges of that link from underneath with the arm hidden.
- **Curved strap ends.** Skin shows between a round case and a straight strap end on a small wrist. Call `roundEnds(band, radius, share)` inside `fitBand`, after `buildStrap`.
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
| [geometry.ts](../src/watches/geometry.ts) | `grid`, `polar`, `slab`, `facets`, `coin`, `wire` and `put` for cases, bezels, hands and markers. `patch` for part of a surface with exact normals, `pierced` for a surface around a round hole, `bore` for the wall and floor of that hole, `facing` to turn a mirrored sheet outward. `flutes` for V-shaped flutes on bezels, crowns and pushers, `chamfered` for bar markers |
| [engraving.ts](../src/watches/engraving.ts) | `engravedInsert` for a ceramic insert with recessed, metal-filled numerals, `pathRecess`, `discRecess` and `plainRecess` for the markings, `around` to place them |
| [bezel-type.ts](../src/watches/bezel-type.ts) | Rolex bezel numerals traced from the maker's pictures, as recesses or as dial print |
| [rolex.ts](../src/watches/brands/rolex.ts) | Coronet, wordmark, engraved inner ring, crystal seat and date lens. `cyclops` and `dateLens` also take another brand's size and date |
| [case.ts](../src/watches/case.ts) | `buildLugs` for round cases with separate lugs, `traced` for a side line through measured points, `squareGuard` for crown guards |
| [links.ts](../src/watches/links.ts) | `Links` collects link geometry into one mesh per material. `BandPath` places links around the wrist |
| [merge.ts](../src/watches/merge.ts) | `mergeWatch` runs on every finished watch and joins its unnamed still parts by material, and those of each hand, to save draw calls. Name a part that has to move or be found later, or it is merged |
| [bracelet.ts](../src/watches/bracelet.ts) | `buildBracelet` for rows of links, `buildPlates` for links that span the full width |
| [bracelet-styles.ts](../src/watches/bracelet-styles.ts) | Finished bracelets, some with a fixed first link or stud (`royalOakStud`): Oyster, Jubilee, President, riveted, Moonwatch, Diver 300M, Grand Seiko, Seiko 5, half-round with a fixed middle (`halfRound`, Tsuyosa), PRX, Royal Oak, Santos |
| [strap.ts](../src/watches/strap.ts) | Leather, rubber and molded resin straps with buckle, pin, keepers, holes and tail. `rolled` loops the strap round the bar, `taper` narrows it evenly, `panel` lays a textured face on top (with `stop` only around the holes, as rubber sewn into cloth), `lining` colors the inside, `blackCalf` is a pebbled leather. For resin, `resin.relief` (which also says whether it is the buckle half) gives the ribs and grooves, `resin.half` a free outline and `resin.steps` the places that need more points; `holes`, `keepers` and `tail` replace the leather defaults, and `blackResin` is the material. `resin.hollow` lifts the back under a wave, and `dots` puts round holes in a keeper. `frame.sink` bends a long buckle round the wrist, and `mark.y` moves its name to the other bar (`swatch.ts`, also for a strap hinged into the case) |
| [seiko-diver.ts](../src/watches/brands/seiko-diver.ts) | Case, bezel, dial, hands and wordmark of the 42.5 mm Seiko divers. A 5KX takes everything from `seiko5.ts` and changes `face` (markers, track, window), `hands`, the insert and the band. `diverCase` takes a text or a function for the back. `caseSkin` makes one side of any case from its outline seen from above, with guards, cuts for crowns and lugs in one surface; `alpinist.ts` uses it too |
| [seiko-back.ts](../src/watches/brands/seiko-back.ts) | `movementPlate` paints what shows of a 4R36 or 6R35 through a glass back |
| [nato.ts](../src/watches/nato.ts) | `buildNato` for a NATO strap that runs behind the case, with `webbing` for woven nylon and `strapLeather` for its leather parts |
| [velcro.ts](../src/watches/velcro.ts) | `buildVelcro` for a one-sided hook and loop strap through a ring, with `canvasFabric`, `loopPile` and printed `label`s |
| [moonwatch-print.ts](../src/watches/print/moonwatch-print.ts) | The Speedmaster `SCRIPT` and `tachymeter`, shared by the Speedmaster and the MoonSwatches |
| [digital.ts](../src/watches/digital.ts) | `buildScreen` for liquid crystal: rows of digits or letters and signs such as PM, which the app keeps at the time |
| [square-type.ts](../src/watches/square-type.ts) | The wide square capitals on Casio's faces, from the measured edges of each letter |
| [lit.ts](../src/watches/lit.ts) | `buildLit` for a screen that glows: a painted face and fields such as the date, which the app keeps at the time. `lit` for colors that ignore the light, `litHand` for drawn hands, `glassDome` for the curved glass over it |
| [screen-type.ts](../src/watches/screen-type.ts) | Letters like Apple's San Francisco, straight (`screenText`) or on a circle (`screenArc`) |
| [tuck.ts](../src/watches/tuck.ts) | `buildTuck` for a soft strap that closes with a pin and tucks its tail inside |
| [sunray.ts](../src/watches/sunray.ts), [dial-print.ts](../src/watches/dial-print.ts) | `sunray` for a brushed dial whose shine moves with the light, with an optional plain centre. `spaced` prints a word from the measured edges of each letter in `capitals`, `serifs` does it with serifs, and `along` sets text on a circle |
| [omega.ts](../src/watches/brands/omega.ts) | Omega's emblem and wordmark, and the Seamaster script |
| [cartier.ts](../src/watches/brands/cartier.ts), [monogram.ts](../src/watches/monogram.ts), [tapisserie.ts](../src/watches/tapisserie.ts) | Cartier dials, the `AP` monogram and the squares of a Royal Oak |
| [deployant.ts](../src/watches/deployant.ts) | The folding steel of a deployant on a strap, and Vacheron's buckle |
| [clasp.ts](../src/watches/clasp.ts) | `ClaspSpace` and `Piece` for clasps with hinged parts, and every finished clasp |
| [metal.ts](../src/watches/metal.ts), [materials.ts](../src/watches/materials.ts) | Metals, ceramic, crystal, lume and leather |
| [reflections.ts](../src/reflections.ts) | The studio that metals reflect. A change here affects every watch |

| Closest relative | Start from |
| --- | --- |
| Round diver or GMT, rotating bezel with ceramic insert and pip | `submariner.ts`, `blackbay.ts`, `seamaster.ts` (enamel scale, skeleton hands, scalloped bezel) |
| Seiko diver, or a round case with the crown at 4 o'clock (`outline` in `seiko-diver.ts`) | `skx.ts` (painted dial, rubber), `seiko5.ts` (applied markers, bracelet, glass back) |
| Round sport or dress watch on a bracelet | `datejust.ts`, `grandseiko.ts` |
| Chronograph with registers and pushers | `daytona.ts`, `speedmaster.ts` |
| Round dress watch on leather | `bambino.ts` (domed dial, printed croco, broad buckle), `calatrava.ts`, `fiftysix.ts` (deployant) |
| Round case with half-round lug ends and visible lug screws, nut-shaped crown, loose or set stones (`gem`, `nut`), engraved waves on the dial | `chopard/happy-sport.ts` |
| Diver with the crown at 3 o'clock between angular guards, cut lugs, square bezel teeth, applied steel markers and a grooved resin strap | `duro.ts` |
| Any watch on a woven steel mesh (Milanese, shark mesh), or a band whose free end lies inside | `omega/seamaster-007.ts` with `weave` in `mesh.ts` |
| Field or pilot watch, or any watch on a NATO strap | `khakifield.ts` |
| MoonSwatch, plastic or ceramic case, or any Velcro strap | `moonswatch.ts` |
| Rectangular or square case | `tank.ts`, `santos.ts` |
| Digital watch in resin | `f91w.ts`, `dw5600.ts` (case as one skin with a shaped bezel) |
| Hands and a small screen, or a weekday hand | `ga2100.ts` |
| Smartwatch, or any watch with a glowing screen or a pin-and-tuck strap | `applewatch.ts` |
| Resin case with a steel bracelet that starts in a notch, flat facets, several windows | `royale.ts` |
| Resin case with a round bezel, steps and a hollow, or a screen beside round eyes | `casio/dw6900.ts` |
| Metal G-Shock: pressed steel shell in one piece, links with tongue, notch and dimples, clasp cover with oval buttons | `casio/fullmetal.ts` |
| Bezel with flat cuts that end in arcs, links with a tongue and wide polished chamfers, or a dial with a stamped relief | `christopher-ward/twelve.ts` |
| Rubber strap that ends in a butterfly clasp, cushion bezel on a round case | `patek-philippe/aquanaut.ts` (raised tiles, cover cut in two) |
| Octagonal, cushion or other integrated case | `royaloak.ts`, `nautilus.ts`, `prx.ts`, `tsuyosa.ts` (straight flanks, end links in a notch), `bulgari/octo-finissimo.ts` (stepped facets, links with a tongue in a notch, clasp without buttons) |

**Date and weekday.** Never paint a date into the dial. Paint the wheel with `calendarTex` from [calendar.ts](../src/watches/calendar.ts) (pixels, like `canvasTex`) or `windowTex` (mm around the middle of the window), and put it on a plane of its own in the window, .006 mm above a painted dial. The app then turns it to today with Local time, and nothing else needs to be registered. Say what the photo shows as `{date:28,weekday:1}` (0 is Sunday); that is what thumbnails and the photo checks see. In the painter, `roll('date',[left,top,width,height],(value,posed)=>…)` draws one place of the wheel: the traced print when `posed`, otherwise `figures` (even pen, with the height, pen and widths measured on the traced one) or the same font. Two numerals are usually narrower than a lone one on the same wheel. Pass `'left'` for a window at 6, where the wheel moves sideways. Weekdays are English; Japanese wheels print Sunday in red and most of them Saturday in blue. Look at `node scripts/review-watches.mjs --calendar <id>`: no numeral may touch the frame, and they have to look like the one in the photo. A weekday or date hand is a `handAt` as described for hands, not a wheel. An outsize date has two discs: give each its own texture of the same date, and move it only when its own numeral changes (`disc` in `a-lange-soehne/lange-1.ts`).

**Digital watches.** Give `buildScreen` each row with its lower left corner and the width, height, stroke, gap and slant of a digit, measured on a straightened photo. The panel, window, glass and print belong to the watch. `SAYS` holds what the usual rows show. The default is Sunday, June 30, 10:10, and Local time also sets the real day and date. The digits of a switched watch run through the minutes as when a button is held. `lens` draws the closely fitted segments of newer G-Shock modules; compare the middle bar of an 8 with the photo. A change redraws only the box of its row, so keep every row in its own field. Put the panel about 0.6 mm under the print: deeper ones hide the lower digits when the wrist tilts. Name the group of side buttons `buttons`, so that they do not count toward the width. Segments of any other shape go in `cell`: named convex shapes and which of them each character lights. `royale.ts` uses it for three-letter weekdays, for hands drawn on the screen and for zones of a map. Put a character that lights everything at `8`, which the check writes in every field. A case bent like a roof has two faces on two slopes: solve both from two or three photos of the same print before you build (`casio/databank.ts`). For an outlined stamp, draw the letters with a wide pen and erase with a thin one whose letters are moved inward by half the difference, or the two strokes drift apart.

**Lit screens.** Work in the pixels of the real screen: `buildLit` takes their number and their size in mm, so positions can be read from a screenshot. Everything that never changes goes into the painted `dial`. What follows the clock becomes a field with its own small box, because a resting watch redraws only the box around its moving parts. Hands are ordinary `handAt` hands made with `litHand`, so the app's one clock turns them. Set `beatRate: 'continuous'` for a seconds hand that glides. Weather, rings and messages stay as painted. For the checks, paste a screenshot into a straight picture of the case, and name its date under `reading`.

**Hands beside a screen.** Look up what the screen shows while the hands tell the time: often the date and the seconds, not the hour. `blocks` in a field draws digits of three by five blocks, and `areas` in a sign draws bars. A weekday hand is `handAt(root,'day',…)`, posed on Sunday, with the turn from day to day in `userData.step`.

**G-Shocks.** [gshock.ts](../src/watches/brands/gshock.ts) has outlines with rounded corners (`outline`, `reach`), and the ribbed strap with buckle and keeper (`gShockStrap`), which takes the length of its ribs. A case with a round bezel, steps and hollows is easiest as one height for each place, meshed along rays from the opening to the outline, with normals taken from the same height (`casio/dw6900.ts`). Use a finer mesh only where hollows cross the rays, and lay raised painted letters on the points of that mesh.

**Resin.** `blackResin` has a grain of 8 mm per tile. Set the UVs of case parts in mm for it, as `mold` in `f91w.ts` does. Turn each flat face of a pad outward from the pad's own middle, or its end faces vanish and skin shines through.

**Wrist size.** Build the band inside `fitBand(root, a, b, build)`. The app then calls `refit` for a new wrist size and rebuilds the band alone. Nothing outside that callback may depend on `a` or `b`.

**Band layout.** A single open coil like the Serpenti uses one `band-coil` group inside `fitBand`. Its path starts at six, runs under the wrist and ends beside the case. Turn the group by π around Z. Set `station` along the entire strip and use `clasp.kind` of `coil` in the facts. The hand takes the case directly and the strip unwinds as it slides over the knuckles.

A hinged rigid bangle (`cartier/baignoire.ts`, Mini Bangle) has `band-12` and `band-6` halves on one shared `BandPath` and a `clasp` whose `userData.bangle` gives the `hinge` point, the `open` angle, the station where the fingers take the swinging half (`latch`) and its `width`; use `clasp.kind` of `bangle` in the facts. Keep `latch` low on the swinging half: near the case the hand turns upside down. Draw cuts and joints on a domed flank by following the cross section (`scribe` there), or the lines float beside the metal.

For a band that fastens, the swap animation needs these parts:

- Groups `band-12` and `band-6`, each with its `BandPath` in `userData.path`. `band-6` is modelled like `band-12` and turned 180° about Z.
- A `station` attribute on every vertex: millimetres along the path, constant within a link, by row on a strap and 0 on an end link. The builders write it.
- A group `clasp` whose moving children are named `clasp-cover`, `clasp-lock`, `clasp-link`, `clasp-base`, `clasp-blade` or `buckle-pin`. Each has its origin on its hinge and turns about X. `userData.open` is the open angle, negative for a catch on the 6 o'clock side so that it lifts away from the wrist, and `userData.half` is the side it stays on.
- Release buttons are meshes named `pusher`, with `userData.side` as -1 or 1. They push in along X. During a change of watch the thumb and index finger rest on them until the clasp is open, so put them where the real ones are.
- `clasp.userData.fold` lists the pins of the folding blades from the 12 o'clock side to the 6 o'clock side, in the closed position. Two blades fold under a cover. A clasp that parts in the middle has a centre plate, which also carries `clasp-base`, and a blade at each end. The animation draws the blades.
- A strap with a pin buckle has no `fold`. Its buckle, pin and keepers sit on the 12 o'clock half and the holes on the 6 o'clock half.
- A strap with a deployant has a `fold`, and its blades are modelled as `clasp-blade`, because they are seen when it is open. The keepers stay on the 12 o'clock half, but the buckle and its pin have `half` 6: they leave with the strap that is threaded through them.

**Clasps.** Use macro photos of the closed clasp from outside for its length, steps, engraving and buttons. A clasp hides part of the band on each side, which its `half` states. Links under it are left out, because their edges would show through the cover.

### How clasps open

The animation reads the kind of clasp from the parts of the model, so nothing has to be animated by hand. Build the kind that the real watch has:

| Kind | On the model | What the hand does | Over the hand |
| --- | --- | --- | --- |
| Pin buckle | `buildStrap` | Pushes the keepers off the tail, lifts the tail, swings the pin back, pulls the strap out under the far bar | The strap opens flat, and the watch is lifted off |
| Pin buckle on a NATO | `buildNato` | The same as a pin buckle | The strap opens flat, and the watch is lifted off with the strap still behind it |
| Velcro strap (`velcro` in the facts) | `buildVelcro` | None | The free end peels off from its tip, slides back through the ring, and the strap falls open |
| Deployant, two folds | `deployant` with `folds: 2` | Pushes the keepers off the tail, lets the tail spring up, squeezes the buttons, lifts the buckle with its blade, then pulls the other blade off the plate | A closed loop, 7 to 8 cm longer |
| Deployant, one fold | `deployant` with `folds: 1` | The same, but the buckle's blade swings off one long blade | A closed loop, 5 to 6 cm longer |
| Folding cover on a bracelet | `clasp-cover`, with `clasp-lock` for a safety catch and `pusher` for buttons | Lifts the catch or squeezes the buttons, then lifts the cover | A closed loop |
| Butterfly on a bracelet | `clasp-base` and four pins | Squeezes the buttons and keeps the centre plate in place by them, and both wings spring open around it | A closed loop |
| Pin and tuck on a sport strap | `buildTuck` | Draws the tail out through the slot, bends it back, pulls the strap off the pin | The strap opens flat, and the watch is lifted off |

#### Open-heart dials

Read the openings' outlines off the front picture, extrude the dial with them as holes (`models/hamilton/jazzmaster.ts`) and lay the movement under it at its own heights: a grained plate, bridges as `slab`s from a soft outline, wheels and jewels. Every part has to reach the plate, or the check calls it floating. A slab counts its picture in millimetres, so a painted perlage needs `RepeatWrapping`.

## Leather straps

These rules hold for every strap with a tail, of rubber and resin too. `tests/swap.mjs` fails when a strap bends to a radius under 8 mm (`TIGHT`), when its tail goes more than 0.6 mm into the half under it (`CUT`), or when the tail bends more than 49° away from the wrist and stands out stiffly (`KICK`).

- **The keepers move, not the tail.** To draw a 40 mm tail out of keepers 13 mm from the buckle, leather would have to stand up in a loop only 6 mm in radius. So the fingers push the keepers past the tip and then take the tail. On many real straps the keeper next to the buckle is stitched on. The animation slides it all the same.
- **A loose end hangs.** It keeps the curl of the wrist and gravity does the rest, also behind the buckle of a folding clasp. Only fingers lift it, and then its tip droops. On a folding clasp the tail is held aside for a moment, so that the other half can pass under it.
- `buildStrap` marks every part of a keeper with `userData.keeper`, its place and length in mm. If you draw a keeper or something on it yourself, set the same field, or that part stays behind. A strap without keepers (`loops:[]`) needs nothing.
- **The buckle turns away from the wrist.** On the 12 o'clock half `userData.open` of `buckle-pin` and `clasp-cover` is positive. With the wrong sign the pin and the frame sink into the strap. The pin tips up in its hole, comes out through it, and folds back once the strap has left the buckle. The app finds the hole from the pin's own shape, so start the pin about 1 mm behind the middle of its hole.
- The strap stays flat for 8 mm to both sides of the middle of the buckle, where the frame holds it. A much longer frame needs `BAR` in `rig.ts` as a parameter.
- Look at the strap with the right hand hidden, from close up: the hand covers most faults here. Try a 14 cm wrist as well, where the halves are shortest and land on the hand first.
- Shiny black leather flashes white like steel when it bends toward the light. A `roughness` of about .4 is enough for semi-gloss.

**A NATO strap** is one long band that runs over both spring bars and behind the case, so the watch sits higher:

- Raise the whole case by `natoLift(thick)`, which is the room for two layers, and put `case` height and `pinionHeight` in the catalogue accordingly. The facts keep the published height, with `"under"` for the lift.
- Start the paths of both bands at `overBar(bar, thick)`, along the slope of the band. A path that starts level lets the bar poke through.
- `buildNato` makes the long layer, the short layer that lies on the skin and is sewn on at 12 and held by a keeper at 6, the keepers, the seams, the hole strip, the tip, the piece behind the case and the buckle. See `NatoSpec` for the sizes to measure. `webbing(width, yarn, shade)` paints the weave, and its ribs are 1.14 mm apart. `strapLeather` can be replaced by another material for the keepers.
- A striped NATO needs its own `strip` (the middle of the same weave, not the whole texture squeezed onto it) and `tip`; `hole` cuts slits, `stitches` sews across both ends, and `keeperMarks` names the keepers. Example: `swatch/fifty-fathoms.ts`.
- `squareFrame` draws the square buckle. `prong` in `Buckle` makes the tongue a flat strip instead of a round pin.
- The animation needs nothing extra. It takes the band parts for a pin-buckle strap, and what lies behind the case stays with the watch.

**A pin and tuck** is closed by a pin near the end of the 12 o'clock half, which lies inside. The 6 o'clock half lies over it, and its tail goes through a slot to the skin. `TuckSpec` lists what to measure: the pin to the slot, the slot, both ends, the holes and the plate behind the pin. `buildTuck` writes `clasp.userData.tuck`, which tells the animation where the tail enters the slot and how much of it has to come out. A small wrist takes less of the tail. Put `"kind": "tuck"` in the facts.

**A butterfly clasp** has a centre plate on the wrist and a wing at each end of it. Both wings fold inward and carry the last links, which meet in the middle:

- Give the four pins in order: the end of the 12 o'clock wing, both ends of the plate, the end of the 6 o'clock wing. `foldTwice` does this for a plate of 25 mm.
- Put the buttons on the plate with `base`, not on a link. The fingers hold the plate by them, and the wings swing up around it. Leave `base` out if the real clasp has no buttons. The fingers then pull on the last link.
- If the end links are clasp pieces of their own (`half` in `ClaspStyle` above 0), make one piece for each side with `space.piece(name, 12)` or `space.piece(name, 6)`. Each hangs on the last link of its own side and moves as one stiff part. Its `half` has to match the real length, or it comes off the bracelet.
- On a rubber strap, `clasp-link` and `clasp-lock` carry the two halves of the cover. Let the strap end about 1.4 mm under them, as in `aquanaut.ts`.
- An end that reaches over the other, like the tongue with the name on the Ingenieur, belongs to one side only. That side opens first and closes last by itself.
- While the watch changes, `rig.ts` pins each link (all vertices with one `station`) to the links that abut it along the band, so give every rigid link its own station. `tests/swap.mjs` fails when two links at the edge come more than 0.5 mm apart right through.
- A long cover still takes short blades: give `foldOver` at most 20 mm, whatever the length of the cover. At 21 mm the 6 o'clock half stood up off the wrist on the Pelagos 39. `tests/swap.mjs` fails when the far hinge comes more than 20 mm from its place.
- A safety catch that flips up needs a plate under it, on a part that stays on its half (`clasp-link`, or a lower step of the cover). Otherwise the open clasp has a gap between the blades and the links. `tests/swap.mjs` fails on a gap over 3 mm.
- The folding blades are 56% as wide as the last links, even where the cover spans only the middle of the bracelet, as on the Ballon Bleu. Narrower blades make the open bracelet look broken, and `tests/swap.mjs` fails under 50%. It can't see a blade that sinks under the skin, so look for a break beside the end links while the watch goes on, with the right hand out of the way.
- `tests/swap.mjs` fails when an end link comes more than 1.5 mm away from its neighbour, or when a fingertip lies more than 5.5 mm beside its button. It can't tell whether the opening looks right, so look at it while the watch comes off and while it goes on.

**A deployant on a strap** needs one more field in `buildStrap`:

```ts
deployant:{metal:MAT.steel,matt:metal('steel','frosted'),folds:2,length:39,buttons:true}
```

- `length` is the part that lies on the wrist: the centre plate, or the long blade of a single fold. Measure it on a photo from behind against the width of the strap. `buttons: false` is for blades that snap in and are pulled open. `cross` adds Vacheron's half crosses.
- The strap moves away from the wrist by itself to make room for the steel. Give `wristCurve` the same clearance as for a pin buckle.
- The buckle is still a `Buckle`. If its outline is more than a bent bar, draw it as `frame`, like `malteseFrame` in [deployant.ts](../src/watches/deployant.ts).
- A long buckle that curves with the wrist and hides its prong under the bar is drawn with `bent` in `Buckle`, and buttons on the blade with `housing`. See `alpinist.ts`, which folds once. `loops` places the leather keepers and `holes.from` the row of holes.
- Not built yet: a deployant whose tail runs inside the strap, and one that hinges on the 12 o'clock side. Add them to `deployant.ts` when a watch needs them, not as a copy in the file of the watch.
- A band whose free end lies inside against the wrist, like Omega's mesh: give each half its own path, with the 12 o'clock one lifted over the free end and the blades. Hang the free end on the `clasp-blade` of the 6 o'clock half, or it goes through the wrist when the clasp opens. See `clasp` in `omega/seamaster-007.ts`.
- Look at the open clasp from the side, then run `ONLY=<id> node tests/swap.mjs`, and again with `CM=14`. It fails when a fingertip is more than 1.5 mm from the button, catch, link or strap end that it should hold, or lies more than 5.5 mm beside the middle of a button while it presses. The app finds those places on the model itself: the outer face of a `pusher`, or else the flank of the cover, buckle, last link or strap end.

---

## 5. Materials, Lighting, Lume & Anti-Aliasing

Check daylight lume against the maker's front and at least two independent photos of the same reference. Compare the plots with nearby white print or the date wheel to spot a warm or cool cast. Check the hands and bezel pip separately. Compare Studio and Bright daylight renders with those photos, then check the glow against a low-light photo. Record any uncertainty when the sources disagree.

- **`hand` counts from the middle of the mesh.** It tilts normals by the distance from there. Draw a date frame or marker around its own origin and move the mesh, or it turns black at the edge of the dial.
- **One finish per face.** Decide polished or brushed for each face from an oblique photo, by looking for grain. Small concave cuts and bevels are often polished in the middle of brushed parts.
- **Fine print.** Paint it as an `alphaMap` over one solid colour, on a material without metalness and on its own layer above the dial. A colour map with clear areas turns grey as it shrinks. Compare its brightness at normal viewing size, not in a close-up.
- **Polished parts that look black.** The metal darkens reflections that dive toward the wrist. Give a part that looks past the wrist, such as the cut at the end of a case, an `outward` attribute along its own normal. The same goes for a bezel that slopes at 45° or more. List its `polar` profile from the inside out, or the normal points inward and the part turns blacker. Build a curved scalloped bezel as one continuous `grid()` rather than separate strips per profile step so vertex normals stay smooth across notches, and call `.rotateX(Math.PI / 2)` on any partial `SphereGeometry(..., 0, Math.PI / 2)` pip or cabochon so its dome faces `+Z` instead of `+Y`.
- **Flat dial furniture.** Flat hands and markers share one normal, so they flip between dark grey and white as a whole. Give them the `hand` finish, which tilts the normals slightly outward and lets a highlight sweep across. Because that tilt reads local vertex coordinates (`position.x`, `position.y`), an applied emblem placed away from the centre (such as a 12 o'clock coronet) should have its geometry translated to its dial position (`geometry.translate(0, y, 0)`) rather than moving its parent group, or it stays flat dark grey.
- **Open-worked dials.** Trace each part from the front photo through one `at(px, py)` helper, and lay narrow strips round its top that are light where an edge looks up and left and dark where it looks down and right (`chamfer` in `christopher-ward/bel-canto.ts`). Flat metal alone reads as grey cut paper. Keep end links outside the case ring, or their joints show as faint lines through the dial.
- **Bead blasting.** `metal('steel', 'blasted')` is matte and grey all over, with a fine grain that fades with distance. `frosted` still shows clear reflections.
- **Brushing.** `satin` brushes along the bracelet and `satinAcross` along X. The shader spreads the reflection across the grain and fades the lines once they are finer than a pixel. `radial` brushes straight out from the middle of the mesh, as on the Explorer II bezel. `turned` brushes in circles around the middle of the mesh, for a flat round bezel or caseback; keep the mesh centred on that circle. Do not add a brushed texture on top.
- **A part that faces the wrist needs its own way out.** `outward` points up unless told otherwise, so a slope of the caseback or the underside of a lug looks black. Build the back face up in a group turned half round about Y (`explorer-ii.ts`), and it looks as bright as the front.
- **Measure link length on a flat bracelet.** In a front picture the band falls away: the Explorer II's 9.8 mm links look 6.6 mm long there. `oyster` takes `pitch` and `phase`.
- **Alloys.** Pick the alloy and finish with `metal(alloy, finish)` from [metal.ts](../src/watches/metal.ts). Reuse an existing alloy, so solid gold and two-tone models match. Judge colour on a brushed face, in the default wearing pose as well as at an angle, and in the Studio and Bright daylight scenes. Compare a dial gradient with at least three photos, at several distances from the centre.

| Material | Code | Used for |
| --- | --- | --- |
| Stainless steel | `metal('steel', …)` | Every steel model |
| White gold | `metal('whiteGold', …)` | Fluted bezels on steel Rolex models |
| Platinum | `metal('platinum', …)` | Numerals of ceramic bezels |
| High-intensity titanium | `metal('titanium', …)` | Grand Seiko, PRX 38 |
| Rolex 18k yellow gold | `metal('yellowGold', …)` | Day-Date 36 and yellow Rolesor |
| Rolex 18k Everose gold | `metal('everose', …)` | Day-Date 40, Root Beer |
| Patek Philippe 18k rose gold | `metal('roseGold', …)` | Calatrava 6119R |
| Gilt | `metal('gilt', …)`, `MAT.giltHand` | Black Bay markers and hands |
| Heat-blued steel | `MAT.bluedHand` | Tank, Santos, Snowflake seconds hand |
| Violet-blue hands | `metal('violet', 'hand')` | Bambino |
| Black PVD | `MAT.pvd` | PRX Carbon |
| Ceramic or anodised aluminium | `ceramic(color, upper)` | Bezel inserts. The second colour covers the upper half |
| Mirror-polished ceramic | `polishedCeramic(color, upper)`, `printedCeramic(map)` | Polished ceramic bezel inserts |
| **Rolex Chromalight (icy blue)** | `MAT.chromalight`, `MAT.lumeBlue` | Day `0xeaf2f0` → Night `0x94f3ff` / emissive `0x1cd4ff`. |
| **BGW9 Super-LumiNova (cyan)** | `MAT.lumeCyan` | Day `0xeaf1ed` → Night `0x9cf8ff` / emissive `0x2ce6f0` (Tissot PRX). |
| **C3 / green Super-LumiNova** | `MAT.lumeGreen`, `MAT.creamLume` | Bright white/vintage cream day → green night glow (`0x46ff52` / `0x48ff62`). |

- **Lighting-reactive discs and 3D lume.** Make all date/day discs lighting-reactive (`MeshStandardMaterial`) so they dim naturally in Evening lounge and Night scenes instead of glowing in the dark. Match lume colour and placement to the reference (zero lume on non-lumed dress watches), and model every luminous feature (dots, tips, pips) as 3D geometry with a lume material, not 2D dial paint alone.
- **Whites stay white in colored light.** Dials, date discs and rehauts take only a little of a scene's lamp color, like the metals. `sharedStd` sees to it. Wrap any other lit material, and any copy of one, in `adaptLight`, and multiply hand-written shaders by `sceneLight.tint`. Check a white dial in Golden hour and Fireside chalet.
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
| `npm test` | Catalogue structure, counts and unique IDs, valid `pinionHeight` and `beatRate`, one thumbnail per watch, limits and direction of wrist rotation, and wrist circumference. |
| `npm run build` | TypeScript compilation (`tsc --noEmit`) and production Vite bundle (`dist/`). |
| `node tests/preview.mjs` | For changes to the app, not for a new watch. Run `npm run build` first. Headless Chromium smoke test across desktop, mobile, picker search, scenes, and PNG export with zero page, console, or WebGL errors. `SHOTS=1` saves pictures. |
| `node scripts/validate-watch.mjs <id …>` or `--all` | Is the model right? See below. 165 watches take about 10 minutes on four cores without a graphics card. `--no-swap` leaves out the watch change, when `tests/swap.mjs` runs as well. |
| `node tests/validity.mjs` | Plants faults in good watches and expects the checks to find each one. Run it after a change to `scripts/checks/`. |
| `node scripts/review-watches.mjs --watch <id>` | Generates `reviews.local/<id>-*/dial.png`, `fit.png`, and `review.md` (**Pending comparison**) and checks the built 3D mesh for a live `seconds-hand` (when `beatRate !== null`), finite vertex positions (no `NaN`), and non-negative scales. |
| `node scripts/review-watches.mjs --look <id> <view …>` | Close-ups from a product photo's distance, in any scene, with or without the arm. |
| `node scripts/review-watches.mjs --pair <id> <photo> x= y= scale=` | A straight-on photo beside the model at the same scale. |
| `node scripts/review-watches.mjs [cm]` | Full-catalogue comparison sheets (`review-<cm>-<view>.local.png`) for cross-model and regression checks. |
| `node scripts/review-watches.mjs --check [id …]` | Bands, clasp and seconds hand present, finite vertices, no negative scales, and nothing sinking into a 13, 17 or 22 cm wrist. |
| `node scripts/review-watches.mjs --thumbnails [id …]` | Regenerates picker WebP thumbnails under `public/watches/`. |

### The modeling plan

`docs/Wristchecker modeling plan.xlsx`, sheet "Watches", lists what to model, in order of rank. Tick a watch with `python scripts/tick.py "<name in the Watch column>" [ref=…] [push]`. It finds the row by name, because row numbers shift, and edits the XML inside the file, since libraries such as openpyxl can drop the checkboxes when they save.

### What validate-watch checks

| Check | Compares |
| --- | --- |
| Sizes | Width, length, height and both ends of the band with the facts. |
| Photo | Outline, face, small print, positions, hue and brightness with the front photo, and marks that only one of the two has. It compares the direction of lines in squares of 3 and 2 mm, so light and reflections do not matter. |
| Hands | The seconds hand runs free all the way round. Every small hand has a scale in the facts and points into it. |
| Screen | Every segment, all lit at once, is free to see, has its panel behind it and touches no other row. |
| Fit | Skin through gaps, the band through the lugs, and parts in the wrist, at 13, 17 and 22 cm. |
| Build | Floating parts, lume under metal, parts through the crystal, flickering surfaces, wrong normals, `Math.random`, triangles, parts and textures. |
| Clasp | The kind of clasp, its folds and its buttons match the facts. A strap whose clasp nobody looked up gets a LOOK. |
| Animation | The band and clasp have what the animation needs, and the band never moves faster than hands can move it. |

It does not see the profile, the shape of the clasp, caseback and engraving, jagged slivers beside the bezel, the shape of the crown, the height of single parts, a swapped letter in the smallest print, extra dots beside a bezel numeral, a hand that is about 1 mm too short, or a small error in the pitch of a texture. Those stay with the reviewer.

### Facts

`facts/<id>.json` holds what is known about the real watch. It is not part of the app.

```json
{
 "reference": "SBGA413",
 "size": {"width": 40, "length": 47, "height": 12.8},
 "estimated": ["band end"],
 "band": [21, 18],
 "clasp": {"kind": "bracelet", "buttons": true, "source": "https://…"},
 "front": {"url": "https://…/front.jpg", "face": 14.8, "seconds": 198},
 "dials": [{"at": [-3.2, -5.7], "from": 260, "to": 360, "photo": 356.5}],
 "accepted": [{"check": "position", "near": "3 o'clock", "upTo": 0.45, "why": "The lens shifts the date."}]
}
```

- `size` in mm, without the crown. `band` is its width at the case and at the clasp. A size named in `estimated` can only raise a doubt. `under` is how far a strap behind the case, or a crown or lugs that reach below the caseback, lift it. It is left out of the height.
- `clasp` is how the real watch is fastened: `kind` is `buckle`, `tuck`, `deployant` or `bracelet`, `folds` is 1 or 2 for a deployant, `buttons` says whether buttons release it, and `source` is where you read it. Every strap needs it.
- `front` is a straight-on photo of the exact reference. `face` is how far print and markers reach from the pinion, as a radius or as half the width and height. `seconds` is where the seconds hand points in the photo, in degrees from 12. Then run `--locate <id>` once, which finds the pinion and the scale and saves them. Check that the scale agrees with your own measurement.
- `stretch` in `front` draws the photo taller when it was taken from a little above: 1 / cos of the tilt.
- `reading` in `front` says what each row of a screen shows in the photo, by its name in `buildScreen`, and an empty text for a sign that is off: `{"hours": "13", "pm": ""}`. It takes the place of `seconds`.
- `hands` in `front` lists the directions of other central hands that stand elsewhere in the photo than in the model. `rows` is the share of the photo's height above and below the pinion in which the left edge of the case is read, .12 unless a valve stands there. `grain` leaves out faint lines on a dial with a random texture.
- `dials` lists every small hand with its own pivot: where its scale starts and ends clockwise from 12, measured on the photo, and where the hand points there. The model's hand is turned to match, so the whole scale is compared.
- `skip` in `front` leaves out a circle. Use it only for something that no model could show. A circle over the power reserve of the Grand Seikos once hid a scale that ended 16° too early.
- `accepted` turns a finding that you looked at into a pass, as long as it does not grow past `upTo`. Never accept a real error to get a PASS.

Photos are downloaded to `reviews.local/photos/`, which git ignores.

### What to look for in the review pictures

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

## Clear plastic

In clear plastic every hidden fault shows. Look for bright hairlines, where a surface folds over itself at a sharp corner of the outline, and give a printed ring a face on its underside too, so that it is there from behind.

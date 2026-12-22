# Watch Modelling & Review Guide

After adding or changing a watch, run `node scripts/review-watches.mjs --thumbnails` to refresh the picker images. Commit the affected WebP files under `public/watches/`. Check the dial and bracelet at phone size and search for the full reference.

Compare the front, three-quarter and profile renders of every size with product and hands-on photos of the exact reference. Use the public links below. Keep private reference sheets and working photos local.

---

## 1. Reference & Measurement Workflow

### Dial review for every reference and size

Use a straight-on photo of the exact reference. Save the source link, variant, wrist size and matching render before editing. A wrist shot is useful for judging reflections and apparent size. Perspective makes it unreliable for measuring print.

1. **Match the openings.** Align the pinions and scale the visible dial edges to the same width and height. Exclude the bezel, crystal seal and any part of the texture concealed under the frame. Compare at wrist size first. A cramped centre or a heavy numeral band should be apparent here.
2. **Measure the layout.** Record the minute track span, numeral height, wordmark width and distance from the pinion to each line as fractions of the visible dial. Compare the same measurements on the render. Check both axes on shaped watches. Record the actual differences and correct them before adjusting colour or lighting.
3. **Inspect the photo and render at 10×.** Start at twelve and move clockwise. Check numeral strokes, slant, spacing, minute divisions and corner joins. Inspect every date frame, marker facet, hand tip, counter scale and micro-signature. At six, transcribe the complete inscription and check baseline curvature and clearance from the ticks. Find a clearer photo for unreadable markings or record them as unresolved. Never substitute the case number for a dial code.
4. **Recheck after editing.** Inspect a second hand position when a hand covers print. Match the supplied wrist angle, then return to phone size. Rotate the model to check the crystal seat, case bevels and first three links. Repeat for every model affected by shared code.
5. **Keep a record per catalogue ID.** Include the reference link, before and after renders, measurements, corrections and unresolved details. Distinguish a generated image, a visual inspection and a completed photo comparison. Only mark the last one complete after comparing that exact variant. A contact sheet or passing test alone cannot establish a match.

#### Santos example

- Compare the [Medium WSSA0029](https://cdn.shopify.com/s/files/1/0566/7982/5558/files/4.Cartier-Santos-WSSA0029-White-Dial_2_432da802-b2ec-4501-9dae-8fc79cbca14c.jpg?v=1731896577) and [Large WSSA0018](https://www.watchclub.com/upload/watches/originali/watch-club-cartier-santos-wssa0018-newmodel-ref-wssa0018-year-2024-16014-1738947604360-16014-7.jpg) separately. The original railway covered about 48% of the visible opening and XII stood about 21% high. The photos suggest roughly 61–63% and 11–13%, respectively. Check those proportions before judging the font.
- Look for two fine rounded rails with heavier five-minute divisions. End each diagonal division flush with both rails. Check the corners at full resolution for strokes protruding past either edge. Keep clear space between the numerals and the outer rail. Verify IIII, the tiny CARTIER inside VII, and the space around CARTIER and AUTOMATIC. The Medium has VI. The Large has a bevelled date window and split lower print. Preserve the Tank's separate layout.

Start each size variant with its own measurements.

1. **Collect real photos for the exact SKU.** Gather straight-on official product shots, side profiles, three-quarter angles, wrist rolls, and dial/bracelet macros. Never guess proportions from memory.
2. **Measure every case size independently.** Never assume smaller or larger sizes scale linearly. Compare the PRX 35, 38 and 40 for date placement and waffle pitch. Measure the bezel and dial separately on the Royal Oak 37 and 41.
3. **Measure in mm from straight-on photos.** Divide known case width (mm) by pixel width to measure `bezelOD`, `dialDiameter`, `caseLength`, `lugW`, `strapStartW`, `subdialRadius`, and `dateCenterX` directly in the dial plane. Check case thickness, lug droop, and crystal height in side profiles.
4. **Test recognisability first.** Hide the brand name and compare the silhouette (case shape, bezel width, lug sweep, crown/pusher profile) before polishing micro-details.

---

## 2. Geometry & Construction Lessons

### Cases, Lugs & Bezels
- **Cut dial openings out of top decks, case caps, and inner lug walls.** Parameterize flat case top decks radially from `rClip` outward, cap lathe/polar case cylinders strictly below `dialZ`, and start solid inner lug walls (`x = ±lugW/2`) outside the dial perimeter (`yWallStart = sqrt((R * 1.02)^2 - xIn^2)`), never at `y = 0`. On cases whose lug deck sits above `dialZ` (such as Grand Seiko Snowflake and Shunbun), an unclipped inner lug wall slices two vertical lines straight across the dial.
- **Keep fluted bezel proportions honest.** On both Datejust 36 (`126234`) and 41 (`126334`), keep the fluted band around `6.2–6.8%` of `bezelOD` with a distinct smooth polished inner rim (`rimW ≈ 0.014 * bezelOD`) and a sapphire/dial opening (`dialRadius` 14.70 / 16.30 mm) matched to real caliper specs.
- **Avoid inward bevel shrinkage on `ExtrudeGeometry` bezels.** `ExtrudeGeometry` with `bevelSize > 0` expands *both* outer edges outward *and* inner holes inward, shrinking the dial opening (this made the Royal Oak dial look too small). Build outer chamfers and inner crystal seats explicitly with `grid()` / `polar()` at exact radii.
- **Trace the case silhouette.**
  - Tonneau cases (PRX, Royal Oak) need measured straight-tapered flanks and crisp lug corners.
  - Asymmetric crown guards (Speedmaster Moonwatch) are smooth integrated crescent swells with concave scallops around the crown and pushers — never rectangular blocks attached to the flank.
  - Measure the full height from caseback to crystal. The two quartz Tank Must references here are 6.6 mm thick. Santos Medium and Large measure 8.83 and 9.38 mm respectively. A thin-looking case often owes more to its underside and lugs than to its total height.
- **Watch Euler rotation order for radial pushers.** Three.js defaults to `'XYZ'`, where `rotation.z` runs *before* `rotation.y`. Rotating a `+Z` cylinder by `ry = pi/2` then `rz = ang` requires `rotation.order = 'ZYX'` so chronograph pushers point radially outward at `±27°` instead of parallel to the 3 o'clock crown.
- **Weld `polar()` seam normals.** Average `u = 0` and `u = 1` vertex normals along lathe seams to eliminate vertical reflection pinches at 12 o'clock.
- **Never mirror organic/procedural geometry with negative scale.** `scale.set(-1, 1, 1)` produces Rorschach symmetry on forged carbon or hammered textures. Emit signed vertex coordinates directly.

### Bracelets & Solid End-Links
- **Zero-gap solid end-links.** Start curved solid end-links deep under the bezel (`y < bezelR`) with solid backing blocks extending down to wrist clearance, and build solid inner lug walls at `x = ±lugW/2` so no wrist skin ever shows between lugs and end-links from any angle.
- **Zero-gap staggered link loops.** Never start a staggered center row at `i = 0` with `s = (i + stagger) * step` (leaves a hole at the end-link) or special-case `i === 0` to `s = 0` (leaves a hole between link 0 and link 1). Always iterate `for (let i = -1; i < n; i++)` with clamped spans `s0 = max(0, (i + stagger) * step)` and `s1 = min(len, (i + 1 + stagger) * step)` so a half-link fills the start seamlessly.
- **Match link architecture to the reference.** Use arched pill-shaped 5-row links for the 3861 Speedmaster, tightly interlocked links with flush twin intermediate plots for the Royal Oak, 5-piece links (brushed outer/center + thin mirror inner accents) for Grand Seiko, semi-circular 5-link Jubilee for Datejust, and rounded barrel-screw links for Santos.

### Bracelet checks by family

- Start with `braceletLink` in [watch-kit.ts](../src/watches/watch-kit.ts) for a rounded cross section and closed ends. Check the outer profile at wrist level. Zoom in on the first three links of every size under side lighting. Look for a continuous highlight across each curved shoulder, clearance around interlocking tongues and a narrow seam under the end link. A flat plate over a rounded core can hide the entire radius. Keep the Jubilee centre rows almost cylindrical and stagger their hinges. Give the Black Bay wider shoulders, a flatter centre and separate rivets.
- The Speedmaster Hesalite has five brushed rows. Follow one light across several links. A repeating bright line can come from a second surface intersecting the core or a narrow reflection on every arch. Use one continuous surface and the softer satin finish.
- Use the [Oyster bracelet](../src/watches/submariner.ts) for the Submariner, Batman, Root Beer and Daytona. Use the Jubilee with GMT lug measurements for Pepsi and Bruce Wayne. Set the attachment width, hinge position and height per case. Polish only the centre on the GMT and Daytona. Check the final half-link under the end piece.
- For PRX and Royal Oak, use `integratedCurve` to follow the top of the links from the case to a tangent on the wrist. Place each hinge along that curve, then offset the link centre inward along its local normal. Compare the first three seams on 13, 17 and 22 cm wrists.
- Grand Seiko uses two narrow polished strips and a wider brushed centre. Check the strips under changing light and look along the side for a visible roll into the end faces.

### Dials, Typography & Hands
- Use [dial-print.ts](../src/watches/dial-print.ts) for measured letterforms. Check every character before sharing a glyph set. Earlier versions lost J and H. Give each family its own proportions, tracking and placements. Reserve a dedicated outline for a distinctive wordmark.
- **Verify dial features and orientation.**
  - On the [Snowflake](https://www.grand-seiko.com/us-en/collections/sbga211g), use trapezoids at 6, 9 and 12. Keep the other markers rectangular with a short polished marker beside the date. The [Shunbun](https://www.grand-seiko.com/us-en/collections/sbga413g) has twin batons at 12. Give each bevel its own plane. Check the hand ridges as they cross the indices. Model the reserve grooves in relief. Follow the [Snowflake dial photo and transcription](https://www.safonagastrocrono.club/resena-grand-seiko-snowflake-sbga211/). Space JAPAN across the left arc and start the smaller 9R65-0BL0 T 2 beneath the left bevel of the six. Both share a curved baseline below the minute ticks. The case code differs from the dial print. Leave the main SPRING DRIVE line horizontal.
  - Compare the [Daytona 126500LN](https://www.rolex.com/en-us/watches/cosmograph-daytona/m126500ln-0001) against the [wrist and dial photos](https://teddybaldassarre.com/blogs/watches/owner-s-review-one-year-later-with-the-rolex-daytona-126500). Raise the two side register centres slightly above the pinion. Cut all three apertures and project the same dial coordinates across the recessed surfaces. Check the thin black rings, short markers at 3, 6 and 9, red lettering, and running seconds at 6.
  - Tudor Black Bay 58/54 has a closed gilt railroad minute track ring and compact 12 o'clock bezel triangle (red on BB58, silver on BB54).
  - Speedmaster has large recessed snailed subdials (`r ≈ 4.2 mm`), long 1/3-second ticks, twin 12 o'clock dots, and tapered pointed baton hands.
  - Royal Oak has a thin outer chapter ring, bold rounded-tip batons, and a short 3 o'clock baton stub beside the color-matched date window.

---

## 3. Materials, Lighting & Framing

- **Check brushing across a full bracelet**. A bank of narrow strips repeats on every curved link. Use broad lights on satin faces and keep sharper highlights on the shoulders. Compare adjacent links at a shallow angle and check that the grain fades with distance.
- **Check large polished faces at grazing angles.** The Santos uses `MAT.cartierPolish` for a broad reflection across the curved bezel. Use `MAT.flatMirror` for small flat seats. Reserve the narrower strips of `MAT.steelMirror` for polished flanks and chamfers.
- **Keep curved cases high-contrast; give flat dial furniture subtle 3D crown normals.** Never flatten the studio light strips on cases, lugs, bezels, or bracelets — they give steel its metallic contrast. Flat planar hands and applied indices share a single normal and will strobe between dark grey and flat white under those strips; give them dedicated crowned shaders (`handMetal` in [submariner.ts](../src/watches/submariner.ts), `MAT.handMetal`, `MAT.goldHand`, and `MAT.bluedHand` in [watch-kit.ts](../src/watches/watch-kit.ts)) that add subtle 3D vertex-normal curvature (`normal + vec3(position.x * 0.18, position.y * 0.042, 0)`) and cap peak `l` at `1.25` so mirror highlights sweep smoothly along every hand and index.
- **Make all date discs lighting-reactive.** Use `MeshStandardMaterial` (or multiply by `lightColor` in Cyclops shaders) so white date wheels dim naturally in Evening lounge and Night scenes instead of glowing bright white in the dark.
- **Keep the watch centered, sweeping, and properly lumed.** Every watch in [catalog.ts](../src/catalog.ts) defines `pinionHeight` and `beatRate` (`28800`, `21600`, `'continuous'`, or `null`). Tag the live seconds group with `name = 'seconds-hand'` and `userData.baseAngle` (on chronographs like the Speedmaster 3861, tag the 9 o'clock running-seconds subdial while parking the central chrono hand at 12). Match lume color and placement to the real reference (`snow`/`MAT.lumeBlue` Rolex Chromalight blue, `MAT.lumeCyan` Tissot PRX BGW9, `MAT.lumeGreen` Speedmaster & Royal Oak green, `MAT.creamLume` Tudor Black Bay vintage cream / green glow; zero lume on dress watches like Tank, Santos, and Grand Seiko). Model every luminous dial feature (including Speedmaster 12 o'clock twin dots and chrono spear tip) as 3D geometry with a lume material, not only 2D dial paint.
- **Scene backdrops and deployment.** Use aspect-preserving parallax quads in [environments.ts](../src/environments.ts) with a 24-tap Golden-Angle Vogel-spiral optical disc bokeh (`textureLod`) rather than sparse ring blurs or stretched static spheres. Keep the inline `#loader` in [index.html](../index.html) so the page never flashes unstyled HTML before the `.glb` hands and first WebGL frame render. GitHub Pages serves `origin/gh-pages` (not `main`), so run `npm run deploy` after pushing to `main` to publish live updates.

---

## 4. Browser Review Checklist

Run the checks from the project root with Chrome installed. Use a Node version that can import TypeScript directly, as for the catalogue tests.

```sh
npm test
npm run build
node tests/preview.mjs
node scripts/review-watches.mjs
node scripts/review-watches.mjs 13
node scripts/review-watches.mjs 22
node scripts/review-watches.mjs 17 --dials
```

[review-watches.mjs](../scripts/review-watches.mjs) reads all entries in [catalog.ts](../src/catalog.ts). The standard run writes three labelled sheets named `review-<cm>-<view>.local.png`. The default wrist is 17 cm. Every tile uses the same 64 mm camera span at the pinion. Perspective changes the apparent width of parts above and below it. Measure the mesh for dimensions.

The `--dials` run writes one 2160 px image per catalogue entry as `review-<cm>-dial-<id>.local.png`. A 38.4 mm field gives ten times the pixels per millimetre of a 360 px overview tile at 64 mm. Inspect the original files at full size beside the matching reference crops. Enlarging a low-resolution source cannot recover missing detail.

Save a baseline before editing. The next run replaces sheets for the same wrist size. Compare every tile against its reference and the baseline, including other models that use the same material or bracelet code. Recheck the smallest and largest wrists after changing a join. A clean browser run checks for runtime errors. It cannot judge the match to a photograph.

Inspect each view before committing.

| View | What to verify |
| --- | --- |
| **Front** | Silhouette, bezel-to-dial ratio, lug shape, crown/pusher angles, dial layout, typography, subdial/date placement, hand proportions. |
| **Three-quarter** | End-link fit against case and inner lug walls, bracelet link seams (zero stagger gaps), brushed vs. polished contrast, crystal glare. |
| **Side profile** | Total thickness, caseback contact on wrist, downward lug droop, crown/pusher clearance, crystal dome/box height. |
| **Multi-size & scenes** | Compare sizes with the same camera and light. Look for skin through hinges, links inside the wrist, detached straps and rigid overhang. Preserve the measured case size even when the lugs reach beyond a small wrist. Try another lighting preset before changing a finish. |


## 5. Lessons from the multi-angle review

### What to measure and what to estimate

Record the reference number before taking ratios. Exclude the crown and pushers from case width. Check the date position, seconds hand and bezel markings before using an image. A search for the Black Bay 54 returned a chronograph and an unrelated red-triangle diver. Reject photos that fail those checks.

The case dimensions below come from published specifications. Corner radii, local slopes, texture scale and reflection strengths are visual estimates. Keep those separate when transferring a design to a new size.

| Watch and photo sources | What to check in the render |
| --- | --- |
| Tank Must [WSTA0042](https://www.cortinawatch.com/th/en/cartier/tank/wsta0042/) and [WSTA0041](https://www.carollinum.cz/en/watches/cartier-tank-must-wsta0041) | Small measures 29.5 by 22 mm and Large measures 33.7 by 25.5 mm. Keep the inner rail straight against the leather. Round the outer ends inward and let the crossbars meet the inside of each rail below its crest. The dial opening is about 64% of total length. Check for a narrow leather roll and visible stitching between the tips. Check that the blue cabochon remains visible from the crown side. |
| Santos [WSSA0029](https://www.cortinawatch.com/tw/en/cartier/santos-de-cartier/wssa0029/) and [WSSA0018](https://www.bachmann-scher.de/fileadmin/watches/023357/CARTIER_SANTOS_Large_Ref_WSSA0018_Stainless_Steel_Box_Papers_Bj-20203.jpg) | Medium measures 41.9 by 35.1 mm and Large measures 47.5 by 39.8 mm. Only Large has the date at six. From the supplied front views, the distance between bracelet seams is about 97% of case width. The first screwed link sits between the lug tips. Count that link as bracelet when tracing the bezel. At a tilt check for a polished rim, brushed shoulder, narrow reveal, raised bezel and recessed glass. Subtract the extrusion bevel on each side when setting the outline. Bend the bezel, shoulder and screw seats together. Give the crystal a shallower curve so it clears the hands. |
| [Moonwatch 310.30.42.50.01.001](https://www.cortinawatch.com/tw/en/omega/speedmaster/310-30-42-50-01-001/) and [dial close-up](https://gpwatches.com.au/cdn/shop/files/6E758844-2D31-4BA8-AA31-5DE31F500258.jpg?v=1710837422) | Cut three holes in the main dial. Seat each register below the dial and drop the outer track at the step. Project the print using dial coordinates including the register offset. Keep the 60-second, 30-minute and 12-hour scales distinct. Tachymeter angle in turns equals 60 divided by the indicated rate. Check the dot over 90 and the space between 200 and 190. Keep all five rows brushed on the Hesalite bracelet. |
| [Black Bay 58 and 54 comparison](https://teddybaldassarre.com/blogs/watches/tudor-black-bay-54-vs-58) and [M79000N](https://www.tudorwatch.com/en/watches/black-bay-54/m79000n-0001) | The 58 has a red triangle, gilt scale, first-quarter hashes and diamond seconds. The 54 has a silver scale, no intermediate hashes and lollipop seconds. Restrict fluting to the skirt. Turn the insert and inner seat separately so the sapphire has a continuous circular edge. |
| Royal Oak [15550ST](https://monochrome-watches.com/audemars-piguet-royal-oak-selfwinding-37mm-in-steel-blue-dials-15550st-hands-on-review-price/) and [15510ST](https://res.cloudinary.com/wc-photo/image/upload/c_fill%2Cw_3000%2Ch_2000%2Cg_center/f_auto/q_auto/v1713339321/cms/15510STdial-_f057b73307?_a=BAVAfVDW0) | Bow the eight sides slightly. Follow the same curve on the gasket, skirt and top. Roll both edges of the polished bevel, about 7% of bezel radius here. The highlight should spread across the bevel as the watch turns. Both sizes use the requested charcoal dial with an applied AP above the name. This is a custom dial on the listed case sizes. Sample the circular aperture independently of the eight screw positions. Look along the bracelet for a thick black wedge under the bezel. |
| Grand Seiko [SBGA211](https://www.grand-seiko.com/sg-en/collections/sbga211g) and [SBGA413](https://www.grand-seiko.com/us-en/collections/sbga413g) | Snowflake measures 41 by 49 by 12.5 mm and Shunbun measures 40 by 47 by 12.8 mm in width, length and thickness. Preserve the envelope. Tuck the lower flank inward and sweep the lugs down. Snowflake has a distinct polished bezel. Shunbun carries more of its height in exposed box sapphire. Inspect the thin seat at six and twelve for a wavy line from the dial edge. Check the two facets of each baton against the pink dial. |
| [Submariner Date 126610LN](https://www.rolex.com/watches/submariner/m126610ln-0001) and [crystal close-up](https://ginzo.jp/cdn/shop/products/810000115179000-11_1000x.jpg?v=1674821863) | Trace the cross-section from the engraved rehaut through the seat, glass wall and top bevel. Use a single glass surface. A second mirror ring across the glass produces competing highlights at normal wrist size. Look for a continuous radius where the guards meet the crown. Check both date variants. |

### Diagnosing moving highlights

The live view uses multisampling at up to 3× / 10.5M px on hardware GPUs (2× / 5.2M px on software WebGL) and samples metal normals inside the covered part of each triangle. Idle mechanical ticks (`6–8 Hz`) use 4-sample subpixel SSAA; settled static views, captures, and review sheets average 8 subpixel views on the GPU. Compare moving and settled frames at identical zoom. White flecks that disappear after settling often come from polished edges thinner than a pixel. Check the hands, marker rims, crystal seat and centre links before adding more geometry.

1. Freeze the camera and compare a close-up with a wrist-size view. Rotate a few degrees each way. A persistent polygon points to the outline. A single vertical pinch points to the seam normals. Sparkle that changes with zoom can come from subpixel highlights, grain or overlapping surfaces.
2. In a turned surface, share the first and last normal at each profile height. Match adjacent segment counts on thin concentric parts. Check face winding with a one-sided material. A two-sided mirror can hide reversed faces.
3. Filter each reflected light strip using the screen-space derivative of its coordinate. Subtract two softened steps so a narrow strip loses intensity as it shrinks below one pixel. Blend the front and back of the studio across the horizon. Attenuate grain across the brushing direction as it becomes too fine to resolve.
4. Subdivide long triangles before bending a polished deck. For a drop of k times y squared, add 2ky times the original normal's z component to its y component and normalize. Tilt each screw by the local slope. A diagonal stripe that stays on a triangle boundary indicates a shading error.
5. Inspect the case from both the crown and strap ends. Keep support blocks below the lowest visible part of each end-link. Check the caseback, dial, hand tips, screw heads and crystal against one common height datum. Update pinionHeight when the hand stack moves.
6. On rectangular Cartier dials, align the serifs along each side and shear off-center numerals toward the hands. Check IIII, the inverted VI or date, and the space around SWISS MADE at the smallest size.
7. Stop crown flutes at the grip. Give the face a separate smooth cap for its signature. A cut deeper than the local radius folds the mesh through its axis. A six-sided crown needs six planes.
8. Trace the visible surface of an integrated bracelet around the wrist. The top of a tilted link shifts horizontally by half its thickness times the sine of the tilt. Align the PRX tongue and notch at that surface. Check the next two seams as well as the one at the case. Follow the same curve with the Carbon strap texture.
9. Compare the five Jubilee rows to the end link on each fluted Datejust. A repeated wave in the surface makes a row of false highlights. Give the link a single smooth slope and roll its edges. On both Tudors, check that the coin edge ends below the smooth insert and that the gilt seconds hand stays legible.

## 6. Dial and dimension audit

Match the model ID on each sheet to its reference below. Keep the common scale for size comparisons and inspect a separate close-up for print.

### Measuring the model

All figures are in mm. The first three numbers are the model's case width, length and height. Exclude crowns, pushers, projecting guards and the magnifier. Measure height from the caseback to the top of the crystal. On the Submariner the tips drop below the caseback. Use their full span for length and the bezel for width. The fourth column distinguishes a published or reported fit from a modelling estimate.

Band widths run from the case toward the clasp. The second value is the target width of the last links or strap, excluding clasp hardware. A tilde marks an estimate. Integrated bracelets have a narrow attachment and a much wider visible first link. The PRX connector belongs in the notch width field. Keep the full link width when fitting the bracelet around the wrist.

| Reference | Case W x L x H | Band start to end | Evidence and limits |
| --- | --- | --- | --- |
| [Datejust 36 mint green](https://www.rolex.com/watches/datejust/m126234-0051) | 36 x 43.3 x 11.7 | 20 to ~15.5 | [Measured examples](https://watch.the1916company.com/videos/rolex-datejust-126234-1) vary slightly in thickness. |
| [Datejust 41 bright blue](https://www.rolex.com/watches/datejust/m126334-0002) | ~39.6 x 47.5 x ~11.7 | 21 to ~16 | 41 is the catalog diameter. The model uses a 39.5 bezel. [Fit data](https://tempuseuropa.com/en/reference/rolex-datejust-41-126334) and [strap sizing](https://delugs.com/pages/rolex-datejust-41-126334-0006) are secondary sources. |
| [Datejust 36 domed](https://www.rolex.com/en-us/watches/datejust/m126200-0002) | 36 x ~43.3 x ~11.7 | 20 to ~15.5 | 126200-0002. Convex steel bezel, silver dial, three-row Oyster. |
| [Datejust 41 smooth](https://www.rolex.com/en-us/watches/datejust/m126300-0011) | ~39.6 x ~47.5 x ~11.7 | 21 to ~16 | 126300-0011. Broad polished slope with a narrow lip. Bright black dial and Oyster bracelet. Case dimensions estimated from the fluted version. |
| [Day-Date 36](https://www.rolex.com/en-us/watches/day-date/m128238-0008) | 36 x ~43.4 x ~12 | ~20 to ~16 | Yellow gold, champagne diamond dial, President bracelet. |
| [Day-Date 40](https://www.rolex.com/en-us/watches/day-date/m228235-0025) | 40 x 47.4 x 12 | ~21 to ~16 | Everose gold, olive dial and applied Romans. [Case measurements](https://watch.the1916company.com/videos/rolex-day-date-40-green-dial-rose-gold-228235-review). |
| [Submariner Date](https://www.rolex.com/watches/submariner/m126610ln-0001) | 40.47 x 48.13 x 12.33 | 21 to ~17 | Nominal 41. See the [caliper discussion](https://rolexforums.com/archive/index.php/t-813791.html). |
| [Submariner](https://www.rolex.com/watches/submariner/m124060-0001) | 40.47 x 48.13 x 12.33 | 21 to ~17 | Shared case approximation for the two [41 mm references](https://timelessticks.com/models/rolex-submariner/). |
| [GMT-Master II Batman](https://www.rolex.com/en-us/watches/gmt-master-ii/m126710blnr-0003) | 40 x ~47.56 x ~12 | 20 to ~16 | Oyster 126710BLNR-0003. [Fit measurements](https://millenarywatches.com/rolex-126710blnr-dimensions-size/) inform thickness and lug width. The case profile and lug span are adapted from the Submariner. |
| [GMT-Master II Pepsi](https://www.watch24.ca/wp-content/uploads/2020/03/m126710blro-0001.pdf) | 40 x ~47.56 x ~12 | 20 to ~16 | 126710BLRO-0001. Jubilee, blue upper half, red lower half and red arrow. |
| [GMT-Master II Root Beer](https://www.rolex.com/en-us/watches/gmt-master-ii/m126711chnr-0002) | 40 x ~47.56 x ~12 | 20 to ~16 | 126711CHNR-0002. Black and brown ceramic. Check Everose on the Oyster centres, crown, bezel teeth, hands and marker surrounds. Keep the lugs steel. |
| [GMT-Master II Bruce Wayne](https://www.rolex.com/en-us/watches/gmt-master-ii/m126710grnr-0003) | 40 x ~47.56 x ~12 | 20 to ~16 | 126710GRNR-0003. Jubilee, black and grey ceramic, green arrow and green GMT-MASTER II lettering. |
| [Cosmograph Daytona Panda](https://www.rolex.com/watches/cosmograph-daytona/m126500ln-0001) | ~39.6 x 47.6 x 11.9 | 20 to ~16 | Nominal 40 mm 126500LN with thin Oystersteel rim framing black Cerachrom bezel, symmetric lugs, screw-down pushers, PCL Oyster, and 6h running seconds (Calibre 4131, 28,800 vph). |
| [Daytona Black](https://www.rolex.com/en-us/watches/cosmograph-daytona/m126500ln-0002) | ~39.6 x 47.6 x 11.9 | 20 to ~16 | 126500LN-0002. Check the white lettering on black lacquer, dark numerals on steel rings and hand contrast in shadow. |
| [Daytona Ice Blue](https://www.rolex.com/en-us/watches/cosmograph-daytona/m126506-0001) | ~39.6 x 47.6 x 11.9 | 20 to ~16 | 126506-0001. Nominal 40 mm platinum. Match the ice-blue counters and chestnut rings to the brown ceramic bezel. Case and bracelet geometry estimated from the steel model. |
| [PRX 35](https://www.tissotwatches.com/en-in/T1372071104100.html) | 35 x 35 x 10.93 | ~24.1 to ~16 | Published connector 11. |
| [PRX Titanium](https://www.tissotwatches.com/en-gb/T1378074404100.html) | 38 x 37.5 x 10.98 | ~26.2 to ~17 | Published connector 11. |
| [PRX 40](https://www.tissotwatches.com/en-gb/T1374071104100.html) | 40 x 39.5 x 10.93 | ~27.6 to ~18 | Published connector 12. |
| [PRX Carbon](https://www.tissotwatches.com/en-gb/T1379079720100.html) | 40.5 x 40 x 11.23 | ~28 to ~20 | Published connector 12. |
| Tank Small | 22 x 29.5 x 6.6 | 16 to 14 | [Compatible strap dimensions](https://bulangandsons.eu/products/strap-for-cartier-tank-must-the-orange-alligator). |
| Tank Large | 25.5 x 33.7 x 6.6 | 19 to 16 | [Compatible strap dimensions](https://bulangandsons.com/products/strap-for-cartier-tank-must-the-pebbled-bright-grey). |
| [Santos Medium](https://www.cortinawatch.com/tw/en/cartier/santos-de-cartier/wssa0029/) | 35.1 x 41.9 x 8.83 | 18.5 to ~16 | Retailer lists 18.5 between lugs. |
| [Santos Large](https://www.cortinawatch.com/en/cartier/santos-de-cartier/wssa0018/) | 39.8 x 47.5 x 9.38 | 21 to ~18 | Retailer lists 21 between lugs. |
| [Speedmaster Hesalite](https://djp-jewelers.com/products/omega-stainless-steel-wrist-watch-462750) | 42 x 47.5 x 13.58 | 20 to 15 | [Bracelet review](https://www.youtube.com/watch?v=8b4w6RMQ4lw). Secondary sources vary by a few tenths on height. |
| [Black Bay 58](https://wornandwound.com/review/review-tudor-black-bay-fifty-eight/) | 39 x 47.75 x 11.9 | 20 to 16 | Measured length and taper. Rivet heads span 20.33. |
| [Black Bay 54](https://www.tudorwatch.com/en/watches/black-bay-54/m79000n-0001) | 37 x 45.8 x 11.2 | 20 to ~16 | [Measured length](https://www.youtube.com/watch?v=EgNpVn2_dUM). Same rivet allowance. |
| [Royal Oak 37](https://monochrome-watches.com/audemars-piguet-royal-oak-selfwinding-37mm-in-steel-blue-dials-15550st-hands-on-review-price/) | 37 x ~40.2 x 9 | ~24.8 to ~16 | Body length excludes the integrated first links. |
| [Royal Oak 41](https://www.watchguys.com/pages/audemars-piguet-royal-oak-15510st-review) | 41 x ~44.6 x 10.5 | ~27.4 to ~17.4 | Measure rigid overhang separately before comparing to reported on-wrist span. |
| [Snowflake](https://www.grand-seiko.com/us-en/collections/SBGA211G) | 41 x 49 x 12.5 | 20 to ~18 | Grand Seiko publishes the case and attachment. |
| [Shunbun](https://www.grand-seiko.com/us-en/collections/sbga413g) | 40 x 47 x 12.8 | 21 to 18 | [Reported taper](https://www.exquisitetimepieces.com/blog/grand-seiko-sbga413-review/). |
| [Patek Philippe Calatrava 6119R-001](https://www.patek.com/en/collection/calatrava/6119r-001) | 39 x 46.9 x 8.08 | 21 to ~16 | [Factory measurements](https://static.patek.com/pdf/pressreleases/ru/2021_PatekPhilippe_Calatrava_Ref_6119.pdf#page=4) include 8.43 mm to the lug tips and 41.35 mm across the crown. Buckle width is estimated. |

### Calatrava 6119R-001

Compare the [front](https://patek-res.cloudinary.com/media/202096/51887) and [bezel detail](https://patek-res.cloudinary.com/media/206431/51882) at 10×. The two rows of hobnails need separate reflective faces. The model uses an estimated 144 pyramids per row. Keep the polished inner lip visible. Check the strap roll and the curved lug tips in profile.

Use the visible dial diameter as the denominator. The reference and render put the width of PATEK PHILIPPE near 29%, the small seconds diameter near 30% and its centre about 23% below the pinion. Check the space between the register and the five and seven markers. Keep the double marker at twelve, the short baton at six and SWISS below the gold dot. Animate only the subsidiary hand at eight steps per second.

### Lettering and finish

Use face-on photos for text placement. Normalize cap height, line width and vertical position to the dial radius. Keep the plate, print and reflective applied furniture separate. The vector shapes are visual approximations. The manufacturers' original fonts and manufacturing drawings were unavailable.

- Check the Batman against the [Rolex brochure](https://assets.rolex.com/api/brochure/en/gmt-master-ii/m126710blnr-0003.pdf). The blue ceramic runs from 6 through 12 to 18. Centre the colour split on the 6 and 18 numerals. Use odd-hour dots and a solid triangle at midnight. Read the blue arrow against the 24-hour scale. Its minutes should agree with the local minute hand. Check that the polished centre links stay distinct from the brushed sides.
- The Datejust needs the Rolex wordmark, a separate DATEJUST line, an applied coronet, and the correct minute scale for each size. The 41 has five-minute numbers. Rotate the light and check that the sunburst moves while the print stays legible. Check the date against the edge of the magnifier at an angle.
- Compare [Everose](https://www.rolex.com/watchmaking/features/materials/everose) and [yellow gold](https://www.rolex.com/watchmaking/a-unique-approach/plan-les-ouates) under the same light. Use the brushed outside links to judge the tint. Rotate the watch until a bright reflection crosses the flutes and polished centre links. It should approach white while the midtones retain a soft pink or pale honey cast. Check against daylight photographs as well as studio images. Render colours are estimates.
- Check the full Datejust reference at 10x. The bright blue 126334-0002 uses batons and the 126334-0038 uses Romans. Switch between fluted and polished models at the same size to catch reused dial textures. Verify the ink on silver, the five-minute numerals on the 41 and the colour around the magnified date.
- Keep the fluted Jubilee versions in the comparison when checking the domed 36 and smooth 41. Inspect the reflection from the outer edge to the crystal in profile. Compare three-row bracelets at the same wrist size. The President has shorter, rounder links than the Oyster.
- For the Day-Date, inspect the raised coronet below the weekday and the arc of the six letters in MONDAY. The day window spans about 35% of the dial width. Pair the display with 28 as in the reference photos. Check the baguettes at six and nine on the 36. On the 40 check VI, VIII, the split X and four strokes at four. The hands on these two references are solid gold.
- Compare the Datejust and PRX photos linked above with the rendered sheet. Check the width of TISSOT, the small 1853 line and the slanted PRX. A heavy waffle pattern can swallow thin strokes.
- AP and Cartier need sharp thick-to-thin transitions. Grand Seiko needs pointed joins. Omega needs a connected script and a separate symbol. Compare these shapes at close range, then check legibility at wrist size.
- Skip omitted minute marks before saving or rotating the drawing context. An early loop exit after rotation moved the entire Tudor signature during review. Check the top and bottom text against the applied markers.
- Check the finished mesh after every width change. Extrusion bevels grow the outer contour. On multi-row bracelets subtract the cumulative gaps from the outer rows. Measure protruding rivets separately. The rounded case heights in the table allow for hundredth-millimetre differences in the final surfaces.

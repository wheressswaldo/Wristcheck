# Watch Modelling Quick Reference

With [AGENTS.md](../AGENTS.md), this is all you need to read before a watch. Full rules are in [WATCH-MODELLING.md](WATCH-MODELLING.md), for the one section you need.

## 0. Keep it cheap

A watch costs tokens twice: when something enters your context, and again on every later step. Most of the cost has been source files, pictures and notes that nobody needed. None of this loosens a check.

**Read only:** this page, AGENTS.md, the closest sibling model and its facts file, and your brand's part of the [catalogue](WATCH-CATALOGUE.md) (`grep -n` for its heading, then `sed -n` those lines). If your harness keeps project notes, read the one about your brand and no other.

- **Shared builders:** `node scripts/api.mjs` lists every signature and option. `node scripts/api.mjs oysterlock flutedCrown` prints the source of just those. Don't `cat` files in `src/watches/*.ts`, `scripts/` or `tests/`.
- **Don't write your own tools** for ticking the plan (`tick.py`), publishing (`ship.mjs`), pictures of the watch change (`swap-frames.mjs`), crops with a grid (`crop.py`) or the reviewer's files (`review-pack.mjs`).
- **Pictures:** put crops on one sheet with `crop.py` in place of opening photos one by one, and never open a photo larger than 1500 px as it is. Look at both review sheets after the first build and leave the rest to the reviewer. In between, render only what you changed, with `--look <id> <view> px=600` or `--pair`.
- **Command output:** end long commands with `| tail -20`, cut long lines with `cut -c1-200`, and never print a whole lock file, mesh or traced path.
- **Fewer steps:** fix all the findings of a round in one edit, and run the checks once after it.

## 1. Pipeline

```sh
# 1. Photos and US prices, on one contact sheet (reviews.local/<id>-refs/refs-sheet.jpg)
python scripts/fetch-refs.py <id> "<Brand Model Ref>"
python scripts/fetch-refs.py <id> --url <page_or_image_url ...>   # missing angles
python scripts/fetch-refs.py <id> --sheet-only                    # after saving files by hand

# 2. Measure the front photo, and look closer
python scripts/measure-watch.py <front_photo> --width <mm> --expected-lug <mm>
python scripts/crop.py <front_photo> x=<px> y=<px> scale=<px/mm> dial=-17:17:-17:17 lug=-14:14:14:24
python scripts/crop.py <photo> <photo> <photo>@left,top,right,bottom

# 3. Trace sharp print (--3d for lume and applied numerals)
python scripts/trace-print.py <front_photo> x=<px> y=<px> scale=<px/mm> preview=reviews.local/trace.jpg NAME=l:r:b:t ...

# 4. Check and look
node scripts/validate-watch.mjs <id>
node scripts/review-watches.mjs --sheet <id>          # sheet-<id>-dial.png and sheet-<id>-views.png
node scripts/swap-frames.mjs <id>                     # the watch change; part=off zoom=2.5 for the clasp
node scripts/review-watches.mjs --thumbnails <id>

# 5. The tests of a watch, quiet unless one fails (the app's own run only if the app changed)
node scripts/check-watch.mjs <id>

# 6. A fresh reviewer (see AGENTS.md), then publish and tick
node scripts/review-pack.mjs <id> <front photo> <side> <clasp> <back>
node scripts/ship.mjs <id>                            # after your commit
python scripts/tick.py "<name in the Watch column>" push trailer="Co-Authored-By: ..."
```

---

## 2. Architecture & 2,000-Model Conventions

- **Zero-config catalogue (`src/catalog/<brand>.ts`):** `src/catalog.ts` auto-discovers every `src/catalog/*.ts` file in both Vite and Node 24. Never edit `src/catalog.ts` when adding a brand — just create `src/catalog/<brand>.ts`.
- **Clean layer split under `src/watches/`:**
  - `src/watches/*.ts` — core shared engine builders (`geometry.ts`, `case.ts`, `materials.ts`, `metal.ts`, `strap.ts`, `bracelet.ts`, `clasp.ts`, `links.ts`, `wrist.ts`, `dial-print.ts`).
  - `src/watches/brands/*.ts` — reusable brand kits (`rolex.ts`, `cartier.ts`, `omega.ts`, `tissot.ts`, `gshock.ts`, `seiko-diver.ts`, `seiko-back.ts`).
  - `src/watches/print/*.ts` — generated traced vector paths & 3D numeral polygons (`murph-print.ts`, `j12-print.ts`, etc.). Always keep large traced paths here instead of inline in model files.
  - `src/watches/models/<brand>/<model>.ts` — model builders (`index.ts` globs `./models/**/*.ts`, supporting both brand-nested `'hamilton/murph'` and legacy flat `'murph'`). Prefer `<brand>/<model>.ts` for new brands/models so folders stay small at 2,000 models.
- **Share one builder per family:** Sibling sizes or dial/bezel editions of one watch line should share one parameterized model file (like `submariner.ts`, `datejust.ts`, `prx.ts`) via a small config table rather than duplicating full files.

## 3. Core Builders & Gotchas

### Coordinates & `polar()` winding (`src/watches/geometry.ts`)
- Units = **mm**. `+X` toward 3 o'clock (crown), `+Y` toward 12 o'clock, `+Z` away from wrist. Caseback bottom = `z = 0`.
- **`polar(profile, flutes=0, depth=0, segments=256)` normal rule:** `(du × dv) = (0, -r·dz/dv, +r·dr/dv)`.
  - **`r` increasing (`dr > 0`) → `+Z` (UP)** | **`z` decreasing (`dz < 0`) → `+r` (OUTWARD)**
  - **`r` decreasing (`dr < 0`) → `-Z` (DOWN)** | **`z` increasing (`dz > 0`) → `-r` (INWARD)**
  - **Midcase:** top inner deck → outer chamfer → down flank → underside tuck.
  - **Bezel:** inner crystal wall bottom → UP inner lip → OUTWARD & DOWN gentle top slope (`25°–38°` so polished metal gleams bright silver; slopes `≥ 45°` turn dark grey!) → outer vertical step.
  - **Rehaut (faces UP & INWARD):** dial outer edge `(r_dial, dialZ)` → UP & OUTWARD to inner bezel `(r_in, z_top)`.
- Date and weekday windows: `calendarTex`/`windowTex` + `roll` + `figures` from `calendar.ts`, never fixed print, so Local time can turn them to today. Check with `node scripts/review-watches.mjs --calendar <id>`.
- Stones: `gem(parent, r, material, turn)` from `gem.ts` is a cut stone, never a ball. Centre them on the stroke they sit in, evenly spaced, with no claw beads unless the owner asks.
- Helpers: `put(parent, geom, mat, x, y, z)`, `groupAt(parent, x, y, z, rz)`, `handAt(parent, 'hour'|'minute'|'seconds'|'gmt'|'day', z, angleCCW, x, y)` (`angle=0` points to 12; CW photo angle `d°` → `-d*pi/180`), `coin(p, m, r, z, h, x, y)`, `box(p, m, x, y, z, w, h, d, bevel)`, `slab(p, pts, m, z, h, bevel)`, `mirror(pts)`, `shapeWithHoles(outer, holes, depth, bevel)`, `crownRib(r, z, cut)`, `flutedCrown(parent, {x, z, radius, length, flutes, cut, dome, body, cap})`, `flutes(...)`, `grid(nx, ny, (u,v)=>[x,y,z])`.

### Lugs (`src/watches/case.ts`)
- `buildLugs(root, {inner, length, clip, edge, top, bottom, fall, belly, bevel, tip, rake, face, flank, edgeFinish})`
  - `inner`: half lug width (`lugW/2 + 0.04`), `length`: half lug-to-lug (`L2L/2`), `clip`: `< bezel outer R` so lug top never cuts into bezel/dial.
  - `edge`, `top`, `bottom`: `traced([[y, val], ...])` starting at `y = -4` through `length`.

### Materials & Dial Textures (`src/watches/materials.ts`, `src/watches/metal.ts`)
- **Use `dialCanvas(2048, discRadius, c => ...)`** for every circular dial matching `CircleGeometry(discRadius)` — guarantees `1 unit = 1 mm` with zero scale drift and auto-guards tiny Safari/WebKit fonts! Never use `Math.random()` — always `seeded(int)`.
- Metals: `metal(alloy, finish)` where `alloy` ∈ `'steel'|'titanium'|'whiteGold'|'platinum'|'yellowGold'|'everose'|'roseGold'|'gilt'|'blued'|'violet'|'pvd'` and `finish` ∈ `'polish'|'satin'|'satinAcross'|'turned'|'radial'|'soft'|'hand'|'blasted'|'frosted'|'coated'`.
- Lume (3D geometry only, **never put metal over lume** — cut holes in hand frames instead!):
  - `MAT.lumeGreen` / `MAT.whiteLume` (white day → green night)
  - `MAT.creamLume` (`#e8e8c8` → green), `MAT.sandLume` (`#d3bc8c` vintage beige → green)
  - `MAT.lumeBlue` / `MAT.chromalight` (icy blue), `MAT.lumeCyan` (BGW9 cyan), `MAT.mintLume`, `MAT.blackLume`
- Crystal: `MAT.crystal` (`renderOrder = 1`), gaps/pinion center: `MAT.darkVoid`.

### Straps, Clasps & Bracelets (`src/watches/strap.ts`, `wrist.ts`, `links.ts`)
- Links that are one notched piece are columns with a `span` (the part of the link's length each covers), not separate columns side by side. A relief on a caseback must stay above `z = 0`, or the watch sinks into the wrist.
- Always build bands inside `fitBand(root, a, b, (band, a, b) => ...)`.
- Straight leather/rubber strap spring-bar offset: **`y_bar ≈ R_case + 0.75..0.95 mm`** (rolled strap tucks just under the midcase rim at `x = 0`, avoiding huge skin gaps at 13 cm).
- `buildStrap(band, {path: new BandPath(wristCurve(a, b, y_bar, z_bar, clearance)), width, buckleWidth, thick, padding, rolled: true, tail, material, lining, holes, buckle, deployant})`.
- **Engraved wide-bar pin buckle:** pass **`square: true`** alongside custom `holes` so `buildBuckle` stops the flat `prong` at the inner bar edge (`far + 0.9`) instead of crossing over the engraved brand mark (`mark: {material, w, h, y: 5.2 + bar * 0.58}`).

### Exhibition / Engraved Caseback (`back.rotation.y = pi`)
- `RingGeometry` text arc: `bottom = false` draws at `(0, -r)` (12h when `angle=0`), `bottom = true` draws at `(0, +r)` (6h when `angle=0`, with `-step` so text reads upright left-to-right). Keep `angle` within `[-1.0, +1.0]` for bottom arcs so they never wrap onto the top arc.
- Print a dial or a caseback that is lettered all round with proportional spacing: `along` gives every letter the same angle, and turns text at the bottom upside down. `curved` in `omega/speedmaster-snoopy.ts` spaces letters by width and can turn their heads inward.
- Never mirror parts with negative scale; keep `pinionHeight` in `src/catalog/<brand>.ts` equal to `dialZ + top of seconds cap`; picker `caption` ≤ 18 chars and unique (`Aqua Terra 38`, `Aqua Terra 41`).

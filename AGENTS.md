# Instructions for coding agents

Wristchecker is a Three.js and TypeScript viewer that shows real watches on a wrist. This file is for any agent that adds, corrects or audits a watch. It says what to read, what to check and when a watch is done. The details stand in the guide it links to.

## Where things are

| What | Where |
| --- | --- |
| What to read, the commands and how to keep a watch cheap | [docs/WATCH-CHEATSHEET.md](docs/WATCH-CHEATSHEET.md) |
| Full process, geometry rules, shared builders, materials and commands | [docs/WATCH-MODELLING.md](docs/WATCH-MODELLING.md), called "the guide" below |
| Sizes, prices, photo sources and quirks of each watch | [docs/WATCH-CATALOGUE.md](docs/WATCH-CATALOGUE.md) |
| The review sheet | [docs/WATCH-REVIEW.md](docs/WATCH-REVIEW.md) |
| Catalogue entries, one file per brand (auto-discovered) | [src/catalog/](src/catalog/) |
| Watch models (supports `<brand>/<model>.ts` nesting) | [src/watches/models/](src/watches/models/) |
| Brand kits & traced print data | [src/watches/brands/](src/watches/brands/), [src/watches/print/](src/watches/print/) |
| Facts about the real watches, which the checks compare with | [facts/](facts/) |
| The ranked list of watches to model, ticked as they go live | [docs/Wristchecker modeling plan.xlsx](docs/Wristchecker%20modeling%20plan.xlsx) |
| App layout, setup and other tests | [README.md](README.md) |

**The skill.** The owner's Claude account has a skill named `watch-modelling`. If your skill list shows it, load it first. It is not in this repository, and you don't need it: this file and the guide cover the same process. Where they differ, follow the guide.

## Before you start

1. Use Node.js 24 and an installed Google Chrome, then run `npm ci`. The checks start their own server and work without a graphics card.
2. Read [docs/WATCH-CHEATSHEET.md](docs/WATCH-CHEATSHEET.md) and the closest sibling model file, and follow its "Keep it cheap" rules. Ask `node scripts/api.mjs` about shared builders in place of opening them, and open a section of the guide only for a detail you lack. Reading everything costs more than the modelling.
3. Look at `git status`. Other people and agents work here, so keep changes that aren't yours.
4. Settle the exact reference, and check that the catalogue doesn't have the watch yet.
   - Look up the reference in the modeling plan before you use it. Many were never verified and some are blank. Correct the row when you find the right one.
   - If the request leaves it open, take the best known version and say so. When an older and a newer generation look about the same, model only the current one.
   - One color per model and size. Different sizes of one model may all be in the catalogue.

## Model a watch

1. **Collect photos.** Run `python scripts/fetch-refs.py <id> "<Brand Model Ref>"` first — it queries authorized and pre-owned dealers in parallel, prints verified US retail prices, deduplicates full-res photos into `reviews.local/<id>-refs/`, and builds one labeled contact sheet (`refs-sheet.jpg`). Inspect `refs-sheet.jpg` against all six required angles (straight-on front ≥1200 px, 9h/crown profiles, first links/strap ends, clasp closed & open, caseback, night lume/wrist shot). **Fallback:** if any angle is missing or no exact SKU matched, use `search_web` (brand site, Hodinkee, Fratello, Worn & Wound, Chrono24, The 1916 Company, Mayors) and supplement via `python scripts/fetch-refs.py <id> --url <page_or_image_url ...>` (or save manually and run `--sheet-only`). Check on every photo that it shows your exact reference; record any part without a photo as an estimate.
2. **Measure.** Run `python scripts/measure-watch.py <front_photo> --width <mm> --expected-lug <mm>` to read case/dial circles, scale cross-check, bezel rings, lug `edge(y)`, crown, minute-track count, hands, and dial RGB swatches in one pass with one combined `measure-sheet.jpg` (grid + 6 zoomed crops). Write `facts/<id>.json` before you build, with numbers from the real watch and never from the model.
3. **Build** from the closest relative: outline and height first, then bezel, band and clasp, dial (`dialCanvas`), hands (`mirror`, `shapeWithHoles`), crown (`flutedCrown`), print. Trace sharp print and 3D numerals in one pass with `python scripts/trace-print.py` (pure numpy + PIL; supports `--3d` and `preview=`) and put large traced paths in `src/watches/print/<name>-print.ts`. Share one parameterized builder per watch family across sibling sizes/variants, and group new models under `src/watches/models/<brand>/<model>.ts`.
4. **Register** it: the `models` table in its model file, an entry in `src/catalog/<brand>.ts` (auto-discovered by `src/catalog.ts` — no `catalog.ts` edit needed for a new brand), the facts file and the thumbnail (`node scripts/review-watches.mjs --thumbnails <id>`).
5. **Check and refine** as described below, until it meets "Done".
6. **Write down what you learned.** Facts about this watch go in the catalogue, with links you have opened. A lesson for other watches goes into the rule it belongs to in the guide. Clean up `reviews.local/<id>-refs/` and temporary `sheet-*` renders when done.

## What to check

```sh
node scripts/validate-watch.mjs --locate <id>   # once: finds the middle and scale of the front photo
node scripts/validate-watch.mjs <id>            # after every round of changes
```

- **FAIL**: fix the model, unless the photo is at fault (see below). A fault in the structure stops the check early, so run it again after the fix: sizes and wrist fit may not have been checked yet.
- **LOOK**: open `reviews.local/validation/<id>.jpg` and decide from the framed places. Fix the model, or add the finding to `accepted` in the facts with a reason and a limit. Never accept a real error to get a PASS.
- **PASS**: nothing measurable is wrong. The watch can still look wrong, so go on to the next part.

**Is the photo at fault?** Suspect it when almost none of the face matches, or the photo's scale is far off, while the model looks right. Then:

- Compare the scale that `--locate` saved with the known case width. It can settle on a wrong one.
- Open the file in `reviews.local/photos/`. It must be the right reference, straight, and named `<id>` with the ending `.png`, `.jpg` or `.webp`. Keep a cut-out photo transparent, because a white background hides errors in the outline.
- A tilted photo has to be straightened with `scripts/straighten.py`, and one that leans needs `turn` in the facts.
- If the download fails, get `front.url` from the facts another way and save it in that folder. Try `curl` first. Some shops refuse cloud machines altogether, so open the picture in a normal browser if you have one.

**Known results in a fresh copy.** `apple-watch-1`, `casio-mdv-106` and `seiko-skx007` FAIL until their photo is prepared as the catalogue describes, because the raw photo is downloaded instead. `cartier-tank-small` gets a LOOK because it has no photo to compare with. `hamilton-khaki-field-38`, `swatch-moonswatch-moon` and `swatch-once-again` get one on cloud machines, where the shops refuse the download. These say nothing about your change. To find out whether another failure is old, run that one watch in a `git worktree` of `origin/main`.

**What the checks can't see.** Compare these with photos yourself: side profile, crown shape, clasp, caseback, engraving, finish of each face, slivers beside the bezel, single letters in tiny print, light print on a dark face, and a hand that is about 1 mm too short.

**Faults that passed every check** and that the owner saw at once: a logo printed over the name, a polished case that looked flat grey, a clasp that came apart while it opened, and fingers that closed on air beside it. So look at the finished watch, still and while it is being changed, before you call it done.

## What to refine

Render the complete visual review pack in one call (two sharp sheets: dial pair + Daylight/Night lume, and Studio views + caseback + 13/22 cm fit) and compare every panel side-by-side with your photos:

```sh
node scripts/review-watches.mjs --sheet <id>
# Optional single-view close-ups when tuning a specific detail:
node scripts/review-watches.mjs --pair <id> <photo> x=<px> y=<px> scale=<px per mm> span=30
node scripts/review-watches.mjs --look <id> front angle profile clasp back links
```

A bezel has a profile. A domed or raised insert (Blancpain Fifty Fathoms) looks like flat aluminium as a cone, and every front check passes: compare angled and side photos, and give `engravedInsert` the curve as more than two points.

Don't assume a ring or a dial is regular. See in the photo which way each bezel numeral stands, which hours have no marker, and which parts of a link are one piece.

Work from the most visible fault to the least:

1. Outline, thickness, and the size of the bezel against the dial.
2. Position, length and width of markers and hands, and the gaps between letters. Put crops of photo and model one above the other at 4x. A word printed on a ring curves with it letter by letter: one straight, rotated line looks bent the wrong way and passes the checks.
3. The band: first link or strap end against the lugs, taper, and gaps between links. Look at 13, 17 and 22 cm wrists.
4. Clasp, caseback and crown.
5. Finish: brushed or polished as in the photo, no black or flat grey metal, no creases. Look in the Studio, in Bright daylight and at Night.

**The final check is by a fresh reviewer**, once your own checks pass and before you publish. `node scripts/review-pack.mjs <id> <photos …>` renders the watch and puts the photos, review sheets, pictures of the watch change, facts and model file in one folder with a brief. Name only photos of the exact reference. Start one reviewer that has not seen your work, and give it just this: "Read <path to brief.md> and do what it says." In Claude Code that is one subagent on the strongest model (`model: "opus"`, not a fork) while a cheaper one such as Sonnet builds.

Check each finding against the photo, fix all that are right in one go, and confirm each with your own render. Start a second reviewer only if the first found a fault of high severity. If you can't start another agent, or the owner doesn't want one, go part by part from the photos yourself and say that no one else reviewed it.

## Look at the watch change

The app shows a hand opening the clasp, taking the watch off and putting the next one on. A model is part of that, so its clasp has to work like the real one:

- **Fingertips hold the real parts.** Thumb and index finger stay on the button, catch, link or strap end for the whole movement. Moving near it isn't enough. The app finds these places on your model, so buttons and edges must be where the real ones are.
- **Nothing jerks.** The fingers take a hanging band where it is and bring it round the wrist to its place. In `rig.ts`, pass new holds on a loose band through `met`, because even a weak pull straight to a place snatches the band there. `jolt` in `tests/swap.mjs` measures it.
- **Parts stay connected.** Every cover, blade and link stays on its hinge from closed to open. Nothing vanishes, jumps or floats.
- **A safety catch flips up and away from the wrist.** On the 6 o'clock half its `userData.open` is negative. The wrong sign folds it into the wrist.
- **Leather bends in wide curves and never passes through itself.** The tail lifts off in one gentle bend, not a fold, its end keeps its curl and droops by its own weight instead of standing out stiffly, and the strap runs under the far bar of the buckle. The app takes care of this if you build the strap with `buildStrap`. [What it needs from your model](docs/WATCH-MODELLING.md#leather-straps).
- **Take the order of opening from the maker's guide or from photos and videos of the real clasp.** Never take it from AI-generated video, which gets clasps wrong.

`tests/swap.mjs` measures much of this without drawing anything. Also look at it yourself, with `node scripts/swap-frames.mjs <id>` or in `npm run dev`: take the watch off and put it on at phone size (`window=440x764`) and in a window at least 1280 px wide, because some faults show in only one of them. Look at the clasp from close up. A small overview hides a gap of a few millimetres.

## What to test

| When | Run |
| --- | --- |
| New or updated watch (all-in-one quiet gate) | `node scripts/check-watch.mjs <id>` (runs `npm test`, `npm run build`, `validate-watch` and `swap.mjs` at 17/14/20 cm; adds `scale.mjs` and `preview.mjs` only when the app differs from `origin/main`; prints compact pass lines and full output only on failure) |
| New kind of clasp or band, or a changed one | Also `FEMALE=1 ONLY=<id> node tests/swap.mjs`, and again with `CM=12` and `CM=20`. `check-watch` tests only the man's hand |
| Changed the app (menus, controls, viewer, assets or the catalogue code, not just a watch) | `npm run build`, then `node tests/preview.mjs` and `node tests/scale.mjs` |
| Changed shared geometry, metal, band or clasp code | `node scripts/validate-watch.mjs --all --no-swap` and `node tests/swap.mjs`, once, after the change. Then run only the watches that fail or get a LOOK on the old code as well |
| Changed `scripts/checks/` | `node tests/validity.mjs` |

- `npm run build` has to end without a type error. If it fails, `preview.mjs` tests the old build without a warning.
- `preview.mjs` can be split with `ONLY=desktop` and `ONLY=phone`, which helps when it times out on a slow machine. Don't run `swap.mjs` beside it there.
- In PowerShell, set variables first: `$env:ONLY='<id>'; node tests/swap.mjs`, and clear them with `Remove-Item Env:ONLY`.
- After a failure, run only what failed until it passes.
- To run failures on the old code: `git worktree add ../old origin/main`, run `npm ci` there, then `node scripts/validate-watch.mjs <ids>` or `ONLY=<ids with commas> node tests/swap.mjs`. A failure that the old code has too says nothing about your change.

## Rules that are easy to break

- Paint textures only with `canvasTex` and seeded random numbers, never `Math.random`. The app frees textures and paints them again.
- Paint a date or weekday with `calendarTex` or `windowTex` (guide, "Date and weekday"), so it turns to today with Local time. Look at it with `node scripts/review-watches.mjs --calendar <id>`.
- Build the band inside `fitBand`, with the groups, `station` values and clasp names that the guide lists under "Band layout". The animation that changes watches needs them.
- Look up how the real clasp opens, and record its kind and source in the facts.
- Under a folding cover, give `foldOver` at most 20 mm, even if the cover is longer, or half of the bracelet stands up during the watch change.
- On a butterfly clasp, use `foldTwice` or `fold` with four pins, and `base` for its buttons. Say in `half` which side each end link belongs to, then look at the open clasp from the side: every link has to hang on its neighbour, and both fingers have to lie on the buttons. See "A butterfly clasp" in the guide.
- Never mirror a part with a negative scale.
- A ceramic bezel has to look like ceramic while the watch turns, not like aluminium. Use `polishedCeramic()` where the real insert is polished and compare several angles (guide, "Polished ceramic").
- Give each watch its own `caption`, the name in the picker, in at most 18 characters with spaces. If another watch has the same name, put the size in both (`Aqua Terra 38`, `Aqua Terra 41`), and shorten the model if that is too long (`OP 41`).
- Give each watch its own line in the `models` table. `npm test` doesn't find a second one on the same line.
- When you take a watch out of the catalogue, name its successor in `REPLACED` in `src/catalog.ts`, so that saved choices still open.
- Don't change shared code for the sake of one watch if a parameter will do.
- Don't commit photos that belong to others.

## Done

A watch is done when all of this is true:

- `validate-watch` says PASS, or LOOK only because no usable photo exists.
- Every test above that applies passes.
- You have looked at the front, angle, profile, clasp and back next to photos, and at three wrist sizes.
- Every size is published, measured or marked as an estimate, and the catalogue has the sources.

Report with your own renders, the verdict and every finding you accepted, what is still an estimate, and any check you didn't run.

## Commit and publish

After finishing and verifying changes, commit, push to main and deploy unless the owner asks you to hold off. Include only changes from the task.

`node scripts/ship.mjs <id>` does steps 2 and 3, and `python scripts/tick.py "<name>" push` does step 4.

1. Put the watch in one commit. Fetch and rebase on `origin/main` before the last full test run, and look for conflicts first. They are common in the brand's catalogue file, `strap.ts`, the tests and the docs.
2. Fetch once more right before you push to `main`, because several agents publish there. If the push is refused, rebase and push again. Never force-push. Then compare `git rev-parse HEAD` with `git ls-remote origin main`. Don't chain the deploy after a piped push, because the pipe hides a failed push and an old state goes live.
3. Run `npm run deploy`. It tests, builds and publishes to GitHub Pages. The site can show the old version for some minutes, so open it with `?v=<commit>`. If two agents deploy at the same time, make sure that the later build contains both watches.
4. Tick the watch in the [modeling plan](docs/Wristchecker%20modeling%20plan.xlsx) once it is live, in a commit of its own. Git can't merge that file: if the push is refused, take the newest version from `origin/main` and tick it again. [How to edit it](docs/WATCH-MODELLING.md#the-modeling-plan) without losing its checkboxes.

With several agents at once, give each its own copy of the repository and its own watch. Shared builders, the catalogue and the guide are where they collide, so merge those one at a time.

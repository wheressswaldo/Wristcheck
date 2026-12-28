# Watch Accuracy Audit Checklist

Fast manual accuracy sweep across all 78 watches in `src/catalog/` on `2026-12-27` (commit `9f22896`).

## Scope & Method
- Ran `node scripts/validate-watch.mjs --all` (71 PASS, 4 LOOK, 3 known raw-photo FAIL) and `node tests/swap.mjs` (78/78 OK).
- Manually inspected **all 78 watches** via side-by-side photo-vs-model contact sheets and full-catalogue 3/4 thumbnail grids, plus deep-dive 6-view `--look` and photo measurements on the 7 flagged candidates and `citizen-bm8180`.
- **Systemic iOS Safari fix (`src/watches/materials.ts`):** Added `guardTinyFonts` in `canvasTex` so any `< 24px` CSS font size on scaled mm canvases renders at `100px` scaled down (preventing WebKit/CoreText font blow-up and upward baseline shift across 28+ watches, as spotted on `citizen-bm8180` on iPhone).
- **Not deeply re-checked in this fast pass:** side profiles, open clasps, casebacks, Night lume, and 13/22 cm wrist close-ups on the remaining 70 accurate watches (outside `chanel-j12-38`, `citizen-bm8180`, and the 7 deep-dive candidates).

## Summary
- **Reviewed:** 78 / 78
- **Fixed in deep dive:** 7 (`ap-royaloak-37`, `ap-royaloak-41`, `bulova-lunar-pilot`, `citizen-bm8180`, `gs-shunbun`, `omega-speedmaster`, `tudor-bb58`) + systemic Safari tiny-font fix in `materials.ts`
- **Verified accurate on deep dive (no mesh change needed):** 2 (`bulgari-serpenti`, `vc-fiftysix-4600e`)
- **Open issues remaining:** 0 (all 71 photo-comparable watches PASS except 3 benign reflection/pose LOOKs; 1 no-photo watch; 3 known raw-photo FAILs)

## Checklist

| Reviewed | Fixed | Watch ID | Title | Ref | Validate | Verdict | Notes |
| :---: | :---: | --- | --- | --- | :---: | --- | --- |
| [x] | [x] | `ap-royaloak-37` | Audemars Piguet Royal Oak | `15550ST` | PASS (1 acc) | Fixed | Brightened silver-ruthenium dial (`[208, 162]`) and lightened groove shadows; brightness delta improved from 14 darker to near match. |
| [x] | [x] | `ap-royaloak-41` | Audemars Piguet Royal Oak | `15510ST` | PASS (2 acc) | Fixed | Fixed tapisserie pitch (`1.252 mm`), exact minute-hand angle (`-54.8°`), and deeper black dial (`[38, 18]`); cleared both LOOKs to PASS. |
| [x] | — | `apple-watch-1` | Apple Watch | `MJ3V2 · A1554` | FAIL (4 acc) | Accurate (photo prep) | Known raw-photo FAIL (template image not composited per catalogue); Utility face, case & white band look accurate. |
| [x] | — | `apple-watch-11` | Apple Watch Series 11 | `MEUP4LW/A` | PASS (5 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `breitling-navitimer-43` | Breitling Navitimer | `AB0138211B1A1` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `bulgari-serpenti` | Bulgari Serpenti Tubogas | `101816` | PASS (2 acc) | Accurate | 6-view deep dive confirmed teardrop steel bevel, coil, diamonds, and guilloché opaline dial look crisp and realistic in 3D. |
| [x] | [x] | `bulova-lunar-pilot` | Bulova Lunar Pilot | `96B258` | PASS (1 acc) | Fixed | Aligned curved `TACHYMETER` radius (`-18.02 mm`) after unhinted `canvasTex` font scaling; PASS. |
| [x] | — | `cartier-panthere-small` | Cartier Panthère | `WSPN0006` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `cartier-santos-large` | Cartier Santos | `WSSA0018` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `cartier-santos-medium` | Cartier Santos | `WSSA0029` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `cartier-tank-francaise` | Cartier Tank Française | `WSTA0065` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `cartier-tank-large` | Cartier Tank | `WSTA0041` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `cartier-tank-small` | Cartier Tank | `WSTA0042` | LOOK | Accurate (no photo) | Known no-photo LOOK; thumbnail/proportions match Tank Must Small scaled from Tank Large. |
| [x] | — | `casio-a158w` | Casio A158W | `A158WA-1 · A158WA-1DF` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `casio-a168w` | Casio A168W | `A168WA-1 · A168W-1` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `casio-ae-1200whd` | Casio “Royale” AE-1200WHD | `AE-1200WHD-1A · AE1200WHD-1A` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `casio-ca-53w` | Casio CA-53W Calculator | `CA-53W-1 · CA-53W-1Z` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `casio-dw-5600ue` | Casio G-Shock 5600 | `DW-5600UE-1 · DW5600E-1V` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `casio-f91w` | Casio F-91W | `F-91W-1` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `casio-ga-2100` | Casio G-Shock “CasiOak” | `GA-2100-1A1 · GA2100-1A1` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `casio-gw-m5610u` | Casio G-Shock GW-M5610U | `GW-M5610U-1 · GWM5610-1` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `casio-mdv-106` | Casio Duro “Marlin” | `MDV-106-1A · MDV106-1AV` | FAIL | Accurate (photo prep) | Known raw-photo FAIL (oblique photo not straightened per catalogue); dial, marlin, bezel & hands look accurate. |
| [x] | [x] | `chanel-j12-38` | Chanel J12 | `H5697` | PASS | Accurate (just built) | Built, refined (round 1 + self-review), validated PASS with 0 accepted findings, deployed in `9f22896`. |
| [x] | [x] | `citizen-bm8180` | Citizen Garrison Eco-Drive | `BM8180-03E` | PASS | Fixed | Fixed iOS Safari sub-2px font blow-up/baseline shift via `canvasTex`, centered `MON 7` by exact glyph bounds, and opened rehaut clearance for `60..55`. |
| [x] | — | `citizen-bn0150` | Citizen Promaster Dive Eco-Drive | `BN0150-28E` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `citizen-tsuyosa` | Citizen Tsuyosa | `NJ0150-56Z` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | [x] | `gs-shunbun` | Grand Seiko Shunbun | `SBGA413` | PASS (2 acc) | Fixed | Tuned `blossom` dial and power-reserve fan to whisper-pale silvery sakura pink; hue delta 3→1, brightness 4→1, face 69%→71%. |
| [x] | — | `gs-snowflake` | Grand Seiko Snowflake | `SBGA211` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `hamilton-khaki-field-38` | Hamilton Khaki Field Mechanical | `H69439931` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `hamilton-khaki-field-auto-38` | Hamilton Khaki Field Automatic | `H70455533` | PASS (4 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `iwc-mark-xx` | IWC Mark XX | `IW328201` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `iwc-portugieser-chronograph` | IWC Portugieser Chronograph | `IW371605` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `movado-museum-classic` | Movado Museum Classic | `0606502` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `omega-aqua-terra-41` | Omega Aqua Terra | `220.10.41.21.01.001` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `omega-seamaster-300m` | Omega Seamaster Diver 300M | `210.30.42.20.03.001` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | [x] | `omega-speedmaster` | Omega Speedmaster | `310.30.42.50.01.001` | PASS (3 acc) | Fixed | Deepened matte black dial, brightened white tachymeter bezel & subdial contrast/rims; cleared all 3 LOOKs to PASS. |
| [x] | — | `orient-bambino-v2` | Orient Bambino Version 2 | `FAC00009N0` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `patek-calatrava-6119r` | Patek Philippe Calatrava | `6119R-001` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `patek-nautilus-5711` | Patek Philippe Nautilus | `5711/1A-010` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-datejust-36` | Rolex Datejust | `126234-0051` | PASS (3 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-datejust-36-smooth` | Rolex Datejust | `126200-0002` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-datejust-41` | Rolex Datejust | `126334-0002` | LOOK | Accurate (benign LOOK) | Model accurate; single LOOK (`lone mark` at 3:30) is the photo's Cyclops lower-rim reflection (same artifact accepted on DJ 36). |
| [x] | — | `rolex-datejust-41-smooth` | Rolex Datejust | `126300-0011` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-day-date-36` | Rolex Day-Date | `128238-0008` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-day-date-40` | Rolex Day-Date | `228235-0025` | PASS (3 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-daytona-black` | Rolex Daytona Black | `126500LN-0002` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-daytona-ice-blue` | Rolex Daytona Ice Blue | `126506-0001` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-daytona-panda` | Rolex Daytona Panda | `126500LN` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-explorer-36` | Rolex Explorer | `124270-0001` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-gmt-batman` | Rolex GMT “Batman” | `126710BLNR` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-gmt-bruce-wayne` | Rolex GMT “Bruce Wayne” | `126710GRNR` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-gmt-pepsi` | Rolex GMT “Pepsi” | `126710BLRO` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-gmt-root-beer` | Rolex GMT “Root Beer” | `126711CHNR` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-submariner` | Rolex Submariner | `124060` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `rolex-submariner-date` | Rolex Submariner Date | `126610LN` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `seiko-5-srpd51` | Seiko 5 Sports | `SRPD51K1` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `seiko-5-ssk001` | Seiko 5 Sports GMT | `SSK001` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `seiko-alpinist-sarb017` | Seiko Alpinist 2006 | `SARB017` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `seiko-alpinist-spb121` | Seiko Alpinist 2020 | `SPB121J1` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `seiko-presage-srpb43` | Seiko Presage “Cocktail Time” | `SRPB43 · SRPB43J1` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `seiko-skx007` | Seiko SKX007 | `SKX007K1` | FAIL (2 acc) | Accurate (photo prep) | Known raw-photo FAIL (oblique photo not straightened per catalogue); matte dial, orange `DIVER'S 200m`, bezel & Z22 strap look accurate. |
| [x] | — | `seiko-snk809` | Seiko 5 SNK809 | `SNK809K2` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `seiko-spb143` | Seiko Prospex SPB143 | `SPB143J1` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `swatch-moonswatch-moon` | MoonSwatch Mission to the Moon | `SO33M100` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `swatch-once-again` | Swatch Once Again | `GB743-S26` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `tag-heuer-monaco-calibre-11` | TAG Heuer Monaco | `CAW211P.FC6356` | LOOK (1 acc) | Accurate (benign LOOK) | Model accurate; single LOOK is a 0.35 mm inner corner-shadow shift at 8 o'clock. |
| [x] | — | `timex-ironman-classic-30` | Timex Ironman Classic 30 | `T5H591` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `timex-q-reissue` | Q Timex 1979 Reissue | `TW2T80700` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `timex-weekender` | Timex Weekender | `T2N651` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `tissot-gentleman` | Tissot Gentleman | `T127.407.11.041.00` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `tissot-prx-35-ice-blue` | Tissot PRX | `T137.207.11.351.00` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `tissot-prx-38` | Tissot PRX | `T137.807.44.041.00` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `tissot-prx-40-white` | Tissot PRX | `T137.407.11.111.00` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `tissot-prx-carbon` | Tissot PRX Carbon | `T137.907.97.201.00` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `tudor-bb54` | Tudor Black Bay 54 | `M79000N` | LOOK (1 acc) | Accurate (benign LOOK) | 98% face match; single LOOK is a 0.38 mm hour-hand snowflake offset (photo posed slightly past 10:10). |
| [x] | [x] | `tudor-bb58` | Tudor Black Bay 58 | `M79030N` | PASS | Fixed | Replaced scaled BB54 lug curve with measured BB58 tapered lug profile (`half58`); cleared 1.21 mm outline LOOK to PASS (98% face). |
| [x] | — | `vc-fiftysix-4600e` | Vacheron Constantin Fiftysix | `4600E/000A-B487` | PASS (1 acc) | Accurate | 6-view deep dive confirmed 94% face match, accurate faceted numerals in 3D, and Safari caseback/rotor text fixed via `canvasTex`. |
| [x] | — | `vostok-amphibia-420` | Vostok Amphibia 420 | `420059` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |

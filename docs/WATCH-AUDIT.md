# Watch Accuracy Audit Checklist

Fast manual accuracy sweep across all 78 watches in `src/catalog/` on `2026-12-27` (commit `9f22896`).

## Scope & Method
- Ran `node scripts/validate-watch.mjs --all` (68 PASS, 7 LOOK, 3 known raw-photo FAIL) and `node tests/swap.mjs` (78/78 OK).
- Manually inspected **all 78 watches** via side-by-side photo-vs-model contact sheets (`reviews.local/audit/val-01..08.jpg`, `looks-6.jpg`) and full-catalogue 3/4 thumbnail grids (`thumbs-01..02.jpg`), plus `results.json` outlier & `accepted` metrics.
- **Not deeply re-checked in this fast pass:** side profiles, open clasps, casebacks, Night lume, and 13/22 cm wrist close-ups (except `chanel-j12-38`, which received a full build review).

## Summary
- **Reviewed:** 78 / 78
- **Accurate (no action needed):** 71 (64 clean PASS, 3 benign LOOKs, 3 known raw-photo FAILs whose models look accurate, 1 no-photo watch)
- **Optional minor visual polish (none broken):** 7 (`ap-royaloak-37`, `ap-royaloak-41`, `bulgari-serpenti`, `gs-shunbun`, `omega-speedmaster`, `tudor-bb58`, `vc-fiftysix-4600e`)
- **Severe / inaccurate models found:** 0

## Checklist

| Reviewed | Fixed | Watch ID | Title | Ref | Validate | Verdict | Notes |
| :---: | :---: | --- | --- | --- | :---: | --- | --- |
| [x] | [ ] | `ap-royaloak-37` | Audemars Piguet Royal Oak | `15550ST` | PASS (1 acc) | Minor polish | Accurate shape/hands; dial reads darker slate-grey than bright silver-ruthenium photo (`bright 14`). |
| [x] | [ ] | `ap-royaloak-41` | Audemars Piguet Royal Oak | `15510ST` | LOOK (2 acc) | Minor polish | LOOK: tapisserie grid slightly dimmer/wider pitch + 0.37 mm minute-hand offset vs photo; overall silhouette/dial accurate. |
| [x] | — | `apple-watch-1` | Apple Watch | `MJ3V2 · A1554` | FAIL (4 acc) | Accurate (photo prep) | Known raw-photo FAIL (template image not composited per catalogue); Utility face, case & white band look accurate. |
| [x] | — | `apple-watch-11` | Apple Watch Series 11 | `MEUP4LW/A` | PASS (5 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `breitling-navitimer-43` | Breitling Navitimer | `AB0138211B1A1` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | [ ] | `bulgari-serpenti` | Bulgari Serpenti Tubogas | `101816` | PASS (2 acc) | Minor polish | Accurate teardrop case, 38 stones, guilloché dial & coil; outer bezel steel rim reads slightly matte vs photo. |
| [x] | — | `bulova-lunar-pilot` | Bulova Lunar Pilot | `96B258` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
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
| [x] | — | `citizen-bm8180` | Citizen Garrison Eco-Drive | `BM8180-03E` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `citizen-bn0150` | Citizen Promaster Dive Eco-Drive | `BN0150-28E` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `citizen-tsuyosa` | Citizen Tsuyosa | `NJ0150-56Z` | PASS (2 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | [ ] | `gs-shunbun` | Grand Seiko Shunbun | `SBGA413` | PASS (2 acc) | Minor polish | Accurate hands/case/markers; dial & 7-8h power-reserve wedge read slightly warmer/darker brownish-rose than photo (`face 69%`). |
| [x] | — | `gs-snowflake` | Grand Seiko Snowflake | `SBGA211` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `hamilton-khaki-field-38` | Hamilton Khaki Field Mechanical | `H69439931` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `hamilton-khaki-field-auto-38` | Hamilton Khaki Field Automatic | `H70455533` | PASS (4 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `iwc-mark-xx` | IWC Mark XX | `IW328201` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `iwc-portugieser-chronograph` | IWC Portugieser Chronograph | `IW371605` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `movado-museum-classic` | Movado Museum Classic | `0606502` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `omega-aqua-terra-41` | Omega Aqua Terra | `220.10.41.21.01.001` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | — | `omega-seamaster-300m` | Omega Seamaster Diver 300M | `210.30.42.20.03.001` | PASS | Accurate | Front photo vs model and thumbnail match closely. |
| [x] | [ ] | `omega-speedmaster` | Omega Speedmaster | `310.30.42.50.01.001` | LOOK (3 acc) | Minor polish | LOOK: lower tachymeter (`100`-`130`) slightly dimmer, `OMEGA Speedmaster PROFESSIONAL` slightly smaller/lighter, subdial recess contrast softer. |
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
| [x] | [ ] | `tudor-bb58` | Tudor Black Bay 58 | `M79030N` | LOOK | Minor polish | 98% face match; single LOOK is 1.21 mm outline diff on lower-left lug tip (slight photo perspective or lug-tip taper). |
| [x] | [ ] | `vc-fiftysix-4600e` | Vacheron Constantin Fiftysix | `4600E/000A-B487` | PASS (1 acc) | Minor polish | Accurate layout/Maltese lugs; applied Arabic numerals (`2..12`) read flatter bright silver vs dark-faceted photo contrast. |
| [x] | — | `vostok-amphibia-420` | Vostok Amphibia 420 | `420059` | PASS (1 acc) | Accurate | Front photo vs model and thumbnail match closely. |

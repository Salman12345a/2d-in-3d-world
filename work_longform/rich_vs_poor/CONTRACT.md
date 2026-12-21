# Master Long-Form Contract & Retention Map — `rich_vs_poor`

**Title:** Why Did Rich vs Poor Exist Long Before Money or Banks?
**Duration / Split:** `509.07 s` (`15,273` frames @ `30fps`) across **8 sentence-safe minute parts** (`part_01`..`part_08`)
**Cast Rule:**
- **Lead Character ("The MindDoodler"):** Classic flat 2D `NOINK = 3` plum-inked explorer (`toon.ts` + `cardShade`), anchored in cemetery & modern frame-story openings/closings.
- **Historical & Side Cast (`.glb`):** `ancestor_prehistoric.glb`, `side_ordinary_man.glb`, `side_wealthy_man.glb`, `side_wise_elder.glb`, `side_young_innovator.glb`, `side_skeptic.glb`, `side_powerful_man.glb`, `side_ordinary_woman.glb`, `side_intelligent_woman.glb`, `side_young_boy.glb`, `side_young_girl.glb`, `side_elderly_woman.glb`.

## 1. Demand-Driven Multi-World Map (Reference-Matched `references/frames/`)
| World ID | Module (`worlds/`) | Mood & Key Architecture | Foreground Bokeh Props |
|---|---|---|---|
| `w1_cemetery` | `w1_cemetery.ts` | Golden sunlit twin ancient excavation pits (Left gold pit w/ chalices, bracelets & torcs vs Right empty brushed pit), stone cemetery arches, dig table (`addBookProp`, `addDeskClutter`) | Expedition shovel, crate corners, hanging tripod lanterns |
| `w2_camp` | `w2_camp.ts` | Morning clearing, hide shelter tents (`addHideShelter`), tripod cauldron campfire (`addCampfire`), weapon rack (`Prop_Spear`), woven mats & mossy boulders (`addRockCluster`) | Savanna botanical tufts, stacked crates, spear rack |
| `w3_river` | `w3_river.ts` | Crisp daylight gorge with animated blue-slate river (`waterHD`), wooden weir gate, plank dock (`beveledPlanksHD`), smoked fish drying racks & controlled store crates (`barrelTex`) | River reed clusters, dock bollards, hanging nets |
| `w4_farms` | `w4_farms.ts` | Twin Valley Farms (`Left Farmer A` dry cottage vs `Right Farmer B` spring well + lush fields + stone Granary `addDetailedHouse`), dynamic fence takeover (`p4`) & thriving estate (`p7`) | Split wood fence posts, grain sacks, wagon wheels |
| `w5_citadel` | `w5_citadel.ts` | Late-afternoon/golden fortified settlement compound (`addDetailedHouse` granaries, sharpened palisade gate, flagstone courtyard throne dais, tax scales) + **Ivory Child Burial Shrine** inside torchlit rear arcade | Timber palisade posts, stacked gold tribute crates, stone arches |
| `w6_modern` | `w6_modern.ts` | Bright morning modern city boulevard comparing penthouse glass doorway & bakery terrace vs modest brick apartment porch (`addWindow3D`, `addDoor3D`, street benches, potted trees) | Street lamps, awning columns, courtyard planters |

## 2. Minute-by-Minute Continuity, `whip_pan` & Open-Loop Schedule
| Part | Local Frames | Global Frames | `worldId` Flow | `transitionIn` | Planned Whip Local Frames | Story Hook & Progression |
|---|---|---|---|---|---|---|
| `part_01` | `1675f` | `0..1674` | `w1_cemetery -> w2_camp` | `continuous` | `1186..1192` | Twin graves contrast (`1,000 gold` vs `"Nothing."`) -> whip into mobile nomad camp (`f=1189`) |
| `part_02` | `2040f` | `1675..3714` | `w2_camp -> w3_river` | `continuous` | `1385..1391` | Camp hunt/sharing (`ancestor_prehistoric.glb`) -> whip into river weir bottleneck (`f=1388`) |
| `part_03` | `1845f` | `3715..5559` | `w3_river -> w4_farms` | `continuous` | `1142..1148` | Negotiating riverbank access -> whip into Twin Valley Farms drought divergence (`f=1145`) |
| `part_04` | `2184f` | `5560..7743` | `w4_farms` | `continuous` | `none` | Empty barn -> grain loan -> debt -> land transfer & hired laborers (`0` whips inside!) |
| `part_05` | `1704f` | `7744..9447` | `w5_citadel` | `whip_pan` | `0..6` | Whip through timber palisade gate -> wealthy defenses & rise of King (`side_powerful_man`) |
| `part_06` | `2011f` | `9448..11458` | `w5_citadel` | `continuous` | `none` | Tax courtyard -> continuous Lead-Dolly glide into Ivory Child Burial Shrine -> `"Inheritance."` |
| `part_07` | `1883f` | `11459..13341` | `w4_farms` | `whip_pan` | `0..6` | Whip back to evolved estates -> Boy inherits farm & merchants vs Girl gets empty crate |
| `part_08` | `1931f` | `13342..15272` | `w1_cemetery -> w6_modern` | `whip_pan` | `0..6`, `816..822` | Return to twin graves (`f=362`) -> whip into Modern City (`f=819`) -> poetic sunrise finale |

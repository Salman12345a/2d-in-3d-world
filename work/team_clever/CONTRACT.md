# Shared World, Script & TypeScript Contract — `clever` ("The Barren Field & The Roadside Inn")

Generated: 2026-12-01 19:26
Voiceover Source: `next_video_inputs/voiceover/clever.mp3` -> `voice/clever/voice.wav` (`47.569 s`, `48 kHz`)
Aligned Words & 2K Captions: `voice/clever/words_clean.json` (`135` words) & `voice/clever/captions_2k.ass` (`PlayRes 1440x2560`, `fs=128`, `MarginV=573`, `#FFF500` active highlight)

---

## 1. Export, Color & Post Profile (Applying Post-`pipeline` Upgrades)
- **Composition ID:** `CleverShort` (`1440x2560 @ 30fps`)
- **Total Frames (`TOTAL`):** `1428` (`47.600 s`)
- **Lighting Cluster (`day` primary -> muted dusk during struggle -> radiant `golden` Inn climax):**
  - `f=0..605` (`day`): Bright sunny dry-valley daylight (`Y' p50 ~0.55`, crisp blue sky).
  - `f=605..890` (`twilight` dusty struggle mist blending `0.70 twilight + 0.30 day`): Selling furniture in cozy warm-lit cottage interior (warm candle/lantern interior bounce keeps room `L* >= 26`!).
  - `f=890..1230` (`day`): Construction & "counting passing carts" realization reveal!
  - `f=1230..1427` (`golden`): Radiant sunset rim over the newly built glowing **Roadside Inn**!
- **Calibrated Color & Bloom Targets (`LEARNING_LOG` Video #4 Fixes):**
  - **`GradeEffect` (`grade.ts`):** Lift `sat` mids to **`1.18`** (`day` & `golden`) and `ky[5]` highlight headroom (`+0.015`) -> pushes `Y' p99` from `0.846 -> 0.93–0.96` & Hasler Colourfulness to **`78–84`**.
  - **`InkPass` + `Bloom` (`ink.ts` / `Clever.tsx`):** Gently boost `widthNear` (`3.4 -> 3.65`) / `creaseScale` (`0.68 -> 0.78`) to land `ink_pct` squarely inside **`2.0–2.4%`** (up from `pipeline` `1.484%`), keep `BloomEffect intensity = 0.56` (`luminanceThreshold = 0.98`), and maintain `WhipBlur` gate at **`smooth01((speed720 - 52) / 18) * 0.45`** (`0` dialogue smears!).
- **Tactile Realism Engine (`src/shared/kit/`):**
  - `03_materials_set` **MUST import `../../../src/shared/kit`** and build ALL houses, interiors, trees, crates, books, and clutter with `addDetailedHouse`, `addWindow3D` (muntins + curtains + shutters), `addDoor3D`, `addRoomInteriorTrim` (wainscoting, baseboards, wall shelf, framed art), `addDetailedBed`, `addForkedTree`, `addRivetedCrate`, `addBookProp`, `addDeskClutter`, `beveledPlanksHD`, and `flagstoneHD`!
- **Hero-Follow & Motion Continuity (`01_cam_director`):**
  - Keep hero/speaker head inside **`[22%, 78%]` width** and **`30%–52%` vertical top zone** (clear above `MarginV 573` captions!).
  - Zero static holds (`diff < 0.5` for `>= 4f` == `0`!), including right through whip settle tails (`>= 0.15 %/f` micro-drift everywhere outside narrow doorway crossings).

---

## 2. Unified 3D World Coordinates (`groundAt(x, z)`) — Zero Hard Cuts
**Shared Terrain (`groundAt(x, z)` — identical in `story.ts` and `build.ts`):**
- Flat central meadow & barren field terrace (`y = 0.00` for all main walkable play areas `x in [-16..+16], z in [-14..+20]`), flanked softly by outer valley meadows rising gently on far borders (`|x| > 24` or `|z| > 26`). Keeping active play terrain level `y = 0.00` ensures carts, rolling highway pavers, cottage doors, furniture, and the popping Roadside Inn seat cleanly with zero terrain clipping!
- `export const groundAt = (_x: number, _z: number): number => 0;`

| Zone | Exact Anchor `(X, Y, Z)` | Landmark & Key Prop Anchors |
|---|---|---|
| **Zone A: Dry Barren Rocky Plot** | `x: -6..+8`, `z: +4..+18`, `y: 0.0` | Dry ochre cracked earth pad, moss-flecked **boulders (`rockClusters`)**, crooked wooden `"FOR SALE"` **stenciled post (`[3.6, 0, 12.2]`)**, rope boundary stakes, gnarled dry-bark `addForkedTree` silhouette at `[8.2, 0, 14.5]`, dried shrub tufts. |
| **Zone B: Hero's Cottage (`addDetailedHouse` style)** | `x: -15.5..-8.2`, `z: +0.5..+7.5`, `y: 0.0` | **Wide Open East Archway Portal** at **`[-8.2, 0.0, +4.0]`** (`w: 3.0m (z in [2.5..5.5]), h: 3.2m`) facing across the barren field; **Large South Window** (`[-11.8, 1.85, +7.5]`). Dressed interior via `addRoomInteriorTrim` (wainscoting, baseboards, wall frame `"home!"`, shelf w/ books), quilted back wall, `addDetailedBed` (`[-13.8, 0, 2.2]`), AND **dissolvable `sellableFurniture`** (wooden dining table, 2 chairs, cabinet, lamp, `addBookProp` + bowls) around **`[-11.5, 0, 4.4]`** — replaced cleanly by a bare single wooden crate seat + 1 crumb plate during Beat 4 (`f=680..885`)! |
| **Zone C: Twin Valley Trail -> New King's Highway & Markets** | Road center **`z = -5.5`** (`x: -28..+28`), West Town at **`x: -20, z: -8.5`**, East Town at **`x: +20, z: -8.5`** | During Beats 1–4 (`f < 890`): bumpy **dusty cart track (`z = -5.5`)** with steady wooden **Merchant Carts (`carts[0..3]`)** loaded with `addRivetedCrate("CARGO", "KEEP DRY")` moving constantly between **West Market** (`addDetailedHouse` stalls + `addForkedTree` orchards) & **East Market**! During Beat 5 (`f=892..1060`): **Flagstone King's Highway (`highwaySlab`)** + curb stones roll smoothly into place while **Construction Workers** hammer picks & wheelbarrows (`[1.0..-6.0, 0, -4.8]`)! |
| **Zone D: Grand "WAYFARER'S INN" (Builds on the Plot!)** | Centered at **`[2.5, 0.0, +9.5]`** (`x: -2.0..+7.0, z: +6.5..+12.8`) | Hidden (`scale 0` / below earth) until `f = 1236`, then **springs into full lush 3D detail (`innGroup`)** at `f=1246..1320`: honey-plaster & timber two-story inn built via `addDetailedHouse` (`w: 8.6m, d: 5.8m, h: 4.2m`, glowing golden warm interior windows + curtains, protruding `addDoor3D`, hanging wrought-iron **`stencilSignTex("WAYFARER'S INN", "HOT FOOD & REST")`** sign, front porch terrace with `3` outdoor tavern tables covered in mugs, labeled bottles & `addDeskClutter`, parked merchant wagons along `[ -3..+8, 0, +1.5]` with glowing lanterns, plus happy seated guests!). |

---

## 3. Frame-Locked Beat Table (`TOTAL = 1428` @ 30 fps)
| Beat | Frames | Time `(s)` | Spoken Narrative | Camera (`story.ts` — 0 dialogue whips!) | Actors & Props | Audio SFX (`timeline.py`) |
|---|---|---|---|---|---|---|
| **B1 Foolish Buy & Mockery** | `0..166` | `0.00–5.54` | *"He spent his entire fortune buying a field where nothing could grow. His brother called him an idiot."* | Peek past foreground boulder & `"FOR SALE"` sign (`cInf 10`) -> push onto **Hero** handing a plump gold **coinBag** across dry rocky ground (`0..110`) -> orbit smoothly (`<=35 px/f`) framing **Brother** pointing & mocking laugh (`laugh`) at `115..166`! | Hero (`stand/pay`, `coinBag`, proud smile); Brother (`point/laugh`, smug scorn); dusty dry terrain + rocks | Heavy leather coin pouch clink (`0.8s`), dry wind grit, scornful brother chuckle (`4.4s`) |
| **Whip 1** | `172..178` | `5.73–5.93` | *(Silent 23f gap `f=166..189`)* | Fast **`6f`** low whip across rocky pasture & neighbor fence! | — | Crisp dry breeze whoosh |
| **B2 Dry Rocks & Counting Secret** | `189..487` | `6.30–16.24` | *"The soil was dry, the ground was covered in rocks, and even his neighbours refused to buy it. But every morning, he walked around the field counting something. Nobody understood why."* | `189..341`: Low wide-to-MS sweep showing sun-baked stones, dry shrub & 2 `Neighbors` crossing arms shaking heads (`refuse`) at fence (`[-4..0, +10]`). `353..487`: Smooth hero-follow **`chase`** tracking Hero pacing along the field edge holding **`openBook` ledger + tally quill**, glancing subtly North (`z=-5.5`) while Merchant Carts roll softly in blurred background! | Neighbors x2 (`stand/refuse`, scowl); Hero (`walkCount`, `ledger`, thoughtful look North toward distant road); Carts rolling at `z=-5.5`! | Pebbles crunching underfoot, wooden cart wheels softly rumbling far off (`11.8–15.5s`), quill scratch tally |
| **Whip 2** | `492..498` | `16.40–16.60` | *(Silent 18f gap `f=487..505`)* | Tight **`6f`** whip onto Rich Merchant by field gate! | — | Quick leather rein & belt jingle |
| **B3 Double Offer Refused** | `505..601` | `16.82–20.02` | *"Then a merchant offered him twice what he'd paid. He refused."* | `3/4` two-shot (`cInf 11`): Merchant in rich burgundy coat thrusting **`2` overflowing gold pouches (`twoBags`)** toward Hero (`505..575`), then push onto Hero calmly pushing offer back shaking head (`575..601`, `refuse`)! | Merchant (`offer`, `twoBags`, eager); Hero (`refuse`, determined gaze) | Crisp brass coin jingle (`17.6s`), confident vocal hum / footsteps |
| **Whip 3** | `608..614` | `20.27–20.47` | *(Silent 29f gap `f=601..630`)* | Crisp **`6f`** whip gliding straight through Zone B Cottage East Archway (`[-8.2, 0, +4.0]`) into dining interior! | Mood shifts smoothly `day -> soft dusk` (`twilight 0.65`) | Wooden threshold creak + whoosh |
| **B4 Broke & Selling Furniture** | `630..879` | `21.00–29.30` | *"A month later, his savings ran out. He was forced to sell his furniture just to eat. His brother begged him to sell the land. But he refused again."* | `630..770`: Inside sunlit/lantern-lit `addRoomInteriorTrim` Cottage — Hero pulls **`emptyPockets`** (`655..700`), then camera dollies smoothly past table & chairs as **`furnitureFade`** dissolves away leaving bare floorboards + 1 plain crate + crusty loaf (`700..770`). `786..879`: Pan toward open Cottage Archway framing Brother pleading with clasped hands (`beg`) while Hero stands firm shaking head (`refuse`)! | Hero (`emptyPockets` -> `sitCrate` -> `standFirm`); Brother (`beg` -> `frustrated`) | Hollow empty pocket sigh, scraping chair wood thuds (`23.8–25.1s`), pleading murmurs |
| **Whip 4** | `882..888` | `29.40–29.60` | *(Silent 13f gap `f=879..892`)* | Tight **`6f`** whip out across North Road Construction Zone (`z=-5.5`)! | Mood brightens cleanly back to **`day`**! | Crisp mallet/wind snap |
| **B5 Road & The Secret Revealed!** | `892..1229` | `29.74–40.98` | *"Then construction workers arrived nearby, building a new road. And suddenly, everything made sense. He hadn't been counting rocks. He'd been counting the carts passing between two busy markets."* | `892..991`: Low kinetic dolly alongside `2` Construction Workers swinging **pickaxes & wheelbarrows (`highwayBuild 0->1`)** as beveled `flagstoneHD` road pavers snap down! `1008..1126`: Smooth crane rise & rack reveal onto Hero smiling proudly (`chuckle` / `smart`), holding ledger & pointing cleanly over the busy road (`no rocks — carts!`). `1145..1229`: **Panoramic sweeping dolly (`cInf 7`)** gliding alongside laden Merchant Carts rolling between West Market Town & East Market Town past Hero's prime plot! | Construction Crew x2 (`dig` / `hammer`, safety vests/caps); Hero (`smartGrin`, `ledger` + pointer); Merchant Carts rolling briskly with `addRivetedCrate` cargo! | Rhythmic steel pickaxe/mallet strikes on stone (`30.3–33.0s`), crisp lightbulb/realization chime (`34.4s`), lively creaking wooden wagon wheels & horse-cart bells (`38.2–40.9s`) |
| **Whip 5** | `1234..1240` | `41.13–41.33` | *(Silent 17f gap `f=1229..1246`)* | Tight **`6f`** dramatic whip down onto the prime Roadside Plot as golden sunset washes in! | Mood transitions cleanly to radiant **`golden`**! | Warm harp/chime anticipation sweep |
| **B6 Roadside Inn Climax** | `1246..1427` | `41.54–47.57` | *"He built a roadside inn. The land nobody wanted had become the place every travelling merchant needed!"* | `1246..1310`: Watch **`innGroup` burst up organically (`innBuild 0->1` + golden sparkles)** right beside the new Flagstone Road with lantern porch lights & `"WAYFARER'S INN"` sign! `1310..1427`: Smooth continuous push-past foreground wine barrels/crates (`0.35x` bokeh wipe!) gliding onto Hero (`richInnkeeper` vest, apron/key!) welcoming delighted Merchants pouring out of carts (`hero` & guests clapping/toasting at porch tables, continuous `0.24 %/f` crane lift to `f=1427`, zero static hold!). | Hero (`innkeeper`, apron/coin pouch, warm smile); Guests/Merchants x3 cheering at tables (`toast` / `smile`); Parked Merchant Carts + glowing golden lanterns & windows! | Wood hammer build flourish (`41.6–42.6s`) + sparkle burst, warm tavern bustle & mug clinks, overflowing coin jingles & bright golden resolve chime! |

---

## 4. Exact Shared TypeScript Exports (Zero Merge Errors)
Every sandbox MUST conform to these exact exports:

### `story.ts` (Owner: `cam`)
- `export const FPS = 30; export const TOTAL = 1428;`
- `export type V3 = [number, number, number];`
- `export type CamSample = { pos: V3; look: V3; roll: number; fov: number };`
- `export type MoodWeights = { day: number; golden: number; twilight: number };`
- `export type CharState = { id: string; pos: V3; dir: [number, number]; mode: string; expr: string; prop?: string; walkPhase: number; blink: number; headTilt: number; tilt: number; swing: number; visible: boolean };`
- `export type CartState = { x: number; z: number; yaw: number; wheelSpin: number; visible: boolean };`
- `export type WorldAnimState = { highwayProgress: number; furnitureScale: number; innProgress: number; crateSignMode: "sale" | "inn"; cartPhase: number };`
- `export const groundAt = (x: number, z: number): number`
- `export const camAt = (f: number): CamSample`
- `export const dofAt = (f: number): { focus?: V3; cInf: number }`
- `export const moodAt = (f: number): MoodWeights`
- `export const heroState = (f: number): CharState`
- `export const castStates = (f: number): CharState[]` (Brother, Neighbors x2, Rich Merchant, Workers x2, Inn Guests x3 — each with exact world `pos` & `visible`)
- `export const cartStates = (f: number): CartState[]` (`4` carts driving road OR parked outside Inn)
- `export const worldAnimAt = (f: number): WorldAnimState`
- `export const sparkleAt = (f: number): Array<{ pos: V3; scale: number; rot: number }>`
- `export const sweatAt = (f: number): number`

### `build.ts` (Owner: `mat`)
- `export type Kit = Record<string, THREE.Object3D>;`
- `export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);`
- `export type CleverRefs = { heroFurniture: THREE.Group; saleSign: THREE.Group; highwaySlab: THREE.Group; innGroup: THREE.Group; innSign: THREE.Group; carts: THREE.Group[]; cartWheels: THREE.Group[][]; lanternFlames: THREE.Mesh[]; innGlows: THREE.PointLight[] };`
- `export const buildCleverWorld = (kit: Kit): { root: THREE.Group; refs: CleverRefs }`

### `cast.ts` & `toon.ts` (Owner: `char`)
- Uses `NOINK = 3`, `cardShade`, `blobMaterial`, `viewOf` hysteresis, `V >= 0.86` sunlit skin.
- Exports `Pool`, `Actor`, `Fx`, `stage(f, t, cam, renderH)` (matching `world.ts` signature directly!), rendering Hero (`CLEVER_POOR -> CLEVER_INN`), Brother, Neighbors, Merchant, Construction Crew, and Inn Guests + `coinBag`, `twoBags`, `ledger`, `emptyPockets`, `pickaxe`, `mug`, `loaf`, `fxSparkle`, `fxSweat`.

### `world.ts`, `lights.ts`, `shade.ts`, `grade.ts` (Owner: `world`)
- Uses `buildCleverWorld`, `worldAnimAt`, `cartStates`, `GRADES` calibrated to `sat mids = 1.18`, `ky[5] +0.015`, `Bloom intensity 0.56`.
- Note: never call `.scale()` on world-baked geometry around `(0,0,0)` — animate `heroFurniture` / `innGroup` only on Groups whose vertices are centered cleanly around their own local origin `(0, 0, 0)` (or use `position` / `visible` cleanly)!

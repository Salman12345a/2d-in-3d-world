# Shared World, Script & TypeScript Contract — `pipeline` ("Two Men: Buckets vs Pipeline")

Generated: 2026-12-01 10:25
Voiceover Source: `next_video_inputs/SmartWork.mp3` -> `voice/pipeline/voice.wav` (`58.044 s`, `48 kHz`)
Aligned Words & 2K Captions: `voice/pipeline/words_clean.json` (`166` words) & `voice/pipeline/captions_2k.ass` (`PlayRes 1440x2560`, `fs=128`, `MarginV=573`, `#FFF500` active highlight)

---

## 1. Export, Color & Post Profile
- **Composition ID:** `PipelineShort` (`1440x2560 @ 30fps`)
- **Total Frames (`TOTAL`):** `1742` (`58.067 s`)
- **Lighting Cluster:** **`day`** primary (radiant sunny blue sky + hillside green + azure spring water), blending smoothly into **`golden`** during Evening (`f=440..735`) & Breakthrough Finale (`f=1255..1741`), and soft moody **`twilight` (dusk overcast)** during the Burst Joint Disaster (`f=745..1145`).
- **Midpoint Calibration (`LEARNING_LOG.md` Top Fix #1):**
  - Keep `GradeEffect` `sat` mids **`1.14`** (day/golden) and **`1.06`** (twilight/dusk) + highlight curve lift `ky[4] = +0.02` so Hasler Colourfulness targets **`78–84`** and Median Luma `Y' p50` stays **`0.51–0.56`** (never dark like `greedy3d` `0.400`, never neon like `fisher` `112.8`).
  - Cottage/interior timber walls use warm honey cedar planks (`L* >= 26`) + bright skylight window shafts (`intensity 2.4`).
- **`WhipBlur` Threshold (`LEARNING_LOG.md` Top Fix #2):**
  - In `Pipeline.tsx`: raise speed trigger to **`smooth01((speed720 - 52) / 18) * 0.45`** (so panning `< 52 px/f` during dialogue produces `0.00` smear!), and `story.ts` puts rapid sweeps strictly inside `6f` silence gaps!
- **Hero-Follow & Framing (`LEARNING_LOG.md` Top Fix #3):**
  - Hero face/hat center ALWAYS in **`[22%, 78%]` screen width**, vertical center in **`30%–52%` from top** (above `MarginV 573` 2K captions).
  - Smooth `viewOf` facing hysteresis in `cast.ts` + minimum `0.85 m` clearance in `story.ts`.

---

## 2. Unified 3D Terrain & Zone Map (0 Hard Cuts)
**Shared Ground Elevation (`groundAt(x, z)` — identical in `story.ts` and `build.ts`):**
```ts
// Smooth hillside slope from Valley Spring (z >= +14 -> y = 0.0) up to Village Plateau (z <= -12 -> y = 2.80)
const uSlope = Math.max(0, Math.min(1, (14 - z) / 26));
const smoothU = uSlope * uSlope * (3 - 2 * uSlope);
export const groundAt = (x: number, z: number): number => smoothU * 2.80;
```

| Zone | Coordinates `(X, Y, Z)` | Landmark & Key Prop Anchor Positions |
|---|---|---|
| **Zone A: River Spring & Intake Pier** | `x: -14..+14`, `z: +14..+32`, `y: 0.00` | Crystal spring pool (`z: +19..+34`, water surface `y = -0.18`), stone retaining edge, wooden dock (`x: +1.5, z: +17.5`), intake brass strainer (`[3.6, 0.15, 17.8]`), oak barrels & bucket rack (`[-3.8, 0.0, 15.8]`) |
| **Zone B: Split Uphill Trail & Copper Pipeline** | `z: +14 -> -12`, `y: 0.00 -> 2.80` | **Man A Dirt Trail** (`x = -3.8`, split-rail fence at `x = -6.6`, boulders/shrubs/flowers); **Man B Elevated Pipe Route** (`x = +3.6`, 8 copper-iron flanged segments on timber trestles `y = groundAt(3.6, z) + 0.58`); **Gate Valve & Critical Burst Joint** at **`[3.6, 1.84, 2.0]`** (trench mud pad + pressure dial + water burst nozzle) |
| **Zone C: Village Square, Stone Cistern & Coin Table** | `x: -14..+8`, `z: -24..-12`, `y: 2.80` | **Aqueduct Stone Cistern Fountain** at **`[3.6, 2.80, -14.2]`** (lion spout pouring water + rising pool + overflowing **Coin Hopper** at **`[5.2, 2.80, -13.0]`**); **Man A Counting Table & Crate** at **`[-4.4, 2.80, -14.5]`**; **4 Villagers Plaza** (`x: -1.8..+1.8, z: -15.5..-18.5`); striped market stalls & village houses (`z: -22..-25`) |
| **Zone D: Man B's Sunlit Cottage Veranda** | `x: +9.8..+18.0`, `z: -20.0..-13.0`, `y: 2.80` | **Wide Open West Archway** at **`[9.8, 2.80, -16.5]`** (`w: 3.0m, h: 3.2m`); **Large Open South Window** at **`[12.5, 4.35, -13.0]`** (`w: 2.6m, h: 1.9m`); **Quilt Bed** at **`[14.2, 2.80, -16.5]`** (Man B sleeping peacefully); **Indoor Passive Coin Chest & Hopper Chute** at **`[12.0, 2.80, -14.2]`** lit by golden skylight beams |

---

## 3. Timeline & Beat Choreography (`TOTAL = 1742` @ 30 fps)
| Beat | Frames | Time `(s)` | Spoken Narrative | Camera Action (`story.ts`) | Actor & Prop Action | Audio SFX Cue (`timeline.py`) |
|---|---|---|---|---|---|---|
| **B1 Hook** | `0..188` | `0.00–6.26` | *"Why some people earn more in less work, while the other works throughout their life just to manage their daily expenses?"* | Peek past foreground bucket edge -> `3/4` elevated glide revealing Man A trudging uphill (`x=-3.8`) vs Man B tightening brass pipe flange (`x=+3.6`) with coin glints. (Slow push-in creep) | Man A (`lugUphill`, sweat, bucket yoke); Man B (`hammer`, blueprint, copper wrench) | Footstep slope crunch, heavy water bucket slosh, metallic wrench clink |
| **Whip 1** | `192..198` | `6.40–6.60` | *(Silent 23f gap)* | Tight **`6f`** whip pan down trail -> Zone A River Spring! | — | Crisp breeze whoosh |
| **B2 Premise & Start** | `211..431` | `7.02–14.36` | *"Two men explains it. Two men were paid to carry water to a village. One carried buckets, while the other started building a pipeline."* | `211..328`: Hero-follow along Zone A Spring Pier seeing both dip/measure (`chase`). `349..431`: Follow Man A hiking up `x=-3.8` while foreground pipe segments lock cleanly onto trestles at `x=+3.6`. | `buildProgress 0.1 -> 0.45`; Man A dips & climbs (`dip -> walkCarry`); Man B bolts pipe (`survey -> hammer`) | Spring water lap, wooden bucket dip splash, hammer-on-copper rivets |
| **Whip 2** | `436..442` | `14.53–14.73` | *(Silent 23f gap)* | Tight **`6f`** whip into golden Zone C Village Square! | Mood shifts smoothly `day -> golden` | Quick twilight chime sweep |
| **B3 Evening & Mockery** | `454..733` | `15.12–24.42` | *"Every evening, the first man counted his money while the second worked until his hands blistered. The villagers laughed at him. 'You're building a pipe while he's building a fortune!'"* | `454..525`: `3/4` tabletop CU (`cInf 13`) on Man A counting gold stacks (`[-4.4, 2.8, -14.5]`). `525..595`: Smooth hero-pan (`<=35 px/f`, zero smear!) along trench to glowing lantern where Man B rubs blistered/bandaged hands. `612..733`: Low/3/4 shot of 4 Villagers pointing & laughing! | `bucketStacks 2->7`; Man A `count -> smug`; Man B `hammer` (blistered glove wrap, sweat); 4 Villagers laugh + point | Rapid gold coin clinks, weary sigh + clanking wrench, village crowd laughter |
| **Whip 3** | `738..744` | `24.60–24.80` | *(Silent 20f gap)* | Tight **`6f`** whip onto Zone B Valve Manifold (`[3.6, 1.84, 2.0]`)! | Mood shifts `golden -> twilight` (overcast storm tension) | Tense wood creak + low valve rumble |
| **B4 Pipe Burst Disaster** | `753..1139` | `25.10–37.96` | *"Then came the worst day of his life. He finally opened the pipeline, but a joint burst, spilling water everywhere. Everyone burst out laughing. He sat beside his broken pipe, staring at his empty pockets."* | `753..862`: Dramatic CU pushing onto red valve wheel as Man B spins it open! `883..962`: Impact kick! Water jets blast out of cracked flange (`burstIntensity = 1.0`). `985..1030`: Swing gently to laughing villagers on ridge above. `1045..1139`: Low empathetic CU (`[22%, 78%]` width) of Man B slumped beside broken pipe turning empty white pockets out! | `buildProgress = 1.0`, `valveSpin 0->4`, `pipeShake` -> **BURST WATER JETS** (`883..1050`), tears + empty pockets props (`despair`) | Gate valve squeak, high-pressure hiss, explosive pipe POP + pouring spray, crowd laugh, sad drip |
| **B5 Repair & Flow** | `1156..1349` | `38.52–44.96` | *"But instead of giving up, he repaired the joints and tried again. This time, water flowed straight into the village."* | `1156..1250`: Dynamic orbit (`cInf 12`) as Man B locks bright brass repair collar onto joint (`sparkles` burst!) and re-opens valve! `1267..1349`: Thrilling continuous **`chase` glide straight up the pipeline** (`z: +2 -> -14.2`) into Village Stone Cistern as crystal water gushes from the bronze lion spout! | `repairCollar 0->1` (`1195..1235`), `burstIntensity -> 0`, `flowProgress 0->1` (`1255..1330`), `cisternLevel 0->1`; Villagers jaw-drop `shock`! Mood brightens back to vibrant **`day`/`golden`!** | Determined ratchet/wrench tighten (`4x`), crisp sparkle chime, whooshing pressurized water rush, roaring fountain cascade + coin clink start |
| **Whip 4** | `1352..1358` | `45.07–45.27` | *(Silent 14f gap)* | Tight **`6f`** whip onto uphill Man A! | — | Soft wind transition |
| **B6 System While Sleeping** | `1363..1741` | `45.44–58.03` | *"Soon, while the first man struggled uphill carrying buckets, the second was earning money even while he slept. Both men worked hard. But one built an income, while the other built a system that generated income."* | `1363..1453`: Follow exhausted Man A (`lugUphill`, trembling legs) trudging uphill beside the rushing pipe. `1468..1550`: Glide smoothly toward/into Man B's bright sunlit Cottage Portal/Window (`[9.8..14.2, -16.5]`), seeing him asleep peacefully while golden coins cascade automatically into his chest! `1550..1741`: Graceful elevated `3/4` pullback over sunlit Village Cistern & Pipe Trail (`0.22 %/f` slow lift to `f=1741`, zero hold!). | Man A `lugUphill -> shock`; Man B `sleep` on cottage bed (`[14.2, 2.8, -16.5]`); `passiveCoins` stacks fill (`0 -> 14`) + glowing coin sparkles! | Heavy strained panting footsteps, gentle peaceful cottage chime + rhythmic steady passive gold coin cascade, uplifting final sparkle resolve |

---

## 4. Exact Shared TypeScript Exports (Zero Merge Errors)
Every sandbox MUST conform to these exact exported symbol signatures:

### `story.ts` (Owner: `cam`)
- `export const FPS = 30; export const TOTAL = 1742;`
- `export type V3 = [number, number, number];`
- `export type CamSample = { pos: V3; look: V3; roll: number; fov: number };`
- `export type MoodWeights = { day: number; golden: number; twilight: number };`
- `export type WorkerState = { pos: V3; dir: [number, number]; mode: string; expr: string; prop?: string; walkPhase: number; blink: number; headTilt: number; tilt: number; swing: number; visible: boolean };`
- `export type VillagerState = { pos: V3; dir: [number, number]; expr: string; walkPhase: number; laugh: number; blink: number };`
- `export type PipeState = { buildProgress: number; valveSpin: number; pipeShake: number; burstIntensity: number; repairCollar: number; flowProgress: number; cisternLevel: number; manBHandsBlistered: boolean };`
- `export type CoinState = { bucketStacks: number; passiveCoins: number; fallingCoinPhase: number };`
- `export const groundAt = (x: number, z: number): number`
- `export const camAt = (f: number): CamSample`
- `export const dofAt = (f: number): { focus?: V3; cInf: number }`
- `export const moodAt = (f: number): MoodWeights`
- `export const workerAState = (f: number): WorkerState`
- `export const workerBState = (f: number): WorkerState`
- `export const villagersState = (f: number): VillagerState[]`
- `export const pipeState = (f: number): PipeState`
- `export const coinState = (f: number): CoinState`
- `export const sparkleAt = (f: number): Array<{ pos: V3; scale: number; rot: number }>`
- `export const tearAt = (f: number): number`
- `export const sweatAt = (f: number): { a: number; b: number }`

### `build.ts` (Owner: `mat`)
- `export type Kit = Record<string, THREE.Object3D>;`
- `export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);`
- `export type WorldRefs = { pipeSegments: THREE.Group[]; trestles: THREE.Group[]; valveWheel: THREE.Group; burstJoint: THREE.Group; repairCollar: THREE.Group; burstJets: THREE.Group; pipeWaterStream: THREE.Mesh; cisternWater: THREE.Mesh; cisternSpoutStream: THREE.Mesh; bucketCoins: THREE.Mesh[]; passiveCoins: THREE.Mesh[]; fallingCoins: THREE.Mesh[]; cottageGlows: THREE.PointLight[]; lanternFlames: THREE.Mesh[]; springWater: THREE.Mesh };`
- `export const buildWorld = (kit: Kit, scene?: THREE.Scene): { root: THREE.Group; refs: WorldRefs }` (Keep `buildWorld` deterministic, `L* >= 18` dark materials, `M <= 6` crisp wood/stone textures from `paint.ts`, open `3.0m x 3.2m` Cottage Portal + `2.6m x 1.9m` Window, interior honey cedar planks).

### `cast.ts` & `toon.ts` (Owner: `char`)
- Keep `Pool`, `stage`, `Actor`, `Fx` pattern on `NOINK = 3` (`cardShade`, `blobMaterial`).
- `stage(pool, f, actors, fxs, stateSnapshot?)` (reads `workerAState(f)`, `workerBState(f)`, `villagersState(f)`, `sparkleAt(f)`, `tearAt(f)`, `sweatAt(f)` directly from `./story`).
- Draw crisp custom cartoon props/characters in `toon.ts`:
  - `WORKER_BUCKET` (blue overalls/rolled chambray sleeves + cap/yoke + twin swinging wooden buckets!)
  - `WORKER_PIPE` (warm golden-cream work shirt + tool belt/suspenders + blister/bandaged hand variant + sleeping closed-eyes relaxed pose!)
  - Distinct villagers (`3–4` unique outfits/hats/hair) + props (`yokeBuckets`, `wrench`, `blueprint`, `coinBag`, `emptyPockets` turned out white pockets!).
  - Maintain sunlit skin `HSV V >= 0.86` and `viewOf` angle hysteresis (`prevFacing` smoothed so zero 1-frame side<->front pops!).

### `world.ts`, `lights.ts`, `shade.ts`, `grade.ts` (Owner: `world`)
- `export const loadKit = (): Promise<Kit>`
- `export class World { root = new THREE.Group(); constructor(kit: Kit); update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, viewH: number): V3 }`
- Updates pipe build visibility, `valveWheel` spin, `pipeShake` wobble on burst (`f=875..960`), `burstJets` pressurized animated spray plumes, `repairCollar` snap, glowing blue `cisternSpoutStream` & rising `cisternWater` (`f=1260..1741`), `bucketCoins` & `passiveCoins` pile growth, dynamic sky & lighting presets (`day`, `golden`, `twilight` with warm cottage interior light).

### `ink.ts`, `lensblur.ts`, `whip.ts`, `Pipeline.tsx` (Owner: `post`)
- Preserve exact `RenderPass -> InkPass -> WhipBlur -> LensBlur(pre+main) -> EffectPass(Bloom, NEUTRAL, Grade)` composer chain, `multisampling: 4`, `HalfFloatType`, `NOINK = 3`, `uPx` scaled cleanly for 2K.
- In `Pipeline.tsx`: raise `WhipBlur` trigger threshold cleanly (`smooth01((speed720 - 52) / 18) * 0.45`) and reduce `concaveGain` gently (`0.7 -> 0.22`) only when camera glides inside Worker B's cottage (`x > 9.5, z in [-20..-13]`).

# Master Shared Contract — `greedy3d` ("The Farmer and the Golden Goose")

- **Composition:** `Greedy3DShort` in `src/videos/greedy3d/Greedy.tsx` (`GREEDY_FRAMES = 1430`, `FPS = 30`, `1440x2560`).
- **Director Mandate:** **100% Hardcoded Procedural 3D**, **0 hard cuts**, **0 static holds (`>=4f`)**, **no external image gen**.
- **Voice Anchor:** `voice/greedy/words_clean.json` (`131` words, `47.20 s`, `audio/greedy/mix.wav` = `47.667 s`).

---

## 1. Shared Type & Interface Exports (DO NOT BREAK SIGNATURES)

### Owned by `01_cam_director` (`story.ts`):
Must export cleanly for `Greedy.tsx`, `world.ts`, `cast.ts`:
- `export const FPS = 30;`
- `export const TOTAL = 1430;`
- `export type V3 = [number, number, number];`
- `export type CamSample = { pos: V3; look: V3; roll: number; fov: number };`
- `export type MoodWeights = { day: number; golden: number; twilight: number };`
- `export const camAt = (f: number): CamSample => ...` (single continuous cut-free spline + subtle push creep across `0..1429`)
- `export const dofAt = (f: number): { focus: V3; cInf: number } => ...` (`cInf` 11–14 CU/MS, 8 FS, 5–6 WS)
- `export const moodAt = (f: number): MoodWeights => ...` (smooth transitions: `day` 0..380 -> `golden` 420..990 -> `twilight` 1020..1429)
- `export const estateProgress = (f: number): number => ...` (`0` before f=485, smooth `0->1` across `f=495..580` for manor/crops growth, stays `1` or subtly dims in finale)
- `export const gooseAlive = (f: number): boolean => f < 996;`
- `export const farmerState = (f: number): { pos: V3; dir: [number, number]; mode: string; expr: string; prop?: string; outfit: "poor" | "rich"; blink: number; headTilt: number; tilt: number } => ...`
- `export const gooseState = (f: number): { pos: V3; dir: [number, number]; mode: string; expr: string; flap: number; blink: number } => ...`
- `export const eggState = (f: number): { inNest: boolean; pos: V3; scale: number; glint: number } => ...`
- `export const thoughtBubbleAt = (f: number): { alpha: number; pos: V3; scale: number } => ...` (peaks `f=725..820` — mountain of gold!)
- `export const feathersAt = (f: number): number => ...` (`0..1` drift progress across `f=965..1060` when crane rises into backlit rafters)
- `export const tearAt = (f: number): number => ...` (`0..1` glinting tear drop across `f=1100..1190`)
- `export const SHOTS` compatibility if `buildTown` / `sightLines` reads sample rays (`export const sightRays = (): ...` optional — `story.ts` & `build.ts` share coordinate clearance constants!).

---

## 2. Unified Zero-Cut 3D Spatial Map (`Y = 0` yard datum)

Every wall, path, doorway, actor spline, and prop sits in ONE coordinate space (`groundAt(x, z)` = gentle grassy bowl rising beyond `r > 18 m`):
- **Courtyard Cobble Hub:** `x in [-8, +10]`, `z in [-6, +12]`, `y = 0.00`
- **The Old Wooden Barn & Goose Coop (HERO INTERIOR + EXTERIOR):**
  - Footprint: `x in [+2.0, +9.0]`, `z in [-4.0, +4.0]` (`7.0 m × 8.0 m`), floor `y = 0.06`
  - **WEST OPEN DOUBLE DOORWAY:** centered at `x = +2.0, z = 0.0`, **`width = 2.8 m` (`z in [-1.4, +1.4]`), `height = 3.2 m` (`y in [0.06, 3.26]`)** — leaves WIDE obstacle-free passage for camera entry/exit! Timber threshold ramp from `x = +1.4` (`y=0`) to `x = +2.1` (`y=0.06`). Swing barn doors open outward cleanly at `±115 deg`!
  - **SOUTH & EAST OPEN WINDOWS:** `z = -4.0` window (`x in [4.2, 6.2], y in [1.2, 2.6]`) and skylight gable gaps at `y = 3.8..4.8` so sunlit rays flood interior rafters (`no black crush`!).
  - **Goose Straw Nest (Climax Hero Prop):** `(x: +6.4, y: 0.06, z: +0.6)` — facing west doorway so sunlight & golden rim highlight the egg!
  - **Wooden Worktable & Blade Rack:** `(x: +5.2, y: 0.06, z: -2.4)` — iron cleaver (`#46424a`, `L*>=20`), white folded cloth (`z=-2.2` resting flat cleanly), hanging brass lantern above `(x: +5.4, y: 2.35, z: -2.2)`.
- **Poor Thatch Starter Cottage (foreground-east/south):** `x in [-11.5, -6.5]`, `z in [+3.5, +8.5]` with porch bench at `(-6.2, 0.08, +6.0)` where farmer rests in Beat 2 (`t = 7.9–10.5s`).
- **South Cobble Road -> Market Stall:**
  - Road runs `x in [-1.8, +1.8]`, `z in [+4.0, +24.0]`
  - **Market Stall (`z = +18.0, x = -2.6..+2.6`):** striped awning stall (`z = +19.5, x = -2.2`), bread crates, apple baskets, brass coin balance scale, Friendly Merchant standing at `(-1.6, 0.0, +18.0)`, farmer walks to `(+0.4, 0.0, +16.8)`.
- **North-West Rising Manor & Expanded Orchard Land (Beat 3 Growth):**
  - Manor Footprint: `x in [-13.5, -4.5]`, `z in [-16.0, -7.5]` (starts behind garden hedge/stone foundation for `f < 490`, smoothly blooms upward with festive banners, brick chimneys & 2nd floor terrace across `f = 495..580` while golden orchard trees sprout at `x: -18..-10, z: -6..+4`!).
- **Camera Clearance Rule:** Every camera spline waypoint entering Barn doorway MUST stay inside `z in [-0.7, +0.7], y in [0.9, 2.3]` when `x in [+0.8, +3.2]` (`>= 0.7 m` margin from door jambs!).

---

## 3. Agent File Assignments (`src/videos/greedy3d/`)
- `01_cam_director` -> `story.ts`
- `02_world_lighting` -> `world.ts`, `lights.ts`, `shade.ts`, `grade.ts` (must accept `moodAt(f)` blending `day <-> golden <-> twilight` + keep `hasler Colourfulness ~78–83`, `Y' p99 ~0.95`, `vignette ~0.78–0.85`!)
- `03_materials_set` -> `paint.ts`, `build.ts` (builds terrain, barn with real open double doors & open rafters, humble cottage, rising manor, market cart, 30+ farm/market props, foreground bokeh apple boughs/fence posts, HD textures `M<=6`, dark floor `L*>=18`)
- `04_characters_rig` -> `toon.ts`, `cast.ts`, `cardshade.ts` (Poor & Rich Farmer rigs, Custom Expressive Plump White Goose rig, Market Merchant, 2 admiring Villagers, `NOINK = 3`, `CARD_K.uPx = size.height / 1920`, sunlit heads `V>=0.86`, `4f` blinks, thought-bubble + feathers + teardrop effects)
- `05_post_vfx` -> `Greedy.tsx`, `ink.ts`, `lensblur.ts`, `whip.ts` (`1440x2560`, `RenderPass -> Ink -> Whip -> LensBlur(pre+main) -> EffectPass(Bloom, NEUTRAL, Grade, Grain)`, resolution-scaled `pxScale`, `NOINK` skip)
- `06_audio_captions` -> `audio/greedy/` refinement + `voice/greedy/captions.ass` verification (`2K 1440x2560` caption proportion check!) + `out/greedy3d/thumb_A.jpg`, `thumb_B.jpg`, `post_text.txt` (once render finishes).

---

## 4. Mandatory Lessons From `retro_fisher.md` (`LEARNING_LOG.md`)
1. **Zero Static Holds (`held_runs_4f == 0`)**: Every beat MUST sustain `>= 0.15%/f` camera creep + actor micro-motion.
2. **Hero Close-Ups (`cInf 11–14`)**: Bring lens close to farmer & goose faces (`2.2–4.0 m` distance), positioned cleanly in upper `26%–54%` above `MarginV 430` captions!
3. **Avoid Oversaturated Flat Hills (`Hasler 112.8 -> ~78–83`)**: Use varied warm ochre earth, mossy pastel meadow grass, weathered cedar wood, and violet-indigo shadows — NOT neon green/cyan.
4. **Raise Highlights & Vignette (`Y' p99 ~ 0.95`, `vig ~ 0.78–0.85`)**: Warm HDR sunbeam + glittering gold eggs drive specular highlights without grey haze.

---

## 5. Exact Cross-File TypeScript Module Signatures (Strict Compile Contract)

Every module inside `src/videos/greedy3d/` MUST match these exact export names and signatures:

### `./story` (`01_cam_director`)
```ts
export const FPS = 30;
export const TOTAL = 1430;
export type V3 = [number, number, number];
export type CamSample = { pos: V3; look: V3; roll: number; fov: number };
export type MoodWeights = { day: number; golden: number; twilight: number };
export type FarmerMode = "crouch" | "walk" | "carry" | "rest" | "count" | "scowl" | "reach" | "kneel";
export type GooseMode = "nest" | "flap" | "walk" | "cower";
export type ActorState = {
  pos: V3; dir: [number, number]; mode: FarmerMode; expr: string; prop?: string;
  outfit: "poor" | "rich"; walkPhase: number; blink: number; headTilt: number; tilt: number; wave: number;
};
export type GooseState = {
  pos: V3; dir: [number, number]; mode: GooseMode; expr: string; flap: number; wingPhase: number; blink: number; visible: boolean;
};
export type EggState = { pos: V3; scale: number; glint: number; visible: boolean; inHand: boolean };
export function camAt(f: number): CamSample;
export function dofAt(f: number): { focus: V3; cInf: number };
export function moodAt(f: number): MoodWeights;
export function groundAt(x: number, z: number): number;
export function estateProgress(f: number): number;
export function manorFadeAt(f: number): number;
export function farmerState(f: number): ActorState;
export function gooseState(f: number): GooseState;
export function eggState(f: number): EggState;
export function thoughtBubbleAt(f: number): { alpha: number; pos: V3; scale: number; u: number };
export function knifeDrawAt(f: number): { inRack: boolean; pos: V3; angle: number; glint: number };
export function feathersAt(f: number): number;
export function tearAt(f: number): { alpha: number; pos: V3; u: number };
export function goldStackCount(f: number): number;
export function coinSparkleAt(f: number): number;
```

### `./lights` & `./grade` & `./shade` & `./world` (`02_world_lighting`)
- `./lights`: exports `LightPreset`, `WorldLook`, `LIGHTS: Record<"day" | "golden" | "twilight", LightPreset>`, `LOOK: Record<"day" | "golden" | "twilight", WorldLook>`, and `lerpPreset(w: MoodWeights): { preset: LightPreset; look: WorldLook }`.
- `./grade`: exports `GradeEffect`, `GradeParams`, `GRADES: Record<"day" | "golden" | "twilight", GradeParams>`, `GRADE_STRENGTH`, `gradeFor`, and `gradeBlend(fx: GradeEffect, w: MoodWeights): void`.
- `./shade`: keeps `TONE, CHAR, LFB, twoTone, untone`.
- `./world`: exports `loadKit(): Promise<Kit>` and class `World { constructor(kit: Kit); root: THREE.Group; update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, renderH?: number): THREE.Vector3; }`.

### `./paint` & `./build` (`03_materials_set`)
- `./paint`: exports `rng, ctex, rep, jit, grass, cobble, stone, stoneHD, cobbleHD, grassHD, planksHD, beam, roofHD, brick, facadeHD, cloudHD, hayHD, thatchHD, barnWoodHD, earthPathHD, goldCoinHD`.
- `./build`: exports `Batch, V, lam, boxGeo, Kit, addVeg` and:
  ```ts
  export type FarmRefs = {
    manorGroup: THREE.Group;
    orchardGroup: THREE.Group;
    eggMesh: THREE.Group;
    goldPiles: THREE.Mesh[];
    cleaverGroup: THREE.Group;
    lanternFlames: THREE.Mesh[];
    barnGlows: THREE.PointLight[];
  };
  export function buildFarm(root: THREE.Group, kit: Kit): FarmRefs;
  ```

### `./cardshade` & `./toon` & `./cast` (`04_characters_rig`)
- `./cardshade`: keeps `CARD_K, cardShade, blobMaterial, GRAD_K, GRAD_KB, TINT_K`.
- `./toon`: keeps `INK, Pen, bodyFront, bodySide, frontSize, sideSize` (with extended modes/props: `"egg_basket" | "bread_basket" | "golden_egg" | "coin_pouch" | "lantern" | "cleaver"`, outfits `FARMER_POOR`, `FARMER_RICH`, `MERCHANT`, `TOWN_A`, `TOWN_B`) + exports `gooseSize(): [number, number]`, `drawGoose(...)`, `fxThoughtGold`, `fxFeather`, `fxTear`, `fxSparkle`, `fxShadow`, `fxContact`.
- `./cast`: exports `CamInfo, Place, FxPlace, Stage, Pool, stage(f: number, t: number, cam: CamInfo, renderH?: number): Stage`.
  - Note: `Pool.sync(st: Stage, camPos: THREE.Vector3)` keeps all billboards on `NOINK = 3` and updates `CARD_K.uPx.value = renderH / 1920`.

### `./ink` & `./lensblur` & `./whip` & `./Greedy.tsx` (`05_post_vfx`)
- `./Greedy.tsx`: exports `GREEDY_FRAMES = TOTAL` and `GreedyShort: React.FC`. Supports Remotion `width={1440} height={2560}`, single continuous `<ThreeCanvas>`, and `RenderPass -> InkPass -> WhipBlur -> LensBlur(pre+main) -> EffectPass(Bloom, NEUTRAL, Grade, Grain)`.


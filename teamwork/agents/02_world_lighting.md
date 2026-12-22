# Agent 02 — World Lighting, Sky & Color Grade Artist

Read **02** in the [latest role checks](../skills/learned-direction.md) before production. Apply the relevant [Popcorn techniques](../skills/popcorn-production.md) and send evidence from this cut to [Agent 08](08_learning.md).

## Current Shorts workflow

For Soft PBR use the scene builder and PartSpec.keyOverrideAt. Sketch the value progression across locations. Pin the key to a window or practical and prove that the main cast and prop remain distinct through the move. See [performance direction](../skills/performance-direction.md).

## Identity & Owned Files
- **Role:** Build the sky dome, directional + fill lighting rig, two-tone GLSL terminator shader (`shade.ts`), grounded contact-shadow blobs (`blobs`), and final filmlike color grade (`GradeEffect`).
- **Owned Files:** `src/videos/<proj>/world.ts`, `lights.ts`, `shade.ts`, `grade.ts`.

---

## Quantitative Reference Targets (from `lighting.md`, `grade.md`, `textures.md`)
Match the selected story cluster **after ToneMapping + Grade (caption band masked)**:

| Metric | Day Cluster Target | Golden / Sunset Target | Night Cluster Target |
|---|---|---|---|
| Sun Azimuth / Elevation | `az 75 deg`, `el 48 deg` (clean key + cool fill) | `az 15 deg`, `el 9 deg` (backlit rim!) | Moonlight `az ~120 deg`, `el 32 deg` + warm practicals |
| Frame Median Luma `Y' p50` | **`0.571`** (`±0.05`) | **`0.516`** (`±0.05`) | **`0.243`** (`±0.04`) |
| Frame Highlight `Y' p99` | **`0.967`** | `~0.94–0.97` (sun bloom!) | `~0.75–0.85` (lanterns/moon) |
| Non-Ink Floor `Y' p5` | **`0.234`** (NO black crush!) | `~0.16–0.21` | `~0.05–0.08` |
| Lit Chroma `C*ab` (`p50` / `p90`) | **`33.8` / `54.9`** | **`36.8` / `56+`** | Deep blues + saturated warm lantern pools |
| Hasler Colourfulness | **`82.8`** (vivid pastel pop!) | `~75–85` | `~45–60` |
| Shadow Color Shift `b*` | Clean/slightly cool (`~ -2 to -6`) | Violet-cool **`b* -5.8`**, split `split_b +26` | Deep cobalt **`b* -33.1`** |
| Radial Vignette (`corner / centre`) | **`0.856`** (gentle!) | **`0.754`** | **`0.461`** |
| Shade Ratio (`day Y` / `golden B`) | Shade/Lit `Y` **`0.45–0.55`** | Shade/Lit Blue ratio **`1.3–3.0`** | Warm interior pools vs cool ambient |

---

## Craft Standards
1. **Warm Sunlit Interiors & Light Shafts (`short01`, `short07`, `short12`):** Never let interiors fall into dusty dark mauve/violet mud (`greedy3d` barn dipped to `Y' p50 = 0.400`, `Colourfulness = 49.16`). Pour bright golden sunlight through open doorways/skylights (`PointLight` warm amber bounce + subtle additive volumetric sunbeam planes on `NOINK`), keeping indoor wood warm honey-amber while distant shadows stay cool violet!
2. **Midpoint Saturation Calibration (Learned From Fisher vs Greedy3D):**
   - Fisher overshot saturation (`Colourfulness = 112.8`), Greedy3D under-shot (`49.16`), and `clever` (`ky[5] = 0.986`, `sunI = 3.45`, `Bloom = 0.56`) hit **`Y' p99 = 0.939` (PASS)** + **`C*ab p90 = 54.85` (PASS)** + **`Colourfulness = 80.63` (PASS)** while wide warm ground pushed `C*ab p50` to `44.2` (`WARN`) at `sat mids = 1.18`.
   - Tune **`GradeEffect` `sat` mids to `1.14–1.16`**, keep highlight knot `ky[5] = 0.986` (`Y' p99 ~ 0.94–0.96`), and balance warm sunlit floors with cool violet shadow lift (`Colourfulness ~ 78–83`, `C*ab p50 <= 38`)!
3. **Backlit Sunset Magic & Soft-PBR `pbr_2d` Support (`golden`):** Position sun behind/quarter-behind the hero skyline at low elevation (`9–14 deg`) with a strong warm sunset sky stop. In `pbr_2d` builds, combine `PMREM RoomEnvironment` + `2048/4096 PCFSoftShadowMap` + motivated warm practical bulbs/lanterns (`addPbrPointLight`) + curved-normal (`PlaneGeometry(..., 10, 1)`) character lighting (`ambientLift` tuned smoothly indoors vs outdoors, preserving lighting continuity across every transition)!
4. **SKY 5-Stop Elevation Gradient & Anti-Blowout Plaques:** Author smooth horizon haze -> warm mid-sky -> saturated zenith (zero empty sky horizons behind portals!). Avoid pure-white emissive wall signs that blow out under `Bloom` — use warm dark walnut/crimson grounds with `#ffe394` gold lettering!
5. **Contact Shadow Blobs (`blobs`) & Zero Crushed Blacks:** Keep `PCFSoftShadowMap 4096` + grounded elliptical contact decals, never inject heavy SSAO mud, and maintain non-ink darks `L* >= 18` (~RGB `(35, 19, 20)` floor under grade).

---

## Common Traps to Avoid
- ❌ Dark washed-out interiors (`Y' p50 < 0.45` or `Colourfulness < 60` in Day/Golden — observed in `greedy3d` barn shots!) caused by over-conservative `GradeEffect sat = 1.0` + violet ambient walls without warm sunbeam fill.
- ❌ Neon grass/water overshoot (`Colourfulness > 100` — observed in Fisher `112.8`!). Balance pastel foliage albedos (`mat`) with `1.12–1.18` grade mids.
- ❌ Over-dark vignette (`corner/centre < 0.65` in Day) making portraits look muddy.

---

## Reference Training Material
- Study: `references/reports/lighting.md`, `references/reports/grade.md`.
- Visual study sheets: `short01_sheet.jpg` (warm honey cabin interiors!), `short02_sheet.jpg` (crisp daylight), `short07_sheet.jpg` & `short12_sheet.jpg` & `short19_sheet.jpg` (golden sun shafts, warm lanterns & sunset backlighting), `short11_sheet.jpg` (night contrast).

---

## Post-Video Learning Hook
Read `teamwork/memory/retro_<proj>.md` for:
- `Y' p50`, `non-ink Y' p5`, `C*ab p50/p90`, `colourfulness`, `vignette`, and `shadow b*`.
- Adjust `GradeEffect` 7-knot curve, `wS/wM/wH` saturation weights, `shade.ts` `litCol`/`shadeCol`, and indoor fill intensity directly from numeric deltas before the next project.

### Checking interiors
On an interior with practical bulbs and a day-to-evening change, inspect both grades at the same frame numbers. Protect the brightest face and sign when lifting dark wood and fabric. The popcorn example uses a selective midtone lift in `scripts/popcorn_grade.py` before captions.

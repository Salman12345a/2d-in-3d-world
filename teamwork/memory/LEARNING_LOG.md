# Agent Learning Log (`teamwork/memory/LEARNING_LOG.md`)

**Living Knowledge Base:** Every agent MUST read this log before starting a new video, and update it via `teamwork/scripts/learn_compare.py` + `07_verifier_qa` after each completed video. Every bullet below reflects directly observed engineering measurements and video outcomes from this repository.

---

## Baseline Corpus Benchmarks (Look-Match Targets — Observed in `references/reports/`)
- **Composer Pass Order Lock:** `RenderPass -> Ink -> Whip -> LensBlur (pre + main) -> EffectPass(Bloom, ToneMapping.NEUTRAL, GradeEffect, Grain?)`, `multisampling: 4`, `HalfFloatType`.
- **No Double Outlines:** Sky dome + flat plum-inked `Actor` cards sit exclusively on `NOINK = 3` (`camera.layers.enable(3)` while `InkPass` omits layer `3`).
- **Look-Match Numerical Anchors:**
  - `Day`: `Y' p50 = 0.571`, `Y' p99 = 0.967`, `non-ink Y' p5 = 0.234`, `C*ab lit p50/p90 = 33.8/54.9`, `Colourfulness = 82.8`, `Vignette = 0.856`, darks `L* >= 18` (~RGB `35, 19, 20`).
  - `Golden`: Sun `az 15 / el 9`, `Y' p50 = 0.516`, `C*ab lit p50 = 36.8`, violet shadow `b* = -5.8`, `split_b = +26`, `Vignette = 0.754`, shade/lit Blue ratio `1.3–3.0`.
  - `Night`: `Y' p50 = 0.243`, shadow `b* = -33.1`, `Vignette = 0.461`.
- **Optics & Framing:** `Ink` `widthNear 3.4 -> widthFar 2.2` px @ 1080 (`#0b0a0c`, fade `150–450 m`, ink fraction `~2–2.6%`); `LensBlur` `cInf = 12–14` CU/MS, `8` FS, `5` WS, `0` aerials; foreground framing props at `0.3–0.5x` focus distance covering `10–25%` edge; camera median height `0.79x` character height (`< 15%` low angles).

---

## Lesson Block 1 — `fisher` (3D Procedural Short V1 -> V2 Upgrade)
**Output:** `out/fisher/three_fishermen_short.mp4` (`1440x2560 @ 30fps`, `1,729` frames; old preserved as `out/fisher/three_fishermen_short_v1.mp4`)

### What Improved & Must Be Locked In
1. **`[04_characters_rig]` Eliminate Static `mode: "stand"` Actors:** Replacing frozen standing fishermen with active prop choreography (fishing rods, spatula/cooking, casting nets, coin pouches, pointing, blinking `4f`) immediately lifted visual life and viewer engagement.
2. **`[03_materials_set]` Dense Storytelling Set Dressing:** Upgrading bare dock/harbor geometry with ~15–30 props per zone (rope coils, oak barrels, market crates, lanterns, hanging nets, midground boats) removed the empty low-poly courtyard look.
3. **`[02_world_lighting]` Crisp Two-Tone Lighting & Contact Blobs:** `lights.ts` + `shade.ts` + grounded `blobs` decals eliminated floating-prop disconnect.

### Baseline Run Findings (`retro_fisher.md` — Observed via `learn_compare.py`)
- **Result (`day` profile):** `6/12 PASS`, `2 WARN`, `4 FAIL` (`1729` frames @ `30.00 fps`, `57.63 s`).
- **Passing strengths locked in:** Median luma `Y' p50 = 0.559` (vs `0.571`), non-ink floor `0.272` (`L* p1 = 20.196` >= `18`, zero black crush), `shadow b* = -4.488` (vs `-4.000`), `ink_pct = 2.059%` (vs `2.300%`).
- **Measured gaps to fix in next 3D video (`greedy3d`):**
  1. **`[01_cam_director]`** `14` static holds (`7.12%`) and `21` hard-cut spikes — eliminate completely with continuous 3D `flyPath()` / `chase()` + `0.15–0.35 %/f` push-in creep and vary camera framing angles (avoid keeping the same horizon landmark centered in every beat).
  2. **`[02_world_lighting]`** `Hasler Colourfulness = 112.8` (vs `82.8`) & `C*ab lit p90 = 69.96` (vs `54.90`) — tame neon green grass / cyan water saturation via `GradeEffect` `wM`/`wH`, raise bright highlights (`Y' p99 = 0.835` vs `0.967`), and restore subtle radial vignette (`0.974` vs `0.856`).
  3. **`[01_cam_director / 04_characters_rig]`** Visual SBS inspection of `ref_compare_sbs.jpg` shows hero faces stay small/distant in many frames compared to reference CU/MS shots (`short02_0180`, `short12_0060`) — bring camera closer (`cInf 12–14`) with foreground bokeh framing props (`0.3–0.5x` lens dist).

---

## Lesson Block 2 — `greedy` (2D Motion-Enhance V1 -> V2 + Audio/Captions Pipeline)
**Output:** `out/Greedy/greedy_goose_short.mp4` (`1080x1920 @ 30fps`, `1,430` frames / `47.667 s`, `-14.5 LUFS`, `LRA 5.7 LU`, `Peak -1.1 dBFS`; original preserved as `out/Greedy/1129_v1.mp4`)

### Crucial Mistakes Never to Repeat
1. **`[01_cam_director / 05_post_vfx]` NEVER Rotate/Shake Cropped Frames Without Bleed Margin:** Applying micro-rotation/shake on 1:1 cropped frames without overscan bleed causes edge mirror artifacts. In native 3D (`Three.js`), camera roll/impulse happens inside the 3D frustum — zero border artifacts.
2. **`[01_cam_director]` Eliminate Every Static Hold (`>= 4f`):** Continuous push-in (`0.15–0.35 %/f`) keeps frame diffs alive across contemplative dialogue beats.
3. **`[06_audio_captions]` Locked Greedy Audio & Caption Baseline:** Already aligned and mastered cleanly on disk (`voice/greedy/voice.wav`, `131`-word `words_clean.json`, `60`-chunk `captions.ass` with `#FFF500` active highlight & `MarginV 430`, procedural `audio/greedy/mix.wav` at `-14.52 LUFS`, `-1.20 dBTP`, SFX `-9.93 dB` under voice).

---

## Lesson Block 3 — Strategic Pivot (`fisher_v3` -> Pure Hardcoded Cut-Free 3D)
1. **Do NOT Depend on External Image Generation Quotas or Frozen Stills:** Quota throttling (`HTTP 429`) and inherently static 2D cutouts motivated our permanent pivot to **100% deterministic hardcoded Remotion + Three.js + Canvas2D + Python DSP** where characters move continuously inside one connected 3D world with zero cuts.
2. **Pre-Render Stills Gate Mandatory:** Always inspect 6–10 keyframe stills (especially doorways, close-ups, golden backlighting, and caption safe zones) before running full 1,400+ frame renders.

---

## Lesson Block 4 — `greedy3d` (100% Hardcoded Continuous 2K 3D Short — Overall `8.1/10`)
**Output:** `out/greedy3d/greedy_farmer_3d.mp4` (`1440x2560 @ 30fps`, `1,430` frames / `47.667 s`, `-14.5 LUFS`, `LRA 5.7 LU`, `Peak -1.1 dBFS`)
**Benchmark Report:** `teamwork/memory/retro_greedy3d.md` + `out/greedy3d/qa/ref_compare_sbs.jpg` (`7/14 PASS`, `1 WARN`, `6 FAIL`)

### Proven Wins From Parallel Team & Pre-Render Gate
1. **`[01_cam_director]` True Continuous Zero-Cut & Zero-Hold Cinematography:** Reached **`0` hard cuts** and **`0` static holds (`0.00%`)** across all `1,430` frames (down from Fisher's `14` holds / `21` cuts).
2. **`[05_post_vfx & 03_materials_set]` 2K Resolution Scaling & Non-Crushed Dark Materials:** Scaled `ink.ts`, `lensblur.ts`, and `cardshade.ts uPx` (`2560/1920`), landing `Dark Ink Proxy` cleanly at **`2.494%`** (target `2.30%`) and interior shadow floor `L* p1 = 19.167` (`>= 18.0`, zero black crush).
3. **`[07_verifier_qa]` Stills Gate Prevented 7 Costly Render Re-Runs:** Inspecting `f_18..f_1400` stills before rendering the 1,430-frame pass caught blocking courtyard trees, bench-card clipping, Market signboard backface winding, thought-cloud overlap, and right-edge cleaver clipping up front.
4. **`[06_audio_captions]` Reference 2K Audio & Caption Template Locked:** Proportional `captions_2k.ass` (`PlayRes 1440x2560`, `128pt`, `MarginV 573`) + procedural SFX mix hit exact **`-14.5 LUFS`** and **`-1.1 dBFS`**.

### Top 3 Concrete Fixes Carried Into Video #3
1. **`[02_world_lighting / 03_materials_set]` Calibrate Indoor Luma & Storybook Saturation Midway Between Fisher & Greedy:**
   - Fisher (`day`) overshot `Hasler Colourfulness` (`112.8`), whereas `greedy3d` (heavy barn interior + muted planks/grade) under-shot (`49.16` vs `78.0`, `Y' p50 = 0.400` vs `0.516`, `Y' p99 = 0.835` vs `0.955`).
   - **Exact fix for next video:** Boost `GradeEffect` `ky[3]` (`+0.06..0.08`), keep `sat` mids at `~1.12–1.16` (between Fisher and Greedy -> targets `78–83`), brighten interior cedar walls/skylight amber sunbeams, and add crisper sunlit HDR specular highlights.
2. **`[05_post_vfx / 01_cam_director]` Restrict `WhipBlur` Strictly to Silent Transition Gaps (`56 px/f` Threshold):**
   - `greedy3d` had visible horizontal whip-blur smears during dialogue frames (`t=7.2s`, `13.8s`, `20.5s` in `ref_compare_sbs.jpg`) and `28` `diff` spikes from fast panning past nearby planks.
   - **Exact fix for next video:** Raise `WhipBlur` threshold in `Greedy.tsx` (`32 -> 56 px/f`) and confine fast camera pans strictly to `0.25–0.40 s` non-narration transition gaps.
3. **`[01_cam_director]` Keep Hero Silhouettes Crisp During Action Transitions:** Maintain gentle push-in (`0.15–0.35 %/f`) during all spoken beats so character acting stays razor sharp under `LensBlur`.

---

## Lesson Block 5 — `pipeline` ("Two Men: Buckets vs Pipeline" — Overall `8.8/10`)
**Output:** `out/pipeline/two_men_pipeline_3d.mp4` (`1440x2560 @ 30fps`, `1,742` frames / `58.067 s`, `-14.5 LUFS`, `LRA 5.2 LU`, `Peak -1.1 dBFS`)
**Benchmark Report:** `teamwork/memory/retro_pipeline.md` + `out/pipeline/qa/ref_compare_sbs.jpg` (`8/13 PASS`, `2 WARN`, `3 FAIL`)

### Proven Wins From Upgraded Agents
1. **`[02_world_lighting]` Midpoint Calibration Hit Target Luma & Chroma:** Lifting `GradeEffect` `ky[3]` & setting `sat` mids `1.14` pushed `Y' p50` to **`0.520` (PASS vs `0.571`)**, `C*ab p50` to **`34.927` (PASS)**, and `C*ab p90` to **`51.197` (PASS)** — cleanly eliminating `greedy3d`'s dark `0.400` interior crush and `fisher`'s `112.8` neon overshoot.
2. **`[05_post_vfx / 01_cam_director]` Silence-Only Whips (`52 px/f` Gate):** Zero blur-smear during all spoken dialogue chunks; all `4` rapid `6f` camera whips (`f=192..198`, `436..442`, `738..744`, `1352..1358`) fire strictly inside silent punctuation gaps.
3. **`[07_verifier_qa]` Pre-Render Gate Caught Critical Geometry Bugs:** Visual inspection of stills caught a double-length bug (`segMat4` Y-scale applied on top of `CylinderGeometry` length `len`) and a world-space scale displacement on `cisternSpoutStream`, plus enabled side-by-side framing of Man B sleeping beside his passive gold chest in `f=1520`.

### Top 2 Parameter Fixes for Video #4
1. **`[02_world_lighting / 05_post_vfx]` Raise `Y' p99` Highlight Peak (`0.846 -> ~0.95`) & `Colourfulness` (`66.9 -> ~80`):** Nudge `GradeEffect` `ky[5]` (`+0.015`) + `sat` mids `1.14 -> 1.18` and boost bright white/specular sun glint contrast on clouds and highlights.
2. **`[01_cam_director]` Eliminate Even Minor Deceleration Holds (`diff < 0.5`):** Keep spline easing residual creep `>= 0.15 %/f` through whip settle tails (`held_runs_4f = 1 -> 0`).

---

## Lesson Block 6 — Shared 3D Realism Engine Upgrade (`src/shared/kit/`)
- **Why Added:** Visual comparison of `pipeline` against `references/sheets/` (`short01_0060`, `short02_0180`, `short05_0180`, `short07_sheet`, `short12_0180`) showed that reference worlds look far more tangible because they layer 3D architectural relief (window frames, muntin crossbars, curtains, louvered shutters, overhanging rafters, wainscoting/baseboards), stenciled & iron-riveted props (`addRivetedCrate`), tabletop books/bottles/paper clutter (`addBookProp`, `addDeskClutter`), and branching multi-tone foliage (`addForkedTree`) with beveled plank/stone lighting (`+5 L*` top lip / `-3 L*` lower lip).
- **Reusable Engine (`src/shared/kit/`):** Built `textures.ts`, `arch.ts`, `nature_props.ts`, and `index.ts` (including `loadGlbTwoTone()` for converting optional `.glb` worlds/props directly into any video's `twoTone` cel shader) and mandated them across `03_materials_set.md`, `07_verifier_qa.md`, and `RULES.md` for Video #4 onward.

---

## Lesson Block 7 — `clever` ("The Barren Field & The Roadside Inn" — Overall `9.2/10`)
**Output:** `out/clever/barren_field_inn_3d.mp4` (`1440x2560 @ 30fps`, `1,428` frames / `47.600 s`, `-14.5 LUFS`, `LRA 4.2 LU`, `Peak -1.2 dBFS`)
**Benchmark Report:** `teamwork/memory/retro_clever.md` + `out/clever/qa/ref_compare_sbs.jpg` (`11/13 PASS` -> `12/13` after whip-cluster fix, `1 WARN`, `0` static holds)
**Scores:** `01_cam_director 9.0`, `02_world_lighting 9.3`, `03_materials_set 9.4`, `04_characters_rig 9.0`, `05_post_vfx 9.3`, `06_audio_captions 9.4` -> **Overall `9.2 / 10`**

### Proven Wins From Kit + Pipeline Upgrades
1. **`[02_world_lighting / 05_post_vfx]` Highlight Peak & Colourfulness Locked On Target:** Raising `GradeEffect` `ky[5]` (`0.976 -> 0.986`), `Bloom` (`0.48 -> 0.56`), `day.sunI` (`3.15 -> 3.45`), and `sat mids 1.18` hit **`Y' p99 = 0.939` (PASS vs `0.967`)**, **`C*ab p90 = 54.852` (exact `-0.048` delta!)**, and **`Hasler Colourfulness = 80.625` (PASS vs `82.8`)**.
2. **`[03_materials_set]` `src/shared/kit/` Architectural & Prop Realism Leap:** `addDetailedHouse`, `addWindow3D`, `addDoor3D`, `addForkedTree`, `addRivetedCrate`, `addBookProp`, `addDeskClutter`, beveled flagstone highway/plaza, and full interior damask/wainscoting brought tangible foreground/midground depth visible across `ref_compare_sbs.jpg` and thumbnails.
3. **`[07_verifier_qa]` Two-Pass Pre-Render Stills Gate Caught 6 Expensive Traps Up Front:** Caught floating distant hill hemisphere bases (`y = terrainHeight - 4`), Beat 2 trio overlap, Whip 3 wall-corner graze, interior cottage `emptyPockets`/table overlap, highway workers colliding with rolling carts, and Inn courtyard blocking — fixing all 6 before burning full 2K render time.

### Concrete Fixes Upgraded Into Agents & Scripts For Video #5
1. **`[03_materials_set]` Always Ground Horizon `hillGeo` Bases (`y <= -2.0`) & Tame Warm Ground Chroma:** Offset `SphereGeometry(..., 0, Math.PI/2)` horizon hills down to `y = -2.0` (never `+terrainHeight(x, z)`) so no equator rim floats above sky, and keep wide sunlit earth textures (`dryEarthHD`) around `chroma * 0.88` so `C*ab p50` stays `<= 38` while keeping `Hasler ~ 80`.
2. **`[04_characters_rig]` Smooth Vertical Posture Transitions (`8f` Crouch Ease):** Never jump a visible character instantaneously (`1f`) from `mode: "stand"` (`torsoDrop = 0`) to `despair`/`rest` (`torsoDrop = 0.68 * HH`, observed in `clever f=654->655`); interpolate `torsoDrop` across `6–8f` or sync drops to Whip midpoints.
3. **`[02_world_lighting]` Set Baseline `sat mids = 1.15` (Sweet Spot):** Combine `clever`'s `ky[5] = 0.986` (`Y' p99 ~ 0.94`) with `sat mids = 1.15` when scenes contain broad yellow/green outdoor planes so both `C*ab p50` AND `Hasler Colourfulness` land green `PASS`.
4. **`[teamwork/scripts/learn_compare.py]` Cross-Mood Doorway Whip Classification:** Classify any multi-frame motion cluster (`neighbors_high >= 2` adjacent high-diff frames in `±3f`) as a continuous `fast_whip` even when crossing from daylight outdoors to a burgundy/golden interior (`corr < 0.45`), eliminating false-positive `true_hard_cuts`.

### Lesson Block 7 — V2 Continuous Shake-Free Hero-Follow Addendum (`9.4 / 10`)
- **Why Rebuilt (`barren_field_inn_3d.mp4` V2, V1 preserved as `barren_field_inn_3d_v1.mp4`):** User caught V1 camera shake (`0.19 / 0.42 rad/f` sine wobble + `KICKS` impulses) and harsh `6f` whip-teleport cuts (`13` POPS in `short_qa.py`).
- **V2 Continuous Follow Results (`out/clever/qa_v2` + `retro_clever.md`):**
  - `short_qa.py`: **`0` POPS** (`[]`, down from `13` in V1), **`0` held frames** (`mean diff 7.09`), `0` black/white/frozen spans.
  - `learn_compare.py`: **`11/13 PASS`, `2 WARN`, `0 FAIL`** — `C*ab lit p50 = 33.242` (**`PASS` vs `33.800` ref**), `Radial Vignette = 0.858` (**`PASS` vs `0.856` ref**), `Y' p99 = 0.940` (`PASS`), `Hasler Colourfulness = 80.170` (`PASS`), `Shadow b* = -4.249` (`PASS`), `Dark Ink = 1.546%` (`PASS`), `Static Holds = 0.000` (`PASS`), `Abrupt Hard Cuts = 0.000` (`PASS`).
  - **Math Pre-Check Verified Across `1,428` Frames:** `maxAngPx = 84.7 px/f`, `minHeroDist = 1.78 m` (`f=904`), continuous physical `HERO_PATH` walk across Zone A -> Cottage East Archway -> Lead-Dolly exit -> Zone C Highway -> outer circular orbit (`>= 5 m`) onto Zone D Inn, with `WhipBlur` raised `52 -> 95 px/f` in `Clever.tsx`.
  - **2 Remaining `WARN` Deltas Queued for Video #5:** (1) `Y' p50 = 0.648` vs `0.571` (`-0.02` on `day` `ky[3]`), (2) `Subject Blur-Smear Samples = 2` (tighten Hero-lock framing during `f=936..952` pan-aways to construction crews so Hero doesn't step near left edge).

---

## Shared Cross-Pipeline Upgrades (From Long-Form `pbr_2d` + PDF 30fps Contact-Sheet Study — Active Across `teamwork/`!)
1. **Soft-PBR 3D World + Curved-Normal 2D Cast (`--base pbr_2d` in `team_sandbox.py`):**
   - Supported cleanly alongside `two_tone`: uses `src/longform/pbr_base/` (`pbr_kit.ts`, `pbr_lights.ts`, `pbr_actors.ts`, `toon.ts`) for smooth `MeshStandardMaterial` wet surfaces, chrome/brass trims, `PMREM RoomEnvironment`, glowing backlit storefronts/interiors, and `PlaneGeometry(w, h, 10, 1)` cylindrical normals on 2D shadow-receiving billboards (`zero world InkPass`, `zero .glb` dependencies).
2. **PDF-Benchmarked Living Character Acting (`Astronauts_30fps_Contact_Sheets.pdf` + `Flying_Thunder_30fps_Contact_Sheets.pdf` -> `04_characters_rig.md`):**
   - Eliminated frozen `"stand"` mouths/arms (`phase=0` bug) by passing `frame` into `PbrCastManager.sync(..., f)` (`breathe`, staggered `3f blink`, syllabic `talk`, conversational beat-palm `swing`), exposing 2-axis eye-rolls (`lookY`), reaction `tilt`/`squash`, shock crown ticks, `3/4` forward-back `strideOff` walks, `>= 1.25 m` speaker spacing, and open hairline/beard rim strokes (`no forehead/cheek chords`).
3. **Zero Character Blur (`cInf = 0`), Enclosed Sets & Clean Audio (`RULES.md`, `01`–`07`):**
   - Never blur speaking characters at different Z depths (`cInf = 0` on cast planes); keep portal foyers enclosed (never empty horizon sky), pilasters clear of signs (`no Z-fighting`), boulders faceted (`detail=0`), diamond-tufted velvet subtle (no bright bullseyes), and Foley filtered via `audio/dsp.py` (`HF > 2.5 kHz <= -35 dBFS`, `TP=-2.0` pre-AAC).
   - Dual Pre-Render Gate now mandates inspecting a **`2f`-stepped sequential motion strip** alongside static stills before full 2K renders!

## Popcorn and the decoy effect · 2026-12-21

The delivered file is `out/popcorn/popcorn_decoy_2k_v2.mp4`. The set goes from daylight to evening around f818–880. The price cards and menu stay readable in the evening. Some of the wider views put the seller close to the edge during the moves to the assistant and the till.

- All 1,494 frames decoded at 30 fps. No black, white, held, frozen or abrupt frames. The final AAC track measured −14.6 LUFS, LRA 2.4 LU and −1.6 dBTP. The standalone subtitles reproduce the 146 spoken words.
- On the same day profile V1 had 8 passes, 1 warning and 4 misses. V2 had 9 passes, 2 warnings and 2 misses. The selective midtone lift moved Y' p50 from 0.319 to 0.413, held p99 at 0.957 and shifted shadow b* from 4.172 to −0.908. Deep materials and median luma remain below the daylight targets. Keep the contrast between the evening skyline and the lit stand.
- Editorial scores out of 10 from the overview and action strips in `out/popcorn/qa_v2/` are camera 7.6, lighting 7.5, materials 8.2, acting 7.8, effects 8.1 and sound with captions 8.6. The eraser recoil at f1003 and 50-cent arc at f1198 carry the idea well. The most crowded view is the moving front sign behind the captions.

### Three experiments for the next counter scene

1. In `src/videos/popcorn/story.ts` test a 1.55 m framing width at f993 in place of 1.397 m to keep the assistant inside the edge as the camera pulls back. Inspect the wrist during the following 14 frames.
2. In the same file, test evening hemisphere intensity 0.75 instead of 0.67 while holding the lit lettering at its current level. Compare f850 and f1011 against f430 with the same grade.
3. In `src/videos/popcorn/worlds.ts` try a blank panel in place of the single decorative CINEMA plaque. Compare the price and caption hierarchy from f222 to f304 at phone size.

## Popcorn audience follow-up and automatic review

[Agent 08](../agents/08_learning.md) now publishes the [current role checks](../skills/learned-direction.md) after each finished mux. See the [production guide](../skills/popcorn-production.md) for the retained techniques and the cut-specific records in `shorts/popcorn/` for the measured comparison. The accepted cut starts with `f5f24fe3586ec106`.

The two Studio screenshots cover approximately 301 minutes. Of Shorts feed decisions, 58.9% stayed and 41.1% swiped. Engaged views averaged 39 seconds against a runtime of 49.8 seconds. The retention curve was pending. The opening sheet shows the customer only entering at about f59. The next test is a decision visible immediately, with two private five-second rehearsals against identical audio. Check the chosen opening against similar uploads at the same age before treating this as a confirmed improvement. The planned gift card story uses a decision at the reader and a second option with the card already slipping.

## Milo and the forgotten card · 2026-12-22

[Final review](retro_milo.md) · `befd9818dcb7396a` · 63.00 seconds at 30 fps. The spoken opening changed from the earlier checkout draft. The two rehearsals compared framing of the same frantic kitchen search. The wider one retained the airborne props.

- V1 showed a detached wrist at f694 and at the pull. V2 uses a foreground arc through the same wrist target, a pointing finger and visible grips. The pointing height changed from 1.005 to 1.058 scene units. The drawer grips moved from 0.091 units behind the front to 0.019 ahead. Checked f694 and f877 again. The counter briefly hides the exact release. The crash and spill remain visible.
- Changed ASS margin from 573 to 2077 in 2560-unit script coordinates for the lowering newspaper and the rising wager. Rechecked the unobstructed words and bill at f632 and f789. The same AAC survived both cuts. The final 219-word subtitle file includes the closing sentence after 60 s.
- Lighting review scored ten passes and three misses. Dark surface Y′ p5 0.138 and L* p1 12.108 are below the daylight profile. Eight hard cuts and three fast transitions correspond to the eleven planned location or time changes. Keep the f1332 vault dark enough to contrast with its illustration. Next tests are a lower-corner card grip, fewer menu words behind faces and one matched lighting test on the darkest materials.
- Subjective craft scores out of ten are camera 8.0, lighting 8.0, materials 8.2, acting 8.0, effects 8.1 and sound with captions 8.6. These are observations about the work. No audience results are available for this release.

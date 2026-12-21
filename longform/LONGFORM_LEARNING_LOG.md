# Long-Form Production Center — Learning Log (`longform/LONGFORM_LEARNING_LOG.md`)

Seeded directly from verified Shorts baselines (`teamwork/memory/LEARNING_LOG.md` through **Clever V2 (`9.4/10`)**) so Long-Form starts with every camera, kit, shader, and audio upgrade active on Video #1.

---

## Inherited Proven Baseline Rules (From `clever` V2 — Start Here!)
1. **Continuous Shake-Free Hero-Follow (`01_cam_director`):**
   - Ban sinusoidal tremor (`0.19/0.42 rad/f`) and `KICKS`. Use monotonic Hermite dollies (`maxAngPx <= 85 px/f`, `minHeroDist >= 1.75 m`, Lead-Dolly portal exits, outer circular orbits `>= 4.5 m`, `WhipBlur >= 95 px/f`). Proven `0` POPS and `0%` static holds across `1,428` frames!
2. **16:9 Optics & Scale Calibration (`05_post_vfx`):**
   - In `1920x1080` widescreen, scale `InkPass` and `LensBlur` using `min(width, height) / 1080.0` (`= 1.0`) rather than `height / 1920.0` (`= 0.5625`), preserving `clever` V2 ink thickness (`Dark Ink ~ 1.5–2.4%`) and bokeh separation.
3. **Grade & Exposure Fine-Tune (Clever V2 Delta Applied):**
   - Keep `clever` V2 `sat mids = 1.15`, `ky[5] = 0.986`, `Bloom = 0.56`, `Shadow b* < 0`, and dial day `ky[3]` `-0.02` so wide outdoor ground planes land cleanly around `Y' p50 ~ 0.57–0.60` (`C*ab p50 ~ 33`).
4. **3D Set Realism (`src/shared/kit/`):**
   - Reuse `addDetailedHouse`, `addWindow3D`, `addDoor3D`, `addForkedTree`, `addRivetedCrate`, `addBookProp`, `addDeskClutter`, beveled plank/flagstone ground, and ground `hillGeo` bases (`<= -2.0`).
5. **Character Continuity (`04_characters_rig`):**
   - Smooth `"stand" <-> "despair/rest"` posture transitions via `8f` `"crouch"` steps, keep Hero away from screen edges (`[18%, 82%]` in 16:9) during pan-aways, and keep sunlit heads `V >= 0.86` on `NOINK = 3`.
6. **Dual Camera & Multi-World Architecture (`worlds/`):**
   - Split audio only at clean sentence pauses (`split_audio_minutes.py`), support script-demanded multiple worlds in `src/longform/<proj>/worlds/`, keep camera **100% continuous shake-free Hero-follow inside the same world**, trigger clean **`5–7f` directional whip-pan swaps (`evalWorldWhip`) ONLY when transitioning between different worlds**, carry exact `endState` in `handoff.json`, and follow `VIEWER_RETENTION_GUIDE.md`.

---

---

## Lesson Block 1 — `ancestors` ("Did Our Ancestors Really Only Work 12 Hours a Week?" — 5m 32s / 6 Worlds)
**Output:** `out_longform/ancestors/ancestors_16x9.mp4` (`1920x1080 @ 30fps`, `9,971` frames / `332.37 s`, `6` parts, `6` custom 3D worlds, Voice + procedural Foley only)

### Proven Multi-World & Performance Wins
1. **`[05_post_vfx]` `multisampling: 0` + `1024` Shadows + `32-tap` LensBlur (`3.1x` Render Speedup):** Eliminated 4x-MSAA `HalfFloat` VRAM thrashing (`3.66 GB` -> smooth single-pass flow), dropping per-minute `1920x1080` render time from `~28 min` to **`~9–13 min/part`** with identical crisp comic outlines (`InkPass` 3x3 tent filter) and clean bokeh.
2. **Dual Camera Mode Verified Across `9,971` Frames (`0` static holds `>= 4f`):** Within-world paths stayed 100% continuous (`WhipBlur = 0`, `part_02..part_06` seams `3.14–8.17` diff), while all 6 cross-world transitions (`w1_modern -> w2_camp -> w3_hunt -> w2_camp -> w4_study -> w5_agta -> w6_cave`) executed clean `6f–8f` directional whip-pans + subtle Foley whooshes (`seam f=1568: 53.38`).
3. **`[07_verifier_qa]` Pre-Render Stills Gate Caught 4 Expensive Bugs Up Front:** Caught inverted solid-box fridge interior (`w1_modern`), low hide-shelter roof eave clipping Hero eyes (`w2_camp`), slip rock overlapping Hero legs (`w3_hunt`), and `groundDisc(y=0)` slicing sunken cavern actors at the neck (`w6_cave`) — fixing all 4 in ~2 minutes via shared-Chrome stills before burning full renders.
4. **`[merge_longform.py]` `loudnorm TP=-2.0`:** Pre-AAC `-1.2` dBTP overshot to `-0.6 dBFS` after 192k AAC encoding; `TP=-2.0` keeps `-14.5 LUFS` AAC true peak cleanly `<= -1.0 dBTP`.

### Top 2 Refinements for Long-Form Video #2
1. **`[04_characters_rig]` Include Secondary Actor Poses in `PART_N_END`:** Match non-hero actor `mode` / `crouch01` explicitly across same-world boundaries (`part_03->04` `food_sharer`, `part_04->05` `ju_woman` subtle frame-1 pose snap caught on `seam_boundaries.jpg`), and match `Part 01` indoor lamp switches cleanly as planned events.
2. **`[01_minute_unit]` Pre-Verify Shared-Chrome Stills at Scale `1.0` (`render_longform.mjs`):** Keep shared `openBrowser("chrome")` (`~2–6s/still`) as standard gate before every 1-minute render.

---

## Lesson Block 2 — `ancestors` V2 (Clean Filtered SFX + Reference-Matched Environments)
**Output:** `out_longform/ancestors/ancestors_16x9.mp4` (`1920x1080 @ 30fps`, `9,971` frames / `332.367 s`, V1 safely preserved as `ancestors_16x9_v1.mp4`)

### Verified V2 Fixes & Measurements
1. **Clean Filtered Foley (Zero Raw White-Noise Hiss):** Replaced unfiltered `rng.standard_normal()` crackle bursts & harsh multipliers in `audio_longform/ancestors/build_sfx.py` with `audio/dsp.py` (`lp`, `bp`, `colored`, `modal`, `fades`) warmth-filtered hearth murmurs, soft breezes, and muffled transitions. High-frequency energy `> 2.5 kHz` measured `-75.7` (`part_01`), `-79.9` (`part_02`), `-79.1` (`part_03`), `-57.7` (`part_04`), `-42.6` (`part_05`), and `-50.1 dBFS` (`part_06`). Final mix measured `-14.5 LUFS`, `LRA 2.9 LU`, `Peak -1.9 dBFS`.
2. **1080p Pixel Ink Scaling & Shadow Contrast Fix:** Changed `InkPass` `setSize` `pxScale` in `src/longform/ancestors/shared/ink.ts` from `h / 1920` (`0.5625` at 1080p) to `Math.min(w, h) / 1080` (`1.0`) and tuned `GRADE_DAY2` shadow roll-off in `grade.ts`. `longform_compare.py` measured dark ink jumping **7.5x** (`0.072%` V1 -> `0.545%` V2) and `lp1` improving from `24.504 WARN` -> `12.387 PASS` (`y5 = 0.267 PASS`, `c50 = 29.383 PASS`, `hasler = 75.917 PASS`, `vig = 0.929 PASS`).
3. **Anti-Plastic 3D Environment Upgrades (`kit3d.ts` + `w1..w6`):** Replaced cone fire flames with timber tripod + cast-iron pot + charred logs (`addCampfire`), replaced all 20 geometric green Agta crop pyramids with `addBotanicalClump`, replaced wall cone torches with wrought-iron amber lanterns (`w6_cave`), replaced flat canyon boxes with `addRockCluster` cliffs (`w3_hunt`), opened the modern oak bookcase cavity (`w1_modern`), and added railings, sifting screens, mats, and muted earth/grass chroma.
4. **Render & Seamless Cut Continuity:** Single-bundle 1080p renders completed smoothly (`P1: 519.5s`, `P2: 744.1s`, `P3: 644.9s`, `P4: 735.4s`, `P5: 655.8s`, `P6: 599.2s`). `longform_qa.py` confirmed `0` black frames, `0` white frames, `0.00%` static holds, `53.03` whip-pan transition (`f=1568`), and `2.73–7.24` continuous same-world seam continuity across all remaining part boundaries.

---

## Active Cast Architecture (`src/longform/pbr_base/` — Zero `.glb`, Pure 2D + Soft-PBR)
All `.glb` models and legacy Two-Tone generators were permanently retired in favor of curved-normal 2D `toon.ts` billboards inside Soft-PBR environments (`pbr_2d`):
- **Lead + 12-Character MindDoodlers Cast (`pbr_actors.ts` -> `LEAD_MINDDOODLER`, `SIDE_OUTFITS`):** Uses `PlaneGeometry(w, h, 10, 1)` curved cylindrical vertex normals, `receiveShadow = true` + `castShadow = true` (`customDepthMaterial`), grounded contact blobs, and 3-angle turnarounds (`bodyFront`, `bodySide`, `bodyBack`).

---

## Lesson Block 3 — `rich_vs_poor` V2 Soft-PBR Rebuild + PDF Contact-Sheet Motion Audit (`Astronauts` & `Flying Thunder`)
**Inspected:** `out_longform/rich_vs_poor/parts/part_01..08_raw.mp4`, `stills_pbr/`, `stills_seams/`, plus sequential `2f`-stepped motion strips from `references/sheets/Astronauts_30fps_Contact_Sheets.pdf` (`1,836f`) and `references/sheets/Flying_Thunder_30fps_Contact_Sheets.pdf` (`1,772f`).

### Diagnosed Flaws & Shipped Engine/Agent Upgrades
1. **Static Statue Acting Fixed (`pbr_actors.ts` + `toon.ts` + `cast_presets.ts`):**
   - *Root Cause:* `PbrCastManager.sync()` didn't receive `frame` — so when standing (`phase = 0`), `talkAmt` froze at `0`, `breathe` stayed `0`, side cast never blinked (`autoBlink` missing), `CastPresets.rolesToActors()` discarded expressions & arm modes, and `toon.ts` lacked 2-axis gaze (`lookY`), reaction `squash`, shock accent ticks, conversational talk-beat arm arcs, and `3/4` stride swing (`strideOff`).
   - *Reference Contrast:* `Astronauts` (`f306–340`) & `Flying Thunder` (`f295–329`, `f886–920`) pack `3`-beat anticipation/recoil arcs, spine bends (`-15 deg`), upward eye rolls (`lookY`), blinking, and conversational hand/head beats inside single `~1.1s` windows!
   - *Shipped Code Fix:* Added `frame` param to `PbrCastManager.sync(..., f)` (live `breathe`, staggered 3f `autoBlink`, frame-driven syllabic `talkAmt`, conversational beat-palm `swing`), added `tilt`, `squash`, `lookY`, `sweat`, `wave` to `ActorFrame` & `RoleActorFrame`, upgraded `toon.ts` (`bodyFront` `strideOff` walk, talk-beat arm arc, 2-axis `eye(..., lookY)`, shock reaction ticks, open dome/beard rim strokes), and authored **`longform/agents/02_character_acting.md`**.
2. **Zero Character Depth-of-Field Blur (`cInf = 0`):**
   - High `cInf` (`7–12`) blurred foreground/background characters whenever cast stood at separated Z depths (`RichPoorPart5_f0024.jpg`, `Part3_f0260.jpg`). Enforced `cInf: 0` in `RichPoorComp.tsx` & `longform/RULES.md` so every 2D silhouette stays tack-sharp.
3. **Enclosed Reference-Grade Soft-PBR Sets & Portal Continuity (`w1..w6` + `ref_props.ts`):**
   - Open green grass plains + smooth high-poly boulders read empty compared to references. Rebuilt sets with paneled wainscoting, diamond-tufted velvet (muted without bullseyes), arched backlit windows, low-poly `detail=0` faceted cliffs, straw-tufted stenciled crates (`addLabeledCrate`), palace foyer depth behind Portal Gate #1 (`w4_farms`), pixel-matched `"OUR ANCESTORS"` frame Portal Glide #2 (`w1_cemetery -> w6_modern`), and `keyOverrideAt` continuity across minute boundaries (`stills_seams/` diff check).
4. **Hairline & Signage Cleanliness (`toon.ts` + `w5`/`w6`):**
   - Closed `p.poly(arc)` drew dark horizontal bars across `Wise Elder`/`Young Girl` foreheads and `Old Woman` brows — replaced with open scalp rim stroke `p.stroke(arc, ow)` + dipped chin beard arc.
   - Separated decorative pilasters (`z = -4.4, 0, +4.4`) from neon signage (`z = ±2.2`) to eliminate vertical Z-fighting, padded `"CROWN TRIBUTE"` / `"RICH GRAVE"` text inside frames, and warmed plaque fills against Bloom whiteout.

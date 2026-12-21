# Skill: Reference Sheet & Metric Benchmarking (`teamwork/skills/reference-benchmarking.md`)

Use this skill to train every agent against the reference corpus (`C:\Users\syeds\.gemini\config\plugins\claude-animated-shorts\skills\cartoon-3d-short\references\`) and calibrate look-match quality objectively.

---

## 1. What Lives in the Reference Corpus (Private Study Only)
- **Full-Short Contact Sheets (`references/sheets/short01_sheet.jpg`..`short20_sheet.jpg`):** Show pacing, color coherence, shot scale variety, character acting, and 0–1 cut flow across entire shorts.
- **Frame-by-Frame 30fps Action Contact PDFs (`references/sheets/Astronauts_30fps_Contact_Sheets.pdf` `1,836f` & `Flying_Thunder_30fps_Contact_Sheets.pdf` `1,772f`):** Benchmark exact 2-frame acting timing: 3-beat spine anticipation/recoil (`tilt`/`squash`), 2-axis eye-rolls (`lookY`), micro head/brow beats, crisp shock accent ticks, and continuous multi-character reactivity inside `~1.1s` windows.
- **High-Res Key Stills (`references/frames/shortNN_{0060,0180}.jpg`):** Show pixel-level silhouette crispness (`zero character blur`), bokeh separation on peripheral corner props, card shading brightness, surface grain, enclosed interiors, and sky gradients.
- **Measured Engineering Reports (`references/reports/*.md`):** Contain exact measured distributions across all 20 reference shorts for lighting, color grade, ink outlines, textures, depth/optics, motion, and characters.

---

## 2. Visual Benchmarking Protocol (Before & After Render)
1. **Pick 3 Reference Anchor Shorts Matching Story Tone:**
   - **Bright Daylight Folk Story:** Study `short01_sheet.jpg`, `short02_sheet.jpg`, `short05_sheet.jpg`, `short12_sheet.jpg`.
   - **Golden Sunset / Greedy Ambition / Magical Wonder:** Study `short07_sheet.jpg`, `short15_sheet.jpg`, `short17_sheet.jpg` (warm gold rim highlights vs cool violet shadow fill!).
   - **Moody / Night / Lantern / Regret Climax:** Study `short11_sheet.jpg`, `short18_sheet.jpg`, `short20_sheet.jpg`.
2. **Visual Benchmarking Protocol (Before & After Render):**
   Pick 3 Reference Anchor Shorts matching story tone:
   - **Bright Daylight Folk Story:** Study `short01_sheet.jpg`, `short02_sheet.jpg`, `short05_sheet.jpg`, `short12_sheet.jpg`.
   - **Golden Sunset / Greedy Ambition / Magical Wonder:** Study `short07_sheet.jpg`, `short15_sheet.jpg`, `short17_sheet.jpg`, `short19_sheet.jpg` (warm golden honey interiors & amber rim highlights vs cool violet shadow fill!).
   - **Moody / Night / Lantern / Regret Climax:** Study `short11_sheet.jpg`, `short18_sheet.jpg`, `short20_sheet.jpg`.

---

## 2B. Visual DNA Distilled From `short01 / 02 / 05 / 07 / 12 / 19` vs `greedy3d`
1. **Warm Interior Light vs Cool Outdoors (Never Dusty Purple Interiors):** `short01` galley & `short07` cabin flood wooden interiors with **warm honey-amber light & crisp doorway sun shafts** (`Y' p50 ~ 0.52`, `Colourfulness ~78–83`) rather than washing rooms in muted mauve-violet (`greedy3d` dipped to `0.400` / `49.16`).
2. **Midpoint Saturation Lock (`sat` Mids `1.12–1.18`):** Fisher (`day`) oversaturated grass/water (`Colourfulness 112.8`) while `greedy3d` over-tamed indoors (`49.16`). Setting `GradeEffect` `sat` mids `1.12–1.18` with warm timber/foliage albedos hits reference storybook punch (`78–83`).
3. **Hero Close-Up Storytelling Props:** References pair character reactions with tight **prop inserts** (`short01` glowing broth bowl, `short02` cash stack on counter, `short07` hanging bell & certificate, `short12` coin matrix). Never linger on empty trees or obstacles while narration describes a concrete plot beat!
4. **Razor-Sharp Spoken Beats (`WhipBlur >= 56 px/f` Silent Only):** `short02` and `short05` whip strictly across brief `4–7f` gaps, keeping characters razor crisp during all narration lines.

---

## 2C. Automated Side-by-Side Comparison (`learn_compare.py`)
1. Run:
   ```powershell
   python teamwork/scripts/learn_compare.py --video out/<proj>/<video>.mp4 --project <proj> --profile golden --qa-dir out/<proj>/qa
   ```
2. **Inspect `out/<proj>/qa/ref_compare_sbs.jpg` Directly with `read_file`:**
   Look at OUR stills on the left directly beside REFERENCE stills on the right and check:
   - Do darks look muddy/black-crushed compared to the pastel-rich graphic darks on the right?
   - Are sunlit character faces bright (`V >= 0.86`) and inside `[22%, 78%]` width (no border-sliced hats!)?
   - Are indoor walls warm & luminous instead of dull dark violet?
   - Is `WhipBlur` absent from spoken beats (`motion_smear` / Laplacian sharpness healthy)?

---

## 3. Target Numeric Bands (Caption Band Masked)
| Dimension | Metric | Day | Golden | Night |
|---|---|---|---|---|
| Brightness | `Y' p50` | `0.571 ±0.06` | `0.516 ±0.06` | `0.243 ±0.05` |
| No Black Crush | `non-ink Y' p5` | `0.234 ±0.05` | `0.185 ±0.05` | `0.065 ±0.04` |
| Highlights | `Y' p99` | `0.967 ±0.05` | `0.955 ±0.05` | `0.800 ±0.12` |
| Lit Chroma | `C*ab lit p50` | `33.8 ±7` | `36.8 ±8` | `26.0 ±9` |
| Vividness | `Colourfulness` | `82.8 ±13` | `78.0 ±14` | `52.0 ±15` |
| Shadow Tint | `Shadow b*` | `-4.0 ±5.5` | `-5.8 ±6.0` (violet!) | `-33.1 ±10` |
| Edge Framing | `Vignette (corner/ctr)` | `0.856 ±0.09` | `0.754 ±0.10` | `0.461 ±0.12` |
| Ink Coverage | `Ink fraction %` | `2.3% ±1.0%` | `2.3% ±1.0%` | `2.2% ±1.2%` |
| Continuity | `Held >= 4f` / `Hard Cuts` | `0%` / `0` | `0%` / `0` | `0%` / `0` |

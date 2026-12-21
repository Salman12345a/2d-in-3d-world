# Skill: Long-Form Post-Video Self-Improvement Loop (`longform/skills/self-improvement-loop.md`)

**Core Rule:** Every finished Long-Form video (`out_longform/<proj>/<proj>_16x9.mp4`) MUST train every role and template inside `longform/` for Video `N+1`. Never jump straight to Video `N+1` without completing this closed loop (and NEVER modify Shorts files inside `teamwork/` or `src/videos/`).

---

## Step 1 — Automated Audio, QA & Reference Look-Match Extraction
After finalizing `out_longform/<proj>/<proj>_16x9.mp4`:
```powershell
python longform/scripts/longform_qa.py out_longform/<proj>/<proj>_16x9.mp4 out_longform/<proj>/qa --manifest voice_longform/<proj>/manifest.json --handoff work_longform/<proj>/handoff.json --sfx-dir audio_longform/<proj>/parts
python longform/scripts/longform_compare.py --video out_longform/<proj>/<proj>_16x9.mp4 --project <proj> --profile <day|golden> --qa-dir out_longform/<proj>/qa
```
Verify these outputs were created automatically:
- `out_longform/<proj>/qa/report.md` (specs, loudness, SFX spectral hiss check, `overview_16x9.jpg`, `seam_boundaries.jpg`)
- `out_longform/<proj>/qa/ref_compare_sbs.jpg` (16:9 samples beside clean `references/frames/` stills)
- `out_longform/<proj>/qa/compare_report.md` AND auto-generated **`longform/memory/retro_<proj>.md`**!

---

## Step 2 — Visual Side-by-Side Inspection (`00_coordinator` + `01_minute_unit`)
Inspect `out_longform/<proj>/qa/ref_compare_sbs.jpg`, `overview_16x9.jpg`, `seam_boundaries.jpg`, `thumb_A.jpg`, and `thumb_B.jpg` via `read_file`:
1. Visually compare lighting warmth, ground saturation, foliage detail, and character sharpness (`cInf = 0`, no forehead/cheek chords) against `references/frames/`.
2. **Sequential Motion Strip Comparison vs PDF Contact Sheets:** Extract `2f`-stepped `12–18` frame dialogue/action strips from key parts and compare pacing, spine tilt/recoil, eye gaze/blinks, conversational hand beats, and walk stride against `references/sheets/Astronauts_30fps_Contact_Sheets.pdf` and `Flying_Thunder_30fps_Contact_Sheets.pdf` using [agents/02_character_acting.md](../agents/02_character_acting.md).
3. Check subtle quality flaws numbers can miss:
   - Did any SFX stem contain unfiltered white-noise crackle or harsh high-frequency hiss (`> 2.5 kHz`)? -> Tighten `audio/dsp.py` filtering rules.
   - Did any prop look plastic (`ConeGeometry` flames/crops, blocky rectangular cliffs, sealed bookcase backs, bright neon ground)? -> Upgrade `shared/kit3d` defaults in `longform_sandbox.py`.
   - Did `1080p` ink thickness look thinner than reference stills (`ink < 1.5%`) or midtones dark (`y50 < 0.50`)? -> Tune default `ink.ts` / `grade.ts` seed values in `longform_sandbox.py`.
   - Did any secondary character pop pose across a same-world minute seam? -> Enforce `actors[]` in `handoff.json`.
   - Did `UNPLANNED_POPS` flag intentional indoor light switches? -> Register `plannedCues` in `handoff.json`.

---

## Step 3 — Score & Finalize `longform/memory/retro_<proj>.md`
Review the auto-generated `longform/memory/retro_<proj>.md` (following `RETROSPECTIVE_TEMPLATE.md`), fill in honest visual findings and `0–10` craft scores across Camera & Continuity, Worlds & Props, SFX Clarity, `1080p` Optics/Grade, and Retention Packaging.

---

## Step 4 — Append Concrete Parameter Deltas (`longform/LONGFORM_LEARNING_LOG.md`)
Record exact observed wins, file paths, and code/shader parameter fixes from Video `N` in `longform/LONGFORM_LEARNING_LOG.md`.

---

## Step 5 — Automatically Upgrade Long-Form Agents, Rules & Scaffold (`Mandatory!`)
**NEVER finish with a log entry alone.** Immediately translate every verified fix into:
1. `longform/RULES.md` and `longform/agents/00_coordinator.md` / `01_minute_unit.md`,
2. `longform/scripts/longform_sandbox.py` (so newly scaffolded projects inherit upgraded `kit3d.ts` / `ink.ts` / `grade.ts` baselines on frame 1!), and
3. `longform/scripts/longform_qa.py`, `merge_longform.py`, and `longform_compare.py` (automated audio/geometry/seam guards).

When `00_coordinator` begins Video `N+1`, reading `LONGFORM_LEARNING_LOG.md` + scaffolding via `longform_sandbox.py` automatically launches the next film at the new higher bar!


# Skill: Post-Video Self-Improvement Loop (`teamwork/skills/self-improvement-loop.md`)

**Core Rule:** Every finished video MUST train every agent for the next video. Never jump straight to Video `N+1` without completing this 4-step retrospective loop.

---

## Step 1 — Run Automated Extraction & Reference Diff
After finalizing `out/<proj>/<final>.mp4`:
```powershell
python scripts/short_qa.py out/<proj>/<final>.mp4 out/<proj>/qa
python teamwork/scripts/learn_compare.py --video out/<proj>/<final>.mp4 --project <proj> --profile <day|golden|night> --qa-dir out/<proj>/qa
```
Verify `out/<proj>/qa/report.md`, `out/<proj>/qa/ref_compare_sbs.jpg`, and `teamwork/memory/retro_<proj>.md` were created.

---

## Step 2 — Visual Side-by-Side & Sequential Motion Inspection (`07_verifier_qa` + `00_coordinator`)
Read `out/<proj>/qa/ref_compare_sbs.jpg`, at least 2 `out/<proj>/qa/sheet_*.jpg` contact sheets, AND a `2f`-stepped `12–18` frame dialogue/action strip via `read_file`:
1. Visually compare our video tiles against paired `references/frames/` stills AND compare character acting pacing, eye gaze/rolls (`lookY`), spine tilt/squash, and hand beats against `references/sheets/Astronauts_30fps_Contact_Sheets.pdf` & `Flying_Thunder_30fps_Contact_Sheets.pdf`.
2. Check subtle visual & audio flaws numbers miss:
   - Did a character freeze (`stand` statue arms, stuck `talk` mouth at `phase=0`, or sliding 3/4 walk)? -> Enforce `PbrCastManager.sync(..., f)` + `04_characters_rig.md` acting rules.
   - Was any foreground or background speaking character blurred by DoF (`cInf > 0`) or marred by a forehead/cheek hairline chord? -> Enforce `cInf = 0` + open rim strokes (`toon.ts`).
   - Did any indoor wall look like bright polka-dot tufting, clip a pilaster over signage (`Z-fighting`), expose empty sky behind a portal, or render marshmallow boulders instead of `detail=0` faceted cliffs? -> Log for **`03_materials_set`**.
   - Did a doorway glide clip or leave empty black corner space? -> Log for **`01_cam_director`** & **`03_materials_set`**.
   - Did golden sunset shadows turn dull brown instead of cool violet? -> Log for **`02_world_lighting`**.
   - Did any yellow caption touch an actor's chin or SFX leak `> 2.5 kHz` unfiltered white-noise hiss? -> Log for **`06_audio_captions`** & **`01_cam_director`**.

---

## Step 3 — Update Per-Video Retrospective (`teamwork/memory/retro_<proj>.md`)
Complete the scores (`0–10`) in `teamwork/memory/retro_<proj>.md` using `RETROSPECTIVE_TEMPLATE.md` format, confirming both the automated metric table AND human/agent visual notes match reality.

---

## Step 4 — Commit Concrete Next-Video Parameter Deltas (`teamwork/memory/LEARNING_LOG.md`)
Append a dated entry to `teamwork/memory/LEARNING_LOG.md` containing:
- Scores per agent (`01`..`06` + Overall `/10`)
- Top 3 wins to **LOCK IN**
- Top 2–3 concrete **code-level parameter fixes** (exact file + constant/shader change) for the next project brief!

---

## Step 5 — Automatically Upgrade Agent Manuals, Rules & Scripts (`Mandatory!`)
**NEVER finish a video with `LEARNING_LOG.md` alone.** Immediately translate every newly discovered bug, threshold adjustment, shader delta, or workflow trap directly into:
1. The owning `teamwork/agents/0X_*.md` manual(s),
2. `teamwork/RULES.md` / `teamwork/skills/*.md` (when a cross-cutting constraint changes), and
3. `teamwork/scripts/learn_compare.py` or packager scripts (if a metric or false-positive check was exposed), then re-verify affected tools cleanly.

When `00_coordinator` starts the next video, Step 1 of its checklist reads `LEARNING_LOG.md` AND every agent automatically executes with the upgraded manuals baked in!

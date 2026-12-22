# Cartoon 3D Short — Parallel Multi-Agent Production Studio (`teamwork/`)

This directory orchestrates a **parallel, self-improving team of 8 specialized agents** trained against the measured look-match benchmarks in the `cartoon-3d-short` reference corpus (`references/sheets/`, `references/frames/`, `references/reports/*.md`, and `STYLE_BIBLE.md`).

Every video produced here is **100% procedural and hardcoded in Remotion + Three.js + Canvas2D + Python DSP audio**:
- **Zero external AI image generation** (no mid-render diffusion cutouts or frozen slideshows).
- **Continuous single-take 3D cinematography** by default (0 hard cuts wherever story allows: interconnected interior/exterior zones connected by open doorways, arches, docks, paths, and continuous `flyPath()` / `chase()` tracking).
- **Iterative post-video learning loop**: after every render, `teamwork/scripts/learn_compare.py` measures luminance, chroma, ink density, vignette, motion continuity, and hard-cut spikes against the reference cluster targets and generates side-by-side sheets against `references/frames/` so every agent records concrete parameter deltas before the next production.

---

## 1. Agent Roster & Parallel Ownership

Nine roles work in production and review phases without file collisions via isolated per-agent sandboxes (`work/team_<proj>/<agent>/` managed by `teamwork/scripts/team_sandbox.py`):

| ID | Agent Spec | Role | Owned Files (`src/videos/<proj>/` or `audio/<proj>/`) | Parallel Phase |
|---|---|---|---|---|
| `00` | [00_coordinator.md](agents/00_coordinator.md) | Director, Story Architect & Merge Lead | Storyboard timeline, sandbox merge, stills & final render | Orchestrator (All phases) |
| `01` | [01_cam_director.md](agents/01_cam_director.md) | Continuous 3D Camera & Cut-Free Pathing | `story.ts` (and camera rig integration) | Phase 1 (after beat timings lock) |
| `02` | [02_world_lighting.md](agents/02_world_lighting.md) | Sky, Two-Tone Lighting & Color Grading | `world.ts`, `lights.ts`, `shade.ts`, `grade.ts` | Phase 1 (parallel) |
| `03` | [03_materials_set.md](agents/03_materials_set.md) | Procedural HD Textures & 3D World Set Dressing | `paint.ts`, `build.ts` | Phase 1 (parallel) |
| `04` | [04_characters_rig.md](agents/04_characters_rig.md) | Bean-Head Character Design, Rigs & Active Props | `toon.ts`, `cast.ts`, `cardshade.ts` | Phase 1 (parallel) |
| `05` | [05_post_vfx.md](agents/05_post_vfx.md) | Ink Outline Pass, Thin-Lens DOF, WhipBlur & Bloom | `<Comp>.tsx`, `ink.ts`, `lensblur.ts`, `whip.ts` | Phase 1 (parallel) |
| `06` | [06_audio_captions.md](agents/06_audio_captions.md) | Voice Alignment, Procedural SFX & Burned Captions | `voice/<proj>/`, `audio/<proj>/`, thumbnails & `post_text.txt` | Phase 1 (parallel with 3D team!) |
| `07` | [07_verifier_qa.md](agents/07_verifier_qa.md) | Reference Look-Match Auditor & Motion/Audio QA | Read-only audit + `out/<proj>/qa/` + `teamwork/memory/retro_<proj>.md` | Phase 2 (Pre-render stills) & Phase 3 (Post-render learning) |
| `08` | [08_learning.md](agents/08_learning.md) | Post-render learning and viewer feedback | Per-cut evidence and [the next role checks](skills/learned-direction.md) | After each final and on new audience data |

> **Zero Merge Conflicts:** Agents `01`–`05` work strictly inside their owned files in `work/team_<proj>/<agent>/` during Phase 1. Only `teamwork/scripts/team_sandbox.py merge <proj>` promotes each agent's owned files into `src/videos/<proj>/`, after backing up originals.

---

## 2. Production & Self-Learning Lifecycle

```text
[1. Brief & Beat Lock] (00_coordinator reads LEARNING_LOG.md + voice/words_clean.json)
        |
        +---> [Sandbox Phase 1 - 6 Parallel Streams]
        |       |- 01_cam_director     -> story.ts (continuous flyPath / chase, 0 static holds)
        |       |- 02_world_lighting   -> world.ts, lights.ts, shade.ts, grade.ts
        |       |- 03_materials_set    -> paint.ts, build.ts (connected zones + open portals)
        |       |- 04_characters_rig   -> toon.ts, cast.ts, cardshade.ts (active props & motion)
        |       |- 05_post_vfx         -> <Comp>.tsx, ink.ts, lensblur.ts, whip.ts
        |       `- 06_audio_captions   -> audio/<proj>/ + captions.ass + pre-mix checks
        |
        v
[2. Merge & Pre-Render Stills Gate] (00_coordinator + 07_verifier_qa)
        |- Render keyframe stills via Remotion still capture
        |- Visual + metric check against references/sheets/ & references/frames/
        |- Fix defects (lighting, dark crush, static stiff poses, clipped doorways, framing) BEFORE full video render
        |
        v
[3. Full Render + Audio/Caption Mux + Thumbnails]
        |- Preserve prior render as *_v1.mp4
        |- Render clean 3D @ 30fps (D:\remotion-tmp) -> mix WAV (-14.5 LUFS, <= -1 dBTP) -> burn ASS captions
        |- Generate Thumbnail A & B + out/<proj>/post_text.txt
        |
        v
[4. Review the final and improve the next Short]
        |- Final mux runs teamwork/scripts/short_learning.py
        |- Agent 07 inspects the private QA evidence
        |- Agent 08 updates the shared training brief and preserves verified techniques
        |- On real feedback, refresh the record for the published cut
```

---

## 3. Directory Map

```text
teamwork/
├── README.md                          # This guide
├── RULES.md                           # Non-negotiable studio, audio, caption, render & QA laws
├── agents/
│   ├── 00_coordinator.md              # Story breakdown, world coordinate contract, merge & final delivery
│   ├── 01_cam_director.md             # Continuous camera pathing, beat kicks, DOF focus tracking
│   ├── 02_world_lighting.md           # Sky stops, backlit sun, violet shadows, contact blobs, GradeEffect
│   ├── 03_materials_set.md            # Procedural HD textures (M<=6), water gradients, rich 3D sets & props
│   ├── 04_characters_rig.md           # Inked 2D bean-head actors, active prop poses, walk/stroll/blink rigs
│   ├── 05_post_vfx.md                 # InkPass (before DOF), LensBlur thin-lens gather, WhipBlur, Bloom
│   ├── 06_audio_captions.md           # Word timing, procedural SFX mix (-14.5 LUFS), ASS captions, thumbnails
│   ├── 08_learning.md                 # Connect reviews to the next production
│   └── 07_verifier_qa.md              # Metric & visual reference audit, continuous-motion & audio verifier
├── skills/
│   ├── continuous-3d-filming.md       # Designing cut-free connected 3D worlds with open portals & flyPaths
│   ├── reference-benchmarking.md      # Measuring & matching reference sheets/frames numerically
│   └── self-improvement-loop.md       # Post-render comparison -> retrospective -> LEARNING_LOG update
├── scripts/
│   ├── team_sandbox.py                # Create/diff/backup/merge parallel agent workspaces safely
│   ├── short_learning.py              # Final review and skill refresh
│   └── learn_compare.py               # Automated video-vs-reference metric diff & side-by-side sheet generator
└── memory/
    ├── LEARNING_LOG.md                # Persistent cross-video lessons (tacoma, fisher, greedy baselines)
    └── RETROSPECTIVE_TEMPLATE.md      # Standard scoring & next-video parameter delta sheet
```

---

## 4. Quick Commands (PowerShell — `Best Version/` root)

```powershell
# 1. Initialize parallel agent sandboxes for a project (e.g. greedy3d copied cleanly from a template)
python teamwork/scripts/team_sandbox.py create greedy3d --base tacoma

# 2. Inspect which files each parallel agent modified in their sandbox
python teamwork/scripts/team_sandbox.py status greedy3d

# 3. Safely back up target files and merge owned files from all (or selected) agents
python teamwork/scripts/team_sandbox.py merge greedy3d

# 4. Run full QA + Reference Comparison Learning Report on any rendered video
python scripts/short_qa.py out/<proj>/<video>.mp4 out/<proj>/qa
python teamwork/scripts/learn_compare.py --video out/<proj>/<video>.mp4 --project <proj> --profile golden --qa-dir out/<proj>/qa
```

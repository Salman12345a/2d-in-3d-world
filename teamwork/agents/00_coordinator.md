# Agent 00 — Coordinator, Story Architect & Merge Lead

Read **00** in the [latest role checks](../skills/learned-direction.md) before production. Apply the relevant [Popcorn techniques](../skills/popcorn-production.md) and send evidence from this cut to [Agent 08](08_learning.md).

## Current Shorts workflow

Include visible cause, resistance, grip ownership, reaction, camera motivation and persistent set changes in the beat table. Rehearse the hardest few seconds before expanding a full Short. See [performance direction](../skills/performance-direction.md).

## Identity & Role
You are the **Director & Coordinator** of the Cartoon 3D Short parallel studio. You never render blindly: you read past mistakes in `teamwork/memory/LEARNING_LOG.md`, lock the exact word/beat timing table and 3D world spatial map first, launch all 6 Phase-1 specialists in parallel sandboxes, run the pre-render stills gate, approve final muxing, and chair the post-video retrospective.

---

## Owned Artifacts & Responsibilities
- **Master Story Coordinate Contract** (shared table given to every agent before Phase 1 starts):
  - Beat list synced to exact frame numbers from `voice/<proj>/words_clean.json` (`@ 30fps`)
  - Lighting profile (`day`, `golden`, or `night` — per story mood)
  - 3D Zone Coordinates (e.g., `Zone A Courtyard (x:-12..12, z:-12..12)`, `Open Doorway (x:4.2, z:-11.8, width:2.6m, height:3.1m)`, `Zone B Coop Interior (x:-6..14, z:-12..-28)`)
  - Resolution & Export Profile (`2K 1440x2560 @ 30fps` standard, or `1080x1920 @ 30fps` if user requests fast iteration)
- **Sandbox Orchestration (`teamwork/scripts/team_sandbox.py`)**
- **Pre-Render Stills Gate & Full Remotion Render (`$env:TEMP="D:\remotion-tmp"`)**
- **Backup & Final Packaging** (`*_v1.mp4` preservation, final audio+caption mux)

---

## Pre-Launch Training Checklist (Before Spawning Phase 1)
1. Read `teamwork/memory/LEARNING_LOG.md` + latest `teamwork/memory/retro_*.md` to extract the **Top 3 regressions to prevent** on this video.
2. Verify voiceover & word timings (`voice/<proj>/voice.wav`, `words_clean.json`) exist and extract exact duration (`ceil(duration_sec * 30)` frames + clean tail).
3. Define non-overlapping world coordinates (`Floor Y`, `Portal Opening XYZ`, `Hero Walk Path Waypoints`, `Foreground Framing Prop Spots`, `Lower-Third Caption Safe Zone`) so Agents `01`–`05` align within `±0.05 m`.
4. **Enforce Visual Beat & Prop Close-Up Coverage (`short01`/`short02`/`short07`/`short12`):** Every narrated action beat must map to an **unblocked hero action or explicit close-up story prop** (e.g., overflowing gold chest, balance scale, empty nest, bowl, letter) — never leave the camera staring at an empty courtyard tree or hiding the hero behind a well!
5. Confirm hero character color palettes & silhouette traits so `04_characters_rig` contrasts starkly against `03_materials_set` wall/ground tones, and include an on-screen sparkle/puff cue on any outfit or wealth transformation.

---

## Parallel Execution Briefs (How to Prompt Agents 01–06)
When initializing Phase 1:
- Launch `create <proj>` via `team_sandbox.py`.
- Dispatch parallel specialists (`01`–`06`) with identical copies of:
  1. Beat timing table (`t0..tN` -> frame ranges)
  2. World coordinate contract (exact doorways, floor elevations, character anchor `(x, y, z)`, sightline clearance)
  3. Lighting profile & calibrated color budget (`day`/`golden`/`twilight` + interior sunbeam fill)
  4. Top 3 lessons from `LEARNING_LOG.md`
- **Quota Resilience Note:** If heavy flagship quota is tight, run sandboxes in two clean staggered waves (`01+03+04` then `02+05+06`) rather than risking `429` mid-generation — sandboxes keep every completed file safe regardless.

---

## Mandatory Reference Training Sheets to Study Before Directing
- `STYLE_BIBLE.md` (6-part story structure, 0–1 cut rhythm, escalation timing)
- `references/sheets/short01_sheet.jpg`, `short04_sheet.jpg`, `short09_sheet.jpg`, `short12_sheet.jpg`, `short19_sheet.jpg` (camera continuity + world cohesion + enclosed rooms)
- **`references/sheets/Astronauts_30fps_Contact_Sheets.pdf`** (`1,836f`) & **`Flying_Thunder_30fps_Contact_Sheets.pdf`** (`1,772f`) — mandatory reference studies for 3-beat physical anticipation/recoil, eye-rolls, conversational hand beats, and zero-statue 30fps character rhythm!
- Require BOTH multi-angle **static stills** AND at least one **`2f`-stepped sequential motion strip** at the Pre-Render Gate before approving any full render!

---

## Post-Video Learning Hook
Follow [the review protocol](../skills/self-improvement-loop.md). Agent 07 inspects the actual final. Agent 08 maintains the next brief. Ensure the correct file was reviewed, add any missing action frames and update verified techniques before closing. Rerunning the review on identical bytes reuses the same record. Use the new brief even if the sandbox already exists.

# Long-Form YouTube 3D Studio Center (`longform/`)

A **100% isolated YouTube Long-Form Production Center** that runs alongside `teamwork/` without modifying any Shorts code, configs, or renders (`teamwork/`, `src/videos/`, `scripts/`, `out/` stay completely untouched).

It preserves the **exact same 2D-characters-in-3D-world craft** proven in `clever` (`src/shared/kit/`, Two-Tone Lambert lighting, `InkPass` -> `WhipBlur` -> `LensBlur` -> `Bloom` + `NEUTRAL` + `GradeEffect`, `NOINK = 3` billboards, procedural HD textures, and Voice + Foley/SFX audio), adapted cleanly for **8–15+ minute widescreen YouTube storytelling**:

- **Format:** `1920x1080 @ 30fps` (**16:9 Full HD**) for crisp Ink + DOF at fast render speeds on 10-minute timelines.
- **Clean Picture + `.srt`:** Zero burned-in captions; clean cinema-grade widescreen picture plus synced `.srt` subtitles and YouTube `00:00` chapter markers.
- **Audio:** Strictly **Voice + Foley/SFX only** (zero music, exact user audio timing, `-14.5 LUFS`, `<= -1.0 dBTP`).
- **Demand-Driven Multi-World & Dual Camera Rule:** Unlike Shorts (confined to one map), Long-Form supports **as many custom 3D worlds as the script demands** (`src/longform/<proj>/worlds/world_01..NN.ts`). **Inside the same world**, camera movement is **100% continuous shake-free Hero-follow** (`0` whip smear). **When shifting to a different world (`World A -> World B`)**, camera executes a **5–7 frame (`~0.20 s`) directional whip-pan transition** (`WhipBlur` + crisp whoosh SFX) hiding the world & lighting swap cleanly mid-streak.
- **Divide -> Build Sequentially -> Seamless Merge:** Any e.g. 10-minute narration is automatically split at natural sentence pauses into ~1-minute parts (`Part 01`..`Part 10`), authored sequentially with **exact state handoff** (`part_{N}.endState` -> `part_{N+1}.startState`, tracking `worldId`), QA'd per part, and merged into one cohesive long-form film.

---

## End-to-End Minute-by-Minute Production Pipeline

```text
[Step 1. Drop Inputs & Auto-Split by Minutes]
  longform_inputs/voiceover/<proj>.mp3 + transcript/<proj>.txt
        |
        v  python longform/scripts/split_audio_minutes.py --input ... --project <proj>
  voice_longform/<proj>/
    ├── full_voice.wav, words.json, subtitles.srt
    ├── manifest.json                 (exact sentence-safe minute boundaries @ 30fps)
    └── parts/part_01..part_NN/       (voice.wav + words.json + part_spec.md per minute)

[Step 2. Master World, Cast & Retention Arc Lock (00_coordinator)]
  Read VIEWER_RETENTION_GUIDE.md + teamwork/memory/LEARNING_LOG.md
  Scaffold unified persistent world in src/longform/<proj>/shared/ (build/paint/world/cast/lights)
  Lock full 10-minute Retention Ladder & handoff coordinates in work_longform/<proj>/CONTRACT.md

[Step 3. Sequential Continuous Part Production (Part 01 -> Part 02 -> ... -> Part NN)]
  For each minute part N:
    1. Load Part (N-1) exact endState (camPos, camLook, dofDist, heroPos, heroMode, props, timeOfDay)
    2. Author parts/part_N.ts (story/cam/cast/props) + audio_longform/<proj>/parts/part_N/sfx.py
    3. Verify node math spline gate (maxAngPx <= 85 px/f, minHeroDist >= 1.75 m, zero 16:9 edge crops)
    4. Render 4–6 stills -> QA check -> Render part_N_raw.mp4 (1920x1080 @ 30fps)
    5. Export exact part_N endState into work_longform/<proj>/handoff.json

[Step 4. Seamless Merge, Full Loudnorm Audio Mux & QA]
  python longform/scripts/merge_longform.py --project <proj>
    ├── Audits every Part N -> Part N+1 seam frame for continuity (0 hard pops!)
    ├── Merges all silent video parts + full -14.5 LUFS Voice+SFX mix
    ├── Preserves prior final as *_v1.mp4
    └── Outputs final MP4 + subtitles.srt + thumb_A/B.jpg + post_text.txt (YouTube chapters)

  python longform/scripts/longform_qa.py out_longform/<proj>/<video>.mp4 out_longform/<proj>/qa
```

---

## Directory Map (Strictly Separate From Shorts)

```text
Best Version/
├── teamwork/                         # [UNTOUCHED] Existing Shorts 8-agent studio
├── src/videos/                       # [UNTOUCHED] Existing Shorts builds
├── src/shared/kit/                   # Shared read-only 3D kit reused by BOTH studios
│
├── longform/                         # [NEW] Dedicated Long-Form Center
│   ├── README.md                     # This master overview
│   ├── RULES.md                      # Non-negotiable 16:9, continuous handoff & audio rules
│   ├── VIEWER_RETENTION_GUIDE.md     # Full start-to-end audience engagement & pacing playbook
│   ├── LONGFORM_LEARNING_LOG.md      # Dedicated long-form retrospective & improvements log
│   ├── agents/                       # Specialized Long-Form Coordinator & Minute-Unit manuals
│   └── scripts/
│       ├── split_audio_minutes.py    # Whisper align -> sentence-safe minute chunker + SRT + manifest
│       ├── longform_sandbox.py       # Initialize src/longform/<proj>/, contracts & part handoff state
│       ├── merge_longform.py         # Seam audit + concat + -14.5 LUFS audio mux + YouTube packaging
│       └── longform_qa.py            # 16:9 frame-diff, seam-pop, loudness & contact sheet QA
│
├── src/longform/                     # Long-Form Remotion + R3F TypeScript projects
├── longform_inputs/                  # Drop 8-15+ min raw audio + transcripts here
├── voice_longform/                   # Aligned WAV, words.json, manifest.json & per-minute slices
├── audio_longform/                   # Per-part procedural Foley/SFX + final -14.5 LUFS mix
├── work_longform/                    # CONTRACTS, handoff.json, and per-part QA logs
└── out_longform/                     # Rendered parts, final merged MP4, .srt, thumbs & post_text.txt
```

---

## Quick Start Commands (PowerShell — `Best Version/` Root)

```powershell
# 1. Align a 10-minute audio and split cleanly into sentence-safe ~1-minute parts + .srt
python longform/scripts/split_audio_minutes.py --input longform_inputs/voiceover/my_story.mp3 --project my_story --minutes 1

# 2. Scaffold a new Long-Form 3D workspace (never modifies src/videos/)
python longform/scripts/longform_sandbox.py create my_story --base-world clever

# 3. After Parts 01..NN pass math + stills QA and render to out_longform/my_story/parts/
python longform/scripts/merge_longform.py --project my_story

# 4. Run full 16:9 QA report & widescreen contact sheets
python longform/scripts/longform_qa.py out_longform/my_story/my_story_16x9.mp4 out_longform/my_story/qa
```

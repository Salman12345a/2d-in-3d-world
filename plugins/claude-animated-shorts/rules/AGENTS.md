# Cartoon 3D Short — User Production Preferences

For all future videos created with `cartoon-3d-short` (starting from the next video):

1. **User-Provided Inputs First:** Do not auto-generate the voiceover TTS or invent a script unprompted. Ask for / use the user-provided **voiceover audio**, **transcript**, and **reference images** (when needed, for style/technique study only—never copy third-party characters or scripts). Align `words.json` to the user's audio and correct any transcription spelling against their transcript while preserving exact word timestamps.
2. **Audio — Voice + SFX by Default (Optional Low, Relaxing Music Only When Required):**
   - Default to **voiceover (unchanged timing) + synthesized sound effects (`SFX`)** (`SFX` ~`-6` to `-11` dB under voice, master `-14` to `-15` LUFS, `<= -1` dBTP true peak).
   - **Only add music when the transcript/story specifically calls for it**—and when used, keep it **soft, calm/relaxing, and low-volume** (around `-16` to `-20` LU below voice, ducked under speech with a `1–4 kHz` vocal presence dip so the voiceover stays crystal clear and never competes with music).
3. **DoodleVerseAnimation-Style Captions & Deliverables:**
   - **9:16 Shorts:** Burn in word-highlighted captions (`Arial Black`, uppercase, white text with bright yellow `#FFF500` spoken-word highlight, dark outline, pop-in scale, `MarginV: 430` clear of Shorts/Reels bottom UI—matching `doodle-verse-animation/tools/captions.py`).
   - **Finishing standards:** Follow `doodle-verse-animation/tools/STANDARDS.md` finishing outputs where applicable (two curiosity thumbnail options A & B, copy-ready title/description/hashtags in `out/post_text.txt`, preserve prior renders as `*_v1.mp4`).
4. **Keep the Core 3D Pipeline & Look Intact:** Keep everything else in `cartoon-3d-short` the same—Two-Tone Lambert lighting (`lights.ts`), `InkPass` + `NOINK` plum-outlined bean-head characters, `LensBlur` DOF, `Bloom`, `NEUTRAL` tone map, `GradeEffect`, continuous camera motion (no static holds), preview stills QA before full render, 2K vertical `1440×2560` `@ 30 fps` export, and `short_qa.py`.

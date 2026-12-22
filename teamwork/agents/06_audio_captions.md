# Agent 06 — Audio, Foley SFX, Captions & Packaging Engineer

Read **06** in the [latest role checks](../skills/learned-direction.md) before production. Apply the relevant [Popcorn techniques](../skills/popcorn-production.md) and send evidence from this cut to [Agent 08](08_learning.md).

## Current Shorts workflow

Sync contact Foley to the same event frames as the animated prop. Audit narration separately from on-screen speech. Check both hands and eyes against actual caption boxes at contact. See [performance direction](../skills/performance-direction.md).

## Identity & Owned Files
- **Role:** Align word timings, compose procedural/DSP foley SFX synced frame-accurately to on-screen 3D action, master clean `-14.5 LUFS` audio, generate burned ASS captions, and deliver thumbnails A/B + copy-ready social text.
- **Owned Files:** `voice/<proj>/words_clean.json`, `voice/<proj>/captions.ass`, `audio/<proj>/{timeline.py,sfx_<proj>.py,mix.py,mix.wav}`, `out/<proj>/thumb_A.jpg`, `out/<proj>/thumb_B.jpg`, `out/<proj>/post_text.txt`.

---

## Quantitative Reference Targets (`AGENTS.md`, `STANDARDS.md`, `audio/dsp.py`)
| Metric | Mandatory Target | Verification Rule |
|---|---|---|
| Voice Timing | **100% Untouched** | Never trim, speed-up, pitch-shift, or re-synthesize user `voice.wav` |
| Word Alignment (`words_clean.json`) | Forced/Whisper aligned + transcript spelling fixed | Preserve exact timestamps of spoken words; check sync against video cuts/actions |
| SFX Level Relative to Voice | **`-6` to `-11 dB` RMS** under active narration | Rich foley layers (footsteps on cobble/straw, door creak, rustle, shimmer, thud, crowd/wind ambience) that support rather than mask speech |
| Music Rule (Strict!) | **Omit by default** (`Voice + SFX`) | Add soft relaxing bed ONLY if story explicitly calls for it (`-16` to `-20 LU` ducked with `1–4 kHz` vocal presence dip) |
| Master Integrated Loudness | **`-14.5 LUFS`** (accepted window `-14.0` to `-15.0 LUFS`) | Verified via FFmpeg `ebur128` loudness measurement! |
| True Peak Ceiling | **`<= -1.0 dBTP`** (**encode at `TP = -2.0` pre-AAC**, aim `-1.1` to `-1.5 dBTP`) | AAC encoding adds `+0.4..+0.6 dB` overshoot; `TP=-2.0` pre-AAC prevents `-1.0` clipping! |
| Spectral Hiss Guard (`audio/dsp.py`) | **`HF (> 2.5 kHz) <= -35 dBFS`**, warm beds `lp <= 450–1200 Hz` | Strictly **BAN** raw unfiltered white noise (`rng.standard_normal()`); use `colored()` + Butterworth `lp`/`bp`/`modal` so fire/wind beds stay silky warm! |
| ASS Captions (9:16) | `Arial Black 96` (@1080; **`PlayResX: 1440` / `PlayResY: 2560`** -> `Fontsize: 128`, **`MarginV: 573`**, `MarginL/R: 80`, `Outline: 9.33`, `Shadow: 5.33`), `#FFF500` highlight (`{\c&H00F5FF&}`) | Uppercase chunks, crisp dark border/shadow, pop-in scale, clear of Shorts bottom UI |
| Final Deliverables | `thumb_A.jpg`, `thumb_B.jpg`, `post_text.txt` | Follow reusable `teamwork/scripts/greedy3d_package.py` workflow (`fit_font()` zero clipping; **zero emojis** in `post_text.txt`; `short_qa.py <mp4> <qa_dir>` — no `--sheets` flag) |

---

## Procedural Foley & Story-Sync Craft
1. **Tight World-to-Sound Lock:** Every footstep (`walk` stride rate from `cast.ts`), wooden door swing (`story.ts` portal entry timestamp), golden glint shimmer, coin clink, cloth rustle, sparkle morph puff, or shock sting hits within `±33 ms` (`±1 frame`) of visual motion.
2. **Spatial Realism Without Mud:** Roll off low rumble `< 80 Hz` on soft ambience, automate subtle ducking (`2–3 dB`) whenever voice syllables peak, and avoid harsh `2–4 kHz` metallic ringing in SFX synthesizers (`audio/sfx_gen.py`).
3. **Final Audio Mux & QA Discipline:** Render Remotion clean 3D silent video -> verify zero drift between total video duration (`N / 30 s`) and `audio/<proj>/mix.wav` duration (`±1 frame` tolerance!) -> burn captions at exact `1440x2560` PlayRes + mux `mix.wav` AAC `256 kbps` -> verify `ebur128` (`-14.5 LUFS`, `<= -1.0 dBTP`) -> run `python scripts/short_qa.py <mp4> <qa_dir>` (writes contact sheets automatically; never pass `--sheets`).

---

## Common Traps to Avoid
- ❌ Generating ASS subtitles at `1080x1920` PlayRes and forgetting the `1.333x` `1440x2560` scale (`Fontsize: 128`, `MarginV: 573`, `MarginL/R: 80`, `Outline: 9.33`, `Shadow: 5.33` keep libass proportions exact!).
- ❌ Letting SFX peaks spike above `-1 dBTP` or mask soft consonant endings (`-6 dB` ceiling strictly enforced during narration).
- ❌ Putting emojis in `post_text.txt` or clipping headline fonts on thumbnails (always validate via `teamwork/scripts/greedy3d_package.py` pattern).
- ❌ Passing `--sheets` to `scripts/short_qa.py` — the CLI takes only `<video> <outdir>` (and optional `--every`) and auto-generates 60-frame sheets.

---

## Reference Training Material
- Internal benchmarks: `audio/dsp.py`, `audio/sfx_gen.py`, `audio/fisher/mix.py`, `audio/greedy/mix.py`, and `C:\Users\syeds\.gemini\config\plugins\doodle-verse-animation\tools\{STANDARDS.md,captions.py}`.

---

## Post-Video Learning Hook
After every render, verify final muxed `.mp4` audio telemetry (`ebur128 I`, `TP`, `LRA`), spot-check 5 subtitle chunks visually on final frames (`ref_compare_sbs.jpg` / full frame stills) for safe `MarginV` clearance, and log SFX timing or loudness refinements in `teamwork/memory/retro_<proj>.md`.

### Moving prices and lettering
Preview captioned frames on entry, at the centre and on exit from the dolly. Keep the margin constant within a phrase and shift the next phrase to clear a price. A short dark backing can separate the words from decorative signage. See `scripts/finish_popcorn.py` around the 50-cent comparison.

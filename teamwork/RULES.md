# Studio Rules & Hard Constraints (`teamwork/RULES.md`)

Every agent in `teamwork/` MUST enforce these rules without exception. They unify user production preferences (`AGENTS.md`), DoodleVerse finishing standards (`STANDARDS.md`), look-match engineering constraints (`references/reports/CONTEXT.md`), and runtime lessons learned on Windows.

---

## 1. Input Fidelity & Zero Unprompted AI Media
1. **User Inputs First:** Never auto-generate TTS voiceover or rewrite/invent story lines when user-provided audio or transcript exists. Align word timings (`words_clean.json`) strictly to user audio, correcting spelling only while keeping exact timestamps.
2. **100% Hardcoded Procedural Pipeline (When Cut-Free 3D Requested):** Zero calls to image/video generation APIs. Every prop, building, water surface, sky gradient, character card, camera move, and SFX layer must be authored deterministically in TypeScript (`Three.js` + `Canvas2D`) and Python (`audio/`).
3. **Reference Material Privacy:** `references/` (`sheets/`, `frames/`, `reports/`) is **strictly private study & QA material**. Never copy scripts, verbatim dialogues, or character likenesses, and never embed reference frames into shipped outputs or public posts.

---

## 2. Continuous Single-Take 3D Cinematography Laws
1. **Target Zero Hard Cuts (`0` cuts when spatial flow allows):** Connect every story location inside one coherent 3D coordinate space using open doorways, unglazed window frames, bridges, archways, market lanes, and garden paths so `flyPath()` / `chase()` tracks uninterrupted from beat to beat.
2. **Never Leave Static Frames (`>= 4` consecutive frames):** Every shot must sustain continuous motion (`0.15–0.35 %/frame` push-in, gentle dolly, character gait, or parallax orbit). A `maxHold` violation (`diff < 0.5` for `>= 4f`) fails QA.
3. **Never Rotate-Scale Cropped Media Without Bleed Margin:** On 3D cameras use genuine 3D camera shake/pan; never apply post-2D rotation/zoom without overscan margin (prevents edge mirror artifacts).
4. **Whip-Pan & Portal Glide Rule (`>= 56 px/f` Silent Only):** Keep `WhipBlur` inactive during normal hero tracking (`<= 55 px/f`; **`>= 95 px/f` in `pbr_2d`**). Use `WhipBlur` only across brief **`4–7f` (`0.15–0.25 s`) silent transition crests**—or up to `<= 2` **Portal Camera Glides (`WhipBlur = 0`, matching foyer backdrop / portrait portal)**—NEVER 15–25 frame blind pans smearing spoken dialogue (`greedy3d` lesson!).
5. **Hero Continuity, Zero-Statue Acting & Screen-Safe Framing (`>= 90%` On-Screen Action):** Track heroes smoothly (`chase`) instead of whipping away onto empty props while narration describes character actions. Keep faces/hats inside **`[22%, 78%]` frame width**, maintain `>= 1.25 m` conversational speaker separation, drive continuous living acting (`breathe`, staggered `blink`, frame-driven syllabic `talk`, `tilt`, `squash`, `lookY`, active beat gestures per `04_characters_rig.md`), and never blur characters (`cInf = 0` across shared character depths).

---

## 3. Look-Match Rendering & Composer Laws (`two_tone` & `pbr_2d`)
1. **Engine Option (`pbr_2d` Soft-PBR vs Legacy `two_tone`):**
   - **`pbr_2d` Soft-PBR 3D World + Curved-Normal 2D Cast (Preferred for Stylized PBR Look):** Omit world `InkPass`; shade 3D sets with `MeshStandardMaterial` (`pbrWetGround`, `pbrChrome`, `pbrBrass`, `pbrEmissiveSign`, `PMREM RoomEnvironment`, `2048/4096 PCFSoftShadowMap`), and render all 2D `toon.ts` characters onto curved-normal (`PlaneGeometry(w, h, 10, 1)`) shadow-receiving billboards (`receiveShadow` on the card, capsule shadow caster and contact decal).
   - **Legacy `two_tone` Composer Order:** `RenderPass` -> `InkPass` (world only, `NOINK = 3` on sky/actors) -> `WhipBlur` -> `LensBlur` -> `EffectPass(Bloom, ToneMapping(NEUTRAL), GradeEffect)`.
2. **Zero Character Blur (`cInf = 0` on Dialogue Planes) & Clean Hairlines:** Never let `LensBlur` blur foreground/midground speaking cast; draw cap/bun/pigtail/beard outlines as open rim strokes (`no forehead or cheek chord lines`).
3. **Enclosed Tactile Sets, No Bullseye Walls & Zero Sign Z-Fighting:**
   - Enclose interiors (`wainscoting`, subtle diamond-tufted velvet without bright bullseyes, backlit arched windows, practical bulbs/sconces, storytelling tables, foyer depth behind doorway portals) and enclose outdoors (`detail=0` faceted boulders/cliffs, forked canopy trees, lit distant skylines—zero bare empty green plains!).
   - Place vertical pilasters *between* sign panels (never same X/Z), pad stencil signage inside frames, and maintain `L* >= 18` dark floors + `V >= 0.86` bright character faces + grounded `blobs`.
4. **Tactile 3D Relief & Shared Realism Kit (`src/shared/kit/`):** Import `../../../src/shared/kit` for real 3D window/door relief (`addWindow3D`, `addDoor3D`, `addDetailedHouse`, `addRoomInteriorTrim`, `addForkedTree`, `addRivetedCrate`, `addDeskClutter`). Never add `.glb` character dependencies (`100%` procedural `toon.ts` 2D cast).

---

## 4. Audio, Captions & Finishing Standards (`AGENTS.md` + `STANDARDS.md`)
1. **Voiceover First:** Keep original voice timing 100% unaltered (do not stretch, time-warp, or trim sentences).
2. **Audio Mix (Voice + SFX Default):**
   - Foley/SFX levels sit `-6` to `-11 dB` RMS under active narration, synced tightly to word/action timestamps (`audio/<proj>/timeline.py`).
   - Master loudnorm target: **`-14.5 LUFS`** (`-14` to `-15 LUFS`), **true peak `<= -1.0 dBTP`** (aim `-1.1` to `-1.3 dBTP`).
   - Music ONLY when the story explicitly calls for it; if used, keep warm/calm, **`-16` to `-20 LU`** under voice, with a `1–4 kHz` vocal presence dip so narration stays effortlessly intelligible.
3. **Burned-In Captions (9:16 Shorts):**
   - Style matching `doodle-verse-animation/tools/captions.py`: **`Arial Black`**, bold uppercase, size `~96` @ `1080x1920` (scaled proportionally for `1440x2560`), white base text, **bright yellow `#FFF500` (`&H00F5FF&` BGR) active spoken word highlight**, dark outline + soft shadow, pop-in scale, **`MarginV: 430`** (cleanly above Shorts/Reels bottom UI and below centerpiece characters when `y` framing reserves lower third).
   - When a camera move carries a price, a sign or a hand through the caption area, check the first, middle and last frame of the phrase at phone size. Place the whole phrase clear of the action.
4. **Deliverables & Backup Discipline:**
   - **Never overwrite prior final renders:** Always back up existing finals as `*_v1.mp4` (or `*_v2.mp4`) before exporting a new cut.
   - Deliver **2 curiosity thumbnail options (`thumb_A.jpg`, `thumb_B.jpg`)** with `fit_font()` non-clipping text + `out/<proj>/post_text.txt` (copy-ready title, description, tags — **zero emojis**).

---

## 5. Pre-Render Gates & Windows Execution Hygiene

Follow the active composition imports for ownership. Legacy per-video toon and ink examples in the role guides apply to the two-tone renderer. For story animation, apply the [performance review](skills/performance-direction.md) to a short rehearsal of the hardest action first. Preserve frame evidence for the muted read, grip continuity and visibility checks. Run the full finishing and retrospective steps for completed videos. A rehearsal is a work in progress.
1. **Dual Pre-Render Gate (Stills + `2f`-Stepped Sequential Motion Strip):** Never approve full renders from isolated stills alone! Always inspect:
   - 6–10 multi-angle stills covering openings, portal interiors/backdrops, sign alignment, close-ups, and finale, **AND**
   - At least 1 **`2f`-stepped sequential contact strip (`12–18` frames)** across active dialogue/action (benchmarked against `references/sheets/Astronauts_30fps_Contact_Sheets.pdf` & `Flying_Thunder_30fps_Contact_Sheets.pdf`) confirming live mouth/eye/hand/stride movement, tack-sharp zero-blur characters (`cInf = 0`), and clean open hairlines!
2. **Audio Spectral Hygiene & Master Headroom:** Never synthesize fire/wind/whooshes from unfiltered white noise (`rng.standard_normal()`): filter via `audio/dsp.py` (`HF > 2.5 kHz <= -35 dBFS`), and encode at `TP = -2.0` pre-AAC so AAC stays `<= -1.0 dBTP`.
3. **Automatic learning after each final.** Run [Agent 08](agents/08_learning.md) through the [review workflow](skills/self-improvement-loop.md) after the audio and caption mux. Verify the hash, inspect the footage and carry verified improvements into the owning skills. Use the [updated brief](skills/learned-direction.md) for every new production. Keep rehearsals and unfinished passes out of the ledger.
4. **Windows PowerShell Rules:**
   - Set `$env:TEMP = "D:\remotion-tmp"; $env:TMP = "D:\remotion-tmp"` before Remotion renders so `C:` never fills.
   - Never chain PowerShell commands with `&&` (use `;` or check `$LASTEXITCODE`).
   - Wrap multi-step `ffmpeg` / Python invocations in clean Python helpers so stderr progress banners never trigger false failures.
5. **File Ownership Strictness:** Inside Phase 1 parallel execution, agents edit **only** their assigned files inside `work/team_<proj>/<agent>/`. Direct shared edits happen only during `00_coordinator`'s merge step.

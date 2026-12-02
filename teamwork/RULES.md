# Studio Rules & Hard Constraints (`teamwork/RULES.md`)

Every agent in `teamwork/` MUST enforce these rules without exception. They unify user production preferences (`AGENTS.md`), DoodleVerse finishing standards (`STANDARDS.md`), look-match engineering constraints (`references/reports/CONTEXT.md`), and runtime lessons learned on Windows.

---

## 1. Input Fidelity & Zero Unprompted AI Media
1. **User Inputs First:** Never auto-generate TTS voiceover or rewrite/invent story lines when user-provided audio or transcript exists. Align word timings (`words_clean.json`) strictly to user audio, correcting spelling only while keeping exact timestamps.
2. **100% Hardcoded Procedural Pipeline (When Cut-Free 3D Requested):** Zero calls to image/video generation APIs. Every prop, building, water surface, sky gradient, character card, camera move, and SFX layer must be authored deterministically in TypeScript (`Three.js` + `Canvas2D`) and Python (`audio/`).
3. **Reference Material Privacy:** `C:\Users\syeds\.gemini\config\plugins\claude-animated-shorts\skills\cartoon-3d-short\references\` (`sheets/`, `frames/`, `reports/`) is **strictly private study & QA material**. Never copy scripts, verbatim dialogues, or character likenesses, and never embed reference frames into shipped outputs or public posts.

---

## 2. Continuous Single-Take 3D Cinematography Laws
1. **Target Zero Hard Cuts (`0` cuts when spatial flow allows):** Connect every story location inside one coherent 3D coordinate space using open doorways, unglazed window frames, bridges, archways, market lanes, and garden paths so `flyPath()` / `chase()` tracks uninterrupted from beat to beat.
2. **Never Leave Static Frames (`>= 4` consecutive frames):** Every shot must sustain continuous motion (`0.15–0.35 %/frame` push-in, gentle dolly, character gait, or parallax orbit). A `maxHold` violation (`diff < 0.5` for `>= 4f`) fails QA.
3. **Never Rotate-Scale Cropped Media Without Bleed Margin:** On 3D cameras use genuine 3D camera shake/pan; never apply post-2D rotation/zoom without overscan margin (prevents edge mirror artifacts).
4. **Whip-Pan Strict Window Rule (`>= 56 px/f`):** Keep `WhipBlur` inactive during normal hero tracking (`<= 55 px/f`). Only fire `WhipBlur` across brief **`4–7f` (`0.15–0.25 s`) silent transition crests** — NEVER 15–25 frame blind pans smearing blank walls or spoken dialogue (`greedy3d` lesson!).
5. **Hero Continuity & Screen-Safe Framing (`>= 90%` On-Screen Action):** Track heroes smoothly (`chase`) instead of whipping away onto empty courtyard props/trees while narration describes character actions. Keep faces/hats inside **`[22%, 78%]` frame width** (zero half-cropped heads on frame edges) and vary angles (`3/4` elevated tabletop views, low looming upward shots, crisp object CUs).

---

## 3. Look-Match Rendering & Composer Laws
1. **Composer Pass Order (Non-Negotiable):**
   - `RenderPass` -> `InkPass` (BEFORE `LensBlur` so crisp strokes blur smoothly into DOF bokeh!) -> `WhipBlur` -> `LensBlur` (`pre` + `main`) -> merged `EffectPass(BloomEffect, ToneMapping(NEUTRAL), GradeEffect, Grain?)`.
   - `multisampling: 4`, `frameBufferType: THREE.HalfFloatType`.
2. **No Ink On Sky or Character Cards:** Place sky dome and flat inked `Actor` cards on `NOINK = 3` (`camera.layers.enable(3)` while InkPass skips layer 3) so InkPass never double-outlines characters or draws rings on clouds.
3. **Two-Tone Cel Shading + Warm Sunlit Interiors + Ground Blobs:**
   - Every 3D surface (`shade.ts`) uses quantized two-tone N·L terminator (`litCol` vs `shadeCol`), **no muddying `MeshStandardMaterial` ambient sludge**.
   - **Sunlit Interior Warmth Law:** Indoor rooms (cabins, barns, banks, galleys per `short01`/`short07`/`short12`) MUST receive warm doorway/window light shafts and warm timber fill (`lit` + `GradeEffect` `sat` mids `1.12–1.18`), never cool violet-mauve wall mud dragging `Y' p50` down near `0.40`.
   - Every character card uses `cardShade` (no `MeshBasicMaterial` unlit washing), keeping sunlit head HSV `V >= 0.86` and preventing single-frame side/front snaps (`viewOf` hysteresis).
   - Always place grounded `blobs` contact shadow decals beneath feet, crates, carts, boats, and trees (`PCFSoftShadowMap 4096` + blob decals).
4. **No Crushed Darks / Black Holes:** Procedural dark materials (iron, coat, dark wood, barn rafters) must maintain `L* >= 18` (~RGB `(35, 19, 20)` floor under grade) so the scene stays graphic, rich, and readable.
5. **Tactile 3D Relief & Shared Realism Kit (`src/shared/kit/`):** Future `03_materials_set` builds MUST import `../../../src/shared/kit` to use real 3D window/door relief (`addWindow3D`, `addDoor3D`, `addDetailedHouse`), indoor trim/clutter (`addRoomInteriorTrim`, `addDetailedBed`, `addBookProp`, `addDeskClutter`, `addRivetedCrate`), forked multi-branch trees (`addForkedTree`), `+5/-3 L*` beveled wood/flagstone textures, and `loadGlbTwoTone()` when ingesting user-provided `.glb` worlds or props.

---

## 4. Audio, Captions & Finishing Standards (`AGENTS.md` + `STANDARDS.md`)
1. **Voiceover First:** Keep original voice timing 100% unaltered (do not stretch, time-warp, or trim sentences).
2. **Audio Mix (Voice + SFX Default):**
   - Foley/SFX levels sit `-6` to `-11 dB` RMS under active narration, synced tightly to word/action timestamps (`audio/<proj>/timeline.py`).
   - Master loudnorm target: **`-14.5 LUFS`** (`-14` to `-15 LUFS`), **true peak `<= -1.0 dBTP`** (aim `-1.1` to `-1.3 dBTP`).
   - Music ONLY when the story explicitly calls for it; if used, keep warm/calm, **`-16` to `-20 LU`** under voice, with a `1–4 kHz` vocal presence dip so narration stays effortlessly intelligible.
3. **Burned-In Captions (9:16 Shorts):**
   - Style matching `doodle-verse-animation/tools/captions.py`: **`Arial Black`**, bold uppercase, size `~96` @ `1080x1920` (scaled proportionally for `1440x2560`), white base text, **bright yellow `#FFF500` (`&H00F5FF&` BGR) active spoken word highlight**, dark outline + soft shadow, pop-in scale, **`MarginV: 430`** (cleanly above Shorts/Reels bottom UI and below centerpiece characters when `y` framing reserves lower third).
4. **Deliverables & Backup Discipline:**
   - **Never overwrite prior final renders:** Always back up existing finals as `*_v1.mp4` (or `*_v2.mp4`) before exporting a new cut.
   - Deliver **2 curiosity thumbnail options (`thumb_A.jpg`, `thumb_B.jpg`)** with `fit_font()` non-clipping text + `out/<proj>/post_text.txt` (copy-ready title, description, tags — **zero emojis**).

---

## 5. Pre-Render Gates & Windows Execution Hygiene
1. **Preview Stills QA Before Full Render:** Always render 6–10 keyframe stills covering opening, doorways/transitions, climax, and finale; have `07_verifier_qa` inspect stills BEFORE burning GPU/CPU minutes on the full 1,400+ frame render.
2. **Mandatory Post-Render Self-Improvement Pass:** Run `scripts/short_qa.py` + `teamwork/scripts/learn_compare.py` after every render, record scores in `teamwork/memory/LEARNING_LOG.md`, **AND automatically update every affected `teamwork/agents/*.md`, `RULES.md`, and `learn_compare.py`** before wrapping the project so every future generation starts smarter automatically.
3. **Windows PowerShell Rules:**
   - Set `$env:TEMP = "D:\remotion-tmp"; $env:TMP = "D:\remotion-tmp"` before Remotion renders so `C:` never fills.
   - Never chain PowerShell commands with `&&` (use `;` or `if ($LASTEXITCODE -eq 0)`).
   - Wrap multi-step `ffmpeg` / Python invocations in clean Python helpers so stderr progress banners never trigger false failures.
4. **File Ownership Strictness:** Inside Phase 1 parallel execution, agents edit **only** their assigned files inside `work/team_<proj>/<agent>/`. Direct shared edits happen only during `00_coordinator`'s merge step.

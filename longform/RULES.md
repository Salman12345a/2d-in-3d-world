# Long-Form Studio Rules & Hard Constraints (`longform/RULES.md`)

Every production inside `longform/` enforces these non-negotiable standards so Long-Form videos achieve **identical 3D visual & audio craft** to Shorts (`clever` V2 baseline) while **never disturbing Shorts files**.

---

## 1. Strict Isolation From Existing Shorts Engine
1. **Zero Edits to Shorts Directories:** Never modify files inside `teamwork/`, `src/videos/`, `scripts/`, `audio/`, `voice/`, `work/`, `out/`, or existing Shorts `<Composition>` entries in `src/Root.tsx`.
2. **Reuse `src/shared/kit/` Read-Only:** Import shared 3D architecture, forked trees, riveted crates, beveled ground/wood textures, and books via `../../../shared/kit` cleanly without breaking any existing export signatures.
3. **Separate Output & Temp Paths:** Always place long-form assets inside `longform_inputs/`, `voice_longform/`, `audio_longform/`, `src/longform/`, `work_longform/`, and `out_longform/`. Set `$env:TEMP = "D:\remotion-tmp"; $env:TMP = "D:\remotion-tmp"` before any Remotion render.

---

## 2. Format, Optics & Soft-PBR Look Standard (16:9 Full HD `1920x1080`)
1. **Default Render Spec:** **`1920x1080 @ 30fps`** (16:9 widescreen, `--gl=angle --codec=h264 --crf=16 --pixel-format=yuv420p`).
2. **Soft-PBR 3D World + 2D Shadow-Receiving Cast (`src/longform/pbr_base/`):**
   - **Zero World Ink Outlines:** Omit `InkPass` on 3D architecture, ground, foliage, signage, and props so environments render with smooth anti-aliased PBR materials (`MeshStandardMaterial`, procedural `roughnessMap`/`bumpMap`, `metalness` trim, `emissive` signage/interiors, `PMREMGenerator RoomEnvironment`, and `2048x2048 PCFSoftShadowMap`).
   - **2D Characters Keep Hand-Drawn Plum Ink (`toon.ts` + `PbrCastManager`):** ALL Lead and Side characters are pure procedural 2D Canvas drawings (`#3B1A24` ink strokes, zero `.glb` files) on shadow-receiving `MeshStandardMaterial` billboards (`receiveShadow = true`, `castShadow = true`, `customDepthMaterial`) so real 3D shadows and colored `PointLight` spills fall naturally across character faces and clothes.
3. **Exact PBR Composer Pass Order (`PbrLongformComp.tsx`):**
   - `RenderPass` -> `WhipBlur` (`>= 95 px/f` threshold so tracking glides never smear) -> `LensBlur` (`pxScale = min(w, h) / 1080.0`) -> `EffectPass(Bloom (0.84), ToneMapping(NEUTRAL), GradeEffect)`.
   - **Zero Character Blur Law:** Keep `dofAt` `cInf = 0` whenever multiple character planes share a shot (enforced in compositor wrapper) so characters stay tack-sharp at foreground, midground, and background depths.
4. **Widescreen `16:9` Camera Composition & Portal Glides (`fov = 36–42°`):**
   - Place main actor + active story prop cleanly using Rule of Thirds (`[18%, 82%]` horizontal band; keep clear headroom and zero clipping against wells, fences, or walls; keep conversational actors `>= 1.25 m` apart).
   - Add lateral foreground parallax anchors, colored motivated `PointLight` bounces, overhead catenary wires, crisp illuminated signage (`makeCanvasTex`), enclosed interiors/horizons, and deep perspective layers.
5. **Anti-Plastic Realism & Living Character Acting (`agents/02_character_acting.md`):**
   - **Zero Toy Geometry & Zero `.glb` Dependencies:** Strictly ban raw `ConeGeometry` pyramids and deprecated `.glb` character assets. Use satin wet/textured pavement (`pbrWetGround`), brushed chrome/brass frames (`pbrChrome` / `pbrBrass`), glowing graphic panels (`pbrEmissiveSign`), and warm optical `Bloom`.
   - **Zero-Statue Character Rule:** Pass `frame` into `PbrCastManager.sync(..., f)` so every character runs live `breathe`, staggered `blink`, syllable `talk`, and beat-palm `swing`. Drive active 3-beat reactions (`tilt`, `squash`, `look`, `lookY`, `expr`, `armMode`, `sweat`, `wave`), open scalp/beard rim strokes (`no forehead/cheek chord lines`), `walk` `phase` strictly in cycles (`~0.036`/frame or distance-linked), and plant feet cleanly on floor/deck heights.

---

## 3. Multi-World Demand, Dual Camera Mode & Minute Merge Laws
1. **Sentence-Safe Splitting (`split_audio_minutes.py`):**
   - Divide full N-minute audio into `~60 s` logical parts (`Part 01..Part NN`), **always snapping split points to the nearest clean word/sentence pause** (`>= 0.14 s` silence gap) and rounding boundaries cleanly to exact 30fps frame counts.
   - Total summed frame durations of `Part 01..Part NN` MUST match `ceil(full_audio_sec * 30)` within `±1 frame`, using original audio speed 100% unaltered.
2. **Modular Demand-Driven Enclosed Worlds (`src/longform/<proj>/worlds/`):**
   - Author as many distinct enclosed Soft-PBR worlds (`w1_...ts`, `w2_...ts`, ...) as the script demands — zero bare flat grass plains or open sky gaps behind portals.
   - Toggle visibility cleanly so only the active world renders during normal frames.
3. **Dual Camera + Portal Glide Rule (Strictly Enforced):**
   - **Same World (`transition: "continuous"`):** Keep **100% continuous shake-free Hero-follow** (`diff >= 0.7`, `0` holds `>= 4f`, `maxAngPx <= 85 px/f`, `minHeroDist >= 1.75 m`, outer circular orbits `>= 4.5 m`, **`WhipBlur` = `0`**).
   - **Portal Camera Glides (`<= 2` per video, `strength: 0`):** Only across physically matched portal pairs (`archway -> archway` with foyer backdrop, or zooming into `"OUR ANCESTORS"` frame -> pulling out of matching frame). Align exact midpoint camera pose at `u = 0.5`.
   - **All Other World Shifts (`whip_pan`):** Execute **`5–7 frame` (`~0.20 s`) directional whip-pan** (`strength: 0.17`, subtle directional whoosh Foley `-8 dB`).
4. **Sequential Order & State Handoff (`handoff.json`):**
   - **Always build Part 1 -> Part 2 -> ... -> Part N in order.** Preserve identical camera, `keyOverrideAt` lighting, and visible actor positions across every continuous join (`diff < 5.0`).
5. **Dual Pre-Render Gate Per Part (Stills + Motion Contact Strip):**
   - Run `longform_sandbox.py lint <proj>` + `npx tsc --noEmit`.
   - Inspect BOTH multi-angle **stills** (including `f=0` seam pairs) AND a **`2f`-stepped sequential motion strip** (`12–18` frames across dialogue/action) via `read_file` BEFORE rendering full 1080p MP4s.

---

## 4. Clean Picture, `.srt` Captions, Audio & Packaging
1. **No Burned-In Captions:** Keep the `1920x1080` picture clean and theatrical. Generate `out_longform/<proj>/subtitles.srt` synced from corrected `words.json` for optional YouTube CC upload.
2. **Voice + Foley/SFX Strictly (Zero Music & Zero Harsh Noise):**
   - Original user narration at `0 dB` baseline, timing 100% unchanged.
   - **Clean Physics-Filtered Foley Only (`audio/dsp.py`):** Strictly **BAN** raw unfiltered white-noise (`rng.standard_normal()`) fire/wind hiss or high-frequency static crackles! Every hearth crackle, breeze, or air whoosh MUST use brown/pink `colored()` noise + Butterworth `lp()` / `bp()` filtering (`fire hearth <= 1.2 kHz`, `wind <= 450 Hz`, warm soft `modal` wood ticks at `-22` to `-28 dB` under voice) so narration stays 100% crystal clear and pleasant.
   - Author procedural Foley/SFX cues per minute (`audio_longform/<proj>/parts/part_NN/`) at `-8` to `-14 dB` transient accents (ambient beds `-22` to `-28 dB` under active voice) — **no background music track**.
   - Master loudnorm across merged full film: **`-14.5 LUFS`** (`-14.0` to `-15.0 LUFS`), **`TP=-2.0` pre-AAC** so final **AAC True Peak `<= -1.0 dBTP`** (aim `-1.1` to `-1.5 dBFS`).
3. **YouTube Finishing Outputs & Self-Improvement Loop:**
   - Never overwrite prior finals — back up previous full cut as `*_v1.mp4`.
   - Deliver **2 high-CTR 16:9 curiosity thumbnails** (`thumb_A.jpg`, `thumb_B.jpg`, `1280x720`) + `post_text.txt` (Title A/B, Description, clickable **`00:00` YouTube Chapter timestamps** matching `manifest.json`, **zero emojis**).
   - Complete **`longform/skills/self-improvement-loop.md`** after every finished video (`longform_qa.py --sfx-dir ...`, `longform_compare.py` auto-generating `longform/memory/retro_<proj>.md`, `LONGFORM_LEARNING_LOG.md`, and automatic upgrades to `longform_sandbox.py` / agent manuals). Run `python longform/scripts/longform_sandbox.py lint <proj>` before rendering stills.

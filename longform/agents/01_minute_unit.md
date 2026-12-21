# Long-Form Specialist Craft Parity Guide (`longform/agents/01_minute_unit.md`)

Every visual, acting, lighting, and audio standard applies inside **`src/longform/<proj>/`**, paired with **[02_character_acting.md](02_character_acting.md)** and adapted for **16:9 Widescreen Soft-PBR Production**:

## 1. Camera, Portal Glides & Dual-Mode Motion
- **Within the Same World (`continuous`):** Keep **100% continuous shake-free Hero-follow** (`maxAngPx <= 85 px/f`, `minHeroDist >= 1.75 m`, outer orbits `>= 4.5 m`, zero sinusoidal shake/tremor, and **`WhipBlur = 0`**).
- **Portal Camera Glides (`<= 2` per video, `strength: 0`):** Smoothly bridge two worlds only through physically matched visual portals (e.g., matching archway tunnels with interior backdrop depth, or pushing into a framed `"OUR ANCESTORS"` portrait to pull cleanly out of the identical portrait on a modern wall). Never leave blank sky horizon behind a portal gate!
- **All Other World Shifts (`whip_pan`):** Execute crisp **`5–7 frame` (`~0.20s`, `strength: 0.17`) directional whip-pan** via `evalWorldWhip()`, swapping `activeWorld` cleanly at `u >= 0.5`.
- **16:9 Framing (`fov = 36–42 deg`):** Frame Hero + prop inside `[18%, 82%]` width with lateral foreground parallax (`crates`, `lamps`, `fences`, `tables`). **Zero character blur (`cInf = 0` on characters!)** so Foreground, Midground, and Background 2D cast silhouettes always stay razor-sharp.

## 2. Soft-PBR Worlds, Lighting & Set Enclosure (`pbr_2d` Standard)
- **Zero `.glb` Characters & Zero World `InkPass`:** Build pure Soft-PBR environments using `pbr_kit.ts` (`pbrWetGround`, `pbrChrome`, `pbrBrass`, `pbrEmissiveSign`, `pbrStd`, `addCatenaryWire`, `addPbrPointLight`) + `PMREMGenerator RoomEnvironment` reflections + `2048x2048 PCFSoftShadowMap`.
- **No Bare Horizons / No Bullseyes / No Sign Z-Fighting:**
  - Enclose indoor halls with wainscoting, muted diamond-tufted velvet or wallpaper stripes, arched backlit windows, practical pendant lamps, and framed art.
  - Enclose outdoor scenes with low-poly faceted cliffs (`DodecahedronGeometry(..., 0)`), canopy trees, perimeter walls, market awnings, and distant lit skyline buildings.
  - Keep brass trim pilasters cleanly *between* illuminated signs (`never overlapping sign X/Z coordinates`), verify sign text fits canvas margins without edge clipping, and avoid pure-white emissive backgrounds that blow out under `Bloom`.
- **Boundary Seam `keyOverrideAt` Continuity:** Any world transition across a minute cut (`Part N -> Part N+1`) MUST preserve identical `keyOverrideAt` lighting values, camera, and visible actor poses across the join (`f = end` vs `f = 0`).

## 3. Animated 2D Shadow-Receiving Characters (`pbr_actors.ts` + `toon.ts` + `02_character_acting.md`)
- Render ALL Lead and Side/Ancestor characters via `toon.ts` + `PbrCastManager` curved-normal shadow-receiving billboards (`NO .glb`).
- Always pass `frame` into `PbrCastManager.sync(..., f)` so every character runs live `breathe`, staggered `blink`, syllable `talk`, and beat-palm `swing`.
- Choreograph explicit multi-beat acting (`tilt`, `squash`, `look`, `lookY`, `expr`, `armMode`, `sweat`, `wave`, `>= 1.25 m` separation) per **[02_character_acting.md](02_character_acting.md)** — zero statue poses!
- Keep `walk` `phase` strictly in cycles (`~0.036`/frame or distance-linked), check hairline/beard strokes (`open curves only`, zero forehead/cheek chord lines), and plant feet cleanly on exact floor/deck heights (`y = 0.02..0.16`).

## 4. Clean Audio & Pre-Render Sequential Verification
- Keep original voiceover timing 100% unaltered (`48 kHz`), zero music by default (unless requested and mixed quietly `-16` to `-20` LU under ducked speech), and build Foley strictly via `audio/dsp.py` filtered synthesis (`> 2.5 kHz <= -35 dBFS`, mix `-14.5 LUFS`, `TP = -2.0` pre-AAC).
- Run `longform_sandbox.py lint <proj>` + `npx tsc --noEmit`, inspect multi-angle **static stills** AND **1 sequential `2f`-stepped action/dialogue motion strip** per new beat before committing to full 1080p MP4 renders.

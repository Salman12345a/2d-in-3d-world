---
name: realistic-wall-exhibits
description: >-
  Generate and integrate realistic, curiosity-building wall photo frames, historical exhibits,
  and visual mystery clues into Soft-PBR 3D long-form and short videos (`public/assets/<proj>/`
  + Remotion `delayRender` preload gate + `1024x1280` CanvasTexture gallery frames), paired with
  continuous unbroken camera flow. Use whenever building a new long-form story or curiosity-driven
  3D video in this workspace.
---

# Realistic Wall Exhibits & Curiosity Flow (`realistic-wall-exhibits`)

## Purpose
Transform flat walls in Soft-PBR 3D worlds (`brick`, `plaster`, `wood`, `stone`) into fascinating,
story-driven **gallery photo frames, archival ledgers, paintings, and mystery clues** that make viewers
wonder *"What happened here?"* and *"What happens next?"*, while maintaining smooth **continuous
camera flow** across each world.

---

## Workflow

### 1. Extract Curiosity Clues From Script & Voiceover
Before building worlds or blocking shots:
1. Read `longform_inputs/transcript.txt` (or `voice_longform/<proj>/words.json`) to find **5–8 visual mystery anchors**:
   - **Foreshadowing Clue (Early -> Late Payoff):** A symbol, crest, portrait, or document placed on an early wall that viewers notice early and recognize at the climax (e.g., an emblem in Part 1 that solves the mystery in Part 4/5).
   - **Backstory Flash / Stakes Frame:** Realistic painted/photographic depiction of an event mentioned briefly in dialogue (e.g., a capsized ferry, an old ledger, a royal treasury vault, a busy port vs. an empty fair table).
   - **Fascinating Environmental Details:** Rich portraits, maps, engineering diagrams, or historical broadsheets that match the exact setting and light palette.

### 2. Generate Topic-Matched Realistic Artworks (`public/assets/<proj>/`)
Use the `image-generator` subagent to create **high-detail painterly-realistic / archival photography assets** saved directly into `public/assets/<proj>/<slug>.jpg`:
- Match the world's lighting & palette (warm amber parchment, oil-on-canvas brushwork, vintage silver/sepia archival photography, textured paper).
- **Never** generate bright neon-white posters or flat clip-art; keep highlight values warm and muted so surfaces stay cleanly **below the `0.84` Bloom luminance threshold**.
- Avoid putting tiny unreadable paragraphs inside generated images—keep images clean visual compositions and add crisp typography/banners programmatically via Canvas2D.

### 3. Preload Gate & Framed Soft-PBR Exhibit Builder
Inside `src/longform/<proj>/shared/exhibits.tsx` (following the `src/longform/sleep_tv/shared/exhibits.tsx` architecture):
1. Map all image paths in `EXHIBIT_FILES` using relative paths under `public/` (e.g., `"assets/<proj>/<key>.jpg"`).
2. Preload every image with `staticFile(...)` + `img.decode()` behind a Remotion `delayRender` gate (`<ProjectAssetGate>`) wrapped around `<PbrLongformPart>` in the composition wrapper so no frame ever renders blank or half-loaded.
3. Composite each exhibit onto a `1024x1280` (or `1280x960` landscape) `THREE.CanvasTexture` (`colorSpace = THREE.SRGBColorSpace`, `anisotropy = 8`):
   - **Warm Parchment / Linen Mat** (`#dfcfb0 -> #cbb38a`, zero pure `#ffffff` glare).
   - **Cover-Crop Image Draw** (`Math.max(w/iw, h/ih)` with `0.22` top bias for portraits) + soft vignette (`rgba(42, 26, 18, 0.34)`) + thin sepia/warm glaze (`rgba(255, 224, 178, 0.14)`) so realistic photos harmonize with Soft-PBR 3D walls.
   - **Brass / Mahogany Physical Frame (`pbrBrass`, `pbrLacquer`)** + optional subtle tilt (`1°–2.5°` natural hang) + clean brass nameplate or minimal visual data callout.
4. Add a dedicated soft wall sconce or gallery accent `PointLight` nearby where appropriate, without blowing highlights or crossing `z`-planes (`zero z-fighting`).

### 4. Continuous Camera Flow Around Exhibits
To keep viewers immersed and curious without choppy editing:
- **Prefer continuous tracking glides (`0` abrupt inside-world cuts):** Smoothly arc the camera from character action -> across an intriguing wall frame -> back onto the hero's reaction in a single unbroken motion (`evalCamKeys` smooth splines, zero holds `>= 4f`, zero mid-scene `WhipBlur`).
- Keep characters (`>= 1.25 m` separation, `cInf = 0` razor-sharp 2D ink) and key wall frames cleanly framed inside the 16:9 horizontal band without clipping.
- When transitioning between distant worlds, use smooth archway/portrait **portal glides (`<= 2` max)** or crisp `5–7f` whip-pans (`evalWorldWhip`), maintaining seamless `Part N -> Part N+1` camera and lighting continuity.

### 5. Validation
- Run `python longform/scripts/longform_sandbox.py lint <proj>` and `npx tsc --noEmit`.
- Render and inspect preview stills covering **every wall exhibit** (`read_file`) to verify:
  - Image loaded cleanly (not placeholder gray/blank).
  - Readable plaque/title with zero edge clipping.
  - Balanced exposure (no bloom blowout above `0.84`).
  - Smooth continuous camera travel before full 1080p MP4 renders.

# Blocky 3D Story Channel Engine (`src/channels/blocky`)

Dedicated procedural 3D animation engine tailored for fast-paced, Roblox-style blocky 3D vertical storytelling (3:4 `1080x1440` default or 9:16 `1080x1920`).

Reuses core rendering infrastructure from `src/longform/pbr_base/` (`LensBlur`, `WhipBlur`, `GradeEffect`, `RoomEnvironment` PMREM, `PCFSoftShadowMap`, `pbr_kit`) while implementing a dedicated character rig, expressive 2D face renderer, weather/underwater VFX, and shot-cut timeline.

## Folder Structure

- `src/channels/blocky/engine/`
  - `types.ts` — Channel aspects, `MoodId`, `BlockyOutfit`, `ActorFrame`, `ShotSpec`, `BlockyStorySpec`.
  - `moods.ts` — Lighting, sky dome, fog, and display-referred `GradeParams` for `day`, `underwater`, `storm`, `interior`, `sunset`.
  - `faces.ts` — High-contrast 2D cartoon face Canvas2D renderer (`happy`, `smile`, `laugh`, `shocked`, `terrified`, `sad`, `wince`, `neutral`, `glasses`, `talkOpen`, `blink`, `sweat`).
  - `character.ts` — Articulated R6 blocky character rig (`RoundedBoxGeometry` limbs/torso, `LatheGeometry` beveled Roblox head, curved face decal mesh, 3D hair/hat presets, glowing emissive forearm counter badge `armBadge`, pose solver, and pooled `BlockyCastManager`).
  - `world_kit.ts` — Modular Roblox sets (`createCloudLayer`, `addBlockyTree`, `addBlockyBuilding`, `addChainLinkFence`, `addSwimmingPool` with animated underwater caustics, `addTowelStack`, `addBedroomSet`).
  - `effects.ts` — Pooled deterministic 3D rain streaks, rising bubbles, water ripples, and sneeze/breath puffs.
  - `timeline.ts` — Shot lookup, eased camera interpolation, deterministic impact shake, blink & lip-flap helpers.
  - `CaptionsOverlay.tsx` — Native Remotion yellow-bold (`#FFF500`) black-outlined 1–3 word captions overlay.
  - `BlockyComp.tsx` — Unified `ThreeCanvas` + `EffectComposer` (`RenderPass -> WhipBlur -> LensBlur -> Bloom + NEUTRAL + GradeEffect`) + optional audio/captions.
- `src/channels/blocky/stories/` — Individual channel stories (e.g., `underwater_minute/`).
- `scripts/blocky/` — `make_captions.py`, `package_video.py`, `stills.mjs`.

## Creating a New Story Video

1. Create `src/channels/blocky/stories/<slug>/story.ts` exporting a `BlockyStorySpec` with your `shots`, `words` (`words.json`), `audioSrc`, and `buildWorlds()`.
2. Create `src/channels/blocky/stories/<slug>/<Name>.tsx` wrapping `<BlockyStoryComposition spec={...} />` and register `<Composition>` in `src/Root.tsx` (`1080x1440` for 3:4 or `1080x1920` for 9:16 at `30 fps`).
3. Verify preview stills across key shots before full render:
   ```powershell
   node scripts/blocky/stills.mjs <CompId> out/<slug>/stills_ 15,60,105,150 0.5
   ```
4. Render video and package final audio/captions:
   ```powershell
   npx remotion render src/index.ts <CompId> out/<slug>/raw.mp4 --codec h264 --crf 16
   python scripts/blocky/package_video.py --raw-video out/<slug>/raw.mp4 --audio audio/<slug>/mix.wav --out out/<slug>/final.mp4
   ```

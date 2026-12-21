---
name: inkworld-reference-world
description: Rebuild a character-free cinematic 3D environment from a supplied reference clip using original Three.js geometry, InkWorld art direction, and Remotion. Use when producing an environment-only reference sheet or continuous camera scout.
---

# InkWorld reference-world rebuild

## Review order
1. Sample the actual supplied clip across location changes and adjacent frames during camera movement. Track structural anchors, not cast; distinguish observed geometry from plausible connections between edits.
2. Build original 3D modules around one coordinate system. Do not use frames as skyboxes, texture planes, or backgrounds. Keep cast, captions and source audio out of world-only work.
3. Render and deliver the **rebuilt-world sheet** first. Use native project renders, including independent hero/detail viewpoints when one rail does not enter every room. Label source-analysis boards separately if requested.
4. Render the one-take sample only from a continuous camera and aim rail inside a single loaded scene. Hold the decisive spatial reveal long enough to understand it. Don't insert a whip to hide a world or geometry swap.

## Broken Span kit
- Y up. The road follows +Z, deck y=0, center x=0. Approach ends ≈ z±79; red X-braced portals z±43; irregular gap z≈−9…+9; river y≈−21. Workshop and stationary bus on negative-Z bank; overgrown city positive-Z.
- `src/span.ts` owns cables, hangers, deck, trusses, terrain and river; `src/compound.ts` owns workshop, yard and empty bus; `src/city.ts` owns the abandoned approach. Scene placement in `src/rail.ts` is independent of asset construction.
- Establish with the corridor and tower, tip the aim across the physical gap, then reconnect to the same roadway on the far bank. A true gap in the geometry must show water through it; painted black bars are not acceptable. A camera crossing a portal must pass between braces or above the cap, not through a beam.
- Use cool daylight or haze outside and small warm practicals inside. Make rusty steel, asphalt, concrete, canvas/wood and shallow water read as distinct materials. Use low-cost instancing for repeated details and texture at native phone-view scale; don't solve depth with overall blur/noise.

## Render and check
- Run `npm ci` (pinned versions in package.json), then `npm run render` in the companion project. `node render.mjs --still=0,100,215,295,355,431` renders route stills. `node render.mjs --details` renders the workshop, bus, yard and aerial inspection views.
- Default review export is 720×960, 24 fps, 18 s, matching the supplied clip's 3:4 composition. Reframe a separate 9:16 version if needed, rather than stretching.
- Inspect several frames around each tower/rail crossing and the deck fracture. Ensure no near-plane clips, ground pops, angle reversals, or distracting brightness. Check duration, exact frame count, H.264 playback and clean decode. Don't claim pixel-level parity: this is an original reconstruction with inferred off-camera geometry.

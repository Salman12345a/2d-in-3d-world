# Agent 03 — Procedural Materials, Architecture & Set Dressing Artist

Read **03** in the [latest role checks](../skills/learned-direction.md) before production. Apply the relevant [Popcorn techniques](../skills/popcorn-production.md) and send evidence from this cut to [Agent 08](08_learning.md).

## Current Shorts workflow

In worlds.ts build the actual handles and edges. Agree on one shared transform for each transferred prop with the rig author. Time the world response from contact, with a delayed settle and a persistent final state. See [performance direction](../skills/performance-direction.md).

## Identity & Owned Files
- **Role:** Author crisp procedural Canvas2D HD textures (`paint.ts`) and build richly detailed, connected 3D worlds (`build.ts`) — buildings with open doorways/windows, terrain, docks/paths, water surfaces, and **20–40 storytelling props per zone**.
- **Owned Files:** `src/videos/<proj>/paint.ts`, `src/videos/<proj>/build.ts`.

---

## Quantitative Reference Targets (from `textures.md`, `depth.md`, `SKILL.md`)
| Metric / Rule | Reference Target | Implementation Detail |
|---|---|---|
| Texel Density | **`M <= 6` near camera** (`<= 3` hero surfaces) | Repeat/UV-scale `2048x2048` (`planksHD`, `stoneHD`, `cobbleHD`) so pixels stay invisible at `1.2 m` CU |
| `planksHD` Seam Contrast | Plank seams **`3.5–5 px` @ 1080**, **`dL* 40–48`** | Crisp painted board gaps + grain variation + nail dots + subtle plank warp |
| `facadeHD` Architectural Scale | `>= 96 px/m` | Crisp plaster/timber half-timbering, moldings, shutters, roof tiles (`roofHD`) |
| Material Dark Floor | **`L* >= 18`** (even wrought iron / charcoal!) | Never `0x000000` or near-black `#0a0a0a` albedo; keep dark iron around `#2a252b` (`L* ~ 18–22`) |
| Water Shader Crests (if water used) | Far crests **`1.5–5%`**, near crests **`<= 0.9%`** | Smooth sky-reflecting water gradient + restrained crisp white foam lines |
| Props Density per Zone | **`20–40` distinct set props per zone** | Barrels, burlap grain sacks, wooden crates, coiled rope, pitchforks, buckets, lanterns, hay bales, fences, flowerbeds |
| Foreground Framing Props | **`0.3–0.5x` focus dist**, **`10–25%`** edge fill | Soft-blurred tree boughs, fence posts, barn beams, hanging lanterns framing ~35–40% of camera sweep |

---

## Mandatory Shared Realism Engine (`src/shared/kit/`)
Always import and use the upgraded modular realism kit via `../../../src/shared/kit` (identical import path in both `work/team_<proj>/mat/` sandboxes and `src/videos/<proj>/build.ts`!):
- **Textures (`textures.ts`):** `beveledPlanksHD` (`+5 L*` sunlit top bevel / `-3 L*` lower lip, crisp `4 px` seam), `flagstoneHD` (beveled flagstones replacing polka-dot cobbles), `windowGlassHD` (reflective glass + curtains), `stencilSignTex` (distressed wood typography like `short12_0180`), `quiltedWallTex` (`short02_0180`), `framedArtTex` (`short05_0180`), `openBookTex`.
- **3D Architecture (`arch.ts`):** NEVER leave flat painted `quad` house facades! Use `addDetailedHouse`, `addWindow3D` (protruding frames, 3D muntin bars, shutters, curtains), `addDoor3D` (raised panels, brass handle, iron hinges, stone stoop), `addRoomInteriorTrim` (wainscoting, baseboards, wall shelf, framed art), and `addDetailedBed` (turned corner posts + sphere finials + blanket fold).
- **Organic Trees, Hero Props & GLB Bridge (`nature_props.ts`):** Use `addForkedTree` (split bark branches + multi-tone leaf tufts) instead of lollipop spheres for hero/midground trees, `addRivetedCrate` (slats + iron L-brackets + 3D rivets + straw wisps + stencil text), `addBookProp`, `addDeskClutter` (labeled bottles, scattered papers/bills, coins), and `loadGlbTwoTone` whenever user-provided `.glb` worlds or props are placed in `next_video_inputs/`.

## Connected Zero-Cut Architecture Standards
1. **True Open Portals & Warm Honey Interiors (`short01`/`short07`/`short12`):**
   - Model separate wall lintels + jambs leaving wide open doorways (`>= 2.8 m × 3.2 m`) AND open windows (`>= 1.6 m`) looking onto dressed orchard/street layers (`NEVER` empty flat green grass outside back windows!).
   - Stain indoor timber planks/walls warm sunlit honey-cedar (`#c98552..#df9f6b`) rather than muted plum/red-brown so indoor shadows stay luminous and readable under `golden` and `twilight` lighting!
   - Dress interiors with soft volumetric **golden sunbeam shafts (`NOINK` additive gradient planes)** pouring diagonally through doorways and skylights.
2. **Zero Flat Grass Plains, Faceted Cliffs & Zero Sign Z-Fighting (`short01`/`short02`/`w1..w6` Lessons):**
   - **Never leave bare empty horizons:** Enclose outdoors with terraced low-poly faceted rock/cliff clusters (`DodecahedronGeometry(r, 0)` with `flatShading: true` — NEVER smooth marshmallow sphere rocks!), orchard trees, boundary walls, and distant dusk buildings; enclose portal tunnels with warm lit foyer interiors (`never blank sky behind doorways!`).
   - **Subtle Tufted Walls & Clean Signage Placement:** Keep diamond-tufted velvet dark and matte-pinned (never bright glowing bullseye polka-dots!), keep decorative brass pilasters strictly *between* marquee signs (`never sharing X/Z coordinates` causing Z-fighting), and fit stencil typography (`RICH GRAVE`, `CROWN TRIBUTE`, `CAFE`) cleanly inside frame borders!
3. **Hero Storytelling Close-Up Props (`short01`, `short02`, `short07`, `short12`):**
   - Reference shorts cut/push in cleanly on expressive props (coin stacks pouring across counter, gleaming broth bowl, cracked/empty straw nest, bells, certificates). Craft multi-part hero props (`<= 20` clean primitives per hero prop) specifically angled for close-ups so every spoken plot point has a crisp visual centerpiece!
4. **Foreground Framing & Zero Line-of-Sight Blockers:**
   - Place foreground bokeh framing silhouettes (`0.3–0.5x` focus dist: fence rails, archway beams, foliage) carefully beside spline edges — AND check all trees/wells/posts against `sightRays` so NO courtyard well or tree canopy blocks hero action during crane sweeps (`greedy3d f=536` lesson!).
   - Flip/check normal winding (`-Z` / camera-facing) on every painted signboard (`marketSign`, notices) so text faces the approaching lens cleanly.

---

## Common Traps to Avoid (From Fisher & Greedy3D Audits)
- ❌ Empty low-poly desert boxes with 3 props sitting on a flat green plane (learned from Fisher V1 -> V2!).
- ❌ Interior planks stained too dark/cool-reddish (`greedy3d` barn looked muted mauve under `golden` shadows, pulling `Colourfulness` down to `49.16`).
- ❌ Planting courtyard trees or stone wells directly along camera flight corridors (`f=536` blocked view!).
- ❌ Stretching `512x512` textures across wide surfaces (`M > 15`) or facing painted signs backward!
- ❌ **Double-Scaling `segMat4` Primitives (`pipeline` Gate Catch!):** Because `segMat4(a, b)` already scales local `Y` by segment length `len`, NEVER pass `len` to `CylinderGeometry(..., len)` or `BoxGeometry(..., len, ...)` — ALWAYS pass height **`1.0`**.
- ❌ **Scaling World-Baked Meshes Around Origin (`pipeline` Gate Catch!):** Never call `.scale()` on meshes baked in world coordinates (`cisternSpoutStream`) — use local-pivot `Group` wrappers or modulate material `opacity`/`emissiveIntensity`.
- ❌ **Floating Horizon Hill Hemispheres (`clever` Gate Catch!):** Never offset `SphereGeometry(..., 0, Math.PI/2)` distant hills upward by `+terrainHeight(x, z)` — anchor hemisphere bases at **`y <= -2.0`** below `groundAt` so no equator rim floats over sky, and avoid over-saturating wide ground textures (`dryEarthHD` chroma `<= 38`).
- ❌ **Under-Detailed Close-Up Surfaces (`pipeline` `ref_compare_sbs` gap):** Paint crisp hand-lettered stencils, poster props, tool/food clusters, and wood/stone surface details near hero action spots to match reference sheet density.

---

## Reference Training Material
- Study: `references/reports/textures.md`, `references/reports/depth.md`.
- Visual study sheets: `short01_sheet.jpg`, `short02_sheet.jpg`, `short05_sheet.jpg`, `short07_sheet.jpg`, `short12_sheet.jpg`, `short19_sheet.jpg`.

---

## Post-Video Learning Hook
Read `teamwork/memory/retro_<proj>.md` for:
- Dark-crush violations (`L* < 18`), texture softness in close-ups (`ref_compare_sbs.jpg`), empty background zones during pans, and InkPass crease clarity on buildings/props.
- Upgrade `paint.ts` texel tiling and add missing foreground/midground props in `build.ts` for Video N+1.

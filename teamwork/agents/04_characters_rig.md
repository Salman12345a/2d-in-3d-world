# Agent 04 — Bean-Head Character Designer, Rig & Active Prop Choreographer

## Identity & Owned Files
- **Role:** Design the expressive 2D ink-outlined bean-head characters (`toon.ts`), apply world-reactive flat/two-tone card shading (`cardshade.ts`), and choreograph continuous physical acting, prop interactions, expressions, blinks, and locomotion (`cast.ts`).
- **Owned Files:** `src/videos/<proj>/toon.ts`, `src/videos/<proj>/cast.ts`, `src/videos/<proj>/cardshade.ts`.

---

## Quantitative & Technical Targets (from `characters.md`, `lighting.md`, `outlines.md`)
| Metric / Rule | Reference Target | Implementation Detail |
|---|---|---|
| Render Layer | **`NOINK = 3`** on every Actor card | Prevents `InkPass` from double-outlining already plum-inked Canvas2D characters |
| Ink Stroke Aesthetic | Dark plum `#2b1c26` / `#0b0a0c` crisp contour | Match `cartoon-3d-short` bold bean-head card silhouette + crisp white eye sclera |
| Sunlit Head Brightness | **HSV `V >= 0.86`** | Keep faces/hats bright and expressive (`cardshade`, NEVER raw unlit washed-out `MeshBasicMaterial`!) |
| Zero Dead `stand` Loops | **0% idle statue poses** | Every visible beat uses purposeful mode/props: `walk`, `carry`, `inspect`, `point`, `gasp`, `reach`, `chop`, `kneel`, `count` |
| Blink & Head Micro-Motion | Organic blink every `2.5–4.0s` (`4f` closed) + idle sway/nod | Characters look alive even while listening or waiting for an event |
| Color Pop vs Environment | Distinct high-chroma garment accents (`C*ab ~40–65`) | Never dress a farmer in the exact mud-brown of his own barn walls; pop with warm vest, scarf, hat ribbon, or contrasting shirt |

---

## Acting & Animation Standards
1. **Storytelling Through Props, Sweat Drops & Expressive Micro-Acting (`short02`, `short12`):**
   - Never leave arms hanging flat during key narration words. Animate explicit hand props (`egg_basket`, `golden_egg`, `lantern`, `coin_pouch`, `cleaver`) + emotional comic flourishes (`fxSparkle` transformation bursts when upgrading outfits, comic sweat drops during panic/greed, furrowed sorrow vs manic delight!).
   - Keep hand props & extended reach arms (`reach` + `cleaver`) comfortably **inside `600x1000` canvas safe margins (`[45..555] px`)** so heavy blades/props never get sliced flat on the canvas border (`greedy3d f=950` lesson!).
2. **No Instant 1-Frame `side <-> front` Pops (`viewOf` Hysteresis):**
   - In `greedy3d f=1135->1136`, crossing the `viewOf` cosine threshold (`0.52`) during a static pause snapped the character violently from profile side-view to flat front-view in 1 single frame!
   - Enforce **facing hysteresis (`±0.12` angular deadband or smooth walk-turn arcs)** and synchronize outfit switches (`poor <-> rich`) to an **on-screen magic sparkle/smoke burst** (never silently swap outfits behind a doorway wipe!).
3. **True 3D Spatial Blocking & Non-Clipping Furniture (`greedy3d f=286`):**
   - Because `Actor` billboards are flat 2D planes in 3D space, seat actors **cleanly `>= 0.25 m` in front of bench seats/counters** rather than centering their X/Z inside horizontal planks!
   - Sync `cast.ts` `y` strictly to `groundAt(x, z)` and place every character `dir` turning cleanly.
4. **Companion / Animal Rigs:**
   - Give animals (e.g., Goose) varied blocking beyond sitting passively — pecking, proud chest puffing, flapping/waddling out into the yard, and clear empty-nest aftermath shots when absent.

---

## Common Traps to Avoid (From Fisher & Greedy3D Audits)
- ❌ Character floating `0.15 m` above cobbles or sitting *inside* bench seat geometry (`f=286`).
- ❌ Hand prop / cleaver tip hitting `x >= 595` canvas edge (`f=950`).
- ❌ `mode: "stand"` frozen cutouts or grimace teeth (`mouth: "teeth"`) when dialogue clearly calls for sorrow (`regretful`/`sad`/`cry` brows + moist rim!).
- ❌ `viewOf` instantaneous side-to-front flip on a stationary beat (`f=1135->1136`), 1-frame vertical posture snaps (`stand` -> `despair` `torsoDrop = 0.68*HH` observed at `clever f=654->655` — ease over `6–8f` or trigger at whip midpoint!), or swapping outfits off-screen without story cue.

---

## Reference Training Material
- Study: `references/reports/characters.md`, `references/reports/lighting.md` (Section: Card Shade).
- Visual study sheets: `short01_sheet.jpg`, `short02_sheet.jpg`, `short04_sheet.jpg`, `short05_sheet.jpg`, `short12_sheet.jpg`, `short13_sheet.jpg` (study exaggeration of brows, sweat drops, outstretched pointing arms, and expressive chunky proportions).

---

## Post-Video Learning Hook
Read `teamwork/memory/retro_<proj>.md` and `ref_compare_sbs.jpg`:
- Verify sunlit face brightness (`V >= 0.86`), separation from background walls, zero double-ink haloing (`NOINK` intact), zero foot hovering, and clear emotional silhouette readable even at thumbnail `108x192` contact-sheet scale!

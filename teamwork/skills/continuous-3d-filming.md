# Skill: Continuous Cut-Free 3D Filmmaking (`teamwork/skills/continuous-3d-filming.md`)

Follow [performance direction](performance-direction.md) for the rehearsal and frame-based review. Record the first broken cause and the result of checking the same frames after the fix.

Use this skill whenever building a hardcoded Remotion + Three.js short that requires **zero hard cuts** (`100%` continuous single-take camera gliding through a living 3D world).

---

## 1. Unified Spatial Architecture (`00_coordinator` + `03_materials_set`)
Instead of isolated stages with hard cuts between scenes, place every location on ONE unified `(X, Y, Z)` map connected by walkable visual sightlines:
- **Exterior Courtyard -> Interior Room Flow:** Leave genuine open archways/doorways (`width >= 2.4 m`, `height >= 3.0 m`) and unglazed framed windows (`>= 1.6 m`) so the camera can enter cottages, barns, coops, or market stalls cleanly without popping through solid geometry.
- **Interior Completeness:** Dress interiors cleanly (timber rafters, back walls, floorboards, warm skylight/window fill light, stacked sacks/tools, hay, lantern practicals) because looking back out through the open doorway will show the courtyard outside!
- **360-Degree Horizon Dressing:** Because continuous pans and whip pans sweep past 180–360 deg around the world, wrap perimeter hills, hedges, treeline silhouettes, and distant village roofs around the entire horizon.

---

## 2. Camera Spline Choreography (`01_cam_director`)
1. **Continuous `CatmullRomCurve3` / Hero-Follow Tracking (`chase`):**
   - Author smooth eye positions `eye(f)` and focus/lookAt positions `look(f)` across `[0..totalFrames]`.
   - **Follow the Actor Instead of Blind Wall Sweeps:** When a hero moves from Zone A -> Zone B, glide smoothly beside/behind the walking hero (`2.5–4.0 m` offset) so narration stays visually grounded rather than whipping across blurry walls or empty props (`greedy3d` lesson!).
   - Verify **minimum clearance `>= 0.85 m`** between `eye(f)` and every wall/doorframe/pillar AABB (`sightRays` line-of-sight audit).
2. **Zone Transitions Without Cuts:**
   - **Portal Push-In:** Slow into wide doorways (`>= 2.8 m`), pass cleanly along center threshold, then vary camera elevation/angle immediately inside (avoid locking every interior shot to the same flat eye-level front wall angle!).
   - **Tight Whip-Pan Transition (`WhipBlur` `>= 56 px/f`):** Reserve high-velocity whip arcs ONLY for **`4–7f` (`0.15–0.25 s`) silent gaps** between beats — NEVER `15–25` frame smears over dialogue!
   - **Varied Story Angles (`short01`/`short07`/`short12`):** Mix **3/4 high tabletop/deck views**, **looming low-angle villain/Greed shots**, **object close-up inserts** (gold coin pile, empty nest, bowl, ledger/sign), and smooth **aerial pull-backs**.
3. **Never Hold Static Frames & Protect Screen Edges:**
   - Inject continuous push-in (`0.15–0.35 %/f`) or gentle lateral parallax across calm beats (`maxHold == 0` >= 4f).
   - Keep hero faces/hats inside **`[22%, 78%]` horizontal frame** so wide close-ups NEVER slice a character halfway off the left/right screen edge!

---

## 3. Time-Continuum Character Blocking (`04_characters_rig`)
- Never teleport visible actors across empty ground or morph outfits off-camera during blurry whips. When a hero upgrades clothes, wins wealth, or transforms:
  1. Keep him on screen with a **bright comic transformation puff / golden sparkle (`fxSparkle`)**, OR
  2. Frame an explicit **tight object CU** (`pouring coins`, `new boots`, `manor rising`) while he steps into frame seamlessly.
- Prevent 1-frame `side` <-> `front` orientation pops (`viewOf` hysteresis / smooth facing turns!).

---

## 4. Pre-Render Transition Check (`07_verifier_qa`)
Before full render, capture preview stills explicitly at:
- Portal entry frames (`doorway_enter`, `doorway_inside`, `doorway_lookback`)
- Whip-pan midpoint frame
- Every foreground wipe (`0.3–0.5x` DOF blur)
Confirm zero backface gaps, zero wall clips, and readable subject silhouettes above `MarginV 430` captions.

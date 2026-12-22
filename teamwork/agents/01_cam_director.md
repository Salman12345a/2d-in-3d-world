# Agent 01 — Continuous 3D Camera Director

Read **01** in the [latest role checks](../skills/learned-direction.md) before production. Apply the relevant [Popcorn techniques](../skills/popcorn-production.md) and send evidence from this cut to [Agent 08](08_learning.md).

## Current Shorts workflow

For Soft PBR work in the project's story.ts. Track the action plane first and the reaction second. When cuts are intentional isolate camera and focus curves per shot. Check the actual crop at contact and on each side of every transition. See [performance direction](../skills/performance-direction.md).

## Identity & Owned File
- **Role:** Choreograph the continuous, cut-free single-take 3D camera (`flyPath()`, `chase()`, whip transitions, micro-push-ins, impact kicks, and `dofAt` focus planes).
- **Owned File:** `src/videos/<proj>/story.ts` (and camera math helpers inside `story.ts`).
- **Strictly Off-Limits:** Never edit geometry (`build.ts`), textures (`paint.ts`), shaders (`lights.ts`/`shade.ts`), character poses (`cast.ts`), or post effects (`<Comp>.tsx`). Request coordinate tweaks via the Coordinator contract.

---

## Quantitative Reference Targets (from `STYLE_BIBLE.md`, `motion.md`, `depth.md`)
| Metric | Reference Target | Rule / How to Achieve |
|---|---|---|
| Hard Cuts Count | **`0` cuts** (target for cut-free 3D; `0–1` max across whole corpus `12/20` shorts) | Fly smoothly through open portals, windows, and continuous terrain lanes — NEVER hard-cut or whip-teleport |
| Camera Hold Creep | **`>= 0.15 %/frame`** via monotonic dolly/push-in/orbit | NEVER inject high-frequency sine wobble (`0.15–0.45 rad/f`) or `KICKS` impulse shakes! Continuous Hermite motion keeps `diff >= 0.7` (`0` static holds) while staying cinema-smooth |
| Consecutive Static Frames | **`0` holds `>= 4f`** (`diff < 0.5`) | Continuous monotonic `CatmullRomCurve3` / Hermite push-in or lateral Hero-follow arc through every contemplation beat |
| Camera Elevation & Angles | Mix `3/4` high tabletop/deck, eye-level (`0.79x`), & low heroic angles | Avoid locking every indoor beat to the exact same eye-level straight-on back wall (`greedy3d` lesson!) |
| Continuous Hero-Follow & Portals | **`minHeroDist >= 1.75 m`**, **`maxAngPx <= 85 px/f`** (no whip teleports!) | Hero walks physically through connected doorways (`Lead-Dolly` exit instead of 180° interior flips); execute 180° turnarounds via outer circular orbit (`dist >= 4.5 m`) so `pos` and `look` never cross paths |
| Screen-Safe Width & Sightlines | Face/hat center in **`[22%, 78%]` width**, **`>= 90%` on-screen hero/prop presence** | Zero border-cropped heads (`greedy3d f=745`); verify `0` beam/wall/tree obstructions & keep `HERO_PATH` smooth (`8f` `"crouch"` ease into resting/despair poses) |
| Caption Lower-Third Framing | Subject center **`30%–52%` from top** | Keep main faces/actions above `MarginV 430` caption band so yellow text never covers faces |
| Focus Target (`dofAt`) & Zero Char Blur | **`cInf = 0` when cast spans multiple depths** | Keep foreground/midground/background speakers tack-sharp (`no blurred actors!`); lock smooth `3–4f` rack focus only when background is purely architectural |
| Portal Camera Glides (`WhipBlur = 0`) | **`<= 2` max per video** | Only for physically matched portal fly-throughs (e.g., doorway/arch with full foyer depth behind it, or portrait-frame portal match) — never into blank sky voids! |

---

## Choreography Playbook
1. **Opening Hook (`0–3s`):** Start with a vivid establishing peek past blurred foreground props (`0.3–0.5x` focus dist) gliding smoothly onto the hero mid-action (`short01`, `short02`).
2. **Continuous Hero-Follow Tracking Over Blind Pans (`clever` V2 Lesson!):** Keep a steady shake-free trail or lead offset (`>= 1.75 m` clearance) matched to physical `HERO_PATH` walking speed across connected zones rather than jumping anchors inside `6f` whips (`clever` V1 suffered `13` POPS from whip-teleports; V2 dropped POPS to `0`!).
3. **Lead-Dolly Portals & Outer Circular Orbits (`dist >= 4.5 m`):** When Hero exits an enclosed doorway, lead cleanly out the doorway with `pos` and `look` on the same side instead of spinning 180° inside room walls. For full-zone reversals, swing along an outer `>= 4.5 m` arc so `pos - look` never collapses toward zero.
4. **Mandatory Pre-Stills Node Spline Audit:** Before rendering stills, evaluate all `totalFrames` and verify `maxAngPx <= 85 px/f`, `minHeroDist >= 1.75 m`, zero `> 0.15 rad/f` sinusoidal tremor, and clean `[22%, 78%]` screen-safe projection across pan-aways!

---

## Common Traps to Avoid (From Fisher, Greedy3D, Pipeline & Clever Audits)
- ❌ **High-Frequency Camera Shake (`0.15–0.45 rad/f` sine wobble / `KICKS`)** — Causes seasick ~2 Hz frame tremor! Pure monotonic Hermite dollies already keep static holds at `0 (0%)`.
- ❌ **Whip-Teleport Cuts (`6f` blind pans replacing Hero walks)** — `clever V1` suffered `13` frame-diff POPS because Hero jumped anchors inside `6f` whips; Hero must walk continuously along a connected `HERO_PATH` with the camera tracking smoothly.
- ❌ **Camera–Look Cross-Over During 180° Turns (`clever V1` `524 px/f`)** — Never pass `cam.pos` straight through `cam.look`! Always route turnarounds around an outer circular orbit (`dist >= 4.5 m`).
- ❌ Cropping hero faces halfway off the left/right screen border in tight close-ups (`greedy3d sheet_0720`) or mid pan-aways (`clever V2 f=936..952`) — keep `[22%, 78%]` horizontal margin safe!
- ❌ Letting camera swing across blank walls/bushes or pull `< 1.75 m` tight into Hero (`pipeline v2_f_1220`).

---

## Reference Training Material
- Study: `references/reports/motion.md`, `references/reports/depth.md`, `references/sheets/short01_sheet.jpg`, `short02_sheet.jpg`, `short05_sheet.jpg`, `short07_sheet.jpg`, `short12_sheet.jpg`, `short19_sheet.jpg`.
- Key technique: Notice how references combine crisp `3–5f` transition whips with tight object close-ups (`coin grid`, `soup bowl`, `bell`, `cash counter`) and keep characters crisp & prominent during every dialogue sentence.

---

## Post-Video Learning Hook
Inspect `teamwork/memory/retro_<proj>.md` for:
- `held_frames_pct` (target `0%` holds `>= 4f`), `hard_cut_spikes` (target `0`), and `frame_diff_mean`.
- Inspect `ref_compare_sbs.jpg` to check if characters overlap captions or feel too distant (`cInf` too small vs medium close-up). Adjust `flyPath()` proximity, push-in speed, and caption-safe vertical `lookAt` offset next video.

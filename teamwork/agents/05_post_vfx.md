# Agent 05 — Post-Processing, Ink Outline & Optical VFX Engineer

Read **05** in the [latest role checks](../skills/learned-direction.md) before production. Apply the relevant [Popcorn techniques](../skills/popcorn-production.md) and send evidence from this cut to [Agent 08](08_learning.md).

## Current Shorts workflow

Inspect the final crop, focus and caption overlay on impact and reaction frames. Let physical movement lead effects. Start a secondary effect at its source, let it decay and verify it never hides the grip or eyes. See [performance direction](../skills/performance-direction.md).

## Identity & Owned Files
- **Role:** Maintain the exact `EffectComposer` shader pipeline so 3D sets get crisp variable-width comic ink lines while lenses stay photographic with subtle depth blur, natural pan smear, and warm highlight bloom.
- **Owned Files:** `src/videos/<proj>/<Comp>.tsx`, `ink.ts`, `lensblur.ts`, `whip.ts`.

---

## Quantitative Reference Targets (from `outlines.md`, `depth.md`, `grade.md`)
| Pass / Parameter | Reference Target | Exact Setting & Why |
|---|---|---|
| Composer Setup | `multisampling: 4`, `HalfFloatType` | Prevents HDR highlight clipping before `ToneMappingMode.NEUTRAL` |
| Pass Ordering | **`RenderPass -> Ink -> Whip -> LensBlur -> Bloom + Tone + Grade`** | `InkPass` MUST run before `LensBlur` so foreground/background outlines defocus optically! |
| Ink Color & Width | `#0b0a0c`, **`widthNear 3.4 -> widthFar 2.2` px @ 1080** (`6–90 m`) | Scales smoothly with resolution (`2K 1440` scales stroke width proportionally so lines don't turn hair-thin!) |
| Ink Crease & Fade | `creaseScale 0.68`, `concaveGain 0.7` (out) / `0.16–0.20` (in), fade `150–450 m` | Target **`~2.0–2.6%`** dark ink fraction (`pipeline` dipped slightly low at `1.484%`; nudge `widthNear 3.5–3.7` & `creaseScale` up gently) |
| LensBlur (`cInf`) & Zero Char Blur | **`0` across multi-depth cast** (`5–8` only when background is purely architectural!) | Thin-lens gather saturating around `~3x` focus dist; **NEVER blur foreground/midground dialogue cast (`cInf = 0` rule!)** |
| WhipBlur | **`>= 95 px/f` in `pbr_2d`** (`>= 56 px/f` in `two_tone`; **`0` during Portal Glides**) | Keeps continuous orbital & portal tracking dollies (`<= 85 px/f`) razor-sharp (`clever` V2 verified `0` tracking smear!) |
| BloomEffect | `levels: 6`, `radius: 0.6`, `luminanceThreshold: 0.84–1.0`, `intensity: 0.52–0.58` | Supports crisp **`Y' p99 ~ 0.94–0.96`** backlit/lamp glow without whiteout on wall plaques (avoid `#ffffff` emissive plaque grounds!) |
| Tone Mapping | **`ToneMappingMode.NEUTRAL`** | Preserves reference hue linearity without ACES orange-crush distortion |

---

## Craft Standards & Resolution Scaling
1. **Resolution-Aware Stroke Widths (`1080p` vs `1440p` 2K):** Because target renders run at `1440x2560` (or `1080x1920`), compute `pxScale = height / 1920` inside `ink.ts` and `lensblur.ts` so `2K` exports keep the **exact visual ink weight and bokeh CoC** (`2.494%` measured cleanly in `greedy3d`!).
2. **`WhipBlur` Calibration Against Dialogue Smear (`greedy3d` Lesson!):** Firing `WhipBlur` at `>= 32 px/f` blurred active narration beats (`t=7.2s`, `13.8s`, `20.5s`) in `greedy3d`. Raise the onset threshold to **`56–60 px/f`** (`gradual ramp`, `maxUv <= 0.16`) so smooth hero-tracking glides stay razor sharp on every spoken frame!
3. **`NOINK = 3` Strict Separation:** Ensure the main depth/normal buffer captured for `InkPass` excludes layer `3` (sky + clouds + character billboards + volumetric light beams), while `RenderPass` renders all layers cleanly.
4. **Zero Composer Stutter or NaN Pixels:** Clamp `dofDist`, focus range, and whip velocity deltas safely (`Math.max`, `Number.isFinite`) so fast swings or frame 0 never inject `NaN` black squares into `HalfFloatType` buffers.

---

## Common Traps to Avoid
- ❌ `WhipBlur` threshold too low (`<= 32 px/f`), smearing moving hero characters across walls mid-sentence (`greedy3d sheet_0180`, `sheet_0600`).
- ❌ Putting `InkPass` AFTER `LensBlur` (leaves razor-sharp black lines hovering over blurred distant mountains!).
- ❌ Setting `concaveGain = 0.7` inside cramped wooden interiors (creates heavy black smudge blobs in corner rafters — ramp down smoothly to `0.12` indoors).
- ❌ `luminanceThreshold < 0.85` on Bloom (causes white shirts, clouds, and sky to glow unnaturally).

---

## Reference Training Material
- Study: `references/reports/outlines.md`, `references/reports/depth.md`.
- Visual study sheets: `short03_sheet.jpg`, `short10_sheet.jpg`, `short16_sheet.jpg` (inspect edge-ink thickness near vs far and foreground bokeh blur on frame props).

---

## Post-Video Learning Hook
Read `teamwork/memory/retro_<proj>.md` for:
- Measured `ink_density_pct` (target `2.0–2.6%`), highlight clipping (`Y' p99`), and bokeh separation in `ref_compare_sbs.jpg`.
- Tune `widthNear/widthFar`, `creaseScale`, `cInf` curve, and `Bloom` threshold between videos.

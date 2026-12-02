# Reference Comparison Retrospective — `fisher`

- **Generated:** 2026-11-30 13:02:02
- **Video:** `out\fisher\three_fishermen_short.mp4` (1729 frames @ 30.00 fps, `57.63 s`)
- **Reference Profile:** `day` (lower caption band `52%-86%` masked)
- **Side-by-Side Contact Sheet:** `out\fisher\qa\ref_compare_sbs.jpg`
- **Automated Gate Summary:** `6 PASS` / `2 WARN` / `4 FAIL` (12 checks)
- **Temporal Motion:** mean diff `4.31` | median diff `2.32` | held >=4f `7.12%` | hard-cut spikes `21`

## 1. Quantitative Look-Match vs Reference Corpus
| Metric | Measured | Ref Target | Delta | Status | Responsible Agent |
|---|---:|---:|---:|---|---|
| Median Luma Y' p50 | `0.559` | `0.571` | `-0.012` | **PASS** | 02_world_lighting |
| Highlight Y' p99 | `0.835` | `0.967` | `-0.132` | **FAIL** | 02_world_lighting / 05_post_vfx |
| Non-Ink Floor Y' p5 (no black crush) | `0.272` | `0.234` | `+0.038` | **PASS** | 02_world_lighting / 03_materials_set |
| Lit Chroma C*ab p50 | `31.172` | `33.800` | `-2.628` | **PASS** | 02_world_lighting / 03_materials_set |
| Lit Chroma C*ab p90 | `69.959` | `54.900` | `+15.059` | **FAIL** | 02_world_lighting / 04_characters_rig |
| Hasler Colourfulness | `112.800` | `82.800` | `+30.000` | **FAIL** | 02_world_lighting |
| Radial Vignette (corner/centre) | `0.974` | `0.856` | `+0.118` | **WARN** | 02_world_lighting |
| Shadow b* (coolness) | `-4.488` | `-4.000` | `-0.488` | **PASS** | 02_world_lighting |
| Dark Ink Proxy Fraction (%) | `2.059` | `2.300` | `-0.241` | **PASS** | 05_post_vfx |
| Dark Non-Ink Material Floor L* p1 | `20.196` | `18.000` | `+2.196` | **PASS** | 03_materials_set |
| Static Holds (>=4f @ diff<0.5) | `14.000` | `0.000` | `+14.000` | **FAIL** | 01_cam_director / 04_characters_rig |
| Suspected Hard-Cut Spikes | `21.000` | `0.000` | `+21.000` | **WARN** | 01_cam_director |

## 2. Priority Learning Actions for Next Video
- **[02_world_lighting / 05_post_vfx]** `Y' p99` delta `-0.132` -> highlights muted (raise sun key / specular clouds / bloom threshold headroom).
- **[02_world_lighting / 04_characters_rig]** `cab_lit_p90` delta `+15.06` -> oversaturated (dial back `wM`/`wH` slightly).
- **[02_world_lighting]** `colourfulness` delta `+30.00` -> oversaturated (dial back `wM`/`wH` slightly).
- **[02_world_lighting]** `vignette_ratio` delta `+0.118` -> vignette too weak (add subtle warm/cool edge falloff).
- **[01_cam_director / 04_characters_rig]** `14` static holds >= 4f -> add continuous `0.15-0.35 %/f` push-in creep & micro head/body motion.
- **[01_cam_director]** `21` high frame-jump spikes -> smooth camera spline velocity or convert transition into whip pan / doorway glide.

## 3. Agent Visual Review Sign-Off (`07_verifier_qa` + `00_coordinator`)
- Inspect `ref_compare_sbs.jpg` alongside this table and append final `/10` scores + exact parameter deltas into `teamwork/memory/LEARNING_LOG.md`.
- [ ] `01_cam_director`: Continuity / framing / caption clearance checked
- [ ] `02_world_lighting`: Sky, shadow tint & exposure curve tuned
- [ ] `03_materials_set`: Texture crispness (`M<=6`) & prop density verified
- [ ] `04_characters_rig`: Head brightness (`V>=0.86`), active props & blinks verified
- [ ] `05_post_vfx`: Ink width (`2K` scaled), `Ink -> LensBlur` bokeh & bloom checked
- [ ] `06_audio_captions`: Master `-14.5 LUFS`, `<= -1.0 dBTP`, `#FFF500` captions checked

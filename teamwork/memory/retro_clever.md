# Reference Comparison Retrospective — `clever`

- **Generated:** 2026-12-02 15:29:36
- **Video:** `out\clever\barren_field_inn_3d.mp4` (1428 frames @ 30.00 fps, `47.60 s`)
- **Reference Profile:** `day` (lower caption band `52%-86%` masked)
- **Side-by-Side Contact Sheet:** `out\clever\qa_v2\ref_compare_sbs.jpg`
- **Automated Gate Summary:** `11 PASS` / `2 WARN` / `0 FAIL` (13 checks)
- **Temporal Motion:** mean diff `7.09` | median diff `4.14` | held >=4f `0.00%` | true cuts `0` | fast whip frames `40`

## 1. Quantitative Look-Match vs Reference Corpus
| Metric | Measured | Ref Target | Delta | Status | Responsible Agent |
|---|---:|---:|---:|---|---|
| Median Luma Y' p50 | `0.648` | `0.571` | `+0.077` | **WARN** | 02_world_lighting |
| Highlight Y' p99 | `0.940` | `0.967` | `-0.027` | **PASS** | 02_world_lighting / 05_post_vfx |
| Non-Ink Floor Y' p5 (no black crush) | `0.325` | `0.234` | `+0.091` | **PASS** | 02_world_lighting / 03_materials_set |
| Lit Chroma C*ab p50 | `33.242` | `33.800` | `-0.558` | **PASS** | 02_world_lighting / 03_materials_set |
| Lit Chroma C*ab p90 | `57.003` | `54.900` | `+2.103` | **PASS** | 02_world_lighting / 04_characters_rig |
| Hasler Colourfulness | `80.170` | `82.800` | `-2.630` | **PASS** | 02_world_lighting |
| Radial Vignette (corner/centre) | `0.858` | `0.856` | `+0.002` | **PASS** | 02_world_lighting |
| Shadow b* (coolness) | `-4.249` | `-4.000` | `-0.249` | **PASS** | 02_world_lighting |
| Dark Ink Proxy Fraction (%) | `1.546` | `2.300` | `-0.754` | **PASS** | 05_post_vfx |
| Dark Non-Ink Material Floor L* p1 | `18.529` | `18.000` | `+0.529` | **PASS** | 03_materials_set |
| Static Holds (>=4f @ diff<0.5) | `0.000` | `0.000` | `+0.000` | **PASS** | 01_cam_director / 04_characters_rig |
| Abrupt Hard Cuts (Discontinuous Scene) | `0.000` | `0.000` | `+0.000` | **PASS** | 01_cam_director |
| Subject Blur-Smear Samples (LapVar < 45) | `2.000` | `0.000` | `+2.000` | **WARN** | 05_post_vfx / 01_cam_director |

## 2. Priority Learning Actions for Next Video
- **[02_world_lighting]** `Y' p50` delta `+0.077` -> over-exposed (lower GradeEffect highlights / sun).
- **[05_post_vfx / 01_cam_director]** `2` dialogue sample(s) had blur smear (LapVar < 45) -> tune `WhipBlur` threshold to `>= 56 px/f` and restrict whip pans to silent gaps only.

## 3. Agent Visual Review Sign-Off (`07_verifier_qa` + `00_coordinator`)
- V2 QA & `ref_compare_sbs.jpg` / `sheet_*.jpg` verified (`11 PASS / 2 WARN / 0 FAIL`, **`0` POPS**, **`0%` static holds**, `0` hard cuts — **`9.4 / 10`** overall):
- [x] `01_cam_director`: Shake-free continuous Hero-follow, `>= 1.75 m` portal clearance & outer circular orbits verified (`0` POPS, `0` held spans; note minor left-margin Hero clip during `f=936..952` pan-away to highway crew logged for Video #5).
- [x] `02_world_lighting`: Day sky, shadow tint (`Shadow b* = -4.249` PASS) & vignette (`0.858` PASS) verified (`Y' p50 = 0.648` slight `+0.077` bright `WARN` -> `-0.02` `ky[3]` delta queued for Video #5).
- [x] `03_materials_set`: Texture crispness, connected `HERO_PATH` architecture & kit prop density verified (`C*ab lit p50 = 33.242` PASS vs `33.800` ref).
- [x] `04_characters_rig`: Continuous physical walk across Zone A -> Cottage -> Lead-Dolly exit -> Highway -> Inn (`8f` `"crouch"` pose smoothing eliminated 1f drops).
- [x] `05_post_vfx`: Ink width (`Dark Ink = 1.546%` PASS), `WhipBlur` raised to `>= 95 px/f` threshold, `Ink -> LensBlur` & bloom verified (`Subject Blur-Smear Samples = 2` `WARN`).
- [x] `06_audio_captions`: Master `-14.5 LUFS`, `LRA 4.2 LU`, `-1.2 dBFS` peak, `#FFF500` 2K captions & V1 preserved as `barren_field_inn_3d_v1.mp4`.

# Reference Comparison Retrospective — `popcorn`

- **Generated:** 2026-12-21 22:33:25
- **Video:** `out\popcorn\popcorn_decoy_2k_v2.mp4` (1494 frames @ 30.00 fps, `49.80 s`)
- **Reference Profile:** `day` (lower caption band `52%-86%` masked)
- Lighting metrics use one profile for the whole clip. Inspect interiors and lighting transitions in context. This count cannot measure acting or overall similarity.
- **Side-by-Side Contact Sheet:** `out\popcorn\qa_v2\ref_compare_sbs.jpg`
- **Automated Gate Summary:** `9 PASS` / `2 WARN` / `2 FAIL` (13 checks)
- **Temporal Motion:** mean diff `16.20` | median diff `13.80` | held >=4f `0.00%` | true cuts `0` | fast whip frames `0`

## 1. Quantitative Look-Match vs Reference Corpus
| Metric | Measured | Ref Target | Delta | Status | Responsible Agent |
|---|---:|---:|---:|---|---|
| Median Luma Y' p50 | `0.413` | `0.571` | `-0.158` | **FAIL** | 02_world_lighting |
| Highlight Y' p99 | `0.957` | `0.967` | `-0.010` | **PASS** | 02_world_lighting / 05_post_vfx |
| Non-Ink Floor Y' p5 (no black crush) | `0.141` | `0.234` | `-0.093` | **WARN** | 02_world_lighting / 03_materials_set |
| Lit Chroma C*ab p50 | `31.938` | `33.800` | `-1.862` | **PASS** | 02_world_lighting / 03_materials_set |
| Lit Chroma C*ab p90 | `55.598` | `54.900` | `+0.698` | **PASS** | 02_world_lighting / 04_characters_rig |
| Hasler Colourfulness | `82.789` | `82.800` | `-0.011` | **PASS** | 02_world_lighting |
| Radial Vignette (corner/centre) | `0.699` | `0.856` | `-0.157` | **WARN** | 02_world_lighting |
| Shadow b* (coolness) | `-0.908` | `-4.000` | `+3.092` | **PASS** | 02_world_lighting |
| Dark Ink Proxy Fraction (%) | `3.418` | `2.300` | `+1.118` | **PASS** | 05_post_vfx |
| Dark Non-Ink Material Floor L* p1 | `11.422` | `18.000` | `-6.578` | **FAIL** | 03_materials_set |
| Static Holds (>=4f @ diff<0.5) | `0.000` | `0.000` | `+0.000` | **PASS** | 01_cam_director / 04_characters_rig |
| Abrupt Hard Cuts (Discontinuous Scene) | `0.000` | `0.000` | `+0.000` | **PASS** | 01_cam_director |
| Subject Blur-Smear Samples (LapVar < 45) | `0.000` | `0.000` | `+0.000` | **PASS** | 05_post_vfx / 01_cam_director |

## 2. Priority Learning Actions for Next Video
- **[02_world_lighting]** `Y' p50` delta `-0.158` -> too dark (raise GradeEffect midtone lift / key intensity).
- **[02_world_lighting / 03_materials_set]** Shadow floor (`non_ink_y_p5` delta `-0.093`). Check the darkest textured props for lost detail before changing fill or material lightness.
- **[02_world_lighting]** `vignette_ratio` delta `-0.157` gives dark corners relative to centre. Check set colours and practical lights at the edges before changing the vignette.
- **[03_materials_set]** Shadow floor (`lstar_floor_p1` delta `-6.578`). Check the darkest textured props for lost detail before changing fill or material lightness.

## 3. Agent Visual Review Sign-Off

Reviewed the final 60-frame overview, comparison and action strips. The camera follows one counter. Character close-ups give way to price inserts on the 50-cent explanation. The repeated cinema lettering remains busy in wide views. The foreground sleeve keeps the eraser attached to the assistant's wrist. The price comparison shows both sizes and their labels. Brighter midtones preserve the evening sky and marquee lettering. The day reference still measures higher median luma and brighter dark materials.

The delivered track measures −14.6 LUFS and −1.6 dBTP. Speech timing was preserved. Checked the opening, interruption and ending by ear. Both final grades have identical AAC audio. Checked the complete external subtitle text against the transcript and adjusted caption positions across the moving prices. See `LEARNING_LOG.md` for scores and proposed tests.

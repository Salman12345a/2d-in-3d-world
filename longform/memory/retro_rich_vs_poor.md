# Long-Form Retrospective — rich_vs_poor

Auto-generated quantitative benchmark + structured review template from `longform_compare.py` (`pbr` profile).

## 1. Automated QA & Reference Metrics Summary
- **Look-Match Score:** `6/8 PASS`, `2 WARN`
- **Side-by-Side Collage:** `out_longform/rich_vs_poor/qa/ref_compare_sbs.jpg`

```text
SPECS 1920x1080 30/1 fps, 15273 frames, 509.100 s; audio: aac 48000 Hz 2ch
LOUDNESS I:         -14.5 LUFS | LRA:         2.6 LU | Peak:       -1.9 dBFS
FRAMES 15273; black []; white []; held spans >=4f (<0.3) [(11133, 11140), (11142, 11155)]
PLANNED_WHIPS (world shifts): [[1186, 1192], [3060, 3066], [4857, 4863], [11459, 11465], [13342, 13348]]
PLANNED_CUES (lighting/beat pops): [[7744, 7775], [14145, 14175]]
UNPLANNED_POPS (diff > 3x local median + 1.5 outside planned): [525, 1860, 2375, 3415, 3555, 3715, 9393, 9394, 9396, 9402, 9448]
MOTION mean diff 2.84; frames diff<0.3: 25 (0.16%)
SFX_SPECTRUM:
  part_01: RMS=-27.6 dB, HF(>2.5k)=-78.5 dB [OK]
  part_02: RMS=-25.7 dB, HF(>2.5k)=-83.1 dB [OK]
  part_03: RMS=-26.9 dB, HF(>2.5k)=-81.8 dB [OK]
  part_04: RMS=-29.7 dB, HF(>2.5k)=-95.7 dB [OK]
  part_05: RMS=-30.0 dB, HF(>2.5k)=-84.9 dB [OK]
  part_06: RMS=-28.5 dB, HF(>2.5k)=-98.3 dB [OK]
  part_07: RMS=-29.0 dB, HF(>2.5k)=-84.8 dB [OK]
  part_08: RMS=-29.0 dB, HF(>2.5k)=-82.2 dB [OK]
SEAMS:
  seam part_01->part_02 f=1675 (55.83s) [CONT(w2_camp)]: diff=3.59
  seam part_02->part_03 f=3715 (123.83s) [CONT(w3_river)]: diff=28.68
  seam part_03->part_04 f=5560 (185.33s) [CONT(w4_farms)]: diff=1.01
  seam part_04->part_05 f=7744 (258.13s) [CONT(w4_farms)]: diff=36.33
  seam part_05->part_06 f=9448 (314.93s) [CONT(w5_citadel)]: diff=75.04
  seam part_06->part_07 f=11459 (381.97s) [WHIP(w5_citadel->w5_citadel)]: diff=58.43
  seam part_07->part_08 f=13342 (444.73s) [CONT(w4_farms)]: diff=63.33
```

| Metric | Measured | Reference Target | Status |
|---|---|---|---|
| `y50` | `0.416` | `0.500 +- 0.140` | `PASS` |
| `y99` | `0.942` | `0.950 +- 0.080` | `PASS` |
| `y5` | `0.117` | `0.160 +- 0.120` | `PASS` |
| `c50` | `18.668` | `34.000 +- 11.000` | `WARN` |
| `hasler` | `66.099` | `76.000 +- 18.000` | `PASS` |
| `vig` | `0.851` | `0.820 +- 0.160` | `PASS` |
| `sb` | `16.506` | `-5.000 +- 9.000` | `WARN` |
| `lp1` | `9.565` | `15.000 +- 9.000` | `PASS` |

Summary: `6/8 PASS`, `2 WARN`

## 2. Auto-Diagnosed Parameter Upgrades for Video N+1
- **`c50` (`18.668` vs `34.000`):** Adjust GradeEffect sat mids (~1.14) and diffuse earth saturation so lit chroma sits cleanly at 30-38.
- **`sb` (`16.506` vs `-5.000`):** Warm GradeEffect shadow tintS slightly toward reference violet-warm balance (`b* ~ -5`).

## 3. Craft Audit & Next-Video Action Items (`0.0 - 10.0` — Complete Visual Check)
| Craft Area | Focus Dimension | Score `/10` | Observed Strength | Automatic Upgrade Carried to `longform/` |
|---|---|---|---|---|
| **01 Dual Camera & Retention** | Continuous tracking, `whip_pan`, zero holds, hooks | `?/10` | | |
| **02 Worlds, Lighting & Shade** | Multi-world mood arcs, horizon grounding, violet shade | `?/10` | | |
| **03 Anti-Plastic Sets & Props** | Zero toy cones, open shelf cavities, organic rock/flora | `?/10` | | |
| **04 Characters & Seam Parity** | `NOINK = 3` actors, expressive acting, `actors[]` handoffs | `?/10` | | |
| **05 `1080p` Optics & Grade** | `min(w,h)/1080` ink thickness, bokeh, `y50`/`y99` | `?/10` | | |
| **06 Clean Filtered Foley & Packaging** | `audio/dsp.py` clean SFX, `-14.5 LUFS`, `.srt`, thumbs | `?/10` | | |

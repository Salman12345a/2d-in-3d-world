# Long-Form Per-Video Retrospective Template (`longform/memory/RETROSPECTIVE_TEMPLATE.md`)

Generated/updated automatically alongside `longform/scripts/longform_compare.py` (`longform/memory/retro_<proj>.md`) after every Long-Form film.

## Metadata
- **Project:** `<proj>`
- **Lighting Profile:** `<day | golden>`
- **Render Resolution & Continuity:** `<1920x1080 @ 30fps | N parts | planned whips + continuous seams>`
- **Audio Stats:** `<LUFS | LRA | Peak dBFS | SFX max HF >2.5kHz>`

## Quantitative Diff Summary (from `longform_compare.py` + `longform_qa.py`)
- Attach `out_longform/<proj>/qa/ref_compare_sbs.jpg`, `overview_16x9.jpg`, and `seam_boundaries.jpg`
- Summarize PASS / WARN metric table + auto-diagnosed parameter hints

## Craft Scoreboard (`0.0 - 10.0` Honest Audit)
| Craft Area | Focus Dimension | Score `/10` | Observed Strength | Automatic Upgrade for Video `N+1` |
|---|---|---|---|---|
| **01 Dual Camera & Retention** | Same-world smooth tracking, `whip_pan` transitions, zero static holds, hooks | `?/10` | | |
| **02 Worlds, Lighting & Shade** | Multi-world mood arcs, horizon grounding, violet shade, `lp1` floor | `?/10` | | |
| **03 Anti-Plastic Sets & Props** | Zero toy cones, open shelf cavities, boulders/flora, muted ground chroma | `?/10` | | |
| **04 Characters & Seam Parity** | `NOINK = 3` actors, expressive beats, secondary actor `actors[]` continuity | `?/10` | | |
| **05 `1080p` Optics & Grade** | `min(w,h)/1080` ink weight (`1.5–2.6%`), bokeh separation, `y50`/`y99` | `?/10` | | |
| **06 Clean Filtered Foley & Packaging** | `audio/dsp.py` clean stems (`hf>2.5k <= -35 dBFS`), `-14.5 LUFS`, `.srt`, thumbs | `?/10` | | |
| **Overall Reference Match** | Visual & metric parity vs `references/frames/` | **`?/10`** | | |

## Top Mandatory Rules Auto-Promoted Into `longform/`
1. ...
2. ...
3. ...

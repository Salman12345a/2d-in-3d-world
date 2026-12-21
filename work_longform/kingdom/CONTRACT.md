# Master Long-Form Contract & Retention Map — kingdom

Generated: 2026-12-20 23:47
Duration / Parts: `325.068 s` (`9753` frames across `5` parts)
Render Profile: `1920x1080 @ 30fps` (16:9 Full HD clean picture + `.srt`, Voice + Foley/SFX only)

## 1. Demand-Driven Multi-World Map (As Many Worlds As Script Needs)
Rule: **Same world -> 100% continuous shake-free Hero-follow (`WhipBlur = 0`). Shifting to a different world -> `5–7f` directional `whip_pan` + whoosh SFX (`evalWorldWhip`).**

| World ID | Module (`worlds/`) | Lighting Mood | Key Portals / Hero Landmarks | Narrative Role |
|---|---|---|---|---|
| `world_01` | `world_01_opening.ts` | `day / crisp morning` | Foreground peek + main hero zone | Cold hook & setup |
| `world_02` | `world_02_middle.ts` | `warm golden` | Connected road / gate / hall | Escalation & conflict |
| `world_03` | `world_03_climax.ts` | `dusk -> dawn` | Outer circular orbit plaza (`>= 4.5m`) | Climax & payoff |

## 2. Minute-by-Minute Retention, World Assignment & Handoff Ladder
Read `longform/VIEWER_RETENTION_GUIDE.md` before filling each minute:
| Part | Start | Frames | `worldId` | `transitionIn` (`continuous` / `whip_pan`) | Hook + Twist + Closing Question | Exact Handoff Out (`part_NN.endState`) |
|---|---|---|---|---|---|---|
| `part_01` | `00:00` | `0..2140` (`2141f`) | `world_01` | `continuous` | `TBD Open-Loop Hook & Framing` | `TBD endState` |
| `part_02` | `01:11` | `2141..3982` (`1842f`) | `world_01` | `continuous` | `TBD Open-Loop Hook & Framing` | `TBD endState` |
| `part_03` | `02:13` | `3983..5883` (`1901f`) | `world_01` | `continuous` | `TBD Open-Loop Hook & Framing` | `TBD endState` |
| `part_04` | `03:16` | `5884..7790` (`1907f`) | `world_01` | `continuous` | `TBD Open-Loop Hook & Framing` | `TBD endState` |
| `part_05` | `04:20` | `7791..9752` (`1962f`) | `world_01` | `continuous` | `TBD Open-Loop Hook & Framing` | `TBD endState` |

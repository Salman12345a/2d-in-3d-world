# Agent 02 (Long-Form) — Character Acting, Movement Choreography & Reference Parity (`longform/agents/02_character_acting.md`)

Learned directly by benchmarking `rich_vs_poor` generated clips (`parts 01..08`) frame-by-frame against `references/sheets/Astronauts_30fps_Contact_Sheets.pdf` (`1,836f`) and `references/sheets/Flying_Thunder_30fps_Contact_Sheets.pdf` (`1,772f`). Every Long-Form Minute Unit (`Part NN`) MUST follow these physical acting rules so 2D characters never look stiff, frozen, or passive.

---

## 1. Core Diagnosis (What Reference PDFs Do That Static Stills Miss)
1. **Reference characters act continuously inside every 1-second window (`24–36 frames`):**
   - **`Astronauts` (`f306–f340`, 1.1s):** In just 34 frames, all 3 visible characters move simultaneously — speaker leans & gestures toward clipboard, center listener squints -> rolls pupils upward (`lookY`) -> tilts head back in exasperation (`headTilt`), right listener shifts gaze & tilts prop!
   - **`Flying Thunder` (`f295–f329` & `f886–f920`):** Reactions execute a crisp **3-Beat Physical Arc** (`Anticipation -> Peak Spine Recoil + Squash -> Settled Hold`): Captain bends spine back `-15 deg`, bends knees (`squash`), throws head back, pops radial shock ticks + sweat drop -> wide panicked eyes!
2. **Never Freeze Standing Characters (`Zero-Statue Rule`):**
   - `PbrCastManager.sync(..., frame)` in `src/longform/pbr_base/pbr_actors.ts` now automatically drives continuous living `breathe`, staggered 3-frame `blink` (`~3–4s`), frame-synced syllabic `talk` mouth cycles (`frame`-linked even at `phase = 0`!), and conversational beat-palm `swing` on `"stand"`.
   - Even so, **static `mode: "stand"` across > 45 frames (`1.5s`) is banned** for active beat speakers! Cycle expressive `armMode` (`point`, `offer`, `refuse`, `count`, `smartGrin`, `cheer`, `reach`, `work`, `survey`, `scowl`, `beg`, `shock`, `despair`, `crouch`, `kneel`) synced to narration beats in `words.json`!

---

## 2. Expressive Motion Parameters (`ActorFrame` & `RoleActorFrame`)
Drive ALL of these cleanly — never leave side characters muted to `"stand"` + `"curious"`!

| Parameter | Range | Reference Lesson & Usage |
|---|---|---|
| `tilt` / `bodyTilt` | `-18..+18 deg` | Negative (`-10..-16`) for startle/recoil (`Flying Thunder f315`); Positive (`+8..+14`) for urgent lean-in or strain |
| `squash` | `-0.18..+0.18` | Positive (`+0.10..+0.16`) on landing, heavy exertion, or sudden shock knees-bend; negative (`-0.08`) on tall proud chest-lift |
| `headTilt` | `-15..+15 deg` | Nod beats on emphasis; head-back exasperation (`Astronauts f336`) paired with eye-roll |
| `look` & `lookY` | `-1..+1` each | 2-axis pupil gaze! Shift `look` from speaker <-> prop <-> viewer; use `lookY: -0.7` for upward eye-roll (`Astronauts f322..332`) |
| `expr` | `FACE` keys | Swap expressions dynamically within beats (`neutral -> shock -> gasp -> regretful / smirk / greedy / determined / strain / cry`) |
| `sweat` | `0..1` | Add during strain, panic, debt stress, or guilt (`sweat >= 0.4` renders comic brow drop) |
| `armMode` / `mode` | `BodyMode` | Never repeat one mode flatly: pair speech phrases with `point`, `offer`, `refuse`, `smartGrin`, `count`, `scowl`, `cheer` |
| `swing` / `wave` | `-1..+1` | Emphasize hand beat velocity & waving amplitude cleanly |

---

## 3. Walking, Spacing & Silhouette Clarity
1. **Real Stride Transfer (Zero Ice-Skating):**
   - Always pass distance-linked or `0.036 cycles/frame` `phase` (`walkPhase * 0.14`). `toon.ts` `bodyFront` drives alternating forward/back stride swing (`strideOff`) + vertical bounce (`bob`) + opposite arm swing (`1.35x`).
2. **Conversational Personal Space (`>= 1.25 m` Separation):**
   - Never walk Speaker A straight into Speaker B's ribs (`part4_farm` lesson). Stop walkers `1.25–1.60 m` apart, turn yaw smoothly (`~25–45 deg` toward listener), and step into reactive poses!
3. **Readability at Contact-Sheet Thumbnail Scale (`216x384`):**
   - **Zero Character Blur:** Keep `LensBlur` `cInf = 0` (`dofAt` never blurs foreground/midground/background characters!).
   - Keep hats, jawlines, beards, and hair domes open-stroked (`no forehead chord bars`, `no cheek chord lines`).
   - Use **3-angle depth (`Front / Side / Back`)** intentionally with camera orbits + foreground props (`crates`, `fences`, `tables`, `lamps`) passing across bottom corners for authentic 3D parallax.

---

## 4. Mandatory Motion Contact-Strip Check (Pre-Render Gate Addition)
Before launching a full 1080p render of any scene with character acting:
- Inspect **both** static stills (`composition/lighting/set enclosure`) **AND** at least **1 sequential `2-frame`-stepped contact strip (`12–18` frames across ~1 sec of dialogue/action)**!
- Verify across the sequential strip that:
  1. Mouth visibly articulates syllabic beats during speech,
  2. Hands/arms shift smoothly between expressive beats (`zero frozen statue holds`),
  3. Head/eyes blink, nod, or glance purposefully, and
  4. Feet stay grounded with crisp knee-lift & hip bounce during walks (zero overlap with walls, furniture, wells, or other actors).

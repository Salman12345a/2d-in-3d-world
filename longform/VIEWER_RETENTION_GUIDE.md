# Viewer Retention & Start-to-End Story Connection Guide (`longform/VIEWER_RETENTION_GUIDE.md`)

**Core Mission:** A viewer clicks a 10-minute YouTube video with skepticism during the first 15 seconds. Our job is to make every single minute feel alive, curious, emotionally grounded, and impossible to click away from—until the final frame lands with payoff.

Every coordinator (`00`), camera director (`01`), world/lighting artist (`02`/`03`), character rigger (`04`), and sound designer (`06`) MUST design each 1-minute part around this retention architecture **before writing TypeScript**.

---

## 1. The 0:00–0:45 Cold Hook (Preventing the Initial Drop-Off)
Never start a 10-minute video with a slow logo, static wide landscape, or "In today's story..." throat-clearing.
1. **Frame 0–90 (`0–3 s`) — Instant Motion & Curiosity Depth Peek:**
   - Start gliding smoothly past a blurred foreground object (`0.35x` focus distance—an iron gate, wagon wheel, glowing lantern, or half-open door) right into **active mid-motion behavior** (`Hero` digging, counting coins, gripping a letter, staring at an empty shelf).
2. **The Open-Loop Premise (`0–30 s`):**
   - Visually establish the **contradiction or central question** immediately (e.g., *Why is a rich man buying worthless cracked stone while everyone laughs?*).
   - **Rule:** Never reveal *how* the mystery resolves inside Minute 1. Plant a specific unanswered visual clue early.
3. **16:9 Screen Presence:**
   - Even in widescreen establishing shots, anchor the Hero + tactile story prop clearly inside the active frame (`[18%, 82%]` horizontal band) so viewers immediately read character intent via posture and eye-line.

---

## 2. Minute-by-Minute Open-Loop Escalation (Stopping the Minute 3–7 Sag)
In Shorts, 45 seconds carries itself. In a **10-minute video**, viewers leave the moment a minute feels repetitive, static, or "solved too early."

Treat each 1-minute part (`Part 01`..`Part 10`) as a **linked story baton** with 3 mandatory beats:

| Position Inside Part `N` (`~60s`) | Narrative & Visual Job | Concrete 3D Execution |
|---|---|---|
| **`0–12 s` Seamless Payoff of Part `N-1`** | Pay off or deepen the promise left at the end of the previous minute | Continuous camera follow from `part_{N-1}` handoff (e.g., entering the doorway we just approached) |
| **`12–48 s` New Complication / Texture** | Introduce a **new obstacle, character reaction, or spatial zone**—never circle the exact same room corner for 60s! | Move Hero physically to a new zone/room/prop (`courtyard -> workshop -> ledger table -> night lane`) with fresh camera altitude (`3/4` tabletop / eye-level / low looming angle) |
| **`48–60 s` Rising Hook Into Part `N+1`** | End the minute on a **mini-cliffhanger, realization, or impending arrival** | Slow push-in onto Hero's shocked brow or a half-revealed object/doorway -> handoff `camPos` + `heroPos` gliding straight toward `Part N+1`! |

> **Anti-Fatigue Pacing Rule:** No two consecutive minutes should share the **exact same camera height, lighting mood, AND location**. Shift either spatial zone, time-of-day warmth, camera elevation, or prop focus every 45–75 seconds!

---

## 3. Keeping the Audience Emotionally Connected to Characters
Because there is **zero music**, emotional pull relies 100% on **character acting**, **visual atmosphere**, and **crisp Foley storytelling**:

1. **Micro-Acting on Every Sentence Beat (`04_characters_rig`):**
   - Never leave characters stiffly standing facing forward while long narration talks about feelings.
   - Sync subtle **30-frame breath sway**, **eyebrow/blink reactions**, **head turns toward props**, **`8f` smooth `"crouch"` slumps** on despair/loss beats, and **prop holds** (lantern, coin pouch, rolled parchment, tool, teacup).
2. **Visual Subtext & Foreshadowing Props (`03_materials_set`):**
   - Put story clues physically inside the set **before** narration explains them (e.g., faint survey stakes along a dusty road in Minute 2 that become the King's Highway in Minute 8). Viewers feel smart noticing details and stay glued for the payoff.
3. **Environmental Mood Arcs (`02_world_lighting`):**
   - Smoothly evolve sky & light warmth across minutes (`crisp morning -> hot dusty noon -> tense amber dusk -> cozy lantern interior -> hopeful golden dawn`) across continuous zones or portal thresholds. Viewers *feel* time passing and stakes rising emotionally.

---

## 4. Audio & Foley Craft for 10-Minute Immersion (Voice + SFX Only)
Without music, **silence and crisp Foley** become your rhythm section:
1. **Respect Voice Pauses (`0.25–0.55 s` Gaps):**
   - Never bury key dramatic reveals under noisy overlapping SFX. Let a crisp **door latch click**, **heavy coin thud**, **wagon wheel creak**, or **cricket/wind breath** land cleanly in the `0.3s` pause right before/after a punchline sentence.
2. **Zone Acoustic Continuity Across Part Splits:**
   - Keep outdoor wind/birds vs indoor room-tone hearth/wood creak smooth across `Part N` -> `Part N+1` (`~150 ms` crossfade at minute boundaries inside `merge_longform.py` / full-timeline Foley mix) so audio feels like one continuous 10-minute film.
3. **Dynamic Contrast (Quiet Tension vs Bustling Payoff):**
   - Whisper-quiet close-up scenes (scratching pen on parchment, slow footsteps on flagstones) make bustling crowd/market/highway scenes feel 3x bigger later in the video.

---

## 5. Micro-Pattern Interrupt Checklist (Every 15–20 Seconds)
Across a 10-minute video (`600 s`), viewers expect a meaningful visual change roughly every **15–20 seconds** (`~3–4` visual shifts per 1-minute part):
- **Shift 1 — Scale Contrast:** Pull from a `10 m` wide scenic establish smoothly down to a `1.85 m` intimate character reaction or `1.5 m` object close-up (coins, empty bowl, cracked stone, glowing sign).
- **Shift 2 — Depth Wipe (Same World):** Glide smoothly behind a wagon wheel, tree trunk, or arched column (`cInf` foreground bokeh) to refresh visual momentum without cutting.
- **Shift 3 — Spatial Portal vs. World-Shift Whip:** Inside one world, glide continuously through open archways and streets (`continuous` Hero-follow). Whenever the story travels to a genuinely new setting (`village -> forest`, `harbor -> palace`), trigger a crisp **`5–7f` directional whip-pan + Foley whoosh** so the new environment lands as an exciting visual chapter jump!
- **Shift 4 — Tangible Story Prop Moment:** Give the audience **real objects to inspect** (`addBookProp`, `addDeskClutter`, `addRivetedCrate`, `addDetailedHouse`, hanging signs) — never 20 seconds of empty flat grass or blank plaster walls!

---

## 6. The Climax & Final 30 Seconds (Earn the Ending)
- **Peak Payoff (`Minute 8–9`):** Deliver the full revelation visually at high energy—camera rises or orbits smoothly around the transformed scene so every seeded clue from Minutes 1–7 clicks into place at once.
- **Resonant Final Shot (`Final 20–30 s`):** Avoid abrupt black cutoffs or generic "like & subscribe" pauses over frozen backgrounds. Pull gently back or rise above the **transformed opening location** (echoing Frame 0 now alive with light, people, and resolved purpose) while narration delivers the final lingering insight, then hold clean natural atmosphere for `1.0–1.5 s` fade/settle.
- **Pre-Publish Retention Self-Test:** Before exporting final `out_longform/<proj>/`, skim all 10 minutes of QA sheets (`longform_qa.py`) and ask honestly: *"If I mute the sound for any 30-second window, can I still tell what the Hero wants, feels, or discovers?"* If any minute goes flat or static -> upgrade camera blocking & props before shipping!

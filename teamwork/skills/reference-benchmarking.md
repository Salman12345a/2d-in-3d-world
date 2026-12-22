# Study references by the problem in the shot

Keep reference frames, contact sheets and comparisons private. Use the material in this checkout under `references/`. Study a principle, then apply it to an original action, design and composition. Read the whole matching sheet for context before judging an isolated pose.

## Find the relevant action

Open `references/sheets/shortNN_sheet.jpg` for scale, geography and lighting. Each overview skips intermediate motion. Check the PDFs for timing and `references/frames/shortNN_0060.jpg` or `_0180.jpg` for edge and material detail where available.

| Sheet | What to inspect | Question to ask of our shot |
|---|---|---|
| 01 · Storm at sea | Follow the liquid from pot to sea. The change from warm deck to deep blue storm gives the outcome scale. | Can the eye follow one material through a change of scale? |
| 02 · Race and betting room | The view moves from the betting window across the street to the course and back to the money. | Can we locate both endpoints before the action? |
| 03 · Town square | The overhead layout and close view of scratches on the button answer different questions. | Which one detail explains the layout? |
| 04 · Western duel | A waist-level detail, a low view down the street and the fall in the dirt separate trigger, action and result. | Do we see the cause before the impact? |
| 05 · Night counter and hospital | Pools of light pick out faces against cool streets. The bedside scene changes the emotional temperature. | Does local light direct attention through the doorway? |
| 06 · Scratch cards | One ticket becomes a room full of tickets, then a marked grid. Repetition reveals scale and logic. | Does repetition make the quantity readable? |
| 07 · Buried bell | A cutaway connects the bell to the person underground. Warm windows punctuate the blue night. | Would a cutaway make hidden cause and effect clear? |
| 08 · Ticket at the counter | The ticket survives changes of viewpoint, including an angle from inside a bin. | Can we identify the object from its reverse side? |
| 09 · Office | A clock, desk and corridor establish routine. Removing the work changes how the same room feels. | Does the set preserve evidence of the earlier routine? |
| 10 · Moving furniture | Close floor details and a wide room view establish how far the furniture has moved. | Can we see a difference from the same angle? |
| 11 · Bronze instrument | Detailed metal ornament catches the eye. An interior view connects the mechanism to a distant event. | Which mechanical connection needs actual geometry? |
| 12 · Cannon and ship | An impact changes the deck, sends splinters across the image and makes the crew react. | Which part moves last after the collision? |
| 13 · Pardon stall | The paper, seal and chest recur in different places. The audience can recognize the deal without a fresh explanation. | Does the same identifying mark survive the handoff? |
| 14 · Two kingdoms | Color separates the two sides, then a high view and a blueprint explain their relationship. | Can viewers distinguish sides with sound off? |
| 15 · Headache and pill | The same corridor changes meaning as alarm light spreads. Repetition becomes useful. | Does a change of light tell us what has changed? |
| 16 · Prize hall | Long aisles establish scale. A bright counter, a dark alley and a small lit hatch make the exchange readable. | Can we read the transaction within a large space? |
| 17 · Slot machine | A bill enters a slot. The view then moves inside the cabinet to explain what happens next. | Can the camera follow the consequence inside? |
| 18 · Tower drop | The falling pose, moving background, wrist display and replay each explain a different part of the fall. | Does a moving viewpoint explain speed or distance? |
| 19 · Elevator and audit | Small hand actions, a magnifier and repeated number patterns turn an abstract clue into visible evidence. | Can we recognize the clue on its second appearance? |
| 20 · Sleep experiment | A single overhead light, the hand, a ball and a plate carry an entire demonstration. | Which distracting shapes can we remove around contact? |

## Read motion at 30 fps

- `Flying_Thunder_30fps_Contact_Sheets.pdf` · inspect frames 301–330 for exchange and listener response, 811–840 for grip, lift and delayed inspection. Mark the first frame of each action. Look at the spacing between them.
- `Astronauts_30fps_Contact_Sheets.pdf` · inspect frames 31–45 for travel through a boundary, 301–340 for successive reactions and 581–600 for a face change that motivates a wider view.
- Compare the same *kind* of beat in the rehearsal using `scripts/short_action_qa.py`. Use the checks in `teamwork/skills/performance-direction.md`. Revisit before and after with identical frame labels. Avoid transplanting the timing of an unrelated action.

## Compare the look

Choose the nearest lighting family for each setting. Look for changes across a sequence, since a whole-video average can hide uniformly flat lighting. Read `references/reports/` for the measurement context. Use these as diagnostics and respect the active renderer. Soft PBR uses modeled edges, contact shadows and material contrast. The legacy two-tone renderer also uses world ink.

## Automated Side-by-Side Comparison (`learn_compare.py`)
1. Run:
   ```powershell
   python teamwork/scripts/learn_compare.py --video out/<proj>/<video>.mp4 --project <proj> --profile golden --qa-dir out/<proj>/qa
   ```
2. **Inspect `out/<proj>/qa/ref_compare_sbs.jpg` Locally:**
   Look at OUR stills on the left directly beside REFERENCE stills on the right and check:
   - Do darks look muddy/black-crushed compared to the pastel-rich graphic darks on the right?
   - Are sunlit character faces bright (`V >= 0.86`) and inside `[22%, 78%]` width (no border-sliced hats!)?
   - Are indoor walls warm & luminous instead of dull dark violet?
   - Is `WhipBlur` absent from spoken beats (`motion_smear` / Laplacian sharpness healthy)?

---

## Target Numeric Bands (Caption Band Masked)
| Dimension | Metric | Day | Golden | Night |
|---|---|---|---|---|
| Brightness | `Y' p50` | `0.571 ±0.06` | `0.516 ±0.06` | `0.243 ±0.05` |
| No Black Crush | `non-ink Y' p5` | `0.234 ±0.05` | `0.185 ±0.05` | `0.065 ±0.04` |
| Highlights | `Y' p99` | `0.967 ±0.05` | `0.955 ±0.05` | `0.800 ±0.12` |
| Lit Chroma | `C*ab lit p50` | `33.8 ±7` | `36.8 ±8` | `26.0 ±9` |
| Vividness | `Colourfulness` | `82.8 ±13` | `78.0 ±14` | `52.0 ±15` |
| Shadow Tint | `Shadow b*` | `-4.0 ±5.5` | `-5.8 ±6.0` (violet!) | `-33.1 ±10` |
| Edge Framing | `Vignette (corner/ctr)` | `0.856 ±0.09` | `0.754 ±0.10` | `0.461 ±0.12` |
| Ink Coverage | `Ink fraction %` | `2.3% ±1.0%` | `2.3% ±1.0%` | `2.2% ±1.2%` |
| Continuity | `Held >= 4f` / `Hard Cuts` | `0%` / `0` | `0%` / `0` | `0%` / `0` |

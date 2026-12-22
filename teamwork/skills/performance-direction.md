# Directing a readable performance at 30 fps

Use this in the storyboard, rig, environment and review passes. Paths start at the repository root. Timing examples below are starting points to fit to the supplied narration.

## Start with the hardest verb

Read `voice/<project>/words_clean.json` (`w`, `s`, `e` in seconds). Convert seconds to frames once. Use half-open intervals [start, end). For each pivotal action write one row before coding.

| Word and frames | Visible cause → consequence | Eyes, pose and contact | Witness or environment | Lens and light |
|---|---|---|---|---|
| Received, 641–654 | A marked parcel lands in the merchant's hands | Pupils lead chin, palms meet the grips, weight pulls shoulders down | Tag swings after the parcel stops | Keep both wrists and eyes above text, side light picks out the handle |
| Enormous, 661–669 | Reveal the volume of the shipment | Look out past the first box, then up | A second layer of cargo limits his space | Widen to show scale against his body, preserve screen direction |
| Problem, 721–729 | The same parcel meets resistance | Brace, stop, rebound, then look for another route | A neighboring object reacts a few frames later | Let us see what stopped it before moving to the face |

Use the observed event, not just the nearest noun. A single clear exchange can carry a line. A prop appearing, a static point or a change of expression alone rarely explains a transfer. For a conversation, the equivalent of contact is the precise moment the listener understands.

## Build the acting in layers

- Draw an original silhouette with one readable shape, one color accent and one identifying detail. Check front, both profiles and rear at thumbnail size. Align the hat, belt, carried object and foot line before a turn. Check the **canvas** edge as well as the screen edge.
- Key the eyes first. Try 2–4 frames before the head, then let the shoulders follow. Set `yaw` separately when using `lookAt`, or the whole body can turn toward the point and remove the sideways pupil offset. Hold a readable thought through a breath. Use a blink at a change of thought, clear of the payoff.
- Drive each channel on its own clock with `track([frame,value], …)`. Try winding up over 6–10 frames, a fast approach, compression on contact, a smaller overshoot, then a longer settle. The load changes stance and leverage. Keep feet on the supporting surface. A heavy object should take longer to recover from than a light one.
- Use `expr` for intent and `mouth` for articulation. Pass only the **actual speaker's** aligned words into `dialogueAt(f, words)`. It estimates rhythm. For a close-up, listen and key lip closures, open vowels and pauses by ear. Leave narration off the characters' lips. Give the listener a distinct delayed response. Avoid closed-eye expressions like `calm` when the audience needs to follow a glance.
- Sample `gaitAt(path, f, scale, loaded)` once. Use its x/z, yaw, mode, phase and scale together. A stationary carry still needs hand targets in stand mode. Check heel position against a floor seam on contact, mid-stance and lift. The calibrated stride assumes a side-on walk. Front, oblique, acceleration and stop poses need visual checks.
- Set `view` and `facing` explicitly for hero keys that must render identically after a seek. Profiles use +1 for screen right and −1 for left. The three drawings are discrete. Stage the in-between with torso rotation, passing silhouette and follow-through. Scrub both directions. If a change still pops, draw the missing angle or change the blocking.

## Make the world participate

1. Choose one persistent prop ID and an asymmetric identifying mark. Give it a single position and rotation function of frame. Transform its local handles with the **same** transform for `ActorFrame.hands` and for the mesh. Rehearse approach → shared grip → release → load settles. A transfer should have a frame where both parties support it.
2. `hands: [screenLeft, screenRight]` takes two world points, replacing the built-in drawn prop. The renderer projects onto a 600×1000 card, soles at 975. Use `cardPoint` to check margin and arm length. Aim within x 45–555. Restage if arms stretch, pass through the box, reverse slots or fall behind the surface. Screen projection cannot solve physical occlusion. Put handles just beyond the silhouette. For one-handed work key the free wrist too.
3. Stage depth by function. Use a near edge for occlusion and parallax, an uncluttered action plane, and a readable destination or witness farther back. Put expensive relief on things the camera can approach. Show the latch, seam, fastener and cast shadow that explain the action. Keep walls and horizons complete through the move.
4. Let the force travel. Try a short lid rattle, a swinging tag that lags, a witness pulling back, or a displaced stack. Pick the one the viewer can read. Trigger from the impact frame and decay to rest. Preserve the changed state when the camera returns. Sync Foley to that same event.
5. Sketch a value progression for the sequence. Choose a motivated source and a quiet patch behind each face. Anchor `keyOverrideAt` to the window or lamp as the camera moves. Separate adjacent planes through warm and cool light, edge highlights and cast shadows. Check a grayscale thumbnail and the brightest practical for clipping. Move the source or actor before global grading.

## Let the camera reveal information

Show geography before a fast detail. Start at the height of the object to show force, widen to show the obstacle, then move closer to see the decision. Choose moves because the viewer needs new information. Follow the continuous filming guide for connected spaces. When a cut is intended, evaluate camera keys **and** focus on separate shot-local arrays, so a distant next key cannot bend the current spline. On shared depths use `cInf: 0`. Inspect the first and last frames of each shot, fast midpoints, and the actual caption overlay. Reserve whip blur for brief silent transitions.

## Review the evidence

First view the rehearsal muted without captions at normal speed. Then inspect 6–10 key stills across the sequence and strips for each risky action. For example, from the root run

```powershell
python scripts/short_action_qa.py out/competitors/competitors_2k.mp4 out/competitors/qa/action --at 641 704 721
```

For an excerpt starting at story frame 608, pass `--origin 608`. Frame labels stay in story time. Review ±3 frames at every impact and the wider 2-frame sequence. Then watch with captions and voice. Record pass, fail or untested with frame evidence for each applicable item.

| Check | Evidence |
|---|---|
| **Critical · comprehension** | With text hidden, a viewer can name the cause, action and resulting change. |
| **Critical · continuity** | Grips, costume, feet and prop ownership persist through contact, release and turns. |
| **Critical · visibility** | Eyes and decisive contact are sharp and readable in the final crop, clear of text. |
| Thought | Gaze precedes the decision and a listener or witness responds when present. |
| Face | Brows, eyes and mouth support distinct beats. Speech closes during pauses. |
| Weight | Brace, force, overshoot and recovery differ with the load. |
| World | A physical consequence persists after the gesture. |
| Depth | Foreground, action plane and destination separate during motion. |
| Light | A motivated source models the subject against a quieter background. |
| Camera | Every move reveals information without a jump or unmotivated blur. |

For the 90% goal use nine evidenced passes out of ten **as an internal review target**. All three critical checks must pass. An untested item is still open. For an inapplicable item record why and exclude it from the denominator. Repair the earliest broken cause first and recheck the same frames. Technical QA and the side-by-side comparison are separate checks. They cannot infer acting quality.

## Reproduce the shipment rehearsal

This example uses a tossed fruit crate and two carts to show the loss of space. Inspect the approaching crate at 635, grip at 645, knees at 650, reveal at 686, collision at 721, airborne orange at 731 and landing at 743. A single actor demonstrates the catch. Test a transfer separately when two people share a prop.

Use an unused rehearsal folder under ignored `out/`. These commands render a silent 540×960 picture test. Set TEMP and TMP to the studio render drive on Windows. The empty public directory avoids bundling unrelated media.

```powershell
$env:TEMP = "D:\remotion-tmp"
$env:TMP = $env:TEMP
$trial = "out/shipment-rehearsal"
New-Item -ItemType Directory -Force -Path "$trial/empty" | Out-Null
node node_modules/typescript/bin/tsc scripts/test_short_performance.ts --strict --target ES2022 --module commonjs --skipLibCheck --outDir "$trial/test-js"
node "$trial/test-js/scripts/test_short_performance.js"
node node_modules/@remotion/cli/remotion-cli.js render src/shorts_pbr/examples/shipment/index.tsx ShipmentStudy "$trial/study.mp4" --public-dir="$trial/empty" --gl=angle --concurrency=2 --codec=h264 --crf=15
python scripts/short_action_qa.py "$trial/study.mp4" "$trial/qa" --origin 608 --at 645 686 721 743
```

To review with sound, use the same 174 frames from `voice/competitors/voice.wav` starting at 608/30 seconds. Offset the subtitle clock by 608 frames before applying `captions_2k.ass` and return the video clock to zero afterward. The catch, cart stops, collision and bounce need new Foley at the rehearsal's timing.

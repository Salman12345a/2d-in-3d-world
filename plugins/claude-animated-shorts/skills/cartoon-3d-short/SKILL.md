---
name: cartoon-3d-short
description: Direct, build, improve or audit original 9:16 Shorts with expressive 2D cartoon actors in procedural Three.js worlds using this repository's Remotion pipeline. Use for reference-led story animation, staging, character acting, prop contact, camera moves, Shorts finishing, post-render learning and viewer feedback. Keep Blocky and long-form projects on their own workflows.
---

# Direct a cartoon Short

Work from the repository root. Read `teamwork/RULES.md` and `teamwork/skills/performance-direction.md` before staging. Use `teamwork/skills/reference-benchmarking.md` to choose private study sheets for the actual problem. Never include reference media in deliverables. Design original casts, places, dialogue and shots.

For production, read `teamwork/skills/popcorn-production.md` and the automatically refreshed `teamwork/skills/learned-direction.md`. Adapt only the relevant techniques to the new story. For audience screenshots, use the feedback section of `teamwork/skills/self-improvement-loop.md` and retain the published cut's identity.

1. **Choose the right path.** For a review, inspect the exported frames, word timings and the composition's actual imports. For a new Short, follow `src/videos/competitors/Competitors.tsx` → `src/shorts_pbr/index.ts` → `src/longform/pbr_base/`. Use the existing engine when editing another style. For the original Bridge two-tone treatment, see [legacy look settings](references/bridge-look.md) and `templates/bridge/`. For a standalone installation, use the matching Best Version checkout for the PBR engine and teamwork guides.
2. **Lock the voice and the visible story.** Use the supplied voice and transcript, preserve word times, and avoid unsolicited scripts or TTS. For each decisive verb identify who initiates, what moves, what resists, who notices and what visibly changes. Identify the riskiest few seconds.
3. **Rehearse that action first.** Stage a small original passage at 30 fps with final framing, light and caption clearance. Use the shared rig and a single transform for each handled object. See `src/shorts_pbr/examples/shipment/index.tsx` for an isolated rehearsal. Keep this separate from previous exports.
4. **Watch it muted at phone size.** Cover captions. Name the action and consequence from the pictures. Inspect the 1-frame impact and 2-frame acting strips from `scripts/short_action_qa.py`. Fix any failed critical check in the direction guide and repeat on the same frames. Carry the proven choices into the other beats.
5. **Finish only the requested scope.** For a full production, register the composition in `src/Root.tsx`, run the pre-render gates, preserve old cuts, then render at 1440×2560 and 30 fps. Use the user's original voice, timed synthesized Foley, music only when called for, and highlighted English captions. Check the encoded result, thumbnails and post text per studio rules. Keep review sheets private.

6. **Run the learning review on every final.** Use `teamwork/agents/08_learning.md` and `teamwork/skills/self-improvement-loop.md`. Check for the final's review record after muxing. For a new packager include the checked learning call after its final write. If absent, run `python teamwork/scripts/short_learning.py --project PROJECT --video FINAL.mp4 --profile day` with the actual slug, path, lighting profile and optional `--at` action frames. Inspect the evidence, preserve verified improvements for the owning roles and confirm the shared brief was refreshed. Keep auditions, silent picture passes and QA-only tasks out of the results.

Report what was actually rendered and inspected, frame numbers of remaining defects, and the next fix. A passing technical scan or a subjective checklist score cannot establish a percentage of visual similarity.

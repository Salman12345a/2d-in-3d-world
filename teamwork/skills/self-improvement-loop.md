# Review and improve every completed cartoon Short

## Automatic review

The six final mux paths run [Agent 08](../agents/08_learning.md) through `teamwork/scripts/short_learning.py` on the actual export. The review uses `short_qa.py`, the comparison functions in `learn_compare.py` and `short_action_qa.py`. It uses local Python, NumPy, OpenCV, Pillow, ffmpeg and ffprobe. No account access, service or timer is required. The renderer can stay offline.

For a new project, put the same checked call immediately after the final audio and caption mux. Copy the invocation from `scripts/finish_popcorn.py`, replacing the slug, output, lighting profile and event frames. For custom final exports run the following from the root, substituting the actual project details. Run this step yourself during production.

```powershell
npm run short:learn -- --video out/popcorn/popcorn_decoy_2k_v2.mp4 --project popcorn --profile day --at 450 647 1003 1146 1198
```

Use the dominant lighting profile, `day`, `golden` or `night`. Include story frames for critical handoffs, interruptions and reveals. The program finds the opening, ending, busiest and quietest second even without a beat list. Ignore silent Remotion picture passes, rehearsals, thumbnail-only jobs, `--skip-mux`, captions-only runs, Blocky and long-form work. The diagnostic scripts remain available for isolated tests.

- Each final gets private evidence in `out/<project>/learning/<first-16-hash-characters>/`. Open `report.md`, `comparison.md`, the reference pairs when available, at least two relevant numbered sheets and the 1f and 2f action strips. Keep all reference media private.
- A compact record in `teamwork/memory/shorts/<project>/<sha256>.json` stores the measured values. Identical files under the same project reuse a record. Use `--refresh` to remeasure after tool or timing changes. Revisions remain separate. Only the latest analyzed cut per project counts toward recurrence across the five most recent projects.
- [The current brief](learned-direction.md) is the shared, automatically updated part of all role instructions. Each new `team_sandbox.py create` contract includes a snapshot. For an existing contract, read the current brief directly. Keep handwritten production notes separate. If the check fails, rerun on the saved file. Do not rerender just to retry analysis.

## Creative review and durable improvements

The coordinator carries out the Agent 07 and 08 roles within the production session. Check the [performance rubric](performance-direction.md) on actual footage. Review the hook muted, follow the pressed, transferred or released object through contact, then listen to the mix, caption reading time and payoff. A motion statistic includes changing captions and camera movement. It cannot establish that an actor is alive. Inspect warm and cool lighting separately.

Record the reviewed result in `teamwork/memory/retro_<project>.md` and the durable decisions in `LEARNING_LOG.md`. Preserve older signed reviews. Include exact frames, what worked, what failed, the change and its recheck. Record the six craft scores as editorial judgments only. Add confirmed improvements to the relevant manual, skill or tested helper as part of the same task. Avoid rewriting unrelated manuals, altering thresholds to improve a score, or converting an untested suggestion into a universal rule. For the next brief select up to three relevant tests. Start with [the Popcorn example](popcorn-production.md).

## Audience feedback after publication

When the user supplies screenshots or an export, identify the published cut. Copy the measured fields into a local JSON file under ignored `out/<project>/`. Include the full `sha256` from the record, `minutes` since publication and whichever numeric fields are visible. Optional fields are `views_approx`, `engaged`, `likes`, `shares`, `avg_seconds`, `stayed_pct`, `swiped_pct`, `feed_pct`, `search_pct`, `browse_pct` and `other_pct`. Supply percentages in percentage points. Omit unknowns. For a real time series add `retention` as ascending pairs of elapsed seconds and percentage watching. Replays can exceed 100%. Keep unrelated image text, channel identifiers and personal data out of the records.

Repeat the same review with `--feedback out/<project>/snapshot.json`. It checks the hash and updates the brief without re-encoding. New windows preserve previous observations. The largest adjacent decline, when available, selects an interval for visual review. Examine sampling intervals and preceding beats. A decline alone does not identify the cause. A pending curve, total view count, average duration and feed discovery share cannot yield an exit timestamp. See [YouTube's performance definitions](https://support.google.com/youtube/answer/12220281?hl=en).

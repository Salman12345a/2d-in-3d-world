# Milo and the forgotten card

The final supplied recording runs 62.990 seconds. It supersedes the shorter draft. The 30 fps timeline runs 1,890 frames. The first frame is 0. Frame 1,890 is the exclusive end. See the [transcript](../../../voice/milo/Transcript.txt) and [verified production research](../../../next_video_inputs/starbucks-card/Production.md).

## Editing

- [story.ts](story.ts) controls the camera, dialogue, acting, grip targets and scene boundaries. The opening alternate uses the same performance.
- [worlds.ts](worlds.ts) activates one set at a time. [kitchen.ts](kitchen.ts) includes the normal kitchen, a view through the drawer crack and a close view of the floor. [places.ts](places.ts) contains the living room and café. [vault.ts](vault.ts) illustrates the accounting. The illustrative chart has no measured series.
- [kit.ts](kit.ts) constructs reusable props, materials and signs. The card and the banknotes use shared placement functions with the actors. Check the front of a prop against its grip at full resolution when changing size or angle.
- [Finish](../../../scripts/finish_milo.py) builds the timed Foley, word highlights and audio mix. It expects the full-range JPEG-based silent master. [Package](../../../scripts/package_milo.py) uses that same caption-free input for covers and writes the subtitle file and posting text. The project uses an original cartoon depiction of a fictional family. Links in the post give the fiscal year and the geographic scope of the card terms.

## Picture timeline

| Frames | Location | Action |
| --- | --- | --- |
| 0–239 | Kitchen | Frantic search, two-dollar offer and refusal |
| 240–315 | Living room | Christmas gift opens |
| 316–364 | Café | Original balance |
| 365–399 | Kitchen | Milo tosses the card |
| 400–449 | Drawer interior | The gold corner slips behind the rail |
| 450–502 | Kitchen | Milo lets it go |
| 503–659 | Living room | Calendar and newspaper |
| 660–913 | Kitchen | The bet, handshake and drawer crash |
| 914–1033 | Kitchen floor | Fork, batteries and card |
| 1034–1095 | Café | The return scan |
| 1096–1550 | Illustrated vault | Two guesses, fiscal 2025 revenue and breakage |
| 1551–1889 | Café | No expiry, reader reveal and payment |

## Rebuilding

From the project root on the studio machine, use a fresh path for the picture. Generate the word timings only for the original recording with the cached local model. A different recording requires realignment and new manual checks of the word indices. The approved timings and decoded voice are already in the project.

```powershell
$env:TEMP = 'D:\remotion-tmp'
$env:TMP = $env:TEMP
$env:MILO_ALT = '0'
$picture = 'out/milo/picture-v2.mp4'
node node_modules/typescript/bin/tsc --noEmit
node scripts/render_milo.cjs $picture 1080 0-1889 2
python scripts/package_milo.py $picture
python scripts/finish_milo.py $picture
```

The last command runs the automatic cut review. Check the [review record](../../../teamwork/memory/retro_milo.md) for the delivered version. Before replacing covers or posting text for another release, archive the previous ones.

# Master Multi-World Contract & Retention Map — `ancestors`

Generated: 2026-12-03
Audio Duration / Parts: `332.36 s` (`9,971` frames across `6` parts)
Render Profile: `1920x1080 @ 30fps` (16:9 Full HD, clean picture + `subtitles.srt`, Voice + Foley/SFX strictly — zero music)

## 1. Demand-Driven Multi-World Map (`src/longform/ancestors/worlds/`)
Rule: **Same world -> 100% continuous shake-free Hero-follow (`WhipBlur = 0`). Shifting world -> `6f` directional `whip_pan` (`evalWorldWhip` + subtle whoosh SFX).**

| World ID | Module | Lighting Profile | Landmarks & Script Role |
|---|---|---|---|
| `w1_modern` | `world_01_modern.ts` | `day` -> dim flicker `twilight` | Modern bedroom, digital alarm, swinging empty fridge, oak desk AI prism, hour wall (`8/12/16`) |
| `w2_camp` | `world_02_camp.ts` | Crisp morning `day` <-> warm firelit `golden` | Branch-and-hide shelter, central campfire, woodland foraging trail, drying creek, sharing hearth |
| `w3_hunt` | `world_03_hunt.ts` | High heat `golden` | Savanna cliffs, crouched ambush boulders, startled gazelle herd, ankle-slip rock ridge |
| `w4_study` | `world_04_study.ts` | Warm bright `day` | Richard Lee expedition desk overlook + sunny Ju'hoansi clearing + `12–19 HRS` tally board |
| `w5_agta` | `world_05_agta.ts` | Humid `day` -> amber edge | Steep terraced crop hillside, wooden harvest crates, weary farm chores vs calm forest boundary |
| `w6_cave` | `world_06_cave.ts` | Daylight dig -> torch `golden` -> starry `twilight` | Grid-roped excavation trench, 3 perforated seashells, torchlit mammoth-ivory flute cavern & arch vista |

## 2. Minute-by-Minute Retention & Handoff Schedule
| Part | Time | Frames (`local` / `global`) | Worlds & Transitions (`continuous` vs `whip_pan`) | Retention Hook & Visual Drama |
|---|---|---|---|---|
| `part_01` | `00:00..00:52` | `1568f` (`0..1567`) | `w1_modern` (`f=0..1563`) -> outgoing whip half (`f=1564..1567`) | Cold hook past blurred coffee mug -> alarm shuts off -> lights fail & empty fridge -> `"losing control over our own time"` whip into morning world |
| `part_02` | `00:52..01:50` | `1737f` (`1568..3304`) | Incoming whip (`f=0..3` -> `w2_camp`) -> **100% Continuous Follow** (`f=4..1736`) | Waking under hide shelter -> crackling fire & playful kids -> foraging trail discovering berries, tracks, shrinking river -> afternoon return & `"remaining hours might be yours"` |
| `part_03` | `01:50..02:48` | `1726f` (`3305..5030`) | `w2_camp` (`continuous`) -> **whip (`f=234..240` `w2->w3`)** -> `w3_hunt` -> **whip (`f=1254..1260` `w3->w2` dusk)** | Empty morning food basket -> dry savanna stalk -> gazelle scatter & ankle injury slump (`8f` crouch) -> dusk limp -> **payoff: tribe walks out with warm food!** |
| `part_04` | `02:48..03:45` | `1715f` (`5031..6745`) | `w2_camp` (`continuous` firelit circle) -> **whip (`f=809..815` `w2->w4`)** -> `w4_study` | Dusk laughter around sharing fire -> whip onto Richard Lee notebook & stopwatch overlook -> glide into Ju'hoansi camp & `12–19 hrs/wk` reveal + closing cliffhanger (`"wasn't their only responsibility"`) |
| `part_05` | `03:45..04:40` | `1669f` (`6746..8414`) | `w4_study` (`continuous`) -> **whip (`f=493..499` `w4->w5`)** -> `w5_agta` -> **whip (`f=1283..1289` `w5->w6`)** | Cooking/tool-making/kids -> Agta terraced crop labor paradox (`farming = less leisure!`) -> whip straight onto crouching archaeologist brushing earth! |
| `part_06` | `04:40..05:32` | `1556f` (`8415..9970`) | `w6_cave` (`100% continuous` dig pit -> stone steps -> torchlit ivory cavern -> cliff arch vista!) | Perforated seashell #1, #2, #3 unearthed -> beaded shell ornament -> unbroken descent into glowing cave -> carved mammoth-ivory flute & player silhouette -> soaring final cavern-arch starry payoff |

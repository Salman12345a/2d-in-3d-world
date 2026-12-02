# Frame-synced SFX cue timings for "The Farmer and the Golden Goose" (1430 frames @ 30 fps = 47.6667 s).
import json

FPS = 30
TOTAL = 1430
DUR = TOTAL / FPS  # 47.6667 s
fr = lambda f: f / FPS

DOOR_SWEEP = fr(50)      # 1.67 s: continuous 3D glide sweeps across wooden barn threshold
CUT_EGG1 = fr(114)       # 3.80 s: discovers golden egg
WHIP_MARKET = fr(182)    # 6.07 s: whip-pan sweep toward market lane
CUT_SELL = fr(185)       # 6.17 s: market sell
CUT_FOOD = fr(210)       # 7.00 s: buys food
CUT_SLEEP = fr(237)      # 7.90 s: sleeps peacefully
CUT_EGG2 = fr(326)       # 10.87 s: next morning another egg
CUT_WEALTH = fr(408)     # 13.60 s: day after day grows wealthier
MORPH_WEALTH = fr(444)   # 14.80 s: arrow morphs into market gold pile
MANOR_GROW0 = fr(495)    # 16.50 s: rising manor & orchard bloom begins
CUT_HOUSE = fr(496)      # 16.53 s: poor hut -> manor transform
MORPH_MANOR = fr(536)    # 17.87 s: hut transforms into mansion
MANOR_GROW1 = fr(575)    # 19.17 s: rising manor flourish completes
WHIP_GREED = fr(592)     # 19.73 s: whip-pan glide into moody greed study
CUT_GREED = fr(592)      # 19.73 s: inside study, one egg isn't enough
THOUGHT_POP = fr(734)    # 24.47 s: mountain of gold thought cloud bursts in
CUT_RUSH = fr(822)       # 27.40 s: hourglass / why wait
KNIFE_DRAW = fr(868)     # 28.93 s: pulls knife/cleaver
KNIFE_GLINT = fr(947)    # 31.57 s: raises blade menacingly in barn
FEATHERS_START = fr(965) # 32.17 s: soft feathers begin drifting in barn rafters
CUT_AFTERMATH = fr(1004) # 33.47 s: tragic quiet aftermath (white cloth)
FEATHERS_END = fr(1030)  # 34.33 s: drifting feather whisper settles
TEAR_DROP = fr(1112)     # 37.07 s: tear falls
CUT_KNEEL = fr(1168)     # 38.93 s: kneeling in barn doorway
CUT_LESSON = fr(1260)    # 42.00 s: flashback contrast
MORPH_POOR = fr(1290)    # 43.00 s: mansion morphs back to hut
CUT_OUTRO = fr(1345)     # 44.83 s: walks defeated back into empty barn


def words(path="voice/greedy/words_clean.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

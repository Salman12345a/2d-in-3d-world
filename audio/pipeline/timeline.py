# Frame-synced SFX cue timings for "Two Men: Buckets vs Pipeline" (`pipeline`).
# 1742 frames @ 30 fps = 58.0667 s, synced to voice/pipeline/words_clean.json & CONTRACT.md.
import json

FPS = 30
TOTAL = 1742
DUR = TOTAL / FPS  # 58.066667 s
fr = lambda f: f / FPS

WHIP_1 = fr(192)         # 6.40s: Hook -> Zone A River Spring
SPRING_DIP = fr(240)     # 8.00s: Wooden bucket dips into crystal spring
UPHILL_HIKE = fr(350)    # 11.67s: Carrying heavy buckets uphill
PIPE_BOLT_1 = fr(400)    # 13.33s: Bolting first copper pipe segments
WHIP_2 = fr(436)         # 14.53s: Uphill -> Golden Village Square
COUNT_COINS = fr(475)    # 15.83s: Man A counting coin stacks
HAMMER_EVENING = fr(533) # 17.77s: Man B hammering until hands blister
CROWD_LAUGH_1 = fr(614)  # 20.47s: Villagers burst out mocking ("pipe vs fortune")
WHIP_3 = fr(738)         # 24.60s: Village -> Zone B Gate Valve Manifold
VALVE_TURN = fr(820)     # 27.33s: Man B spinning cast-iron gate valve open
PIPE_BURST = fr(888)     # 29.60s: Joint cracks & sprays pressurized water
CROWD_LAUGH_2 = fr(985)  # 32.83s: Everyone bursts out laughing
SAD_DRIP = fr(1048)      # 34.93s: Sitting beside broken pipe, empty pockets
REPAIR_START = fr(1197)  # 39.90s: Wrench tightening & copper repair collar sparkles
VALVE_OPEN_2 = fr(1240)  # 41.33s: Second opening attempt
PIPE_RUSH = fr(1285)     # 42.83s: Water rushing through pipe straight to village cistern
CISTERN_POUR = fr(1312)  # 43.73s: Crystal waterfall pours & villager shock sting
WHIP_4 = fr(1352)        # 45.07s: Village fountain -> Uphill Man A
STRUGGLE_WALK = fr(1385) # 46.17s: Man A struggling uphill under heavy yoke
SLEEP_COTTAGE = fr(1484) # 49.47s: Inside sunlit cottage sleeping peacefully + passive coin chute
FINALE_GLINT = fr(1625)  # 54.17s: System income chest overflowing shimmer


def words(path="voice/pipeline/words_clean.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

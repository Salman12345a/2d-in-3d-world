# Mirror of src/videos/freeze/story.ts timings for exact frame-synced SFX synthesis.
import json

FPS = 30
TOTAL = 1360
DUR = TOTAL / FPS  # 45.3333 s
fr = lambda f: f / FPS

FLASH = fr(150)
TRANS = fr(1258)

CHILL_START_T = 3.25
FLOOD_T = 8.05
SWALLOW_T = 9.55
PIPE_SEAT_T = 15.80
PUMP_ON_T = 17.20
ICE_START_T = 25.40
ICE_EXPAND_T = 28.40
ICE_JOIN_T = 31.15
DIG_SAFE_T = 34.40
SPLIT_WIPE_T = 39.85


def words(path="voice/freeze/words_clean.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

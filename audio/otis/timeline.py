# Mirror of src/videos/otis/story.ts timings for exact frame-synced SFX synthesis.
import json

FPS = 30
TOTAL = 1787
DUR = TOTAL / FPS  # 59.5667 s
fr = lambda f: f / FPS

FLASH = fr(186)

DEMO_SNAP_T = 16.40
DEMO_DROP0 = 16.85
DEMO_HIT_T = 18.76

MECH_BREAK_T = 32.10
MECH_LOCK_T = 33.78

AXE_CUT_T = 40.26
LIVE_DROP0 = 40.92
LIVE_STOP_T = 43.24


def words(path="voice/otis/words_clean.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

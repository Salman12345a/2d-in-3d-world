# Mirror of src/videos/fisher/story.ts timings for exact frame-synced SFX synthesis.
import json

FPS = 30
TOTAL = 1729
DUR = TOTAL / FPS  # 57.6333 s
fr = lambda f: f / FPS

FLASH = fr(326)
CATCH_10_T = 9.00
COOK_T = 11.50
SELL_1_T = 12.60
FEAST_T = 14.30
EMPTY_MORNING_T = 17.15

F2_SELL_T = 21.35
CHEST_COIN_T = 22.30
F3_IDEA_T = 28.40
BUY_GEAR_T = 31.78
CATCH_20_T = 34.45
FLEET_GROW_T = 37.90
OFFER_JOB_T = 42.90
FINALE_T = 51.80


def words(path="voice/fisher/words_clean.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

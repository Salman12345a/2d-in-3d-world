# Picture timeline mirrored from src/videos/tacoma/story.ts so every SFX & music cue lands on the frame.
import json

FPS = 30
TOTAL = 2059
DUR = TOTAL / FPS  # 68.6333... s
fr = lambda f: f / FPS

SNAP = 37.38
DROP0 = 37.85
DROP1 = 38.60
FLASH = fr(111)

SHOTS = {
    1: (0, 111, "day", "hook"),
    2: (111, 263, "day", "setting"),
    3: (263, 403, "day", "engineer"),
    4: (403, 525, "day", "waves"),
    5: (525, 647, "day", "seasick"),
    6: (647, 784, "day", "thrill"),
    7: (784, 952, "day", "flutter"),
    8: (952, 1085, "day", "leonard"),
    9: (1085, 1195, "day", "collapse"),
    10: (1195, 1276, "day", "bank_safe"),
    11: (1276, 1430, "day", "professor"),
    12: (1430, 1532, "golden", "flutter_golden"),
    13: (1532, 1700, "golden", "fan_demo"),
    14: (1700, 1806, "golden", "wing_plate"),
    15: (1806, 1941, "day", "truss_rule"),
    16: (1941, TOTAL, "day", "rebuilt_final"),
}

XFADE = {10: 6, 12: 8, 13: 8, 14: 8, 15: 8}


def shot_t(i):
    a, b = SHOTS[i][:2]
    return fr(a), fr(b)


def words(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

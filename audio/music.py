# Original playful 1940s march & flutter score for the Tacoma Narrows Bridge short.
import numpy as np
from dsp import SR, ns, rng, pan, place, dbg, make_ir, convolve_st, integrated, lp, hp
import instruments as I
import timeline as T

N = ns(T.DUR)
Q = 0.5

THEME = [
    (1, 0, 1, 82), (1, 1, .75, 82), (1, 1.75, .25, 84), (1, 2, 1, 86), (1, 3, 1, 82),
    (2, 0, 1, 77), (2, 1, .5, 79), (2, 1.5, .5, 81), (2, 2, 1, 82), (2, 3.5, .5, 77),
    (3, 0, .75, 79), (3, .75, .25, 81), (3, 1, .5, 82), (3, 1.5, .5, 79), (3, 2, 1, 87), (3, 3, .5, 86), (3, 3.5, .5, 84),
    (4, 0, 2, 84), (4, 3.5, .5, 77),
    (5, 0, 1, 82), (5, 1, .75, 82), (5, 1.75, .25, 84), (5, 2, 1, 86), (5, 3, 1, 89),
    (6, 0, .5, 87), (6, .5, .5, 86), (6, 1, .5, 84), (6, 1.5, .5, 82), (6, 2, 1, 81), (6, 3, .5, 82), (6, 3.5, .5, 84),
    (7, 0, .75, 86), (7, .75, .25, 84), (7, 1, .5, 82), (7, 1.5, .5, 81), (7, 2, 1, 79), (7, 3, 1, 84),
    (8, 0, 1, 82), (8, 1, .5, 77), (8, 1.5, .5, 74), (8, 2, 1, 70),
]
CHB = {
    1: ["Bb"] * 4, 2: ["F", "F", "Bb", "Bb"], 3: ["Cm", "Cm", "Eb", "Eb"], 4: ["F7"] * 4,
    5: ["Bb"] * 4, 6: ["Eb", "Eb", "F", "F"], 7: ["Gm", "Gm", "Cm", "F7"], 8: ["Bb"] * 4,
}
CH = {
    "Bb": dict(oom=(34, 41), pah=[53, 58, 62], hi=[58, 62, 65]),
    "F": dict(oom=(41, 36), pah=[53, 57, 60], hi=[57, 60, 65]),
    "F7": dict(oom=(41, 36), pah=[51, 57, 60], hi=[57, 60, 63]),
    "Cm": dict(oom=(36, 43), pah=[55, 60, 63], hi=[60, 63, 67]),
    "Eb": dict(oom=(39, 46), pah=[55, 58, 63], hi=[58, 63, 67]),
    "Gm": dict(oom=(43, 38), pah=[55, 58, 62], hi=[58, 62, 67]),
    "F#o7": dict(oom=(42, 42), pah=[54, 57, 60, 63], hi=[57, 60, 63]),
    "G#o7": dict(oom=(44, 44), pah=[56, 59, 62, 65], hi=[59, 62, 65]),
}
F = I.m2f

SECTIONS = [
    ("hook", 0.0, T.FLASH),
    ("setting", T.FLASH, 13.4),
    ("waves", 13.4, 26.1),
    ("tension", 26.1, 36.1),
    ("dropout", 36.1, 47.66),
    ("flutter_g", 47.66, 51.1),
    ("fan_demo", 51.1, 56.7),
    ("wing", 56.7, 60.2),
    ("finale", 60.2, T.DUR),
]


def swingb(b):
    fl = np.floor(b)
    fr_ = b - fl
    return fl + (2 / 3 if fr_ in (0.5, 0.75) else (1 / 3 if fr_ == 0.25 else fr_))


def theme(t_bar1, bars=range(1, 9), transpose=0, swing=False, late=0.0):
    ev = []
    for (b, beat, d, m) in THEME:
        if b not in bars:
            continue
        bb = swingb(beat) if swing else beat
        ev.append((t_bar1 + (b - 1) * 4 * Q + bb * Q + late, d * Q, m + transpose))
    return sorted(ev)


class Band:
    def __init__(self):
        self.tr = {}
        self.send = {}
        self.cues = []

    def track(self, name, send):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0, send=0.15):
        buf = self.track(name, send)
        place(buf, pan(x, p) if np.ndim(x) == 1 else x, t, g)


R = rng(1940)
_r = lambda: rng(int(R.integers(1 << 30)))


def oompah(b, t_bar, chords, vel=0.6, every=True, pah_vel=0.4, bounce=False):
    for beat in range(4):
        c = CH[chords[beat]]
        t = t_bar + beat * Q
        if bounce:
            lo = c["oom"][0] if c["oom"][0] >= 36 else c["oom"][0] + 12
            b.add("tuba", I.brass(F(lo), 0.2, vel, _r(), "tuba", scoop=-30), t, -0.1)
            b.add("tuba", I.brass(F(lo + 12), 0.16, vel * 0.85, _r(), "tuba", scoop=-45), t + Q / 2, -0.1)
        elif every or beat in (0, 2):
            m = c["oom"][beat % 2] if every else c["oom"][0 if beat == 0 else 1]
            b.add("tuba", I.brass(F(m), 0.3, vel * (1.0 if beat in (0, 2) else 0.88), _r(), "tuba"), t, -0.1)
        if every or beat in (1, 3):
            tb = t + Q / 2 if every else t
            for k, m in enumerate(c["pah"]):
                b.add("pah", I.brass(F(m), 0.15, pah_vel, _r(), "horn", scoop=-12), tb + 0.004 * k, 0.32 - 0.12 * k)


SN = {
    "light": [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 1, 1],
    "march": [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 1, 2, 0, 1, 0],
    "drive": [2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1],
}


def snare_bar(b, t_bar, pat, vel, steps=range(16), cres=0.0):
    for s in steps:
        v = SN[pat][s]
        if not v:
            continue
        t = t_bar + s * Q / 4
        vv = vel * (1 + cres * s / 16) * {1: 0.5, 2: 0.9, 3: 0.95}[v] * R.uniform(0.93, 1.05)
        b.add("snare", I.snare(vv, _r()), t + R.normal(0, 0.002), 0.05)


def roll(b, t0, t1, v0, v1, accent=None, at=None):
    for t, v in I.snare_roll(t0, t1, v0, v1, _r()):
        b.add("snare", I.snare(v, _r(), dur=0.14, buzz=True), t, 0.05)
    if accent:
        at = t1 if at is None else at
        b.add("snare", I.snare(accent, _r()), at, 0.05)


def melody(b, name, notes, vel, transpose=0, fn="glock", p=0.0):
    for (t, d, m) in notes:
        m = m + transpose
        if fn == "glock":
            x = I.glock(F(m), vel * R.uniform(0.92, 1.05), _r())
        elif fn == "fife":
            x = I.fife(F(m), d * 0.9, vel * R.uniform(0.94, 1.04), _r())
        elif fn == "vibes":
            x = I.vibes(F(m), vel * R.uniform(0.92, 1.05), _r(), dur=max(1.2, d + 0.8), damp=d + 0.35)
        else:
            x = I.musicbox(F(m), vel * R.uniform(0.92, 1.05), _r())
        b.add(name, x, t, p)


def build():
    b = Band()
    for name, send in [("fife", 0.16), ("glock", 0.22), ("tuba", 0.10), ("pah", 0.18), ("snare", 0.13),
                       ("cymbal", 0.16), ("stab", 0.16), ("timpani", 0.18), ("pad", 0.25), ("vibes", 0.26),
                       ("musicbox", 0.26), ("pluck", 0.18), ("brush", 0.12), ("triangle", 0.25)]:
        b.track(name, send)

    # ---- Hook (0 - 3.70 s) + flash button hit
    h = theme(0.0, bars=[1, 2])
    melody(b, "glock", h, 0.55, 12, "glock", -0.3)
    melody(b, "fife", h, 0.48, 0, "fife", 0.25)
    oompah(b, 0.0, CHB[1], 0.65, True, 0.4)
    snare_bar(b, 0.0, "march", 0.6, steps=range(16))
    roll(b, 2.5, 3.65, 0.25, 0.6)
    b.add("cymbal", I.cymbal(0.42, _r()), 0.0, 0.0)
    hook_cut = np.ones(N)
    a, z = ns(T.FLASH - 0.03), ns(T.FLASH + 0.015)
    hook_cut[a:z] = np.linspace(1, 0, z - a)
    hook_cut[z:] = 0
    for k in b.tr:
        b.tr[k] *= hook_cut[None, :]
    for m in [46, 53, 58, 62, 65]:
        b.add("stab", I.brass(F(m), 0.2, 0.78, _r(), "stab", scoop=-15), T.FLASH, (m - 56) / 20)
    b.add("tuba", I.brass(F(34), 0.25, 0.78, _r(), "tuba"), T.FLASH, -0.1)
    b.add("cymbal", I.cymbal(0.38, _r(), dur=1.2), T.FLASH, 0.0)
    b.cues.append((0.0, "hook tutti + flash stab"))

    # ---- Story march & waves (4.0 - 26.0 s)
    roll(b, 3.8, 4.18, 0.15, 0.45, accent=0.5, at=4.2)
    s0 = 4.2
    a18 = theme(s0, bars=range(1, 9))
    melody(b, "glock", a18, 0.42, 12, "glock", -0.3)
    melody(b, "fife", a18, 0.48, 0, "fife", 0.25)
    for bar in range(1, 9):
        tb = s0 + (bar - 1) * 2.0
        oompah(b, tb, CHB[bar], 0.56, bar >= 3, 0.38, bounce=tb >= 13.4)
        snare_bar(b, tb, "light" if bar <= 2 else "march", 0.42 if bar <= 2 else 0.54)
    # playful second chorus for thrill-seekers (20.2 - 26.0)
    a911 = theme(20.2, bars=[1, 2, 3])
    melody(b, "glock", a911, 0.48, 12, "glock", -0.3)
    for bar in (1, 2, 3):
        tb = 20.2 + (bar - 1) * 2.0
        oompah(b, tb, CHB[bar], 0.62, True, 0.42, bounce=True)
        snare_bar(b, tb, "march", 0.56)
    b.cues.append((4.2, "story march -> bouncing octaves on Galloping Gertie & thrill-seekers"))

    # ---- Tension climb (26.2 - 36.1 s), dead stop before collapse
    for bar, ch in enumerate(["F7", "F7", "F#o7", "Gm", "G#o7"]):
        tb = 26.2 + bar * 2.0
        oompah(b, tb, [ch] * 4, 0.65 + 0.03 * bar, True, 0.45 + 0.03 * bar)
        snare_bar(b, tb, "drive", 0.55 + 0.05 * bar, cres=0.35)
    roll(b, 34.8, 36.05, 0.4, 0.95)
    stop = np.ones(N)
    sa = ns(36.04)
    stop[sa:sa + ns(0.02)] = np.linspace(1, 0, ns(0.02))
    stop[sa + ns(0.02):] = 0
    for k in b.tr:
        b.tr[k] *= stop[None, :]
    b.cues.append((26.2, "tension climb -> dead stop on Minutes later"))

    # ---- Golden hour explanation + fan & paper (47.66 - 60.2 s)
    chords = [(47.66, 50.8, [46, 58, 62, 65]), (50.8, 53.8, [46, 55, 63, 67]),
              (53.8, 56.8, [41, 57, 60, 63]), (56.8, 60.2, [46, 58, 62, 65])]
    for ta, tb_, ms in chords:
        b.add("pad", I.pad([F(m) for m in ms], tb_ - ta, 0.48, _r(), att=0.4, rel=0.5), ta, 0.0)
    # musicbox flutter on the fan + paper analogy (51.1 - 56.7)
    for k in range(12):
        tm = 51.2 + k * 0.45
        m = [82, 86, 89, 86, 87, 91, 94, 91, 89, 93, 96, 94][k]
        b.add("musicbox", I.musicbox(F(m), 0.58, _r()), tm, 0.25 if k % 2 else -0.25)
    b.cues.append((47.66, "golden pad + musicbox flutter during fan & paper analogy"))

    # ---- Open-truss swung finale (60.2 - 68.6 s)
    tn = theme(60.2, bars=[1, 2], swing=True, late=0.02)
    tn += [(64.2, Q, 82), (64.7, Q * 0.5, 77), (65.2, Q * 0.5, 74), (65.7, Q, 70)]
    melody(b, "vibes", tn, 0.58, 0, "vibes", -0.2)
    walk = [46, 50, 53, 50, 41, 45, 46, 48, 46, 41, 46, 50, 53, 58, 46, 34]
    for k, m in enumerate(walk):
        t = 60.2 + k * Q
        if t < T.DUR - 0.6:
            b.add("pluck", I.pluck(F(m), 0.85, _r(), dur=0.8), t, -0.05)
            b.add("brush", I.brush(0.5 if k % 2 else 0.35, _r(), dur=0.38, swish=True), t, 0.1)
    for mm in [58, 62, 65, 70]:
        b.add("vibes", I.vibes(F(mm), 0.36, _r(), dur=0.75, damp=None, trem_depth=0.25), 67.85, 0.2)
    b.add("triangle", I.triangle(0.28, _r(), dur=0.6), 67.85, 0.3)
    end = np.ones(N)
    ea = ns(T.DUR - 0.25)
    end[ea:] = np.linspace(1, 0, N - ea) ** 1.5
    for k in b.tr:
        b.tr[k] *= end[None, :]
    b.cues.append((60.2, "swung vibes finale resolving on tried to fly"))
    return b


TARGET = {
    "fife": -3.0, "glock": -5.5, "tuba": -2.5, "pah": -7.5, "snare": -5.5, "cymbal": -11.0,
    "stab": -3.0, "timpani": -5.0, "pad": -3.5, "vibes": -2.0, "musicbox": -2.0, "pluck": -4.0, "brush": -13.0, "triangle": -15.0,
}


def render(b, ref=-20.0):
    hall = make_ir(1.5, 7, pre=0.018, hf=1.4)
    dry = np.zeros((2, N))
    wet_hall = np.zeros((2, N))
    levels = {}
    for k, x in b.tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        g = dbg(ref + TARGET.get(k, -6) - L)
        levels[k] = (round(L, 1), round(ref + TARGET.get(k, -6), 1))
        x = x * g
        b.tr[k] = x
        dry += x
        wet_hall += b.send[k] * x
    out = dry + 0.7 * convolve_st(wet_hall.mean(0), hall)
    out = hp(out, 30, 2)
    return out, levels

# Procedural SFX & ambience cues for the 1940 Tacoma Narrows Bridge short (Galloping Gertie).
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, bp, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal, hp)
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, group=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.cut = kind, p, extra, lpf, send, cut
        self.group = group or name
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _cut(gen, dur, fin, fout):
    def g():
        x, a = gen()
        return fades(x, fin, fout), a
    return g


def _flash(r):
    dur = 0.72
    y = G.whoosh(dur, r, 0.30, 500, 4200, 0.9, 0.09, 0.4)
    t = tt(dur)
    boom = np.where(t > 0.30, np.exp(-(t - 0.30) / 0.12) * np.sin(2 * np.pi * 62 * (t - 0.30)), 0) * 0.8
    return widen(y + boom, r, 12, 0.9), 0.30


def _cheer(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for v in range(20):
        kid = v % 5 == 4
        base = r.uniform(270, 340) if kid else (r.uniform(110, 165) if v % 2 else r.uniform(180, 245))
        scale = 1.25 if kid else (1.0 if v % 2 else 1.15)
        h = G.hurrah(r, base * r.uniform(0.97, 1.05), scale, kid)
        place(out, pan(lp(h, 4000, 1) * r.uniform(0.35, 0.9), r.uniform(-0.85, 0.85)), r.uniform(0.15, 1.6))
    env = np.interp(t, [0, 0.35, 1.0, max(1.2, dur - 0.8), dur], [0.0, 0.5, 1.0, 0.7, 0.0])
    out += G.applause(dur, r, 32, env) * 0.8
    return fades(out, 0.05, 0.4)


def _splashes(r):
    out = np.zeros((2, ns(2.8)))
    for k, (p, g, dt) in enumerate([(0.0, 1.0, 0.0), (-0.55, 0.78, 0.03), (0.5, 0.72, 0.05), (-0.3, 0.55, 0.07), (0.35, 0.5, 0.09)]):
        s = G.splash_big(r)
        if k:
            s = lp(s, 9000, 1)
        place(out, pan(s * g, p), dt)
    return out


def _golden(dur, r):
    n = ns(dur)
    x = G.breeze(dur, r, 0.75, 0.12, 700)
    x += st(lp(bp(colored(n, r, 0.8), 150, 1400, 1), 1200) * 0.32)
    x += pan(G.bird_chirps(dur, r, 0.35, "blackbird") * 0.05, -0.5)
    x += widen(G.crickets(dur, r, 3) * 0.008, r, 9, 1.0)
    return x


def _fan_hum(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    hum = 0.35 * np.sin(2 * np.pi * 118 * t) + 0.18 * np.sin(2 * np.pi * 236 * t)
    air = bp(colored(n, r, 0.6), 250, 1900, 1) * (0.75 + 0.25 * np.sin(2 * np.pi * 6.5 * t))
    return fades(st(hum * 0.15 + air * 0.55), 0.25, 0.25)


def _reel_whir(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    clicks = np.zeros(n)
    step = int(SR / 18)
    for k in range(0, n, step):
        clicks[k] = 0.5 * r.uniform(0.6, 1.0)
    y = bp(clicks, 900, 3400, 1) * 0.35 + 0.08 * np.sin(2 * np.pi * 180 * t)
    return fades(st(y), 0.2, 0.3)


def cues():
    C = []
    R = rng(1940)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ---- Ambience beds across the Puget Sound Narrows
    def amb_sound(dur, wind_g=1.0, water_g=0.5, birds=True, seed=1):
        def g():
            r = rng(seed)
            n = ns(dur)
            x = G.breeze(dur, r, wind_g, 0.16, 900)
            rv = bp(colored(n, r, 0.8), 160, 1700, 1) * water_g * (0.8 + 0.2 * smooth_noise(n, r, 0.3))
            x += st(rv)
            if birds:
                x += pan(G.bird_chirps(dur, r, 0.4, "sparrow") * 0.06, 0.5)
            x += pan(G.flag_flutter(dur, r) * (0.2 + 0.25 * wind_g), 0.25)
            return fades(x, 0.3, 0.4), 0.0
        return g

    add(Cue(0.0, "amb_hook", "hook gale wind + flags", _cut(amb_sound(3.7, 1.4, 0.4, False, 1), 3.7, 0.1, 0.15), -26, "bed", send=0.0))
    add(Cue(T.FLASH, "amb_day", "Puget Sound breeze + water (shots 2-6)", _cut(amb_sound(22.5, 0.85, 0.5, True, 2), 22.5, 0.3, 0.4), -29, "bed", send=0.0))
    add(Cue(26.1, "amb_gale", "Nov 7 42-mph gale howling across the Narrows (shots 7-9)", _cut(amb_sound(13.8, 1.7, 0.6, False, 3), 13.8, 0.3, 0.4), -24, "bed", send=0.0))
    add(Cue(39.8, "amb_bank", "post-collapse coastal water & breeze (shots 10-11)", _cut(amb_sound(7.9, 0.6, 0.9, True, 4), 7.9, 0.3, 0.4), -28, "bed", send=0.0))
    add(Cue(47.65, "amb_golden", "golden hour sunset breeze & park (shots 12-14)", lambda: (_golden(12.6, rng(5)), 0.0), -29, "bed", send=0.0))
    add(Cue(60.2, "amb_rebuilt", "sunny rebuilt open-truss bridge breeze (shots 15-16)", _cut(amb_sound(8.4, 0.55, 0.45, True, 6), 8.4, 0.3, 0.15), -29, "bed", send=0.0))

    # ---- Hook & Flash
    add(Cue(0.0, "hook_groan", "steel deck & cables twisting in hook",
            lambda: (G.chain_groan(3.5, rng(11), 0.65, 0.95, 24, 38, beats=[k * 0.5 for k in range(7)]), 0.0), -8, p=-0.2, send=0.18))
    add(Cue(T.FLASH, "flash_whoosh", "white flash transition into July 1940", lambda: _flash(rng(111)), -5, send=0.2))

    # ---- July 1940 opening cheers (shot 2)
    add(Cue(4.9, "crowd_cheer", "townsfolk cheering on Puget Sound banks", lambda: (_cheer(3.3, rng(22)), 0.0), -7, lpf=5000, send=0.32))

    # ---- Camera / transition whooshes
    for f, desc in [(263, "cut to Leon Moisseiff"), (330, "cut to 8-ft solid plate"), (403, "cut to wave side view"),
                    (525, "cut to cars on road"), (647, "cut to thrill-seekers"), (784, "cut to Nov 7 gale"),
                    (862, "whip to 45-deg twist"), (952, "cut to Leonard crawling"), (1085, "cut to snapping hanger"),
                    (1152, "cut to Puget Sound impact"), (1276, "cut to Prof Farquharson"), (1872, "cut to open truss")]:
        add(Cue(T.fr(f), "whoosh_cam", f"camera {desc}", (lambda r=rr(): (G.whoosh(0.55, r, 0.09, 320, 1900, 0.8, 0.16, 0.15), 0.09)), -11, send=0.12))

    for f, desc in [(1195, "xfade to bank"), (1430, "xfade to golden flutter"), (1532, "xfade to fan & paper"),
                    (1700, "xfade to solid plate wing"), (1806, "xfade to wind-tunnel sign")]:
        add(Cue(T.fr(f), "whoosh_xfade", desc, (lambda r=rr(): (G.whoosh(0.75, r, 0.30, 300, 1600, 0.9, 0.22, 0.1), 0.30)), -12, send=0.15))

    # ---- Wave creaks (shots 4-6) & 45-deg torsional steel groans (shots 7-8)
    for k in range(7):
        tm = 14.5 + k * 1.65
        add(Cue(tm, "wave_flex", f"bridge flexing in wave {k + 1}",
                (lambda r=rr(), a=min(1.0, 0.4 + k * 0.1): (G.deck_flex(r, a), 0.0)), -12, send=0.2, group="deck"))
    add(Cue(27.5, "twist_groan", "42-mph torsional steel groan climbing to SNAP",
            lambda: (G.chain_groan(T.SNAP - 27.5, rng(275), 0.5, 1.0, 22, 48, beats=[28.0 + k * 0.85 for k in range(11)], t0=27.5), 0.0),
            -6, p=-0.1, send=0.16))
    for tm in (T.SNAP - 0.35, T.SNAP - 0.18, T.SNAP - 0.06):
        add(Cue(tm, "steel_tick", "cable fatigue snap tick", (lambda r=rr(): (G.clink(r, r.uniform(2600, 3600), 0.1), 0.0)), -12, send=0.06, group="ticks"))

    # ---- Collapse (shot 9)
    add(Cue(T.SNAP, "hanger_snap", "suspender cable snaps", lambda: (G.bolt_snap(rng(3738)), 0.0), -1, send=0.18))
    add(Cue(T.DROP0 - 0.2, "span_rip", "center span tears loose", lambda: (G.timber_tear(rng(3785), 0.7), 0.0), -5, send=0.2))
    add(Cue(T.DROP1, "fall_air", "center span plunging through air",
            lambda: (G.whoosh(T.DROP1 - T.DROP0 + 0.08, rng(3800), T.DROP1 - T.DROP0, 200, 1300, 1.0, 0.05, 0.1), T.DROP1 - T.DROP0), -7, send=0.1))
    add(Cue(T.DROP1, "puget_splash", "massive Puget Sound splash", lambda: (_splashes(rng(3860)), 0.0), -1, send=0.18))

    # ---- Professor's 16mm camera reel (shot 11)
    add(Cue(42.8, "camera_reel", "16mm movie camera whirring", lambda: (_reel_whir(4.5, rng(428)), 0.0), -16, send=0.1))

    # ---- Golden hour fan + fluttering paper (shots 12-14)
    add(Cue(51.1, "fan_hum", "desk fan blowing paper strip", lambda: (_fan_hum(5.5, rng(511)), 0.0), -15, send=0.1))
    for k in range(5):
        tm = 52.8 + k * 0.72
        add(Cue(tm, "paper_flutter", "paper strip flipping in airflow",
                (lambda r=rr(): (G.whoosh(0.28, r, 0.14, 500, 2600, 0.75, 0.06, 0.08), 0.14)), -13, p=0.15 if k % 2 else -0.15, send=0.12, group="paper"))
    add(Cue(57.0, "plate_groan", "wing-twist steel plate groan",
            lambda: (G.chain_groan(2.8, rng(570), 0.65, 0.9, 26, 40, beats=[57.4, 58.2, 59.0]), 0.0), -8, send=0.16))

    # ---- Finale cheers on rebuilt bridge (shot 16)
    add(Cue(64.8, "finale_cheer", "cheer on open-truss finale", lambda: (_cheer(3.2, rng(648)), 0.0), -11, lpf=4200, send=0.3))

    return C


def render(v_ref, on_event=None):
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.02)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    valley = make_ir(1.1, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.55 * convolve_st(send, valley)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C

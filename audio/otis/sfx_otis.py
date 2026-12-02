# Physics-synthesized SFX cues for "Elisha Otis & The 1854 Safety Elevator" (voice + SFX only, zero unsolicited music).
import os
import sys
import numpy as np

import timeline as T

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dsp import (SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen,
                 make_ir, convolve_st, modal, colored, integrated, momentary_max, phase)
import sfx_gen as G

N = ns(T.DUR)


def _rope_strain(dur, r, pitch=145.0):
    n = ns(dur)
    env = np.sin(np.linspace(0, np.pi, n)) ** 0.7
    x = G.creak(dur, r, pitch * 0.85, pitch * 1.15, G.TIMBER, rough=0.14, noise=0.06)
    return st(x * env * 0.75)


def _axe_chop_snap(r):
    # crisp blade air slash -> rope fiber snap -> high twang
    who = G.whoosh(0.28, r, 0.16, 450, 3200, 0.7, 0.1, 0.25)
    t = tt(0.45)
    snap = G.bolt_snap(r)
    twang = np.exp(-t / 0.11) * np.sin(phase(220 * (1 + 0.5 * np.exp(-t / 0.02)))) * 0.45
    out = np.zeros((2, ns(0.65)))
    place(out, pan(who, -0.3), 0.0)
    place(out, pan(snap * 0.95, 0.0), 0.14)
    place(out, pan(twang, 0.05), 0.145)
    return fades(out, 0.002, 0.08)


def _metal_lock(r):
    # spring release boing + twin heavy iron pawls slamming into toothed ratchet rails!
    dur = 0.75
    t = tt(dur)
    spring = np.exp(-t / 0.14) * np.sin(phase(135 + 160 * np.exp(-t / 0.04))) * 0.65
    clangL = modal(dur, [(420, 1.0, 0.08), (890, 0.8, 0.05), (1680, 0.55, 0.03), (2950, 0.3, 0.015)], r)
    clangR = modal(dur, [(445, 1.0, 0.08), (920, 0.75, 0.05), (1740, 0.5, 0.03), (3050, 0.28, 0.015)], r)
    thump = lp(r.standard_normal(len(t)), 280, 2) * np.exp(-t / 0.045) * 1.4
    out = np.zeros((2, len(t)))
    place(out, pan(spring + thump, 0.0), 0.0)
    place(out, pan(clangL, -0.55), 0.005)
    place(out, pan(clangR, 0.55), 0.018)
    return fades(out, 0.001, 0.1)


def _ground_crash(r):
    dur = 1.4
    t = tt(dur)
    boom = np.exp(-t / 0.16) * np.sin(phase(62 * (1 + 0.4 * np.exp(-t / 0.015)))) * 1.9
    wood = G.wood_crack(r)
    dust = lp(bp(r.standard_normal(len(t)), 220, 2800, 1), 2400) * np.exp(-t / 0.28) * 0.9
    out = np.zeros((2, len(t)))
    place(out, st(boom + dust * 0.6), 0.0)
    place(out, widen(wood, r, 10, 0.8), 0.01)
    return fades(out, 0.001, 0.2)


def _hall_ambience(dur, r):
    n = ns(dur)
    out = np.zeros((2, n))
    # low airy crystal dome room tone + distant crowd murmur
    air = lp(bp(colored(n, r, 0.9), 120, 950, 1), 850) * 0.22
    out += st(air)
    for k in range(14):
        base = r.uniform(105, 225)
        b = G.babble(r.uniform(1.6, 3.0), r, base, 1.05, rate=3.8, active=0.65, fmax=2400)
        place(out, pan(lp(b, 1800) * 0.18, r.uniform(-0.85, 0.85)), r.uniform(0.0, max(0.5, dur - 2.5)))
    return fades(out, 0.15, 0.4)


def _crowd_gasp(r):
    out = np.zeros((2, ns(1.3)))
    for k in range(12):
        base = r.uniform(120, 260)
        w = G.whoa(r, base, dur=r.uniform(0.4, 0.65))
        place(out, pan(lp(w, 3200) * r.uniform(0.4, 0.85), r.uniform(-0.8, 0.8)), r.uniform(0.0, 0.25))
    return fades(out, 0.03, 0.25)


def _crowd_cheer(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for k in range(18):
        kid = k % 5 == 4
        base = r.uniform(270, 340) if kid else (r.uniform(115, 165) if k % 2 else r.uniform(185, 240))
        h = G.hurrah(r, base, 1.2 if kid else 1.05, kid)
        place(out, pan(lp(h, 3600) * r.uniform(0.35, 0.85), r.uniform(-0.85, 0.85)), r.uniform(0.05, 1.1))
    env = np.interp(t, [0, 0.25, 0.9, max(1.0, dur - 0.6), dur], [0.0, 0.6, 1.0, 0.7, 0.0])
    out += G.applause(dur, r, 30, env) * 0.75
    return fades(out, 0.04, 0.35)


def _brass_bell(r):
    t = tt(0.8)
    b = (np.sin(TAU * 1380 * t) * 1.0 + np.sin(TAU * 2765 * t) * 0.45) * np.exp(-t / 0.22)
    strike = bp(r.standard_normal(len(t)), 2000, 6000, 1) * np.exp(-t / 0.004) * 0.3
    return fades(pan(b + strike, 0.0), 0.001, 0.15)


def render(v_ref=-24.0):
    r = rng(1854)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(buf, t0, gain_db=-10.0, reverb=0.14):
        scale = dbg((v_ref + gain_db) - integrated(buf)) if np.isfinite(integrated(buf)) else 1.0
        s = buf * scale
        place(dry, s, t0)
        if reverb > 0:
            place(wet, s * reverb, t0)

    # Crystal Palace room ambience (gentle under speech)
    add(_hall_ambience(47.2, r), 0.0, gain_db=-21.0, reverb=0.10)

    # Beat 1 Hook: taut rope creak + tease chop + camera flash into Crystal Palace
    add(_rope_strain(2.8, r, 155.0), 0.9, gain_db=-13.5, reverb=0.18)
    add(_axe_chop_snap(r), 4.92, gain_db=-7.5, reverb=0.22)
    add(_metal_lock(r), 5.38, gain_db=-8.5, reverb=0.22)
    add(widen(G.whoosh(0.55, r, 0.25, 400, 3800, 0.85, 0.1, 0.35), r, 10, 0.85), T.FLASH - 0.18, gain_db=-8.5, reverb=0.15)

    # Beat 2-3 Freight Lift & Plunge Crash
    add(_rope_strain(3.8, r, 128.0), 11.4, gain_db=-12.5, reverb=0.18)
    add(pan(G.bolt_snap(r), 0.0), T.DEMO_SNAP_T, gain_db=-7.5, reverb=0.20)
    add(widen(G.whoosh(1.75, r, 1.1, 220, 1800, 1.1, 0.2, 0.55), r, 12, 0.9), T.DEMO_DROP0, gain_db=-9.5, reverb=0.15)
    add(_ground_crash(r), T.DEMO_HIT_T, gain_db=-5.5, reverb=0.28)
    add(_crowd_gasp(r), T.DEMO_HIT_T + 0.08, gain_db=-10.5, reverb=0.22)

    # Beat 4 Mechanism Explainers (tension creak + snap break + crisp lock)
    add(_rope_strain(2.2, r, 175.0), 27.6, gain_db=-13.0, reverb=0.14)
    add(pan(G.bolt_snap(r), 0.0), T.MECH_BREAK_T, gain_db=-8.0, reverb=0.16)
    add(_metal_lock(r), T.MECH_LOCK_T, gain_db=-6.5, reverb=0.18)

    # Beat 5 Live 1854 Demo: hoist creaks -> whip whoosh to assistant -> AXE CHOP! -> drop whoosh -> SUDDEN STOP LOCK! -> CHEER!
    add(_rope_strain(2.6, r, 140.0), 36.4, gain_db=-12.5, reverb=0.18)
    add(widen(G.whoosh(0.45, r, 0.2, 500, 2800, 0.7, 0.08, 0.25), r, 8, 0.8), 38.85, gain_db=-10.5, reverb=0.12)
    add(_axe_chop_snap(r), T.AXE_CUT_T - 0.14, gain_db=-6.0, reverb=0.22)
    add(widen(G.whoosh(0.95, r, 0.45, 320, 2100, 0.9, 0.12, 0.35), r, 10, 0.8), T.LIVE_DROP0, gain_db=-9.5, reverb=0.16)
    add(_crowd_gasp(r), T.LIVE_DROP0 + 0.06, gain_db=-10.5, reverb=0.20)
    # 42.1..43.1s sits completely quiet for dramatic suspense on "Then..."!
    add(_metal_lock(r), T.LIVE_STOP_T, gain_db=-5.0, reverb=0.26)
    add(_crowd_cheer(3.6, r), T.LIVE_STOP_T + 0.22, gain_db=-7.5, reverb=0.22)

    # Beat 6-7 Passenger Cab Ding & Skyline Crane Wind
    add(widen(G.whoosh(0.55, r, 0.28, 350, 2600, 0.85, 0.1, 0.3), r, 9, 0.85), 47.2, gain_db=-10.0, reverb=0.15)
    add(_brass_bell(r), 50.85, gain_db=-10.5, reverb=0.24)
    add(G.breeze(6.8, r, 0.85, 0.18, 1100), 52.8, gain_db=-16.5, reverb=0.10)
    add(widen(G.whoosh(2.2, r, 1.1, 180, 1400, 1.2, 0.3, 0.45), r, 12, 0.9), 53.3, gain_db=-12.0, reverb=0.16)
    add(_brass_bell(r), 58.05, gain_db=-12.5, reverb=0.35)

    ir = make_ir(rt60=0.85, seed=1854, length=0.95, hf=1.4)
    y = dry + convolve_st(wet, ir)
    return fades(y, 0.01, 0.05)

# Physics-synthesized SFX cues for "The Goose & The Golden Eggs" (Greedy short).
# Untouched voiceover timing + layered stereo SFX only (zero unsolicited music).
import os
import sys
import numpy as np

import timeline as T

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dsp import (SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen,
                 make_ir, convolve_st, modal, colored, integrated, phase)
import sfx_gen as G

N = ns(T.DUR)


def _goose_honk(r, alarmed=False, count=2):
    """Nasal formant-shaped goose honk ('honk-honk!')."""
    out = np.zeros((2, ns(0.85)))
    t0 = 0.0
    for k in range(count):
        d = 0.16 if not alarmed else 0.14
        pitch = (310 + k * 25) if not alarmed else (420 + k * 45)
        n = ns(d)
        t = np.arange(n) / SR
        f0 = np.full(n, pitch) * (1.0 + 0.14 * np.sin(np.pi * t / d))
        forms = G.vowel_track(n, [(0, "A"), (d * 0.4, "ae"), (d, "o")])
        amp = np.sin(np.pi * t / d) ** 0.7
        h = G.vox(f0, forms, amp, r, scale=0.88 if alarmed else 0.96, tilt=0.95, breath=0.22, fmax=4200)
        h = bp(h, 240, 3400, 1) * 0.9
        place(out, pan(h, 0.25), t0)
        t0 += d + (0.08 if not alarmed else 0.05)
    return fades(out, 0.004, 0.06)


def _magic_chime(r, asc=True, notes=4, base=880.0):
    """Sparkling golden discovery/magic shimmer bell arpeggio."""
    ratios = [1.0, 1.25, 1.5, 2.0, 2.5][:notes]
    if not asc:
        ratios = list(reversed(ratios))
    dur = len(ratios) * 0.085 + 0.95
    out = np.zeros((2, ns(dur)))
    for i, ratio in enumerate(ratios):
        f = base * ratio
        m = modal(0.85, [(f, 1.0, 0.28), (f * 2.0, 0.45, 0.15), (f * 3.01, 0.22, 0.08)], r)
        shimmer = hp(bp(r.standard_normal(len(m)), 2600, 7800, 1), 2400) * np.exp(-tt(0.85) / 0.12) * 0.22
        place(out, pan(m * 0.75 + shimmer, (i - (len(ratios) - 1) / 2) * 0.22), i * 0.085)
    return fades(out, 0.002, 0.18)


def _coin_trickle(r, n_coins=6, spacing=0.055):
    dur = n_coins * spacing + 0.38
    out = np.zeros((2, ns(dur)))
    for k in range(n_coins):
        f0 = 3200 + k * 190 + r.uniform(-90, 90)
        c = modal(0.24, [(f0, 1.0, 0.08), (f0 * 1.48, 0.55, 0.045), (f0 * 2.15, 0.28, 0.025)], r)
        c += hp(r.standard_normal(len(c)), 4200) * np.exp(-tt(0.24) / 0.002) * 0.35
        place(out, pan(c, r.uniform(-0.32, 0.32)), k * spacing)
    return fades(out, 0.001, 0.08)


def _gold_cascade(r, dur=1.6):
    """Overflowing coins / mountain of gold sparkle wash."""
    n = ns(dur)
    out = np.zeros((2, n))
    cnt = 26
    for k in range(cnt):
        tm = (k / cnt) * (dur - 0.35) + r.uniform(0, 0.04)
        f0 = r.uniform(2600, 5400)
        c = modal(0.22, [(f0, 1.0, 0.065), (f0 * 1.52, 0.5, 0.03)], r)
        place(out, pan(c * r.uniform(0.35, 1.0), r.uniform(-0.75, 0.75)), tm)
    return fades(out, 0.02, 0.22)


def _straw_rustle(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    nz = bp(r.standard_normal(n), 900, 4800, 1)
    env = np.sin(np.pi * t / dur) ** 0.9 * (0.6 + 0.4 * np.sin(TAU * 11 * t))
    return widen(fades(nz * env * 0.65, 0.02, 0.1), r, 8, 0.7)


def _clock_ticks(dur, r, bpm=120.0):
    """Crisp mechanical grandfather / pocket clock escapement ticks."""
    out = np.zeros((2, ns(dur)))
    step = 60.0 / bpm
    tm = 0.0
    k = 0
    while tm < dur - 0.1:
        f = 1950 if k % 2 == 0 else 1550
        tk = modal(0.06, [(f, 1.0, 0.008), (f * 2.2, 0.6, 0.004)], r)
        tk += bp(r.standard_normal(len(tk)), 1200, 5200, 1) * np.exp(-tt(0.06) / 0.0015) * 0.6
        # gently ramps intensity over duration
        g = 0.55 + 0.45 * (tm / max(0.1, dur))
        place(out, pan(tk * g, 0.18 if k % 2 == 0 else -0.18), tm)
        tm += step
        k += 1
    return fades(out, 0.01, 0.08)


def _sand_hiss(dur, r):
    """Hourglass fine sand trickle."""
    n = ns(dur)
    t = np.arange(n) / SR
    nz = bp(r.standard_normal(n), 3200, 8200, 1)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5
    return widen(fades(nz * env * 0.4, 0.05, 0.15), r, 8, 0.65)


def _knife_ring(r):
    """Sharp metallic blade gleam / draw."""
    dur = 0.75
    t = tt(dur)
    scrape = bp(r.standard_normal(len(t)), 2200, 7400, 1) * np.clip(t / 0.08, 0, 1) * np.exp(-t / 0.11) * 0.55
    ring = modal(dur, [(2850, 0.85, 0.18), (4620, 0.55, 0.11), (6950, 0.3, 0.06)], r)
    return pan(fades(scrape + ring, 0.002, 0.12), 0.15)


def _tension_swell(dur, r):
    """Dark low ominous rumble leading up to irreversible mistake."""
    n = ns(dur)
    t = np.arange(n) / SR
    env = (t / dur) ** 1.6 * np.clip((dur - t) / 0.06, 0, 1)
    sub = lp(colored(n, r, 1.5), 140, 2) * 0.8 + np.sin(TAU * 52 * t) * 0.5 + np.sin(TAU * 78 * t) * 0.25
    return widen(fades(sub * env, 0.08, 0.04), r, 9, 0.75)


def _dark_impact(r):
    """Heavy somber muffled thud when scene cuts to covered table."""
    dur = 1.2
    t = tt(dur)
    thud = np.exp(-t / 0.14) * np.sin(phase(62 * (1 + 0.5 * np.exp(-t / 0.015)))) * 1.6
    wood = modal(dur, [(135, 0.9, 0.11), (265, 0.55, 0.07)], r)
    wind = bp(colored(len(t), r, 1.1), 180, 900, 1) * np.exp(-t / 0.45) * 0.45
    return widen(fades(thud + wood * 0.7 + wind, 0.001, 0.25), r, 10, 0.8)


def _teardrop_plink(r):
    """Single poignant water/tear drop."""
    dur = 0.25
    t = tt(dur)
    f = 1350 * (1 + 2.4 * t)
    d = np.exp(-t / 0.035) * np.sin(phase(f))
    return fades(pan(d, -0.2), 0.001, 0.05)


def _bubble_pop(r):
    dur = 0.16
    t = tt(dur)
    f = 420 * (1 + 4.5 * np.clip(t / 0.08, 0, 1))
    p = np.sin(phase(f)) * np.exp(-t / 0.035)
    return fades(pan(p, 0.08), 0.001, 0.03)


def _cloth_rustle(r):
    dur = 0.45
    t = tt(dur)
    return widen(fades(bp(r.standard_normal(len(t)), 700, 3400, 1) * np.sin(np.pi * t / dur) ** 0.8, 0.02, 0.1), r, 7, 0.7)


def _sigh(r):
    dur = 0.65
    t = tt(dur)
    breath = bp(colored(len(t), r, 0.6), 300, 1400, 1) * np.sin(np.pi * t / dur) ** 1.1
    return fades(pan(breath, -0.05), 0.05, 0.15)


def _gravel_step(r, soft=1.0):
    """Subtle soft cobble/gravel footstep for outdoor road walks."""
    dur = 0.24
    t = tt(dur)
    heel = np.exp(-t / 0.026) * np.sin(phase(r.uniform(78, 108) * (1 + 0.12 * np.exp(-t / 0.01)))) * 0.55
    grit = np.zeros_like(t)
    for g_t in np.sort(r.uniform(0.008, 0.105, 14)):
        k = ns(g_t)
        m = modal(0.035, [(r.uniform(1100, 2600), 0.7, 0.005), (r.uniform(2700, 4200), 0.35, 0.003)], r)
        ln = min(len(m), len(grit) - k)
        if ln > 0:
            grit[k:k + ln] += m[:ln] * r.uniform(0.35, 0.9)
    crush = bp(colored(len(t), r, 0.4), 550, 3200, 1) * np.clip(t / 0.012, 0, 1) * np.exp(-t / 0.042) * 0.45
    return fades((heel + grit * 0.5 + crush) * soft, 0.002, 0.04)


def _manor_rise_flourish(r, dur=2.55):
    """Warm ascending harmonic chime flourish as manor & orchard bloom (f=495..575)."""
    n = ns(dur)
    out = np.zeros((2, n))
    notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66]  # G4-B4-D5-G5-B5-D6
    times = [0.08, 0.38, 0.72, 1.08, 1.38, 1.66]
    for i, (f, tm) in enumerate(zip(notes, times)):
        nd = 0.92
        tn = tt(nd)
        att = 1.0 - np.exp(-tn / 0.022)
        m = modal(nd, [(f, 0.9, 0.36), (f * 2.0, 0.35, 0.18), (f * 3.0, 0.14, 0.09)], r) * att
        air = hp(bp(r.standard_normal(len(m)), 2600, 6200, 1), 2400) * np.exp(-tn / 0.14) * 0.14
        place(out, pan(m * 0.72 + air, -0.35 + i * 0.14), tm)
    # Soft warm timber settle as manor walls rise around mid-bloom
    td = 0.35
    thump = lp(colored(ns(td), r, 1.4), 220, 2) * np.exp(-tt(td) / 0.09) * 0.55
    place(out, widen(thump, r, 10, 0.5), 1.32)
    return fades(out, 0.03, 0.28)


def _feather_flutter(r, dur=2.15):
    """Soft fluttering goose feathers drifting up into barn rafters (f=965..1030)."""
    n = ns(dur)
    t = np.arange(n) / SR
    # Soft wing-flutter pulses in first ~0.9s tapering into gentle feather air-drift
    flap_env = np.exp(-t / 0.65) * (0.55 + 0.45 * np.maximum(0.0, np.sin(TAU * 9.5 * t + 0.4 * np.sin(TAU * 1.8 * t))))
    burst = bp(colored(n, r, 0.35), 480, 3100, 1) * flap_env * (1.0 - np.exp(-t / 0.04))
    drift_env = np.clip((t - 0.15) / 0.35, 0, 1) * np.exp(-np.maximum(t - 0.55, 0) / 0.85)
    drift = bp(colored(n, r, 0.85), 950, 4400, 1) * drift_env * (0.65 + 0.35 * np.sin(TAU * 2.6 * t)) * 0.55
    return widen(fades(burst + drift, 0.04, 0.25), r, 11, 0.8)


def render(v_ref=-24.0):
    r = rng(2026)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(buf, t0, gain_db=-10.0, reverb=0.14):
        scale = dbg((v_ref + gain_db) - integrated(buf)) if np.isfinite(integrated(buf)) else 1.0
        s = buf * scale
        place(dry, s, t0)
        if reverb > 0:
            place(wet, s * reverb, t0)

    # 1) Beat 1: Dawn barn walk, footsteps, threshold creak on doorway sweep, straw rustle, goose honk (0.00 - 3.80 s)
    add(G.breeze(6.2, r, 0.6, 0.16, 720), 0.0, gain_db=-22.5, reverb=0.12)
    add(G.bird_chirps(6.0, r, density=0.45, kind="sparrow"), 0.1, gain_db=-20.5, reverb=0.25)
    for k, ft in enumerate([0.22, 0.72, 1.22, 1.72, 2.22, 2.72]):
        add(pan(G.stroll_step(r, 0.45), -0.25 + k * 0.05), ft, gain_db=-14.0, reverb=0.22)
    # Wooden barn threshold creak as continuous 3D camera sweeps through open double doorway
    add(pan(G.creak(0.68, r, 68, 114, G.TIMBER, rough=0.14, noise=0.04), -0.18), T.DOOR_SWEEP, gain_db=-18.5, reverb=0.24)
    add(_straw_rustle(0.8, r), 2.75, gain_db=-14.5, reverb=0.16)
    add(_goose_honk(r, alarmed=False, count=1), 2.95, gain_db=-12.5, reverb=0.22)

    # 2) Beat 2: Solid gold egg discovery -> soft gravel road steps toward market (3.80 - 6.17 s)
    add(_magic_chime(r, asc=True, notes=4, base=784.0), T.CUT_EGG1, gain_db=-8.5, reverb=0.28)
    add(_gold_cascade(r, 1.1), T.CUT_EGG1 + 0.18, gain_db=-12.5, reverb=0.26)
    for k, ft in enumerate([5.26, 5.58, 5.88]):
        add(pan(_gravel_step(r, soft=0.9), -0.22 + k * 0.16), ft, gain_db=-17.0, reverb=0.16)

    # 3) Beat 3: Whip-pan sweep (f=182) -> Market sell golden egg -> buys bread & veggies (6.07 - 7.90 s)
    add(widen(G.whoosh(0.32, r, 0.14, 380, 2600, 0.85, 0.075, 0.18), r, 9, 0.8), T.WHIP_MARKET - 0.14, gain_db=-11.0, reverb=0.15)
    # Soft market voices bed
    mkt_murmur = np.zeros((2, ns(1.8)))
    for m in range(5):
        mb = G.babble(1.5, r, r.uniform(120, 210), 1.0, rate=3.6, active=0.7, fmax=2200)
        place(mkt_murmur, pan(lp(mb, 1800) * 0.35, r.uniform(-0.8, 0.8)), r.uniform(0.0, 0.25))
    add(mkt_murmur, T.CUT_SELL, gain_db=-20.5, reverb=0.14)
    add(_coin_trickle(r, 6, 0.055), T.CUT_SELL + 0.08, gain_db=-8.5, reverb=0.18)
    for k, ft in enumerate([6.76, 7.18, 7.58]):
        add(pan(_gravel_step(r, soft=0.8), 0.12 - k * 0.14), ft, gain_db=-18.5, reverb=0.14)
    add(_cloth_rustle(r), T.CUT_FOOD + 0.02, gain_db=-12.5, reverb=0.14)
    add(_coin_trickle(r, 3, 0.06), T.CUT_FOOD + 0.10, gain_db=-10.5, reverb=0.16)

    # 4) Shot 5: Cozy night bedroom sleep (7.90 - 10.87 s)
    add(widen(G.whoosh(0.45, r, 0.22, 650, 240, 0.9, 0.12, 0.20), r, 8, 0.7), T.CUT_SLEEP - 0.10, gain_db=-11.5, reverb=0.18)
    add(widen(G.crickets(2.9, r, voices=2), r, 7, 0.65), T.CUT_SLEEP + 0.05, gain_db=-22.5, reverb=0.20)
    add(_sigh(r), 10.15, gain_db=-16.0, reverb=0.20)

    # 5) Shot 6: Next morning, another golden egg (10.87 - 13.60 s)
    add(G.breeze(2.8, r, 0.55, 0.15, 750), T.CUT_EGG2, gain_db=-22.5, reverb=0.10)
    add(G.bird_chirps(2.6, r, density=0.55, kind="blackbird"), T.CUT_EGG2 + 0.05, gain_db=-19.5, reverb=0.25)
    add(_magic_chime(r, asc=True, notes=4, base=880.0), T.CUT_EGG2, gain_db=-9.0, reverb=0.26)
    add(_goose_honk(r, alarmed=False, count=2), 11.45, gain_db=-13.5, reverb=0.22)
    add(_magic_chime(r, asc=True, notes=3, base=1046.5), 12.12, gain_db=-10.5, reverb=0.28)

    # 6) Shot 7: Wealth arrow morph -> market gold sack pile (13.60 - 16.53 s)
    add(widen(G.whoosh(0.40, r, 0.20, 420, 3200, 0.85, 0.09, 0.26), r, 9, 0.8), T.CUT_WEALTH - 0.10, gain_db=-9.5, reverb=0.15)
    add(_magic_chime(r, asc=True, notes=5, base=659.25), T.CUT_WEALTH + 0.35, gain_db=-10.0, reverb=0.26)
    add(_gold_cascade(r, 1.85), T.MORPH_WEALTH - 0.15, gain_db=-8.5, reverb=0.24)
    add(_coin_trickle(r, 7, 0.05), 15.35, gain_db=-8.0, reverb=0.18)

    # 7) Beat 7: Poor hut -> Grand manor & orchard bloom (f=495..575 / 16.50 - 19.73 s)
    add(widen(G.whoosh(0.40, r, 0.18, 380, 2900, 0.85, 0.09, 0.24), r, 9, 0.8), T.CUT_HOUSE - 0.10, gain_db=-10.5, reverb=0.15)
    add(_manor_rise_flourish(r, dur=T.MANOR_GROW1 - T.MANOR_GROW0 + 0.15), T.MANOR_GROW0, gain_db=-11.5, reverb=0.28)
    for k, ft in enumerate([18.05, 18.45, 18.85, 19.25]):
        add(pan(_gravel_step(r, soft=0.85), -0.1 + k * 0.07), ft, gain_db=-15.5, reverb=0.15)

    # 8) Beat 8: Whip-pan sweep (f=592) -> Moody Greed study -> mountain of gold fantasy (19.73 - 27.40 s)
    add(widen(G.whoosh(0.36, r, 0.14, 780, 260, 0.9, 0.09, 0.18), r, 9, 0.75), T.WHIP_GREED - 0.14, gain_db=-10.5, reverb=0.20)
    add(_clock_ticks(7.3, r, bpm=108.0), T.CUT_GREED + 0.15, gain_db=-17.5, reverb=0.18)
    add(_bubble_pop(r), T.THOUGHT_POP, gain_db=-10.0, reverb=0.22)
    add(_magic_chime(r, asc=True, notes=4, base=987.77), T.THOUGHT_POP + 0.08, gain_db=-10.0, reverb=0.28)
    add(_gold_cascade(r, 1.9), T.THOUGHT_POP + 0.45, gain_db=-9.5, reverb=0.28)

    # 9) Beat 9: Hourglass obsession -> grabs knife -> barn -> feathers drift (f=965..1030) -> strike! (27.40 - 33.47 s)
    add(widen(G.whoosh(0.38, r, 0.16, 480, 3400, 0.85, 0.09, 0.28), r, 9, 0.8), T.CUT_RUSH - 0.10, gain_db=-8.5, reverb=0.16)
    add(_clock_ticks(2.0, r, bpm=175.0), T.CUT_RUSH, gain_db=-14.5, reverb=0.16)
    add(_sand_hiss(1.85, r), T.CUT_RUSH + 0.05, gain_db=-17.5, reverb=0.18)
    add(_knife_ring(r), T.KNIFE_DRAW, gain_db=-9.0, reverb=0.22)
    for k, ft in enumerate([29.35, 29.75, 30.15]):
        add(pan(G.stroll_step(r, 0.65), -0.15 + k * 0.1), ft, gain_db=-12.5, reverb=0.22)
    add(_goose_honk(r, alarmed=True, count=2), 30.55, gain_db=-11.0, reverb=0.24)
    add(_knife_ring(r), T.KNIFE_GLINT, gain_db=-8.5, reverb=0.24)
    add(_tension_swell(1.85, r), T.KNIFE_GLINT + 0.05, gain_db=-13.5, reverb=0.20)
    add(_feather_flutter(r, dur=T.FEATHERS_END - T.FEATHERS_START), T.FEATHERS_START, gain_db=-15.5, reverb=0.32)
    # Sharp blade slash + cut impact into Shot 11
    add(widen(G.whoosh(0.28, r, 0.11, 700, 4800, 0.75, 0.06, 0.35), r, 9, 0.85), T.CUT_AFTERMATH - 0.18, gain_db=-7.5, reverb=0.18)

    # 10) Shot 11: Devastation — nothing inside (33.47 - 38.93 s)
    add(_dark_impact(r), T.CUT_AFTERMATH, gain_db=-7.5, reverb=0.28)
    add(G.breeze(14.1, r, 0.45, 0.12, 520), T.CUT_AFTERMATH + 0.1, gain_db=-22.5, reverb=0.16)
    add(_teardrop_plink(r), T.TEAR_DROP, gain_db=-14.5, reverb=0.35)

    # 11) Shot 12 & 13: Kneeling morning barn -> Contrast flashback (38.93 - 44.83 s)
    add(widen(G.creak(0.75, r, 85, 130, G.TIMBER), r, 7, 0.6), T.CUT_KNEEL, gain_db=-16.0, reverb=0.24)
    add(widen(G.whoosh(0.45, r, 0.22, 360, 2200, 0.85, 0.10, 0.22), r, 8, 0.7), T.CUT_LESSON - 0.10, gain_db=-11.0, reverb=0.16)
    add(_magic_chime(r, asc=False, notes=4, base=523.25), T.MORPH_POOR, gain_db=-12.0, reverb=0.28)

    # 12) Shot 14: Defeated exit walk (44.83 - 47.67 s)
    add(widen(G.whoosh(0.45, r, 0.22, 480, 1400, 0.85, 0.12, 0.20), r, 8, 0.7), T.CUT_OUTRO - 0.10, gain_db=-11.5, reverb=0.18)
    for k, ft in enumerate([45.10, 45.70, 46.30, 46.90]):
        add(pan(G.stroll_step(r, 0.4), -0.05 - k * 0.05), ft, gain_db=-14.5 - k * 1.2, reverb=0.25)

    ir = make_ir(rt60=0.75, seed=2026, length=0.85, hf=1.4)
    y = dry + convolve_st(wet, ir)
    return fades(y, 0.01, 0.08)

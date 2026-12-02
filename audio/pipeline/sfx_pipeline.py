# Physics-synthesized Foley & SFX cues for "Two Men: Buckets vs Pipeline" (`pipeline`).
# Pure Voiceover + Layered Stereo SFX (no unprompted music bed), synced to words_clean.json & CONTRACT.md.
import os
import sys
import numpy as np

import timeline as T

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dsp import (
    SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen,
    make_ir, convolve_st, modal, colored, integrated, phase,
)
import sfx_gen as G

N = ns(T.DUR)


def _bucket_slosh(r, dur=0.55):
    """Wooden stave creak + heavy water slosh inside swinging buckets."""
    n = ns(dur)
    t = np.arange(n) / SR
    slosh_env = np.sin(np.pi * t / dur) ** 0.75 * (0.65 + 0.35 * np.sin(TAU * 6.5 * t))
    water = bp(colored(n, r, 0.3), 380, 2600, 1) * slosh_env * 0.72
    wood_thump = modal(0.18, [(145, 1.0, 0.045), (290, 0.45, 0.025)], r)
    out = pan(water, r.uniform(-0.2, 0.2))
    place(out, pan(wood_thump * 0.55, r.uniform(-0.15, 0.15)), 0.04)
    return fades(out, 0.015, 0.09)


def _spring_dip(r):
    """Bucket plunges into clear river spring and lifts full."""
    out = np.zeros((2, ns(0.95)))
    plunge = bp(colored(ns(0.38), r, 0.2), 260, 2200, 1) * np.exp(-tt(0.38) / 0.11)
    bubbles = bp(r.standard_normal(ns(0.65)), 650, 3200, 1) * np.sin(np.pi * tt(0.65) / 0.65) * 0.5
    place(out, widen(plunge * 0.85, r, 8, 0.7), 0.02)
    place(out, widen(bubbles * 0.65, r, 10, 0.75), 0.14)
    return fades(out, 0.01, 0.15)


def _copper_rivet_hit(r, accent=1.0):
    """Crisp hammer/wrench strike on resonant copper pipeline collar."""
    f0 = r.uniform(920, 1120)
    ring = modal(0.42, [(f0, 1.0, 0.11), (f0 * 1.62, 0.65, 0.065), (f0 * 2.48, 0.35, 0.035), (280, 0.7, 0.025)], r)
    hit = bp(r.standard_normal(len(ring)), 900, 5400, 1) * np.exp(-tt(0.42) / 0.004) * 0.48
    return fades((ring * 0.78 + hit) * accent, 0.001, 0.06)


def _coin_trickle(r, n_coins=7, spacing=0.065):
    dur = n_coins * spacing + 0.42
    out = np.zeros((2, ns(dur)))
    for k in range(n_coins):
        f0 = 3100 + k * 175 + r.uniform(-80, 80)
        c = modal(0.24, [(f0, 1.0, 0.085), (f0 * 1.48, 0.55, 0.045), (f0 * 2.15, 0.25, 0.025)], r)
        c += hp(r.standard_normal(len(c)), 4200) * np.exp(-tt(0.24) / 0.002) * 0.32
        place(out, pan(c, r.uniform(-0.35, 0.35)), k * spacing)
    return fades(out, 0.001, 0.08)


def _gold_cascade(r, dur=1.5):
    n = ns(dur)
    out = np.zeros((2, n))
    cnt = 20
    for k in range(cnt):
        tm = (k / cnt) * (dur - 0.32) + r.uniform(0, 0.03)
        f0 = r.uniform(2700, 5200)
        c = modal(0.22, [(f0, 1.0, 0.065), (f0 * 1.52, 0.5, 0.03)], r)
        place(out, pan(c * r.uniform(0.35, 0.95), r.uniform(-0.7, 0.7)), tm)
    return fades(out, 0.02, 0.20)


def _crowd_laughter(r, dur=1.6, excited=False):
    """Warm comic crowd murmur + chuckling ha-ha bursts."""
    out = np.zeros((2, ns(dur)))
    for v in range(4):
        pitch = r.uniform(135, 290)
        tm = v * 0.11 + r.uniform(0.0, 0.08)
        bab = G.babble(max(0.6, dur - tm - 0.1), r, pitch, 1.0, rate=4.8 if excited else 4.0, active=0.82, fmax=2600)
        mod = 0.55 + 0.45 * np.maximum(0, np.sin(TAU * (4.6 + v * 0.5) * tt(len(bab) / SR)))
        place(out, pan(lp(bab, 2400) * mod * 0.48, -0.55 + v * 0.36), tm)
    return fades(out, 0.03, 0.18)


def _valve_squeak(r, dur=1.45):
    """Heavy cast-iron gate valve cranking open with iron squeal."""
    out = np.zeros((2, ns(dur)))
    for k in range(4):
        tm = k * 0.34
        cr = G.creak(0.26, r, 140 + k * 25, 220 + k * 30, G.CHAIN, rough=0.22, noise=0.06)
        place(out, pan(cr * 0.75, 0.15), tm)
    return fades(out, 0.01, 0.10)


def _pipe_burst_explosion(r, dur=2.8):
    """High-pressure bolt POP + hissing pressurized spray water jet everywhere."""
    n = ns(dur)
    out = np.zeros((2, n))
    # Metallic flange crack snap + low pipe thump
    pop_ring = modal(0.45, [(185, 1.0, 0.08), (520, 0.75, 0.045), (1480, 0.45, 0.025)], r)
    thump = lp(colored(ns(0.25), r, 1.6), 190, 2) * np.exp(-tt(0.25) / 0.055)
    place(out, widen(pop_ring * 0.8, r, 8, 0.65), 0.0)
    place(out, widen(thump, r, 8, 0.55), 0.0)
    # Continuous high-pressure spray hiss tapering softly
    t = tt(dur)
    jet_env = np.clip((t - 0.02) / 0.08, 0, 1) * np.exp(-np.maximum(0, t - 1.4) / 0.85)
    spray = bp(r.standard_normal(n), 950, 6800, 1) * jet_env
    splash = bp(colored(n, r, 0.15), 320, 2100, 1) * jet_env * 0.65
    place(out, widen(spray + splash, r, 12, 0.85), 0.0)
    return fades(out, 0.005, 0.25)


def _sad_drip(r):
    """Single hollow water droplet plink beside the broken pipe."""
    f = r.uniform(860, 1080)
    n = ns(0.26)
    t = tt(0.26)
    freq = f * (1.0 + 0.45 * (1 - np.exp(-t / 0.03)))
    w = np.sin(phase(freq)) * np.exp(-t / 0.032)
    return fades(pan(w, r.uniform(-0.18, 0.18)), 0.001, 0.04)


def _magic_chime(r, asc=True, notes=4, base=880.0):
    ratios = [1.0, 1.25, 1.5, 2.0, 2.5][:notes]
    if not asc:
        ratios = list(reversed(ratios))
    dur = len(ratios) * 0.085 + 0.90
    out = np.zeros((2, ns(dur)))
    for i, ratio in enumerate(ratios):
        f = base * ratio
        m = modal(0.8, [(f, 1.0, 0.26), (f * 2.0, 0.45, 0.14), (f * 3.01, 0.22, 0.08)], r)
        shimmer = hp(bp(r.standard_normal(len(m)), 2600, 7400, 1), 2400) * np.exp(-tt(0.8) / 0.11) * 0.20
        place(out, pan(m * 0.72 + shimmer, (i - (len(ratios) - 1) / 2) * 0.20), i * 0.085)
    return fades(out, 0.002, 0.18)


def _water_rush_and_cistern(r, dur=3.0):
    """Clean rushing pipe water crescendo -> lush village cistern fountain pour."""
    n = ns(dur)
    t = tt(dur)
    whoosh_env = np.sin(np.pi * np.clip(t / 1.4, 0, 1)) ** 0.85
    pipe_rush = bp(colored(n, r, 0.25), 320, 3200, 1) * whoosh_env * 0.75
    fountain_env = np.clip((t - 0.65) / 0.45, 0, 1) * (1.0 - np.clip((t - dur + 0.45) / 0.45, 0, 1))
    fountain = bp(colored(n, r, 0.1), 500, 4800, 1) * fountain_env * 0.85
    return widen(fades(pipe_rush + fountain, 0.04, 0.30), r, 10, 0.8)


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

    # Gentle valley breeze + crystal river spring murmur under bed (<80 Hz high-passed in post mix)
    add(G.breeze(14.0, r, 0.5, 0.15, 680), 0.0, gain_db=-24.0, reverb=0.12)
    add(G.bird_chirps(8.5, r, density=0.45, kind="sparrow"), 0.2, gain_db=-22.0, reverb=0.22)

    # B1 Hook (0.00 - 6.26 s): heavy uphill steps + bucket slosh + metallic pipe wrench
    for k, ft in enumerate([0.45, 1.10, 1.75, 2.40]):
        add(pan(G.stroll_step(r, 0.55), -0.3), ft, gain_db=-14.5, reverb=0.16)
    add(_bucket_slosh(r), 1.25, gain_db=-12.5, reverb=0.18)
    add(pan(_copper_rivet_hit(r, 0.9), 0.3), 3.30, gain_db=-11.5, reverb=0.20)
    add(pan(_copper_rivet_hit(r, 0.8), 0.3), 3.72, gain_db=-12.5, reverb=0.20)

    # Whip 1 (6.40 s)
    add(widen(G.whoosh(0.28, r, 0.12, 360, 2400, 0.8, 0.065, 0.16), r, 9, 0.8), T.WHIP_1 - 0.08, gain_db=-10.5, reverb=0.14)

    # B2 Premise & Building Start (7.02 - 14.36 s)
    add(_spring_dip(r), T.SPRING_DIP, gain_db=-11.0, reverb=0.20)
    for k, ft in enumerate([11.55, 11.98, 12.40]):
        add(pan(G.stroll_step(r, 0.52), -0.25), ft, gain_db=-14.5, reverb=0.16)
    add(_bucket_slosh(r), 11.72, gain_db=-12.0, reverb=0.18)
    for k, ft in enumerate([13.20, 13.56, 13.94]):
        add(pan(_copper_rivet_hit(r, 1.0), 0.28), ft, gain_db=-10.5, reverb=0.22)

    # Whip 2 (14.53 s)
    add(widen(G.whoosh(0.28, r, 0.12, 420, 2800, 0.82, 0.065, 0.18), r, 9, 0.8), T.WHIP_2 - 0.08, gain_db=-10.0, reverb=0.15)

    # B3 Evening Coin Counting vs Blistered Hands + Villagers Laughing (15.12 - 24.42 s)
    add(_coin_trickle(r, 8, 0.065), T.COUNT_COINS, gain_db=-9.0, reverb=0.18)
    add(_coin_trickle(r, 5, 0.070), T.COUNT_COINS + 0.85, gain_db=-10.0, reverb=0.18)
    for k, ft in enumerate([17.75, 18.22, 18.70, 19.22]):
        add(pan(_copper_rivet_hit(r, 0.82), 0.25), ft, gain_db=-12.0, reverb=0.20)
    add(_crowd_laughter(r, 1.55, excited=False), T.CROWD_LAUGH_1, gain_db=-13.5, reverb=0.22)

    # Whip 3 (24.60 s)
    add(widen(G.whoosh(0.28, r, 0.12, 650, 240, 0.85, 0.075, 0.16), r, 8, 0.75), T.WHIP_3 - 0.08, gain_db=-10.5, reverb=0.16)

    # B4 Valve Turn -> Pipe Burst Disaster -> Laughing -> Empty Pockets Sadness (25.10 - 37.96 s)
    add(_valve_squeak(r, 1.45), T.VALVE_TURN - 0.20, gain_db=-11.5, reverb=0.22)
    add(_pipe_burst_explosion(r, 2.75), T.PIPE_BURST, gain_db=-7.5, reverb=0.24)
    add(_crowd_laughter(r, 1.55, excited=True), T.CROWD_LAUGH_2, gain_db=-12.5, reverb=0.22)
    for dt in [0.0, 0.72, 1.48, 2.25]:
        add(_sad_drip(r), T.SAD_DRIP + dt, gain_db=-14.5, reverb=0.35)

    # B5 Repair Collar Sparkle + Pressurized Flow into Village (38.52 - 44.96 s)
    for k, dt in enumerate([0.0, 0.34, 0.68, 1.02]):
        add(pan(_copper_rivet_hit(r, 1.05), 0.15), T.REPAIR_START + dt, gain_db=-9.5, reverb=0.22)
    add(_magic_chime(r, asc=True, notes=4, base=784.0), T.REPAIR_START + 0.85, gain_db=-10.0, reverb=0.28)
    add(_valve_squeak(r, 0.8), T.VALVE_OPEN_2 - 0.15, gain_db=-12.5, reverb=0.20)
    add(_water_rush_and_cistern(r, 2.8), T.PIPE_RUSH, gain_db=-9.5, reverb=0.26)
    add(_coin_trickle(r, 6, 0.06), T.CISTERN_POUR + 0.15, gain_db=-9.5, reverb=0.22)

    # Whip 4 (45.07 s)
    add(widen(G.whoosh(0.26, r, 0.12, 420, 2600, 0.82, 0.06, 0.16), r, 8, 0.75), T.WHIP_4 - 0.07, gain_db=-10.5, reverb=0.14)

    # B6 Uphill Struggle vs Peaceful Sleep Passive Income System (45.44 - 58.06 s)
    for k, ft in enumerate([45.95, 46.50, 47.05, 47.60]):
        add(pan(G.stroll_step(r, 0.65), -0.35), ft, gain_db=-14.0, reverb=0.16)
    add(_bucket_slosh(r), 46.20, gain_db=-12.0, reverb=0.18)
    # Cottage doorway arrival + gentle passive fountain & continuous coins while sleeping
    add(G.breeze(8.8, r, 0.35, 0.10, 560), T.SLEEP_COTTAGE - 0.5, gain_db=-24.0, reverb=0.14)
    add(_coin_trickle(r, 6, 0.11), T.SLEEP_COTTAGE + 0.15, gain_db=-10.0, reverb=0.22)
    add(_gold_cascade(r, 1.8), 51.20, gain_db=-11.5, reverb=0.26)
    add(_coin_trickle(r, 7, 0.12), T.FINALE_GLINT, gain_db=-10.0, reverb=0.24)
    add(_magic_chime(r, asc=True, notes=5, base=659.25), 55.60, gain_db=-10.5, reverb=0.30)

    ir = make_ir(rt60=0.55, seed=2026, length=0.65, hf=1.4)
    mix_sfx = dry + convolve_st(wet, ir) * 0.65
    return fades(mix_sfx, 0.02, 0.20)

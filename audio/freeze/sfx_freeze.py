# Physics-synthesized SFX cues for "The Engineer Who Froze the Ground" (voice + SFX only, zero music).
import os
import sys
import numpy as np

import timeline as T

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dsp import (SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen,
                 make_ir, convolve_st, modal, colored, integrated, phase)
import sfx_gen as G

N = ns(T.DUR)


def _pickaxe_hit(r, pitch=1.0):
    dur = 0.28
    t = tt(dur)
    ring = modal(dur, [(1680 * pitch, 1.0, 0.03), (2840 * pitch, 0.7, 0.02), (4400 * pitch, 0.35, 0.01)], r)
    rock = bp(r.standard_normal(len(t)), 350, 2600, 1) * np.exp(-t / 0.025) * 1.1
    thump = np.exp(-t / 0.035) * np.sin(phase(95 * (1 + 0.3 * np.exp(-t / 0.008)))) * 0.9
    return fades(ring * 0.55 + rock + thump, 0.001, 0.04)


def _cryo_hiss(dur, r, sweep_hi=6500):
    n = ns(dur)
    t = np.arange(n) / SR
    nz = bp(r.standard_normal(n), 1400, sweep_hi, 1)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.55 * (0.7 + 0.3 * np.sin(TAU * 3.5 * t))
    sub = lp(colored(n, r, 1.2), 180, 2) * env * 0.65
    hum = np.sin(TAU * 58 * t) * 0.25 * env
    return widen(fades(nz * env * 0.45 + sub + hum, 0.06, 0.25), r, 8, 0.75)


def _pipe_clang(r):
    dur = 0.9
    t = tt(dur)
    m = modal(dur, [(295, 1.0, 0.16), (645, 0.85, 0.11), (1180, 0.65, 0.08), (1920, 0.4, 0.05)], r)
    thud = lp(r.standard_normal(len(t)), 260, 2) * np.exp(-t / 0.04) * 1.3
    return fades(pan(m + thud, r.uniform(-0.2, 0.2)), 0.002, 0.12)


def _ice_crystal_grow(dur, r, density=14.0):
    n = ns(dur)
    out = np.zeros((2, n))
    t = np.arange(n) / SR
    crunch = bp(colored(n, r, 0.7), 600, 3200, 1) * (0.4 + 0.6 * np.sin(np.pi * t / dur)) * 0.35
    out += widen(crunch, r, 7, 0.65)
    cnt = int(dur * density)
    for _ in range(cnt):
        tm = r.uniform(0.05, max(0.1, dur - 0.35))
        f0 = r.uniform(1350, 3800)
        d = r.uniform(0.12, 0.28)
        crk = modal(d, [(f0, 1.0, 0.03), (f0 * 1.78, 0.65, 0.02), (f0 * 2.91, 0.35, 0.012)], r)
        crk += hp(r.standard_normal(ns(d)), 2600) * np.exp(-tt(d) / 0.003) * 0.35
        place(out, pan(crk * r.uniform(0.4, 1.0), r.uniform(-0.8, 0.8)), tm)
    return fades(out, 0.05, 0.25)


def _ice_lock_chord(r):
    dur = 1.6
    t = tt(dur)
    env = (1 - np.exp(-t / 0.08)) * np.exp(-t / 0.55)
    c1 = np.sin(TAU * 130.8 * t) * 0.8 + np.sin(TAU * 196.0 * t) * 0.6 + np.sin(TAU * 392.0 * t) * 0.45
    shimmer = hp(bp(r.standard_normal(len(t)), 2400, 7200, 1), 2200) * env * 0.35
    thud = np.exp(-t / 0.14) * np.sin(phase(62 * (1 + 0.3 * np.exp(-t / 0.02)))) * 1.4
    return widen(fades((c1 * env + shimmer + thud), 0.01, 0.25), r, 10, 0.8)


def _tunnel_flood(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    ramp = np.clip(t / 0.45, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)
    wb = G.water_bed(dur, r, close=1.3, slosh_rate=1.8) * ramp[None, :]
    splash = G.splash_big(r)
    out = wb
    place(out, widen(splash * 0.85, r, 9, 0.8), 0.08)
    return fades(out, 0.02, 0.25)


def _tbm_hum(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / 0.35, 0, 1) * np.clip((dur - t) / 0.3, 0, 1)
    base = (np.sin(TAU * 68 * t) * 0.8 + np.sin(TAU * 136 * t) * 0.45 + np.sin(TAU * 204 * t) * 0.2) * env
    grind = bp(colored(n, r, 0.9), 180, 950, 1) * (0.55 + 0.45 * np.sin(TAU * 6.0 * t)) * env * 0.35
    chime = (np.sin(TAU * 523.25 * t) * 0.3 + np.sin(TAU * 783.99 * t) * 0.2) * np.exp(-np.maximum(t - 0.6, 0) / 0.9) * (t >= 0.6)
    return widen(fades(base + grind + chime, 0.05, 0.25), r, 10, 0.75)


def _miners_relieved(r):
    out = np.zeros((2, ns(1.6)))
    for k in range(8):
        h = G.hurrah(r, r.uniform(118, 225), 1.05, False)
        place(out, pan(lp(h, 3300) * r.uniform(0.45, 0.8), r.uniform(-0.7, 0.7)), r.uniform(0.0, 0.45))
    return fades(out, 0.04, 0.25)


def render(v_ref=-24.0):
    r = rng(1883)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(buf, t0, gain_db=-10.0, reverb=0.14):
        scale = dbg((v_ref + gain_db) - integrated(buf)) if np.isfinite(integrated(buf)) else 1.0
        s = buf * scale
        place(dry, s, t0)
        if reverb > 0:
            place(wet, s * reverb, t0)

    # Subtle outdoor/site airflow ambience
    add(G.breeze(19.5, r, 0.8, 0.2, 950), 0.0, gain_db=-22.5, reverb=0.08)

    # Shot 1 Hook: cryo hiss when he starts freezing + flash transition into mine
    add(_cryo_hiss(1.75, r), T.CHILL_START_T - 0.1, gain_db=-11.5, reverb=0.22)
    add(widen(G.whoosh(0.5, r, 0.22, 420, 3400, 0.85, 0.1, 0.3), r, 9, 0.8), T.FLASH - 0.16, gain_db=-8.5, reverb=0.15)

    # Shot 2 Miners digging -> timber crack -> sudden water & wet sand flood!
    add(pan(_pickaxe_hit(r, 1.0), -0.35), 5.35, gain_db=-10.5, reverb=0.22)
    add(pan(_pickaxe_hit(r, 1.15), 0.25), 6.08, gain_db=-10.5, reverb=0.22)
    add(widen(G.timber_tear(r, 0.75), r, 8, 0.75), T.FLOOD_T - 0.35, gain_db=-9.5, reverb=0.22)
    add(_tunnel_flood(3.2, r), T.FLOOD_T - 0.05, gain_db=-7.5, reverb=0.25)
    add(widen(G.whoosh(0.85, r, 0.4, 280, 1800, 0.9, 0.15, 0.3), r, 9, 0.75), T.SWALLOW_T, gain_db=-10.0, reverb=0.18)

    # Shot 3 Idea -> Steel pipe circle hoist -> Freezing-cold chiller pumps on!
    add(widen(G.whoosh(0.45, r, 0.2, 480, 2600, 0.75, 0.1, 0.25), r, 8, 0.7), 11.15, gain_db=-10.5, reverb=0.14)
    add(_pipe_clang(r), 14.95, gain_db=-8.5, reverb=0.20)
    add(_pipe_clang(r), T.PIPE_SEAT_T, gain_db=-7.5, reverb=0.22)
    add(_cryo_hiss(2.7, r, 5800), T.PUMP_ON_T - 0.15, gain_db=-9.0, reverb=0.24)

    # Shot 4 Calm above ground
    add(G.breeze(2.4, r, 0.7, 0.15, 750), 19.85, gain_db=-21.0, reverb=0.10)

    # Shot 5 Dive underground -> water crystallizing into ice -> expansion -> massive fused wall!
    add(widen(G.whoosh(0.65, r, 0.3, 600, 240, 0.85, 0.15, 0.25), r, 9, 0.8), 22.15, gain_db=-9.5, reverb=0.18)
    add(_ice_crystal_grow(3.0, r, 12.0), T.ICE_START_T - 0.2, gain_db=-9.5, reverb=0.28)
    add(_ice_crystal_grow(3.2, r, 18.0), T.ICE_EXPAND_T - 0.1, gain_db=-8.5, reverb=0.30)
    add(_ice_lock_chord(r), T.ICE_JOIN_T, gain_db=-7.0, reverb=0.32)

    # Shot 6 Safe dry excavation inside + muted exterior water + Problem->Protection split freeze snap!
    add(widen(G.whoosh(0.55, r, 0.25, 320, 2200, 0.85, 0.12, 0.28), r, 8, 0.75), T.DIG_SAFE_T - 0.1, gain_db=-10.0, reverb=0.18)
    add(pan(_pickaxe_hit(r, 1.05), -0.4), 35.15, gain_db=-10.0, reverb=0.18)
    add(pan(_pickaxe_hit(r, 0.92), 0.35), 35.95, gain_db=-10.0, reverb=0.18)
    add(_miners_relieved(r), 35.4, gain_db=-11.5, reverb=0.22)
    add(G.breeze(2.5, r, 0.5, 0.12, 520), 36.6, gain_db=-17.5, reverb=0.15)
    add(_ice_lock_chord(r), T.SPLIT_WIPE_T, gain_db=-8.5, reverb=0.24)

    # Shot 7 Modern tunnel boring machine finale!
    add(widen(G.whoosh(0.5, r, 0.22, 420, 3200, 0.85, 0.1, 0.28), r, 9, 0.8), T.TRANS - 0.12, gain_db=-9.0, reverb=0.16)
    add(_tbm_hum(3.45, r), T.TRANS - 0.05, gain_db=-11.0, reverb=0.22)

    ir = make_ir(rt60=0.80, seed=1883, length=0.90, hf=1.4)
    y = dry + convolve_st(wet, ir)
    return fades(y, 0.01, 0.05)

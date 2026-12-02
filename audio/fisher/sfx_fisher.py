# Physics-synthesized SFX cues for "The Three Fishermen" (voice + SFX only, zero music).
import os
import sys
import numpy as np

import timeline as T

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dsp import (SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen,
                 make_ir, convolve_st, modal, colored, integrated, phase)
import sfx_gen as G

N = ns(T.DUR)


def _seagulls(dur, r, count=5):
    out = np.zeros((2, ns(dur)))
    for k in range(count):
        tm = r.uniform(0.3, max(0.6, dur - 1.2))
        buf = np.zeros(ns(0.95))
        for j in range(2):
            L = 0.24
            t = tt(L)
            f = np.linspace(1950 + j * 150, 1280, len(t))
            c = (np.sin(phase(f)) + 0.25 * np.sin(2 * phase(f))) * np.sin(np.pi * t / L) ** 1.4
            st_i = int(j * 0.30 * SR)
            m = min(len(c), len(buf) - st_i)
            if m > 0:
                buf[st_i:st_i + m] += c[:m] * 0.55
        place(out, pan(lp(buf, 3600), r.uniform(-0.8, 0.8)), tm)
    return fades(out, 0.05, 0.25)


def _coin_trickle(r, n_coins=5, spacing=0.065):
    dur = n_coins * spacing + 0.35
    out = np.zeros((2, ns(dur)))
    for k in range(n_coins):
        f0 = 3150 + k * 210 + r.uniform(-90, 90)
        c = modal(0.22, [(f0, 1.0, 0.075), (f0 * 1.48, 0.55, 0.045), (f0 * 2.15, 0.28, 0.025)], r)
        c += hp(r.standard_normal(len(c)), 4200) * np.exp(-tt(0.22) / 0.002) * 0.35
        place(out, pan(c, r.uniform(-0.25, 0.25)), k * spacing)
    return fades(out, 0.001, 0.08)


def _sizzle(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    nz = hp(r.standard_normal(n), 2800)
    env = np.sin(np.pi * t / dur) ** 0.7 * (0.65 + 0.35 * np.sin(TAU * 9.0 * t))
    pops = bp(r.standard_normal(n) ** 3, 2200, 6800, 1) * 0.4
    return widen(fades((nz * 0.5 + pops) * env, 0.08, 0.2), r, 8, 0.7)


def _chest_latch(r):
    dur = 0.55
    t = tt(dur)
    thud = np.exp(-t / 0.05) * np.sin(phase(120 * (1 - 0.3 * t))) * 1.1
    wood = modal(dur, [(220, 1.0, 0.04), (480, 0.65, 0.025)], r)
    latch = modal(dur, [(1850, 0.8, 0.03), (3200, 0.5, 0.015)], r)
    out = pan(thud + wood * 0.6, 0.0)
    place(out, pan(latch, 0.1), 0.08)
    return fades(out, 0.002, 0.1)


def _net_haul(r):
    dur = 1.65
    n = ns(dur)
    t = np.arange(n) / SR
    splash = lp(G.splash_big(r), 4800) * 0.65
    creak = G.creak(0.9, r, 95, 165, G.TIMBER, rough=0.14)
    out = widen(splash[:n], r, 9, 0.8)
    place(out, pan(creak, -0.25), 0.1)
    # bright wet fish flop plinks inside the basket!
    bub = G.bubbles(1.2, r, 22, 400, 1800, (0.01, 0.035), np.exp(-np.linspace(0, 1.2, ns(1.2)) / 0.8)) * 0.8
    place(out, widen(bub, r, 7, 0.7), 0.35)
    return fades(out, 0.02, 0.25)


def _harbor_horn(r):
    dur = 1.35
    t = tt(dur)
    env = np.clip(t / 0.14, 0, 1) * np.clip((dur - t) / 0.45, 0, 1)
    horn = (np.sin(TAU * 155 * t) * 0.8 + np.sin(TAU * 232.5 * t) * 0.55 + np.sin(TAU * 310 * t) * 0.3) * env
    return widen(fades(horn, 0.03, 0.25), r, 11, 0.8)


def _shore_ambience(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    wash = 0.55 + 0.45 * np.sin(TAU * 0.18 * t)
    sea = lp(colored(n, r, 0.9), 950, 2) * wash * 0.36
    breeze = G.breeze(dur, r, 0.55, 0.16, 750) * 0.45
    return fades(widen(sea, r, 9, 0.6) + breeze, 0.15, 0.35)


def render(v_ref=-24.0):
    r = rng(7741)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(buf, t0, gain_db=-10.0, reverb=0.14):
        scale = dbg((v_ref + gain_db) - integrated(buf)) if np.isfinite(integrated(buf)) else 1.0
        s = buf * scale
        place(dry, s, t0)
        if reverb > 0:
            place(wet, s * reverb, t0)

    # Gentle harbor wave wash + sparse seagulls across whole short
    add(_shore_ambience(T.DUR, r), 0.0, gain_db=-21.5, reverb=0.10)
    add(_seagulls(11.0, r, 4), 0.4, gain_db=-17.5, reverb=0.30)
    add(_seagulls(12.0, r, 4), 34.0, gain_db=-17.5, reverb=0.30)
    add(_seagulls(6.0, r, 2), 51.0, gain_db=-18.0, reverb=0.32)

    # Shot 1: Catching 10 fish per basket + transition to Fisherman 1
    add(_net_haul(r), T.CATCH_10_T - 0.1, gain_db=-9.5, reverb=0.22)
    add(widen(G.whoosh(0.45, r, 0.2, 420, 3200, 0.85, 0.1, 0.28), r, 9, 0.8), T.FLASH - 0.15, gain_db=-9.0, reverb=0.16)

    # Shot 2: Fisherman 1 cooks 2 -> sells 8 -> feast chuckle -> empty morning
    add(_sizzle(1.4, r), T.COOK_T - 0.1, gain_db=-11.5, reverb=0.14)
    add(_coin_trickle(r, 5, 0.06), T.SELL_1_T, gain_db=-8.0, reverb=0.18)
    add(widen(G.hurrah(r, 155, 1.05, False), r, 6, 0.5), T.FEAST_T + 1.2, gain_db=-12.5, reverb=0.20)
    add(widen(G.whoosh(0.45, r, 0.22, 360, 1800, 0.8, 0.12, 0.25), r, 8, 0.7), T.EMPTY_MORNING_T - 0.1, gain_db=-10.0, reverb=0.15)

    # Shot 3: Fisherman 2 sells & saves gold coins in wooden chest
    add(_coin_trickle(r, 4, 0.07), T.F2_SELL_T, gain_db=-8.5, reverb=0.16)
    add(_coin_trickle(r, 4, 0.06), T.CHEST_COIN_T, gain_db=-8.0, reverb=0.16)
    add(_chest_latch(r), T.CHEST_COIN_T + 0.55, gain_db=-8.5, reverb=0.18)

    # Shot 4: Fisherman 3 buys net & boat -> hauls massive 20-fish net catch!
    add(widen(G.clink(r, 2400, 0.2), r, 6, 0.5), T.F3_IDEA_T + 0.15, gain_db=-10.0, reverb=0.20)
    add(_coin_trickle(r, 6, 0.055), T.BUY_GEAR_T - 0.1, gain_db=-7.5, reverb=0.18)
    add(_harbor_horn(r), T.BUY_GEAR_T + 0.8, gain_db=-11.5, reverb=0.28)
    add(_net_haul(r), T.CATCH_20_T - 0.1, gain_db=-7.5, reverb=0.24)

    # Shot 5: Bigger net -> fleet expands -> job offer
    add(_harbor_horn(r), T.FLEET_GROW_T, gain_db=-10.5, reverb=0.30)
    add(widen(G.creak(0.8, r, 80, 140, G.TIMBER), r, 7, 0.6), T.FLEET_GROW_T + 1.6, gain_db=-12.0, reverb=0.20)
    add(_coin_trickle(r, 5, 0.06), T.OFFER_JOB_T + 0.2, gain_db=-9.5, reverb=0.18)

    # Shot 6-7: Explanatory comparison + golden harbor finale swell
    add(widen(G.whoosh(0.55, r, 0.25, 320, 2200, 0.85, 0.12, 0.28), r, 8, 0.75), 45.0, gain_db=-10.0, reverb=0.18)
    add(_harbor_horn(r), T.FINALE_T + 1.8, gain_db=-11.5, reverb=0.32)

    ir = make_ir(rt60=0.75, seed=7741, length=0.85, hf=1.4)
    y = dry + convolve_st(wet, ir)
    return fades(y, 0.01, 0.05)

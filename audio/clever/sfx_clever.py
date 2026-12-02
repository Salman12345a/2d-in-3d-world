# Physics-synthesized Foley & SFX cues for "The Barren Field & The Roadside Inn" (`clever`).
# Pure Voiceover + Layered Stereo SFX (no unprompted music bed), synced to words_clean.json & CONTRACT.md.
import os
import sys
import numpy as np

import timeline as T

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dsp import (
    SR, TAU, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen,
    make_ir, convolve_st, modal, colored, integrated,
)
import sfx_gen as G

N = ns(T.DUR)


def _coin_pouch(r, n_coins=8, spacing=0.06):
    dur = n_coins * spacing + 0.40
    out = np.zeros((2, ns(dur)))
    for k in range(n_coins):
        f0 = 3050 + k * 155 + r.uniform(-90, 90)
        c = modal(0.24, [(f0, 1.0, 0.085), (f0 * 1.48, 0.55, 0.045), (f0 * 2.12, 0.25, 0.025)], r)
        c += hp(r.standard_normal(len(c)), 4200) * np.exp(-tt(0.24) / 0.002) * 0.30
        place(out, pan(c, r.uniform(-0.32, 0.32)), k * spacing)
    return fades(out, 0.002, 0.08)


def _wooden_cart_rumble(r, dur=2.2):
    """Wooden spoked wheel creak + cobble/dirt roll rumble + subtle brass harness bell."""
    n = ns(dur)
    t = tt(dur)
    rumble = bp(colored(n, r, 1.2), 65, 290, 1) * np.sin(np.pi * t / dur) ** 0.7 * 0.85
    out = widen(rumble, r, 10, 0.75)
    for k in range(4):
        tm = 0.20 + k * 0.48
        if tm < dur - 0.3:
            clack = modal(0.14, [(210, 1.0, 0.032), (460, 0.55, 0.018)], r) * 0.55
            place(out, pan(clack, -0.35 + k * 0.22), tm)
    bell = modal(0.50, [(1480, 1.0, 0.16), (2960, 0.45, 0.08)], r) * 0.35
    place(out, pan(bell, 0.28), 0.35)
    return fades(out, 0.05, 0.25)


def _crowd_chuckle(r, dur=1.4, n_voices=3):
    out = np.zeros((2, ns(dur)))
    for v in range(n_voices):
        pitch = r.uniform(140, 275)
        tm = v * 0.12 + r.uniform(0.0, 0.07)
        bab = G.babble(max(0.55, dur - tm - 0.1), r, pitch, 1.0, rate=4.3, active=0.82, fmax=2500)
        mod = 0.55 + 0.45 * np.maximum(0, np.sin(TAU * (4.4 + v * 0.5) * tt(len(bab) / SR)))
        place(out, pan(lp(bab, 2400) * mod * 0.48, -0.45 + v * 0.42), tm)
    return fades(out, 0.03, 0.18)


def _pickaxe_stone_hit(r, accent=1.0):
    """Iron pickaxe / mallet ring on cut highway flagstones."""
    f0 = r.uniform(860, 1080)
    ring = modal(0.36, [(f0, 1.0, 0.085), (f0 * 1.56, 0.60, 0.048), (220, 0.75, 0.035)], r)
    chip = bp(r.standard_normal(len(ring)), 1100, 5600, 1) * np.exp(-tt(0.36) / 0.005) * 0.52
    return fades((ring * 0.72 + chip) * accent, 0.001, 0.06)


def _furniture_thud(r):
    """Heavy oak furniture lifted & slid out of cottage."""
    out = np.zeros((2, ns(0.85)))
    th = modal(0.28, [(115, 1.0, 0.065), (245, 0.55, 0.035)], r)
    scrape = bp(colored(ns(0.45), r, 0.7), 180, 900, 1) * np.sin(np.pi * tt(0.45) / 0.45) * 0.48
    place(out, pan(th, -0.25), 0.05)
    place(out, pan(scrape, 0.15), 0.20)
    place(out, pan(th * 0.85, 0.30), 0.52)
    return fades(out, 0.01, 0.12)


def _magic_chime(r, notes=4, base=784.0):
    ratios = [1.0, 1.25, 1.5, 2.0, 2.5][:notes]
    dur = len(ratios) * 0.09 + 0.90
    out = np.zeros((2, ns(dur)))
    for i, ratio in enumerate(ratios):
        f = base * ratio
        m = modal(0.85, [(f, 1.0, 0.28), (f * 2.0, 0.45, 0.14), (f * 3.01, 0.22, 0.08)], r)
        shimmer = hp(bp(r.standard_normal(len(m)), 2600, 7400, 1), 2400) * np.exp(-tt(0.85) / 0.11) * 0.20
        place(out, pan(m * 0.72 + shimmer, (i - (len(ratios) - 1) / 2) * 0.22), i * 0.09)
    return fades(out, 0.002, 0.18)


def _mug_cheers_and_bustle(r, dur=3.2):
    """Warm tavern oak/pewter tankard clinks, upbeat chatter & pouring gold tips."""
    out = np.zeros((2, ns(dur)))
    for tm, f0, p in [(0.15, 1680, -0.35), (0.28, 1890, 0.30), (1.15, 1740, -0.20), (1.28, 2020, 0.38)]:
        clink = modal(0.42, [(f0, 1.0, 0.12), (f0 * 1.48, 0.52, 0.06), (340, 0.4, 0.03)], r)
        place(out, pan(clink * 0.65, p), tm)
    chatter = G.babble(dur - 0.3, r, 185, 1.0, rate=4.4, active=0.78, fmax=2400)
    place(out, widen(lp(chatter, 2200) * 0.36, r, 10, 0.7), 0.15)
    return fades(out, 0.04, 0.25)


def render(v_ref=-24.0):
    r = rng(2027)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(buf, t0, gain_db=-10.0, reverb=0.14):
        scale = dbg((v_ref + gain_db) - integrated(buf)) if np.isfinite(integrated(buf)) else 1.0
        s = buf * scale
        place(dry, s, t0)
        if reverb > 0:
            place(wet, s * reverb, t0)

    # Subtle dry countryside wind under Beat 1-2 (<75 Hz high-passed in post mix)
    add(G.breeze(14.5, r, 0.55, 0.14, 620), 0.0, gain_db=-24.0, reverb=0.12)

    # B1 (0.00 - 5.66 s): Coin fortune payment + smug brother mockery
    add(_coin_pouch(r, 8, 0.065), T.COIN_PURSE, gain_db=-9.5, reverb=0.18)
    add(_crowd_chuckle(r, 1.25, n_voices=2), T.BROTHER_LAUGH, gain_db=-13.0, reverb=0.20)

    # Whip 1 (5.83 s)
    add(widen(G.whoosh(0.26, r, 0.12, 360, 2400, 0.8, 0.065, 0.16), r, 9, 0.8), T.WHIP_1 - 0.08, gain_db=-10.5, reverb=0.14)

    # B2 (6.00 - 16.36 s): Dry rocky field footsteps + neighbors shaking heads + passing cart rumble
    add(G.bird_chirps(6.0, r, density=0.35, kind="sparrow"), 6.2, gain_db=-23.5, reverb=0.22)
    for k, ft in enumerate([7.20, 7.80, 11.90, 12.45, 13.00]):
        add(pan(G.stroll_step(r, 0.52), -0.25 + 0.1 * k), ft, gain_db=-15.0, reverb=0.16)
    add(_wooden_cart_rumble(r, 2.6), T.COUNT_CART, gain_db=-11.5, reverb=0.20)

    # Whip 2 (16.50 s)
    add(widen(G.whoosh(0.26, r, 0.12, 420, 2700, 0.82, 0.065, 0.18), r, 9, 0.8), T.WHIP_2 - 0.08, gain_db=-10.0, reverb=0.15)

    # B3 (16.66 - 20.16 s): Merchant shakes twin coin bags ("twice what he'd paid") -> firm refusal
    add(_coin_pouch(r, 10, 0.055), T.MERCHANT_OFFER, gain_db=-9.0, reverb=0.20)
    add(pan(modal(0.18, [(145, 1.0, 0.045), (310, 0.4, 0.02)], r), 0.1), T.REFUSE_THUD, gain_db=-12.5, reverb=0.15)

    # Whip 3 (20.37 s): Glide through Zone B Cottage East Archway
    add(widen(G.whoosh(0.26, r, 0.12, 580, 240, 0.84, 0.07, 0.16), r, 8, 0.75), T.WHIP_3 - 0.08, gain_db=-10.5, reverb=0.16)

    # B4 (20.55 - 29.36 s): Cottage interior room tone, empty pocket sigh, furniture sold out, brother pleading
    add(_furniture_thud(r), T.SELL_FURNITURE, gain_db=-12.0, reverb=0.26)
    add(_coin_pouch(r, 4, 0.09), T.SELL_FURNITURE + 0.55, gain_db=-14.0, reverb=0.25)
    add(pan(G.stroll_step(r, 0.45), 0.25), T.BROTHER_BEG, gain_db=-15.5, reverb=0.22)

    # Whip 4 (29.50 s): Exit Cottage Archway onto highway construction site
    add(widen(G.whoosh(0.26, r, 0.12, 340, 2500, 0.82, 0.065, 0.16), r, 9, 0.8), T.WHIP_4 - 0.08, gain_db=-10.0, reverb=0.15)

    # B5 (29.66 - 41.06 s): King's Highway picks/mallet hits -> Lightbulb "made sense" chime -> twin-market cart flow
    for k, dt in enumerate([0.0, 0.42, 0.84, 1.28, 1.72, 2.20]):
        add(pan(_pickaxe_stone_hit(r, 0.95 if k % 2 == 0 else 0.82), -0.35 + (k % 2) * 0.7), T.HIGHWAY_BUILD + dt, gain_db=-10.5, reverb=0.22)
    add(_magic_chime(r, notes=4, base=784.0), T.REVEAL_CHIME, gain_db=-10.0, reverb=0.28)
    add(_wooden_cart_rumble(r, 3.0), T.CARTS_TRAFFIC, gain_db=-11.0, reverb=0.22)

    # Whip 5 (41.23 s): Whip into Golden Wayfarer's Inn reveal
    add(widen(G.whoosh(0.26, r, 0.12, 420, 2900, 0.85, 0.065, 0.18), r, 9, 0.8), T.WHIP_5 - 0.08, gain_db=-9.5, reverb=0.16)

    # B6 (41.40 - 47.60 s): Wayfarer's Inn triumphant flourish -> mug clinks, cheers & coin tips
    add(_magic_chime(r, notes=5, base=659.25), T.INN_FLOURISH, gain_db=-10.0, reverb=0.28)
    add(_mug_cheers_and_bustle(r, 3.2), T.INN_CHEERS, gain_db=-11.5, reverb=0.24)
    add(_coin_pouch(r, 9, 0.075), T.INN_CHEERS + 1.05, gain_db=-9.5, reverb=0.22)

    ir = make_ir(rt60=0.52, seed=2027, length=0.62, hf=1.4)
    mix_sfx = dry + convolve_st(wet, ir) * 0.65
    return fades(mix_sfx, 0.02, 0.20)

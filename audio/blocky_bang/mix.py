"""Master audio mix for Wrongside Bus (`audio/blocky_bang/mix.py`).
Keeps Blocky-input/bang.mp3 voiceover timing 100% intact, layers physics-filtered Foley SFX
using audio/dsp.py, ducks SFX -3.5 dB under active speech, and masters to -14.2 LUFS / <= -1.2 dBTP.
"""
from __future__ import annotations

import json
import os
import shutil
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage, signal

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT / "audio"))
from dsp import SR, bp, colored, dbg, fades, hp, integrated, lp, lra, ns, read_wav, reson, rng, st, true_peak, write_wav

DUR = 1201 / 30.0  # 40.033333 s exact composition length
N = ns(DUR)
TARGET_LUFS = -14.2
CEIL_DBTP = -1.2


def load_voice() -> np.ndarray:
    x, sr = read_wav(str(ROOT / "voice" / "blocky_bang" / "voice.wav"))
    assert sr == SR
    v = x[0] if x.shape[0] == 1 else x.mean(0)
    out = np.zeros(N, dtype=np.float64)
    out[: min(N, len(v))] = v[:N]
    return st(out)


def place(buf: np.ndarray, mono_or_st: np.ndarray, t_s: float, pan: float = 0.0, gain: float = 1.0) -> None:
    i0 = ns(t_s)
    if i0 >= N:
        return
    if mono_or_st.ndim == 1:
        gl = np.cos((pan + 1) * np.pi / 4) * gain
        gr = np.sin((pan + 1) * np.pi / 4) * gain
        seg = np.vstack([mono_or_st * gl, mono_or_st * gr])
    else:
        seg = mono_or_st * gain
    n_put = min(seg.shape[1], N - i0)
    if n_put > 0:
        buf[:, i0 : i0 + n_put] += seg[:, :n_put]


def bus_rumble(dur: float, f0: float = 52.0, f1: float = 52.0, seed: int = 1) -> np.ndarray:
    n = ns(dur)
    t = np.arange(n) / SR
    freq = np.linspace(f0, f1, n)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    eng = 0.55 * np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.12 * lp(colored(n, rng(seed), 1.5), 260)
    return fades(eng * 0.25, 0.12, 0.18)


def door_whoosh(dur: float = 0.55, seed: int = 11) -> np.ndarray:
    n = ns(dur)
    t = np.arange(n) / SR
    air = bp(colored(n, rng(seed), 0.8), 450, 2100)
    env = np.exp(-t * 5.2) * (1 - np.exp(-t * 45))
    latch = np.sin(2 * np.pi * 140 * t) * np.exp(-t * 28) * 0.4
    return fades(air * env * 0.65 + latch, 0.01, 0.08)


def glass_thud(seed: int = 21) -> np.ndarray:
    n = ns(0.18)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 115 * t) * np.exp(-t * 32)
    tap = bp(colored(n, rng(seed), 0.5), 350, 1400) * np.exp(-t * 40) * 0.6
    return fades((body + tap) * 0.55, 0.002, 0.04)


def brake_screech(dur: float = 1.15, seed: int = 31) -> np.ndarray:
    n = ns(dur)
    t = np.arange(n) / SR
    f = 1850 + 220 * np.sin(2 * np.pi * 6.5 * t) - 260 * (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    squeal = 0.45 * np.sin(ph) + 0.22 * np.sin(1.48 * ph)
    grit = bp(colored(n, rng(seed), 0.6), 900, 2400) * 0.35
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    return fades((squeal + grit) * env * 0.24, 0.02, 0.12)


def footstep(seed: int = 41) -> np.ndarray:
    n = ns(0.11)
    t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * 95 * t) * np.exp(-t * 42)
    scuff = bp(colored(n, rng(seed), 0.7), 300, 1800) * np.exp(-t * 48) * 0.5
    return fades((thump + scuff) * 0.42, 0.002, 0.02)


def synth_sfx() -> np.ndarray:
    buf = np.zeros((2, N), dtype=np.float64)

    # Subtle ambient evening street + bus approaches
    place(buf, bus_rumble(3.6, 48, 56, 1), 0.0, pan=-0.15, gain=0.55)
    place(buf, bus_rumble(2.4, 56, 44, 2), 3.6, pan=0.0, gain=0.65)
    place(buf, door_whoosh(0.55, 11), 6.08, pan=0.25, gain=0.95)
    place(buf, glass_thud(99), 7.45, pan=0.35, gain=1.15)  # Jo falls off curb

    # Mia banging on rear glass
    for k, ts in enumerate([11.65, 11.98, 12.30, 12.62]):
        place(buf, glass_thud(20 + k), ts, pan=0.0, gain=1.05)

    # Bus speeds up (trap)
    place(buf, bus_rumble(2.5, 54, 96, 3), 18.95, pan=0.0, gain=0.85)

    # Jo running to next stop
    for k in range(6):
        place(buf, footstep(40 + k), 21.52 + k * 0.19, pan=0.2, gain=0.85)

    # Brakes scream + doors open + jumps
    place(buf, brake_screech(1.15, 31), 24.50, pan=0.0, gain=0.90)
    place(buf, door_whoosh(0.55, 12), 25.70, pan=0.25, gain=0.85)
    place(buf, footstep(51), 26.25, pan=0.25, gain=1.2)
    place(buf, footstep(52), 28.05, pan=0.30, gain=1.2)

    # Bus pulls away
    place(buf, bus_rumble(3.2, 50, 74, 4), 28.85, pan=-0.1, gain=0.65)

    # Ari sprints after bus
    for k in range(7):
        place(buf, footstep(60 + k), 34.22 + k * 0.18, pan=-0.1, gain=0.90)

    # Brake lights + screech + BOTH DOORS OPEN stereo
    place(buf, brake_screech(0.90, 32), 36.60, pan=0.0, gain=0.82)
    place(buf, door_whoosh(0.65, 13), 38.25, pan=-0.65, gain=0.95)
    place(buf, door_whoosh(0.65, 14), 38.28, pan=0.65, gain=0.95)

    return hp(buf, 45)


def speech_duck_curve(words: list[dict], depth_db: float = -3.8) -> np.ndarray:
    ctrl = 1000
    nc = int(DUR * ctrl) + 2
    va = np.zeros(nc)
    for w in words:
        va[max(0, int((float(w["s"]) - 0.05) * ctrl)) : min(nc, int((float(w["e"]) + 0.08) * ctrl))] = 1.0
    ka, kr = 1 - np.exp(-1 / (0.04 * ctrl)), 1 - np.exp(-1 / (0.28 * ctrl))
    env = np.zeros(nc)
    e = 0.0
    for i in range(nc):
        tgt = va[i]
        e += (tgt - e) * (ka if tgt > e else kr)
        env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth_db * env)


def limiter(x: np.ndarray, ceil_db: float = CEIL_DBTP) -> np.ndarray:
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    la = max(1, ns(0.003))
    g1 = ndimage.minimum_filter1d(gr, 2 * la + 1, mode="nearest")
    g3 = np.minimum(ndimage.uniform_filter1d(g1, 2 * la + 1, mode="nearest"), 1.0)
    return x * g3[None, :]


def main() -> None:
    words = json.loads((ROOT / "voice" / "blocky_bang" / "words_clean.json").read_text(encoding="utf-8"))
    v = load_voice()
    sfx = synth_sfx()
    dk = speech_duck_curve(words)
    # Place SFX ~ -8 dB under voice on average
    s_mix = sfx * dbg(integrated(v) - integrated(sfx) - 6.5 + dk)[None, :]

    mix0 = v + s_mix
    G = TARGET_LUFS - integrated(mix0)
    for _ in range(4):
        y = limiter(mix0 * dbg(G))
        L = integrated(y)
        if abs(L - TARGET_LUFS) < 0.05:
            break
        G += TARGET_LUFS - L

    y = fades(y, 0.0, 0.04)
    out_dir = ROOT / "audio" / "blocky_bang"
    out_dir.mkdir(parents=True, exist_ok=True)
    write_wav(str(out_dir / "mix.wav"), y)

    pub_dir = ROOT / "public" / "audio" / "blocky_bang"
    pub_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(out_dir / "mix.wav", pub_dir / "mix.wav")
    print(f"Mastered mix.wav: {integrated(y):.2f} LUFS, LRA {lra(y):.1f} LU, Peak {true_peak(y):.2f} dBTP")


if __name__ == "__main__":
    main()

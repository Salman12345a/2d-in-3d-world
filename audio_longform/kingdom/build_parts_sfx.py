#!/usr/bin/env python3
"""Synthesize clean physical Foley SFX stems (`sfx.wav`) for all 5 parts of `kingdom`.

Uses strictly `audio/dsp.py` (`lp`, `bp`, `colored`, `modal`, `fades`) — zero white-noise hiss,
zero harsh >2.5 kHz energy, and exact frame alignment to `Part 01..Part 05`.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "audio"))

from dsp import SR, bp, colored, fades, lp, modal, ns, rng as dsp_rng  # noqa: E402

MANIFEST_PATH = ROOT / "voice_longform" / "kingdom" / "manifest.json"
OUT_BASE = ROOT / "audio_longform" / "kingdom" / "parts"


def add_evt(buf: np.ndarray, t_sec: float, sig: np.ndarray, gain: float = 1.0) -> None:
    i0 = max(0, int(round(t_sec * SR)))
    i1 = min(len(buf), i0 + len(sig))
    if i1 > i0:
        buf[i0:i1] += sig[: i1 - i0].astype(np.float32) * gain


def synth_step(r, soft: bool = False) -> np.ndarray:
    m = lp(modal(0.11, [(85.0 if soft else 118.0, 1.0, 0.04), (210.0, 0.4, 0.025)], r), 1100.0)
    grit = bp(colored(ns(0.09), r, slope=1.6), 140.0, 720.0) * 0.18
    n = min(len(m), len(grit))
    m[:n] += grit[:n]
    return fades(m * 0.55, 0.004, 0.03)


def synth_wheel_creak(r, dur: float = 0.46) -> np.ndarray:
    m = int(dur * SR)
    t = np.arange(m, dtype=np.float64) / SR
    f = 152.0 + 26.0 * np.sin(2.0 * math.pi * 4.2 * t)
    ph = 2.0 * math.pi * np.cumsum(f) / SR
    wood = lp(np.sin(ph) * 0.35 + modal(dur, [(220.0, 0.5, 0.12)], r)[:m] * 0.2, 760.0)
    return fades(wood, 0.04, 0.14)


def synth_coin(r, freq: float = 1620.0) -> np.ndarray:
    c = lp(modal(0.28, [(freq * 0.68, 1.0, 0.08), (freq * 1.04, 0.65, 0.06)], r), 2100.0)
    return fades(c * 0.42, 0.002, 0.12)


def synth_hammer(r) -> np.ndarray:
    h = lp(modal(0.32, [(420.0, 1.0, 0.07), (880.0, 0.5, 0.05), (1320.0, 0.22, 0.03)], r), 1750.0)
    return fades(h * 0.48, 0.002, 0.12)


def synth_bell(r) -> np.ndarray:
    b = lp(modal(1.4, [(392.0, 1.0, 0.55), (784.0, 0.45, 0.36), (1176.0, 0.18, 0.22)], r), 1800.0)
    return fades(b * 0.42, 0.01, 0.35)


def synth_whip(r, dur: float = 0.20) -> np.ndarray:
    s = bp(colored(ns(dur), r, slope=1.5), 140.0, 680.0)
    return fades(s * 0.24, 0.05, 0.10)


def synth_paper(r, dur: float = 0.34) -> np.ndarray:
    s = bp(colored(ns(dur), r, slope=1.7), 180.0, 920.0)
    return fades(s * 0.20, 0.04, 0.12)


def build_part(part: dict, r) -> None:
    pid = part["id"]
    pnum = part["part"]
    dur = part["durationSec"]
    n = round(dur * SR)
    buf = np.zeros(n, dtype=np.float32)

    voice_wav = ROOT / "voice_longform" / "kingdom" / "parts" / pid / "voice.wav"
    v_sig, _ = sf.read(str(voice_wav), dtype="float32")
    v_pad = v_sig[:n] if len(v_sig) >= n else np.pad(v_sig, (0, n - len(v_sig)))
    v_env = lp(np.abs(v_pad.astype(np.float64)), 10.0)

    # Gentle brown ambient bed (`<= 420 Hz`, -28 dB under voice)
    bed = lp(colored(n, r, slope=1.9), 340.0) * 0.016
    buf += fades(bed, 0.3, 0.3).astype(np.float32)

    if pnum == 1:
        for k in range(6):
            add_evt(buf, 11.5 + k * 2.2, synth_wheel_creak(r, 0.44), 0.55)
        for tf in [27.5, 28.2, 29.0, 29.8]:
            add_evt(buf, tf, synth_step(r), 0.65)
        add_evt(buf, 31.2, synth_coin(r, 1520.0), 0.75)
        add_evt(buf, 52.0, synth_paper(r), 0.70)
        add_evt(buf, 55.2, synth_wheel_creak(r, 0.62), 0.75)
        for k in range(5):
            add_evt(buf, 59.0 + k * 1.4, synth_wheel_creak(r, 0.36), 0.55)
    elif pnum == 2:
        for tf in [1.2, 2.0, 2.8, 3.6, 4.5]:
            add_evt(buf, tf, synth_step(r), 0.60)
        add_evt(buf, 17.5, synth_paper(r), 0.70)
        add_evt(buf, 27.8, synth_coin(r, 1680.0), 0.70)
        add_evt(buf, 58.2, synth_step(r, soft=True), 0.55)
    elif pnum == 3:
        add_evt(buf, 1.3, synth_hammer(r), 0.75)
        add_evt(buf, 21.33, synth_whip(r), 0.85)
        add_evt(buf, 28.5, synth_coin(r, 1600.0), 0.72)
        add_evt(buf, 32.1, synth_coin(r, 1820.0), 0.72)
        for k in range(5):
            add_evt(buf, 36.6 + k * 0.45, synth_step(r), 0.62)
        add_evt(buf, 39.2, synth_coin(r, 1450.0), 0.75)
    elif pnum == 4:
        add_evt(buf, 4.6, synth_bell(r), 0.72)
        add_evt(buf, 14.0, synth_paper(r), 0.72)
        add_evt(buf, 19.2, synth_coin(r, 1760.0), 0.72)
        add_evt(buf, 42.67, synth_whip(r), 0.85)
        for k in range(8):
            add_evt(buf, 43.2 + k * 0.42, synth_step(r), 0.68)
        add_evt(buf, 53.3, synth_bell(r), 0.65)
        add_evt(buf, 57.8, synth_step(r, soft=True), 0.62)
    elif pnum == 5:
        add_evt(buf, 1.6, synth_wheel_creak(r, 0.45), 0.68)
        add_evt(buf, 11.7, synth_coin(r, 1720.0), 0.70)
        add_evt(buf, 47.0, synth_whip(r), 0.85)
        for k in range(6):
            add_evt(buf, 48.2 + k * 0.55, synth_wheel_creak(r, 0.32), 0.62)
        add_evt(buf, 54.5, synth_coin(r, 1640.0), 0.74)
        add_evt(buf, 62.2, synth_coin(r, 1920.0), 0.70)

    duck = 1.0 - 0.42 * np.clip(v_env * 8.0, 0.0, 1.0)
    buf = lp((buf * duck * 0.65).astype(np.float64), 2100.0).astype(np.float32)

    out_dir = OUT_BASE / pid
    out_dir.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_dir / "sfx.wav"), buf, SR, subtype="PCM_16")
    print(f"Wrote {out_dir / 'sfx.wav'} ({n / SR:.3f}s)")


def main() -> int:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    r = dsp_rng(909)
    for part in manifest["parts"]:
        build_part(part, r)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

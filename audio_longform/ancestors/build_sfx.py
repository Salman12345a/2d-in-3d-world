#!/usr/bin/env python3
"""
Clean Physics-Filtered Foley & SFX Builder for Long-Form `ancestors` (Zero Music, Zero Static Hiss).

Imports Butterworth filters (`lp`, `bp`), `colored` (pink/brown noise), and `modal` resonators
from `audio/dsp.py` (read-only) so every fire crackle, breeze, footstep, brush, and whoosh is
warm, natural, band-limited, and never injects broadband white-noise static over narration.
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
from dsp import SR, TAU, ns, tt, rng as make_rng, lp, bp, colored, modal, fades  # noqa: E402

MANIFEST_PATH = ROOT / "voice_longform" / "ancestors" / "manifest.json"
OUT_AUDIO = ROOT / "audio_longform" / "ancestors" / "parts"
FPS = 30.0


def add_at(buf: np.ndarray, sig: np.ndarray, frame: float, gain: float = 1.0) -> None:
    i0 = int(round((frame / FPS) * SR))
    if i0 >= len(buf):
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    n = min(len(sig), len(buf) - i0)
    if n > 0:
        buf[i0 : i0 + n] += sig[:n].astype(np.float32) * gain


def synth_hearth_warm(r: np.random.Generator, dur_s: float, snaps_per_s: float = 1.6) -> np.ndarray:
    """Soothing low-passed hearth ember glow + soft wood pops (ZERO white-noise fizz above 1.2 kHz!)."""
    n = ns(dur_s)
    ember = lp(colored(n, r, 1.8), 230.0, order=2) * 0.22
    out = ember.copy()
    n_snaps = int(dur_s * snaps_per_s)
    for _ in range(n_snaps):
        idx = int(r.integers(int(0.2 * SR), max(int(0.3 * SR), n - int(0.15 * SR))))
        f0 = float(r.uniform(380.0, 820.0))
        snap = modal(0.055, [(f0, 1.0, 0.011), (f0 * 1.6, 0.45, 0.006)], r)
        snap = lp(snap, 1200.0, order=2) * float(r.uniform(0.14, 0.30))
        out[idx : idx + len(snap)] += snap
    return fades(lp(out, 1300.0, order=2), 0.35, 0.35)


def synth_breeze_soft(r: np.random.Generator, dur_s: float, cutoff_hz: float = 360.0) -> np.ndarray:
    """Silky sub-400 Hz air movement — zero high-frequency hiss."""
    n = ns(dur_s)
    t = tt(dur_s)
    air = lp(colored(n, r, 1.5), cutoff_hz, order=2)
    swell = 0.58 + 0.42 * np.sin(TAU * 0.14 * t)
    return fades(air * swell * 0.28, 0.4, 0.4)


def synth_whoosh_clean(r: np.random.Generator, dur_s: float = 0.24) -> np.ndarray:
    """Warm band-passed 130-780 Hz air sweep for 6f world-shift whip-pans."""
    n = ns(dur_s)
    t = tt(dur_s)
    win = np.sin(np.pi * t / dur_s) ** 1.5
    air = bp(colored(n, r, 1.1), 130.0, 780.0, order=2)
    return fades(lp(air * win, 900.0, order=2) * 0.65, 0.01, 0.04)


def synth_step_soft(r: np.random.Generator, dirt: bool = True) -> np.ndarray:
    body = modal(0.09, [(115.0 if dirt else 155.0, 1.0, 0.022), (240.0, 0.4, 0.012)], r)
    scuff = lp(bp(colored(len(body), r, 1.0), 180.0, 680.0, 1), 800.0) * np.exp(-tt(0.09) / 0.018) * 0.35
    return fades((body * 0.6 + scuff) * 0.45, 0.002, 0.03)


def synth_chime_warm(r: np.random.Generator, f0: float, dur_s: float = 0.36) -> np.ndarray:
    m = modal(dur_s, [(f0, 1.0, 0.14), (f0 * 1.5, 0.35, 0.07)], r)
    return fades(lp(m, 3400.0) * 0.42, 0.004, 0.12)


def synth_brush_soft(r: np.random.Generator, dur_s: float = 0.28) -> np.ndarray:
    n = ns(dur_s)
    t = tt(dur_s)
    sw = bp(colored(n, r, 0.9), 320.0, 1650.0, 1) * np.sin(np.pi * t / dur_s) ** 1.2
    return fades(sw * 0.48, 0.02, 0.06)


def synth_flute_note(r: np.random.Generator, freq: float, dur_s: float) -> np.ndarray:
    t = tt(dur_s)
    vib = 1.0 + 0.007 * np.sin(TAU * 5.1 * t)
    tone = 0.85 * np.sin(TAU * freq * vib * t) + 0.18 * np.sin(TAU * freq * 2.0 * t)
    breath = bp(colored(len(t), r, 1.0), 300.0, 1400.0, 1) * 0.10
    return fades((tone + breath) * 0.38, 0.07, 0.22)


def main() -> int:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    r = make_rng(2026)

    for p in manifest["parts"]:
        pid = p["id"]
        dur_s = p["frames"] / FPS
        buf = np.zeros(ns(dur_s), dtype=np.float32)

        if pid == "part_01":
            for f in (12, 42, 72):
                add_at(buf, synth_chime_warm(r, 880.0, 0.20), f, 0.35)
            add_at(buf, synth_chime_warm(r, 290.0, 0.28), 262, 0.26)
            add_at(buf, modal(0.10, [(165.0, 1.0, 0.028), (380.0, 0.45, 0.015)], r), 305, 0.55)
            for f in range(480, 1220, 30):
                add_at(buf, lp(modal(0.035, [(960.0, 1.0, 0.008)], r), 1600.0), f, 0.22)
            add_at(buf, synth_whoosh_clean(r, 0.25), 1560, 0.85)

        elif pid == "part_02":
            add_at(buf, synth_whoosh_clean(r, 0.22), 0, 0.65)
            add_at(buf, synth_breeze_soft(r, 22.0, 340.0), 10, 0.42)
            add_at(buf, synth_hearth_warm(r, 16.0, 1.5), 120, 0.45)
            for f in range(690, 1450, 20):
                add_at(buf, synth_step_soft(r, True), f, 0.45)
            add_at(buf, synth_breeze_soft(r, 14.0, 380.0), 900, 0.42)
            add_at(buf, synth_hearth_warm(r, 11.0, 1.4), 1390, 0.42)

        elif pid == "part_03":
            add_at(buf, synth_hearth_warm(r, 7.2, 1.2), 5, 0.38)
            for f in range(175, 232, 16):
                add_at(buf, synth_step_soft(r, True), f, 0.45)
            add_at(buf, synth_whoosh_clean(r, 0.24), 233, 0.85)
            add_at(buf, synth_breeze_soft(r, 32.0, 320.0), 245, 0.45)
            for f in range(500, 585, 10):
                add_at(buf, synth_step_soft(r, True), f, 0.65)
            add_at(buf, lp(modal(0.18, [(95.0, 1.0, 0.05), (210.0, 0.6, 0.03)], r), 700.0), 642, 0.85)
            for f in range(740, 1210, 26):
                add_at(buf, synth_step_soft(r, True), f, 0.42)
            add_at(buf, synth_whoosh_clean(r, 0.24), 1253, 0.85)
            add_at(buf, synth_hearth_warm(r, 14.8, 1.6), 1265, 0.45)

        elif pid == "part_04":
            add_at(buf, synth_hearth_warm(r, 25.5, 1.5), 10, 0.42)
            add_at(buf, synth_whoosh_clean(r, 0.24), 808, 0.85)
            for f in range(825, 1180, 15):
                add_at(buf, lp(modal(0.03, [(1120.0, 1.0, 0.007)], r), 1800.0), f, 0.24)
            add_at(buf, synth_brush_soft(r, 0.26), 915, 0.45)
            add_at(buf, synth_chime_warm(r, 660.0, 0.42), 1295, 0.35)

        elif pid == "part_05":
            add_at(buf, synth_breeze_soft(r, 15.5, 350.0), 10, 0.40)
            for f in range(60, 460, 34):
                add_at(buf, synth_step_soft(r, False), f, 0.35)
            add_at(buf, synth_whoosh_clean(r, 0.24), 492, 0.85)
            for f in range(670, 1240, 22):
                add_at(buf, synth_step_soft(r, True), f, 0.58)
            add_at(buf, synth_whoosh_clean(r, 0.24), 1282, 0.85)
            for f in range(1320, 1640, 28):
                add_at(buf, synth_brush_soft(r, 0.30), f, 0.65)

        elif pid == "part_06":
            for f in (12, 185, 245):
                add_at(buf, synth_brush_soft(r, 0.26), f, 0.58)
            for f, hz in ((26, 740.0), (206, 830.0), (262, 920.0)):
                add_at(buf, synth_chime_warm(r, hz, 0.38), f, 0.36)
            add_at(buf, synth_breeze_soft(r, 27.5, 260.0), 660, 0.45)
            add_at(buf, synth_hearth_warm(r, 22.0, 1.1), 720, 0.38)
            add_at(buf, synth_flute_note(r, 392.0, 0.52), 1015, 0.45)
            add_at(buf, synth_flute_note(r, 440.0, 0.52), 1075, 0.48)
            add_at(buf, synth_flute_note(r, 523.25, 0.82), 1110, 0.52)

        out_dir = OUT_AUDIO / pid
        out_dir.mkdir(parents=True, exist_ok=True)
        out_wav = out_dir / "sfx.wav"
        sf.write(str(out_wav), np.clip(buf, -0.75, 0.75), SR, subtype="PCM_16")
        rms = float(np.sqrt(np.mean(buf**2) + 1e-12))
        print(f"  [build_sfx_v2] {pid}: {dur_s:.2f}s RMS={20 * math.log10(rms):.1f} dBFS (clean filtered)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

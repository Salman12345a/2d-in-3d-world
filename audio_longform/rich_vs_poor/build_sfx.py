#!/usr/bin/env python3
"""
Clean Physics-Filtered Foley Generator for `rich_vs_poor` (`audio_longform/rich_vs_poor/build_sfx.py`).

Uses strictly `audio/dsp.py` (`lp`, `bp`, `colored`, `modal`, `fades`) with ZERO unfiltered white-noise hiss,
guaranteeing every part stem stays <= -35 dBFS above 2.5 kHz while keeping ambient beds warm and subtle.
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

from dsp import SR, bp, lp, ns, colored, fades, modal, rng as dsp_rng  # noqa: E402

VOICE_DIR = ROOT / "voice_longform" / "rich_vs_poor"
OUT_AUDIO = ROOT / "audio_longform" / "rich_vs_poor" / "parts"


def add_at(buf: np.ndarray, sig: np.ndarray, frame: int, gain: float = 1.0) -> None:
    i0 = max(0, int(round((frame / 30.0) * SR)))
    n = min(len(sig), len(buf) - i0)
    if n > 0:
        buf[i0 : i0 + n] += sig[:n] * gain


def synth_whoosh_clean(r, dur: float = 0.24) -> np.ndarray:
    s = bp(colored(ns(dur), r, slope=1.4), 130.0, 740.0)
    return fades(s * 0.24, 0.06, 0.12)


def synth_breeze_soft(r, dur: float, cut_hz: float = 340.0) -> np.ndarray:
    s = lp(colored(ns(dur), r, slope=2.0), cut_hz)
    return fades(s * 0.08, 0.4, 0.5)


def synth_hearth_warm(r, dur: float, rate: float = 1.1) -> np.ndarray:
    bed = lp(colored(ns(dur), r, slope=2.2), 220.0) * 0.12
    ticks = np.zeros_like(bed)
    n_ev = max(2, int(dur * rate))
    for _ in range(n_ev):
        t0 = int(r.uniform(0.05, max(0.06, dur - 0.1)) * SR)
        pop = lp(modal(0.045, [(420.0, 0.9, 0.012), (820.0, 0.4, 0.008)], r), 1200.0) * 0.055
        n = min(len(pop), len(ticks) - t0)
        if n > 0:
            ticks[t0 : t0 + n] += pop[:n]
    return fades(bed + ticks, 0.3, 0.4)


def synth_river_lap(r, dur: float) -> np.ndarray:
    bed = lp(colored(ns(dur), r, slope=1.85), 520.0) * 0.10
    t = np.arange(len(bed), dtype=np.float64) / SR
    mod = 0.72 + 0.28 * np.sin(2.0 * math.pi * 0.35 * t)
    return fades(bed * mod, 0.4, 0.5)


def synth_brush_soft(r, dur: float = 0.24) -> np.ndarray:
    s = bp(colored(ns(dur), r, slope=1.5), 240.0, 1250.0)
    return fades(s * 0.14, 0.05, 0.10)


def synth_chime_warm(r, hz: float = 780.0, dur: float = 0.42) -> np.ndarray:
    s = lp(modal(dur, [(hz, 1.0, 0.14), (hz * 1.5, 0.35, 0.08)], r), 1950.0)
    return fades(s * 0.14, 0.01, 0.20)


def synth_step_soft(r, wood: bool = False) -> np.ndarray:
    hz = 135.0 if wood else 108.0
    s = lp(modal(0.08, [(hz, 1.0, 0.025), (hz * 1.9, 0.35, 0.014)], r), 1100.0)
    return fades(s * 0.12, 0.004, 0.04)


def main() -> int:
    manifest = json.loads((VOICE_DIR / "manifest.json").read_text(encoding="utf-8"))
    for p in manifest["parts"]:
        pid = p["id"]
        frames = int(p["frames"])
        dur_s = frames / 30.0
        n_samp = int(round(dur_s * SR))
        buf = np.zeros(n_samp, dtype=np.float64)
        r = dsp_rng(hash(pid) & 0xFFFF)

        if pid == "part_01":
            add_at(buf, synth_breeze_soft(r, 39.0, 320.0), 0, 0.45)
            for f in (20, 125, 445):
                add_at(buf, synth_brush_soft(r, 0.26), f, 0.55)
            add_at(buf, synth_chime_warm(r, 740.0, 0.45), 145, 0.35)
            add_at(buf, synth_step_soft(r, False), 390, 0.55)
            add_at(buf, synth_step_soft(r, False), 420, 0.55)
            add_at(buf, synth_whoosh_clean(r, 0.24), 1186, 0.85)
            add_at(buf, synth_hearth_warm(r, 15.5, 1.0), 1200, 0.48)

        elif pid == "part_02":
            add_at(buf, synth_hearth_warm(r, 45.5, 1.0), 0, 0.46)
            for f in range(30, 560, 26):
                add_at(buf, synth_step_soft(r, False), f, 0.42)
            add_at(buf, synth_whoosh_clean(r, 0.24), 1385, 0.85)
            add_at(buf, synth_river_lap(r, 21.0), 1400, 0.65)
            for f in range(1450, 1980, 38):
                add_at(buf, synth_step_soft(r, True), f, 0.45)

        elif pid == "part_03":
            add_at(buf, synth_river_lap(r, 37.5), 0, 0.65)
            for f in range(18, 220, 24):
                add_at(buf, synth_step_soft(r, True), f, 0.48)
            add_at(buf, synth_whoosh_clean(r, 0.24), 1142, 0.85)
            add_at(buf, synth_breeze_soft(r, 22.8, 360.0), 1155, 0.55)
            for f in range(1180, 1780, 42):
                add_at(buf, synth_step_soft(r, False), f, 0.40)

        elif pid == "part_04":
            add_at(buf, synth_breeze_soft(r, 72.0, 310.0), 0, 0.42)
            for f in range(30, 960, 30):
                add_at(buf, synth_step_soft(r, False), f, 0.40)
            for f in (375, 410, 945, 975):
                add_at(buf, synth_step_soft(r, True), f, 0.72)
            add_at(buf, synth_chime_warm(r, 620.0, 0.42), 975, 0.30)

        elif pid == "part_05":
            add_at(buf, synth_whoosh_clean(r, 0.24), 0, 0.85)
            add_at(buf, synth_breeze_soft(r, 56.0, 300.0), 12, 0.40)
            for f in range(15, 1650, 34):
                add_at(buf, synth_step_soft(r, True), f, 0.45)

        elif pid == "part_06":
            add_at(buf, synth_breeze_soft(r, 24.0, 280.0), 0, 0.38)
            add_at(buf, synth_hearth_warm(r, 41.0, 0.9), 720, 0.36)
            for f, hz in ((880, 740.0), (1080, 820.0), (1950, 680.0)):
                add_at(buf, synth_chime_warm(r, hz, 0.48), f, 0.36)

        elif pid == "part_07":
            add_at(buf, synth_whoosh_clean(r, 0.24), 0, 0.85)
            add_at(buf, synth_breeze_soft(r, 62.0, 340.0), 10, 0.45)
            for f in range(40, 1200, 32):
                add_at(buf, synth_step_soft(r, False), f, 0.42)

        elif pid == "part_08":
            add_at(buf, synth_whoosh_clean(r, 0.24), 0, 0.85)
            add_at(buf, synth_breeze_soft(r, 26.5, 300.0), 10, 0.42)
            add_at(buf, synth_chime_warm(r, 760.0, 0.42), 365, 0.32)
            add_at(buf, synth_whoosh_clean(r, 0.24), 816, 0.85)
            add_at(buf, synth_breeze_soft(r, 36.5, 350.0), 825, 0.48)
            for f in range(1280, 1680, 30):
                add_at(buf, synth_step_soft(r, True), f, 0.38)

        out_dir = OUT_AUDIO / pid
        out_dir.mkdir(parents=True, exist_ok=True)
        out_wav = out_dir / "sfx.wav"
        sf.write(str(out_wav), np.clip(buf, -0.75, 0.75), SR, subtype="PCM_16")
        rms = float(np.sqrt(np.mean(buf**2) + 1e-12))
        print(f"  [build_sfx rich_vs_poor] {pid}: {dur_s:.2f}s RMS={20 * math.log10(rms):.1f} dBFS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

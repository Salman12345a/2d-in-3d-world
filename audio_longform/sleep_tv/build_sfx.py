#!/usr/bin/env python3
"""
Clean Physics-Filtered Foley & SFX Generator for `sleep_tv` (`audio_longform/sleep_tv/build_sfx.py`).
Uses strictly `audio/dsp.py` (`lp`, `bp`, `colored`, `modal`, `fades`) — zero white-noise hiss,
zero harsh >2.5 kHz energy, and exact frame alignment to `Part 01..Part 06`.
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

VOICE_DIR = ROOT / "voice_longform" / "sleep_tv"
OUT_AUDIO = ROOT / "audio_longform" / "sleep_tv" / "parts"


def add_at(buf: np.ndarray, sig: np.ndarray, frame: int, gain: float = 1.0) -> None:
    i0 = max(0, int(round((frame / 30.0) * SR)))
    n = min(len(sig), len(buf) - i0)
    if n > 0:
        buf[i0 : i0 + n] += sig[:n] * gain


def synth_whoosh_clean(r, dur: float = 0.22) -> np.ndarray:
    s = bp(colored(ns(dur), r, slope=1.5), 140.0, 680.0)
    return fades(s * 0.22, 0.06, 0.12)


def synth_tv_murmur(r, dur: float) -> np.ndarray:
    bed = bp(colored(ns(dur), r, slope=1.9), 150.0, 620.0) * 0.08
    t = np.arange(len(bed), dtype=np.float64) / SR
    mod = 0.68 + 0.32 * np.sin(2.0 * math.pi * 0.8 * t) * np.cos(2.0 * math.pi * 0.23 * t)
    return fades(bed * mod, 0.25, 0.12)


def synth_power_down(r) -> np.ndarray:
    click = lp(modal(0.06, [(320.0, 1.0, 0.015), (610.0, 0.4, 0.01)], r), 1100.0) * 0.22
    t = np.arange(int(0.45 * SR), dtype=np.float64) / SR
    sweep = np.sin(2.0 * math.pi * (240.0 * np.exp(-5.0 * t)) * t) * np.exp(-6.0 * t) * 0.11
    out = np.zeros_like(sweep)
    out[: len(click)] += click
    out += lp(sweep, 900.0)
    return fades(out, 0.005, 0.15)


def synth_tv_click(r) -> np.ndarray:
    s = lp(modal(0.05, [(420.0, 1.0, 0.012), (960.0, 0.35, 0.008)], r), 1400.0)
    return fades(s * 0.22, 0.004, 0.025)


def synth_rustle(r, dur: float = 0.35) -> np.ndarray:
    s = bp(colored(ns(dur), r, slope=1.6), 220.0, 980.0)
    return fades(s * 0.13, 0.06, 0.14)


def synth_clock_tick(r) -> np.ndarray:
    s = lp(modal(0.04, [(720.0, 1.0, 0.009), (1240.0, 0.3, 0.006)], r), 1600.0)
    return fades(s * 0.10, 0.003, 0.02)


def synth_city_bed(r, dur: float) -> np.ndarray:
    return fades(lp(colored(ns(dur), r, slope=2.1), 280.0) * 0.11, 0.35, 0.4)


def synth_fridge_hum(dur: float) -> np.ndarray:
    t = np.arange(int(dur * SR), dtype=np.float64) / SR
    hum = (0.045 * np.sin(2.0 * math.pi * 120.0 * t) + 0.025 * np.sin(2.0 * math.pi * 180.0 * t))
    return fades(hum, 0.4, 0.4)


def synth_passby_car(r) -> np.ndarray:
    s = lp(colored(ns(1.8), r, slope=1.8), 320.0)
    return fades(s * 0.16, 0.75, 0.75)


def synth_door_latch(r) -> np.ndarray:
    c1 = lp(modal(0.08, [(260.0, 1.0, 0.025), (540.0, 0.45, 0.016)], r), 1100.0) * 0.20
    creak = bp(colored(ns(0.55), r, slope=1.5), 180.0, 560.0) * 0.12
    out = np.zeros(len(creak), dtype=np.float64)
    out[: len(c1)] += c1
    out += fades(creak, 0.05, 0.20)
    return out


def synth_pulse_beep(r, hz: float = 680.0) -> np.ndarray:
    s = lp(modal(0.11, [(hz, 1.0, 0.045)], r), 1500.0)
    return fades(s * 0.085, 0.008, 0.04)


def synth_step_soft(r, wood: bool = True) -> np.ndarray:
    hz = 132.0 if wood else 108.0
    s = lp(modal(0.08, [(hz, 1.0, 0.024), (hz * 1.8, 0.3, 0.012)], r), 1050.0)
    return fades(s * 0.12, 0.004, 0.035)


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
            add_at(buf, synth_tv_murmur(r, 11.4), 10, 0.85)
            add_at(buf, synth_power_down(r), 346, 1.0)
            for f in (540, 610, 675, 705):
                add_at(buf, synth_rustle(r, 0.34), f, 0.85)
            for f in range(749, 1090, 30):
                add_at(buf, synth_clock_tick(r), f, 0.72)
            add_at(buf, synth_whoosh_clean(r, 0.22), 1210, 0.85)
            add_at(buf, synth_city_bed(r, 19.5), 1220, 0.82)
            for f in range(1235, 1680, 22):
                add_at(buf, synth_step_soft(r, True), f, 0.50)

        elif pid == "part_02":
            add_at(buf, synth_city_bed(r, 10.5), 0, 0.70)
            add_at(buf, synth_pulse_beep(r, 540.0), 82, 0.90)  # work error ping
            add_at(buf, synth_whoosh_clean(r, 0.22), 328, 0.85)
            add_at(buf, synth_fridge_hum(30.0), 340, 0.40)  # subtle lab room tone
            for f in range(360, 1090, 42):
                add_at(buf, synth_step_soft(r, True), f, 0.36)
            add_at(buf, synth_whoosh_clean(r, 0.22), 1300, 0.85)
            add_at(buf, synth_tv_murmur(r, 32.0), 1315, 0.72)

        elif pid == "part_03":
            add_at(buf, synth_whoosh_clean(r, 0.22), 0, 0.85)
            add_at(buf, synth_fridge_hum(25.0), 10, 0.40)
            add_at(buf, synth_whoosh_clean(r, 0.22), 783, 0.85)
            add_at(buf, synth_door_latch(r), 918, 0.95)  # mysterious door opens
            add_at(buf, synth_power_down(r), 992, 0.85)  # thriller cliffhanger cut
            add_at(buf, synth_tv_murmur(r, 9.0), 1150, 0.70)
            add_at(buf, synth_whoosh_clean(r, 0.22), 1432, 0.85)

        elif pid == "part_04":
            add_at(buf, synth_door_latch(r), 114, 0.90)
            for f in range(185, 325, 22):
                add_at(buf, synth_step_soft(r, True), f, 0.55)
            add_at(buf, synth_fridge_hum(11.0), 380, 0.75)  # refrigerator notice
            add_at(buf, synth_passby_car(r), 470, 0.95)     # passing car
            for f in (525, 540, 555):
                add_at(buf, synth_step_soft(r, True), f, 0.65)  # footsteps upstairs
            add_at(buf, synth_tv_click(r), 718, 1.0)
            add_at(buf, synth_tv_murmur(r, 11.0), 722, 0.80)
            add_at(buf, synth_whoosh_clean(r, 0.22), 1058, 0.85)
            add_at(buf, synth_fridge_hum(34.0), 1070, 0.35)

        elif pid == "part_05":
            add_at(buf, synth_whoosh_clean(r, 0.22), 0, 0.85)
            add_at(buf, synth_tv_murmur(r, 22.0), 10, 0.75)
            add_at(buf, synth_whoosh_clean(r, 0.22), 686, 0.85)
            add_at(buf, synth_tv_click(r), 815, 0.80)  # ceiling room light switch
            for f in range(700, 815, 26):
                add_at(buf, synth_pulse_beep(r, 560.0), f, 0.62)  # calm HR
            for f in range(820, 1440, 18):
                add_at(buf, synth_pulse_beep(r, 740.0), f, 0.68)  # elevated HR

        elif pid == "part_06":
            for f in range(15, 480, 22):
                add_at(buf, synth_pulse_beep(r, 700.0), f, 0.50)
            add_at(buf, synth_whoosh_clean(r, 0.22), 490, 0.85)
            for f in range(510, 1020, 24):
                add_at(buf, synth_step_soft(r, True), f, 0.45)
            add_at(buf, synth_tv_click(r), 1300, 0.95)  # TV clicks OFF
            add_at(buf, synth_rustle(r, 0.32), 1240, 0.75)
            # Soft warm fading audio tone (`f=1340..1760`)
            add_at(buf, fades(synth_tv_murmur(r, 13.5) * 0.55, 0.4, 6.5), 1345, 0.75)

        out_dir = OUT_AUDIO / pid
        out_dir.mkdir(parents=True, exist_ok=True)
        sf.write(str(out_dir / "sfx.wav"), buf.astype(np.float32), SR, subtype="PCM_16")
        print(f"[build_sfx] {pid}: {dur_s:.2f}s -> {out_dir / 'sfx.wav'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

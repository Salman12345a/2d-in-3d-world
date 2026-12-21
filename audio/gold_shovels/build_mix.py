"""Synthesize clean physical Foley SFX stems and two-pass master mix for `gold_shovels`.

Rules:
- Preserves `voice/gold_shovels/voice.wav` timing 100% untouched.
- Voice + filtered SFX by default (zero unprompted music, zero HF hiss >2.5 kHz).
- Two-pass EBU R128 loudnorm master to `-14.5 LUFS`, `TP <= -1.5 dBTP` (`48 kHz` stereo WAV).
"""
from __future__ import annotations

import json
import math
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
VOICE_WAV = ROOT / "voice" / "gold_shovels" / "voice.wav"
OUT_DIR = ROOT / "audio" / "gold_shovels"
SR = 48000
TOTAL_FRAMES = 1245
DUR = TOTAL_FRAMES / 30.0  # 41.500s exact
N = round(DUR * SR)


def lowpass_1pole(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    alpha = math.exp(-2.0 * math.pi * cutoff_hz / SR)
    y = np.empty_like(x)
    acc = 0.0
    a1 = 1.0 - alpha
    for i in range(len(x)):
        acc = alpha * acc + a1 * float(x[i])
        y[i] = acc
    return y


def add_event(buf: np.ndarray, t_sec: float, sig: np.ndarray, gain: float = 1.0, pan: float = 0.0) -> None:
    i0 = max(0, int(round(t_sec * SR)))
    i1 = min(N, i0 + len(sig))
    if i1 <= i0:
        return
    seg = sig[: i1 - i0] * gain
    gl = math.sqrt(0.5 * (1.0 - pan))
    gr = math.sqrt(0.5 * (1.0 + pan))
    buf[i0:i1, 0] += seg * gl
    buf[i0:i1, 1] += seg * gr


def synth_whip(rng: np.random.Generator, dur_s: float = 0.22) -> np.ndarray:
    m = int(round(dur_s * SR))
    t = np.arange(m) / SR
    env = np.sin(math.pi * t / dur_s) ** 1.4
    noise = lowpass_1pole(rng.standard_normal(m).astype(np.float32), 750.0)
    tone = np.sin(2.0 * math.pi * (140.0 + 180.0 * np.sin(math.pi * t / dur_s)) * t).astype(np.float32)
    return lowpass_1pole((noise * 0.65 + tone * 0.35) * env, 1200.0)


def synth_footstep(rng: np.random.Generator, soft: bool = False) -> np.ndarray:
    dur_s = 0.11
    m = int(round(dur_s * SR))
    t = np.arange(m) / SR
    f0 = 72.0 if soft else 108.0
    thud = np.sin(2.0 * math.pi * f0 * np.exp(-22.0 * t) * t).astype(np.float32) * np.exp(-28.0 * t)
    grit = lowpass_1pole(rng.standard_normal(m).astype(np.float32), 950.0) * np.exp(-36.0 * t)
    return lowpass_1pole(thud * 0.72 + grit * 0.28, 1300.0)


def synth_coin_clink(freq: float = 1850.0) -> np.ndarray:
    dur_s = 0.28
    m = int(round(dur_s * SR))
    t = np.arange(m) / SR
    # Warm metallic clink capped cleanly below 2.4 kHz (no harsh ultra-HF hiss)
    s = (
        0.55 * np.sin(2.0 * math.pi * (freq * 0.68) * t) * np.exp(-16.0 * t)
        + 0.45 * np.sin(2.0 * math.pi * (freq * 1.05) * t) * np.exp(-22.0 * t)
    ).astype(np.float32)
    return lowpass_1pole(s, 2300.0)


def synth_shovel_clang(rng: np.random.Generator) -> np.ndarray:
    dur_s = 0.36
    m = int(round(dur_s * SR))
    t = np.arange(m) / SR
    body = (
        0.50 * np.sin(2.0 * math.pi * 340.0 * t) * np.exp(-12.0 * t)
        + 0.35 * np.sin(2.0 * math.pi * 620.0 * t) * np.exp(-18.0 * t)
        + 0.15 * np.sin(2.0 * math.pi * 980.0 * t) * np.exp(-24.0 * t)
    ).astype(np.float32)
    hit = lowpass_1pole(rng.standard_normal(m).astype(np.float32), 1100.0) * np.exp(-42.0 * t)
    return lowpass_1pole(body * 0.78 + hit * 0.22, 1850.0)


def synth_gold_chime() -> np.ndarray:
    dur_s = 0.85
    m = int(round(dur_s * SR))
    t = np.arange(m) / SR
    sig = (
        0.48 * np.sin(2.0 * math.pi * 587.33 * t) * np.exp(-4.2 * t)
        + 0.35 * np.sin(2.0 * math.pi * 880.00 * t) * np.exp(-5.0 * t)
        + 0.22 * np.sin(2.0 * math.pi * 1174.66 * t) * np.exp(-6.5 * t)
    ).astype(np.float32)
    return lowpass_1pole(sig * (1.0 - np.exp(-90.0 * t)), 1950.0)


def synth_cloth_rustle(rng: np.random.Generator, dur_s: float = 0.45) -> np.ndarray:
    m = int(round(dur_s * SR))
    t = np.arange(m) / SR
    env = np.sin(math.pi * t / dur_s)
    n = lowpass_1pole(rng.standard_normal(m).astype(np.float32), 680.0)
    return lowpass_1pole(n * env, 900.0)


def synth_creak(dur_s: float = 0.42) -> np.ndarray:
    m = int(round(dur_s * SR))
    t = np.arange(m) / SR
    env = np.sin(math.pi * t / dur_s) ** 1.2
    f = 185.0 - 45.0 * (t / dur_s) + 12.0 * np.sin(2.0 * math.pi * 18.0 * t)
    phase = 2.0 * math.pi * np.cumsum(f) / SR
    return lowpass_1pole(np.sin(phase).astype(np.float32) * env, 850.0)


def measure_hf_db(audio: np.ndarray, cutoff_hz: float = 2500.0) -> tuple[float, float]:
    m = audio.mean(axis=1) if audio.ndim > 1 else audio
    rms = float(np.sqrt(np.mean(m.astype(np.float64) ** 2) + 1e-18))
    X = np.fft.rfft(m.astype(np.float64))
    freqs = np.fft.rfftfreq(len(m), 1.0 / SR)
    mask = freqs > cutoff_hz
    hf_e = (float(np.sum(np.abs(X[mask]) ** 2)) * 2.0) / (len(m) ** 2) if np.any(mask) else 1e-18
    return 20.0 * math.log10(max(rms, 1e-18)), 20.0 * math.log10(max(math.sqrt(hf_e), 1e-18))


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    v_raw, sr = sf.read(str(VOICE_WAV), dtype="float32")
    assert sr == SR, f"Unexpected voice SR={sr}"
    v_mono = np.zeros(N, dtype=np.float32)
    take = min(N, len(v_raw))
    v_mono[:take] = v_raw[:take]

    # Voice centered stereo stem (untouched timing!)
    voice_st = np.stack([v_mono, v_mono], axis=1)
    sf.write(str(OUT_DIR / "stem_voice.wav"), voice_st, SR, subtype="PCM_16")

    # Filtered Physical Foley SFX Stem
    rng = np.random.default_rng(707)
    sfx = np.zeros((N, 2), dtype=np.float32)

    # Beat 1 (0..75): Miners rushing over gravel + pickaxe tap
    for idx, tf in enumerate([8, 17, 26, 35, 44, 53, 62]):
        add_event(sfx, tf / 30.0, synth_footstep(rng), 0.24, pan=-0.2 + (idx % 3) * 0.2)
    add_event(sfx, 1.35, synth_shovel_clang(rng), 0.18, pan=-0.15)

    # All 7 world-whip transitions (`75, 472, 555, 614, 694, 1122, 1170`)
    for wf, pan in [(75, 0.35), (472, -0.35), (555, 0.35), (614, -0.35), (694, 0.35), (1122, -0.35), (1170, 0.35)]:
        add_event(sfx, wf / 30.0, synth_whip(rng), 0.26, pan=pan)

    # Beat 2 (110..160): Buying shovels + coin pouch
    add_event(sfx, 3.70, synth_coin_clink(1450.0), 0.22, pan=-0.1)
    add_event(sfx, 4.45, synth_shovel_clang(rng), 0.28, pan=-0.2)
    add_event(sfx, 4.90, synth_shovel_clang(rng), 0.24, pan=0.1)

    # Beat 5 (395..450): Cot wood creak + blanket rustle
    add_event(sfx, 13.30, synth_creak(), 0.22, pan=0.15)
    add_event(sfx, 13.85, synth_cloth_rustle(rng), 0.28, pan=0.15)

    # Beat 6 (495..545): Gold discovered chime!
    add_event(sfx, 16.95, synth_gold_chime(), 0.26, pan=0.05)

    # Beat 7 (562..608): Hundreds arrive hustling
    for k in range(10):
        add_event(sfx, (562 + k * 4.5) / 30.0, synth_footstep(rng), 0.16, pan=-0.5 + (k % 5) * 0.25)

    # Beat 8 (630..680): Scraping rock empty-handed
    add_event(sfx, 21.65, synth_footstep(rng, soft=True), 0.22, pan=-0.2)
    add_event(sfx, 22.15, synth_footstep(rng, soft=True), 0.20, pan=0.2)

    # Beat 9 (702..750): Every shovel sold — brisk shovel clacks + coin jar clinks!
    for idx, sf_f in enumerate([704, 716, 728, 740]):
        add_event(sfx, sf_f / 30.0, synth_shovel_clang(rng), 0.20, pan=-0.15)
        add_event(sfx, (sf_f + 4) / 30.0, synth_coin_clink(1580.0 + idx * 90), 0.22, pan=0.15)

    # Beat 10 (795..860): Boots thump, rope swish, pickaxe clang
    add_event(sfx, 804 / 30.0, synth_footstep(rng, soft=True), 0.26, pan=0.2)
    add_event(sfx, 822 / 30.0, synth_cloth_rustle(rng, 0.30), 0.25, pan=0.25)
    add_event(sfx, 840 / 30.0, synth_shovel_clang(rng), 0.24, pan=0.2)

    # Beat 11 (895..985): Heavy defeated plodding footsteps
    for k in range(6):
        add_event(sfx, (895 + k * 14) / 30.0, synth_footstep(rng, soft=True), 0.20, pan=-0.25 + k * 0.1)

    # Beat 12 & 14 (1070..1225): Warm golden resolve chime & coin stack
    add_event(sfx, 1075 / 30.0, synth_coin_clink(1480.0), 0.22, pan=0.0)
    add_event(sfx, 1185 / 30.0, synth_gold_chime(), 0.22, pan=0.0)

    # Duck SFX cleanly during active speech (`~-7.5 dB` below voice) and soft clip
    voice_env = lowpass_1pole(np.abs(v_mono), 12.0)
    duck = 1.0 - 0.38 * np.clip(voice_env * 8.5, 0.0, 1.0)
    sfx *= duck[:, None] * 0.55

    # Strict final lowpass safety at 2.35 kHz on SFX so zero >2.5 kHz hiss ever appears
    sfx[:, 0] = lowpass_1pole(sfx[:, 0], 2350.0)
    sfx[:, 1] = lowpass_1pole(sfx[:, 1], 2350.0)
    rms_db, hf_db = measure_hf_db(sfx)
    print(f"SFX stem: RMS={rms_db:.1f} dBFS | HF(>2.5kHz)={hf_db:.1f} dBFS")
    assert hf_db <= -35.0, f"HF noise too high: {hf_db:.1f} dBFS"

    sf.write(str(OUT_DIR / "stem_sfx.wav"), sfx, SR, subtype="PCM_16")

    raw_mix = np.clip(voice_st * 0.92 + sfx * 0.72, -0.98, 0.98)
    raw_path = OUT_DIR / "_raw_mix.wav"
    out_mix = OUT_DIR / "mix.wav"
    sf.write(str(raw_path), raw_mix, SR, subtype="PCM_16")

    # Two-pass EBU R128 loudness normalization (`I=-14.5`, `TP=-1.5`)
    p1 = subprocess.run(
        ["ffmpeg", "-y", "-i", str(raw_path), "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=6:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    js = p1.stderr[p1.stderr.rfind("{"): p1.stderr.rfind("}") + 1]
    stats = json.loads(js)
    af = (
        f"loudnorm=I=-14.5:TP=-1.5:LRA=6:measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(raw_path), "-af", af, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(out_mix)],
        check=True,
    )
    raw_path.unlink(missing_ok=True)
    print(f"Master mix ready: {out_mix} ({N / SR:.3f}s)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

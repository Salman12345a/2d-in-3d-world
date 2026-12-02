# Master audio mix for "Two Men: Buckets vs Pipeline" (`pipeline`):
# Untouched user voiceover (voice/pipeline/voice.wav) + physics-synthesized Foley SFX only,
# speech ducking (-3.0 dB during active words), mastered to -14.5 LUFS / <= -1.2 dBTP,
# exact duration matching PIPELINE_FRAMES / 30 = 58.066667 s.
import os
import sys
import numpy as np
from scipy import ndimage, signal

import timeline as T
import sfx_pipeline

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dsp import SR, ns, st, hp, dbg, read_wav, write_wav, integrated, true_peak, lra, fades

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
N = ns(T.DUR)
TARGET_LUFS = -14.5
CEIL_DBTP = -1.2


def load_voice():
    x, sr = read_wav(os.path.join(ROOT, "voice", "pipeline", "voice.wav"))
    assert sr == SR, sr
    v = x[0] if x.shape[0] == 1 else x.mean(0)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return st(out)


def speech_duck_curve(words, depth_db=-3.2, pre=0.06, post=0.10, att=0.05, rel=0.35):
    ctrl = 1000
    nc = int(T.DUR * ctrl) + 2
    va = np.zeros(nc)
    for w in words:
        va[max(0, int((float(w["s"]) - pre) * ctrl)): min(nc, int((float(w["e"]) + post) * ctrl))] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc)
    e = 0.0
    for i in range(nc):
        tgt = va[i]
        e += (tgt - e) * (ka if tgt > e else kr)
        env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth_db * env)


def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :], g3


def main():
    words = T.words(os.path.join(ROOT, "voice", "pipeline", "words_clean.json"))
    v = load_voice()
    v_ref = integrated(v)
    print(f"Voice: {v_ref:.2f} LUFS, TP {true_peak(v):.2f} dBTP, N={N} ({N/SR:.4f}s)")

    s_raw = hp(sfx_pipeline.render(v_ref), 75)
    dk = speech_duck_curve(words)
    s_mix = s_raw * dbg(2.0 + dk)[None, :]

    mix0 = v + s_mix
    G = TARGET_LUFS - integrated(mix0)
    for it in range(5):
        y, _ = limiter(mix0 * dbg(G))
        L = integrated(y)
        print(f"Master iter {it}: gain {G:+.2f} dB -> {L:.2f} LUFS, TP {true_peak(y):.2f} dBTP")
        if abs(L - TARGET_LUFS) < 0.02:
            break
        G += TARGET_LUFS - L

    y = fades(y, 0.0, 0.04)
    write_wav(os.path.join(HERE, "mix.wav"), y)
    write_wav(os.path.join(HERE, "stem_voice.wav"), v * dbg(G))
    write_wav(os.path.join(HERE, "stem_sfx.wav"), s_mix * dbg(G))
    print(f"Wrote audio/pipeline/mix.wav | {integrated(y):.2f} LUFS | LRA {lra(y):.2f} LU | TP {true_peak(y):.2f} dBTP")


if __name__ == "__main__":
    main()

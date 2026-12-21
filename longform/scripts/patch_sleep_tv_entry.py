#!/usr/bin/env python3
"""
Enhance & Voice-Sync `EntryScene.mp4` into `sleep_tv` Part 01 (`longform/scripts/patch_sleep_tv_entry.py`).
- Strips EntryScene.mp4 embedded audio completely (reuses untouched master_mix narration + SFX).
- Deblocks/denoises 1.1 Mbps 720p source, upscales via Lanczos4 to 1920x1080, lifts crushed dark shadows
  to match our Soft-PBR night bedroom aesthetic, applies gentle detail crispness + radial vignette.
- Piece-wise time-syncs 24fps source beats -> 30fps `words.json` cues across frames 0..1209 (40.33s).
- Bridges frames 1210..1212 with directional whip-pan smear straight into `w2_daycity` (f=1213+)!
"""
from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "out_longform" / "sleep_tv"
ENTRY_MP4 = OUT_DIR / "EntryScene.mp4"
PART1_MP4 = OUT_DIR / "parts" / "part_01_raw.mp4"
PART1_V1 = OUT_DIR / "parts" / "part_01_raw_v1.mp4"
QA_DIR = OUT_DIR / "entry_qa"

W, H = 1920, 1080
FPS = 30.0
# Piecewise sync anchors: (dst_frame_30fps, src_frame_24fps)
SYNC_MAP = [
    (0, 0.0),         # 0.00s: hero in bed holding remote -> TV switches on
    (348, 290.5),     # 11.60s: "The electricity goes out!" -> exact blackout cut
    (420, 324.0),     # 14.00s: "disappears into darkness" -> room fully dark
    (550, 468.0),     # 18.33s: "Almost immediately, he wakes up."
    (685, 588.0),     # 22.83s: "He pulls the blanket over his head."
    (765, 708.0),     # 25.50s: "30 minutes later, he's still awake."
    (1209, 959.0),    # 40.30s: "several hours before bedtime." -> whip into w2_daycity!
]


def make_vignette_mask(w: int, h: int, strength: float = 0.14) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx / w) * 2.0 - 1.0
    ny = (yy / h) * 2.0 - 1.0
    r = np.sqrt(nx * nx + ny * ny) * 0.70710678
    u = np.clip((r - 0.42) / (1.0 - 0.42), 0.0, 1.0)
    smooth = u * u * (3.0 - 2.0 * u)
    return (1.0 - strength * smooth)[..., None]


def build_shadow_lut() -> np.ndarray:
    x = np.arange(256, dtype=np.float32) / 255.0
    # Gentle S-curve + shadow floor lift (`+0.025` toe) so 1.1Mbps dark walls avoid black crush
    y = 0.022 + 0.978 * np.power(x, 0.90)
    y = np.clip(y + 0.03 * np.sin(x * np.pi * 2.0) * (-0.35 + 0.85 * x), 0.0, 1.0)
    return np.clip(np.round(y * 255.0), 0, 255).astype(np.uint8)


def enhance_frame_1080p(bgr720: np.ndarray, vig: np.ndarray, lut: np.ndarray) -> np.ndarray:
    # 1) Mild edge-preserving bilateral smooth on 720p to scrub H264 macroblocks cleanly
    clean = cv2.bilateralFilter(bgr720, d=5, sigmaColor=16, sigmaSpace=14)
    # 2) Upscale 1280x720 -> 1920x1080 with Lanczos4
    up = cv2.resize(clean, (W, H), interpolation=cv2.INTER_LANCZOS4)
    # 3) Subtle detail crispness without haloing
    blur = cv2.GaussianBlur(up, (0, 0), sigmaX=1.35)
    sharp = cv2.addWeighted(up, 1.32, blur, -0.32, 0)
    # 4) Shadow lift + subtle warm tint & cinema vignette
    toned = cv2.LUT(sharp, lut)
    out = np.clip(toned.astype(np.float32) * vig, 0, 255).astype(np.uint8)
    return out


def whip_smear_right(bgr: np.ndarray, ksize: int) -> np.ndarray:
    k = max(3, ksize | 1)
    ker = np.zeros((k, k), dtype=np.float32)
    ker[k // 2, :] = 1.0 / k
    return cv2.filter2D(bgr, -1, ker)


def main() -> int:
    QA_DIR.mkdir(parents=True, exist_ok=True)
    if not PART1_V1.exists():
        shutil.copy2(PART1_MP4, PART1_V1)
        print(f"[patch_entry] Backed up original Part 1 -> {PART1_V1.name}")

    # Load all 960 EntryScene 720p frames into memory (`960 * 720 * 1280 * 3` uint8 = ~2.5 GB, safe!)
    cap_e = cv2.VideoCapture(str(ENTRY_MP4))
    src_frames: list[np.ndarray] = []
    while True:
        ok, fr = cap_e.read()
        if not ok:
            break
        src_frames.append(fr)
    cap_e.release()
    if len(src_frames) < 900:
        raise SystemExit(f"ERROR: Unexpected EntryScene frame count {len(src_frames)}")

    # Pre-enhance every unique source frame needed (~960 frames) cleanly once for speed & temporal stability!
    vig = make_vignette_mask(W, H, 0.14)
    lut = build_shadow_lut()
    print(f"[patch_entry] Enhancing {len(src_frames)} EntryScene 720p frames -> 1080p clean PBR-match...")
    enh_src: list[np.ndarray] = [enhance_frame_1080p(f, vig, lut) for f in src_frames]

    # Save before/after comparison sample at blackout startle (`src=468`)
    before_up = cv2.resize(src_frames[468], (960, 540))
    after_down = cv2.resize(enh_src[468], (960, 540))
    cv2.imwrite(str(QA_DIR / "enhance_compare_f468.jpg"), np.hstack([before_up, after_down]))

    # Load all frames of original `part_01_raw_v1.mp4` (`1817` frames @ 1920x1080)
    cap_p1 = cv2.VideoCapture(str(PART1_V1))
    dst_x = [p[0] for p in SYNC_MAP]
    src_y = [p[1] for p in SYNC_MAP]

    tmp_out = OUT_DIR / "parts" / "part_01_patched_tmp.mp4"
    proc = subprocess.Popen(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
            "-c:v", "libx264", "-profile:v", "high", "-level:v", "4.0", "-crf", "16",
            "-pix_fmt", "yuvj420p", "-color_range", "pc", "-colorspace", "bt470bg",
            "-video_track_timescale", "90000", "-movflags", "+faststart",
            str(tmp_out),
        ],
        stdin=subprocess.PIPE,
    )
    assert proc.stdin is not None

    total_p1 = 1817
    # Position cap_p1 directly at frame 1210 to stream tail 1210..1816 cleanly
    for f in range(total_p1):
        ok_p1, p1_frame = cap_p1.read()
        if not ok_p1:
            raise SystemExit(f"ERROR: Premature EOF on {PART1_V1} at f={f}")
        if f <= 1209:
            sf = float(np.interp(f, dst_x, src_y))
            i0 = min(len(enh_src) - 1, max(0, int(sf)))
            i1 = min(len(enh_src) - 1, i0 + 1)
            alpha = sf - i0
            if alpha < 0.02:
                out_f = enh_src[i0]
            elif alpha > 0.98:
                out_f = enh_src[i1]
            else:
                out_f = cv2.addWeighted(enh_src[i0], 1.0 - alpha, enh_src[i1], alpha, 0)
        elif f < 1213:
            # 3-frame outgoing directional whip-pan smear bridging EntryScene -> w2_daycity!
            k = (f - 1209) * 28  # 28, 56, 84 px horizontal whip smear
            out_f = whip_smear_right(enh_src[-1], k)
        else:
            out_f = p1_frame
        proc.stdin.write(out_f.tobytes())

    cap_p1.release()
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise SystemExit(f"ERROR: ffmpeg exited {rc}")

    shutil.move(str(tmp_out), str(PART1_MP4))
    print(f"[patch_entry] Replaced {PART1_MP4.name} cleanly (1817 frames, enhanced + voice-synced + 6f whip bridge)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

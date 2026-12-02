"""Apply continuous camera motion, whip-pan / dissolve transitions, dramatic flashes,
impact shakes, emotional grading, and fix the trailing black frame on out/Greedy/1129.mp4.
Outputs high-quality pre-caption frames to D:/greedy_seq/element-%04d.jpeg and out/Greedy/shots.json.
"""
import json
import math
import os
import cv2
import numpy as np

SRC = "out/Greedy/1129.mp4"
SEQ_DIR = "D:/greedy_seq"
STILL_DIR = "out/Greedy/stills"
os.makedirs(SEQ_DIR, exist_ok=True)
os.makedirs(STILL_DIR, exist_ok=True)

W, H = 1080, 1920
FPS = 30

# Exact visual cuts observed in 1129.mp4
SHOTS = [
    {"id": 1,  "a": 0,    "b": 114},
    {"id": 2,  "a": 114,  "b": 185},
    {"id": 3,  "a": 185,  "b": 210},
    {"id": 4,  "a": 210,  "b": 237},
    {"id": 5,  "a": 237,  "b": 326},
    {"id": 6,  "a": 326,  "b": 408},
    {"id": 7,  "a": 408,  "b": 496},
    {"id": 8,  "a": 496,  "b": 592},
    {"id": 9,  "a": 592,  "b": 822},
    {"id": 10, "a": 822,  "b": 1004},
    {"id": 11, "a": 1004, "b": 1168},
    {"id": 12, "a": 1168, "b": 1260},
    {"id": 13, "a": 1260, "b": 1345},
    {"id": 14, "a": 1345, "b": 1430},
]


def clamp01(x: float) -> float:
    return max(0.0, min(1.0, x))


def smoother(x: float) -> float:
    u = clamp01(x)
    return u * u * u * (u * (6 * u - 15) + 10)


def lerp(a: float, b: float, k: float) -> float:
    return a + (b - a) * k


def load_frames(path: str) -> list[np.ndarray]:
    cap = cv2.VideoCapture(path)
    frames = []
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        frames.append(fr)
    cap.release()
    # Fix frame 1429 if pitch black (<10 mean luma)
    if len(frames) >= 2 and frames[-1].mean() < 10.0:
        frames[-1] = frames[-2].copy()
    return frames


def zoom_pan_frame(
    img: np.ndarray,
    scale: float,
    cx: float = 0.5,
    cy: float = 0.5,
    dx_px: float = 0.0,
    dy_px: float = 0.0,
    rot_deg: float = 0.0,
) -> np.ndarray:
    """High-quality crop-zoom + subpixel translation + tiny camera roll strictly inside frame bounds (zero border mirror)."""
    if abs(scale - 1.0) < 1e-4 and abs(dx_px) < 0.05 and abs(dy_px) < 0.05 and abs(rot_deg) < 1e-3:
        return img

    rad = math.radians(abs(rot_deg))
    c, s = math.cos(rad), math.sin(rad)
    # Minimum scale required so rotated + shaken corners never sample outside [0..W, 0..H]
    min_sc_x = (W * 0.5 * c + H * 0.5 * s + abs(dx_px) + 2.0) / (W * 0.5)
    min_sc_y = (W * 0.5 * s + H * 0.5 * c + abs(dy_px) + 2.0) / (H * 0.5)
    eff_sc = max(scale, min_sc_x, min_sc_y)

    # Half-extents of valid source box centered at (sx, sy)
    hx = (W * 0.5 * c + H * 0.5 * s) / eff_sc + 1.0
    hy = (W * 0.5 * s + H * 0.5 * c) / eff_sc + 1.0

    # Desired source center nudged toward anchor (cx, cy), plus shake/pan offset, strictly clamped
    # Weight anchor shift cleanly within available slack (max_x - hx)
    target_sx = W * (0.5 + (cx - 0.5) * 0.85) - dx_px / eff_sc
    target_sy = H * (0.5 + (cy - 0.5) * 0.85) - dy_px / eff_sc
    sx = max(hx, min(W - hx, target_sx))
    sy = max(hy, min(H - hy, target_sy))

    M = cv2.getRotationMatrix2D((sx, sy), rot_deg, eff_sc)
    M[0, 2] += (W * 0.5 - sx)
    M[1, 2] += (H * 0.5 - sy)
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def directional_blur_h(img: np.ndarray, radius: int) -> np.ndarray:
    if radius <= 1:
        return img
    k = int(radius) | 1
    ker = np.ones((1, k), dtype=np.float32) / k
    return cv2.filter2D(img, -1, ker, borderType=cv2.BORDER_REFLECT_101)


def apply_grade(img: np.ndarray, sat_mult: float = 1.0, cool_shift: float = 0.0, glow: float = 0.0, warm_glow: bool = False) -> np.ndarray:
    out = img.astype(np.float32)
    if abs(sat_mult - 1.0) > 1e-3 or cool_shift > 1e-3:
        luma = out[:, :, 0] * 0.114 + out[:, :, 1] * 0.587 + out[:, :, 2] * 0.299
        out = luma[:, :, None] + (out - luma[:, :, None]) * sat_mult
        if cool_shift > 0:
            # Subtle cool-slate dusk shift on grief shots
            out[:, :, 0] *= 1.0 + 0.06 * cool_shift   # B
            out[:, :, 1] *= 1.0 - 0.01 * cool_shift   # G
            out[:, :, 2] *= 1.0 - 0.06 * cool_shift   # R
    if glow > 1e-3:
        tint = np.array([195.0, 232.0, 255.0], dtype=np.float32) if warm_glow else np.array([255.0, 255.0, 255.0], dtype=np.float32)
        out = out * (1.0 - glow) + tint * glow
    return np.clip(out, 0, 255).astype(np.uint8)


def cam_params_at(f: int):
    """Return (scale, cx, cy, dx, dy, rot_deg, glow, warm_glow, sat_mult, cool_shift) for frame f."""
    dx = dy = rot = glow = cool = 0.0
    warm_glow = False
    sat = 1.0

    # Shot 1: Barn walk-in (0..113)
    if f < 114:
        u = smoother(f / 113.0)
        sc = lerp(1.00, 1.045, u)
        cx, cy = 0.48, 0.52

    # Shot 2: Golden egg discovery! (114..184)
    elif f < 185:
        df = f - 114
        u = smoother(df / 70.0)
        sc = lerp(1.015, 1.045, u)
        cx, cy = 0.48, 0.55
        if df < 6:
            glow = 0.34 * ((1.0 - df / 6.0) ** 1.6)
            warm_glow = True
            dy = math.sin(df * 2.1) * 4.0 * (1.0 - df / 6.0)

    # Shot 3: Market sell egg (185..209)
    elif f < 210:
        u = smoother((f - 185) / 24.0)
        sc = lerp(1.015, 1.045, u)
        cx, cy = lerp(0.47, 0.53, u), 0.50

    # Shot 4: Market buys food (210..236)
    elif f < 237:
        df = f - 210
        u = smoother(df / 26.0)
        sc = lerp(1.025, 1.05, u)
        cx, cy = 0.48, 0.48
        if df < 4:
            dy = -3.0 * (1.0 - df / 4.0)

    # Shot 5: Night cottage peaceful sleep (237..325)
    elif f < 326:
        u = smoother((f - 237) / 88.0)
        sc = lerp(1.00, 1.075, u)
        cx, cy = 0.52, 0.44

    # Shot 6: Next morning another egg (326..407)
    elif f < 408:
        df = f - 326
        u = smoother(df / 81.0)
        sc = lerp(1.00, 1.055, u)
        cx, cy = 0.48, 0.54
        if df < 6:
            glow = 0.48 * ((1.0 - df / 6.0) ** 1.5)
            warm_glow = True

    # Shot 7: Wealth arrow morph -> market sack of gold (408..495)
    elif f < 496:
        u = smoother((f - 408) / 87.0)
        sc = lerp(1.005, 1.055, u)
        cx, cy = lerp(0.45, 0.52, u), lerp(0.50, 0.42, u)
        # subtle sparkle pop around morph completion (f444-450)
        if 442 <= f <= 450:
            glow = 0.14 * math.sin(math.pi * (f - 442) / 8.0)
            warm_glow = True

    # Shot 8: Poor hut -> Tudor manor transform (496..591)
    elif f < 592:
        u = smoother((f - 496) / 95.0)
        sc = lerp(1.00, 1.06, u)
        cx, cy = 0.50, 0.47
        if 536 <= f <= 544:
            glow = 0.16 * math.sin(math.pi * (f - 536) / 8.0)
            warm_glow = True

    # Shot 9: Study greed + thought cloud mountain of gold (592..821)
    elif f < 822:
        if f < 734:
            u = smoother((f - 592) / 141.0)
            sc = lerp(1.00, 1.075, u)
            cx, cy = 0.48, 0.52
            rot = lerp(0.0, 0.6, u)
        elif f < 758:
            # Ease smoothly up & widen as huge thought cloud expands to top of frame
            u = smoother((f - 734) / 24.0)
            sc = lerp(1.075, 1.025, u)
            cx, cy = 0.50, lerp(0.52, 0.25, u)
            rot = lerp(0.6, 0.0, u)
            if f < 742:
                glow = 0.16 * math.sin(math.pi * (f - 734) / 8.0)
                warm_glow = True
        else:
            u = smoother((f - 758) / 63.0)
            sc = lerp(1.025, 1.042, u)
            cx, cy = 0.50, 0.25

    # Shot 10: Hourglass urgency -> knife grab -> barn stalk -> strike anticipation (822..1003)
    elif f < 1004:
        df = f - 822
        if f < 900:
            u = smoother(df / 78.0)
            sc = lerp(1.01, 1.07, u)
            cx, cy = 0.48, 0.46
            if df < 6:
                dx = math.sin(df * 2.7) * 5.0 * (1.0 - df / 6.0)
                dy = math.cos(df * 2.2) * 3.5 * (1.0 - df / 6.0)
            if 868 <= f <= 872:
                glow = 0.18 * (1.0 - (f - 868) / 4.0)
        else:
            u = smoother((f - 900) / 103.0)
            sc = lerp(1.015, 1.095, u)
            cx, cy = 0.47, 0.44
            rot = lerp(0.0, -0.75, u)
            if 947 <= f <= 951:
                glow = 0.22 * (1.0 - (f - 947) / 4.0)
            # Subtle heartbeat/dread micro-tremor over final 1.6s before cut
            if f >= 956:
                amp = 2.0 * ((f - 956) / 47.0)
                dx = amp * math.sin(f * 2.3)
                dy = amp * math.cos(f * 1.9)

    # Shot 11: Covered goose aftermath — shock flash + slow somber pullback (1004..1167)
    elif f < 1168:
        df = f - 1004
        u = smoother(df / 163.0)
        sc = lerp(1.08, 1.00, u)
        cx, cy = 0.48, 0.48
        sat = lerp(0.95, 0.88, u)
        cool = lerp(0.25, 0.65, u)
        if df < 7:
            # 7-frame decaying impact shake
            k = (1.0 - df / 7.0) ** 1.5
            dx = (1 if df % 2 == 0 else -1) * 11.0 * k
            dy = math.cos(df * 2.4) * 6.0 * k
        if df < 5:
            glow = 0.52 * ((1.0 - df / 5.0) ** 1.5)

    # Shot 12: Kneeling despair in barn (1168..1259)
    elif f < 1260:
        u = smoother((f - 1168) / 91.0)
        sc = lerp(1.00, 1.07, u)
        cx, cy = 0.40, 0.54
        sat = 0.88
        cool = 0.55

    # Shot 13: Reflection flashback contrast (1260..1344)
    elif f < 1345:
        u = smoother((f - 1260) / 84.0)
        sc = lerp(1.00, 1.06, u)
        cx, cy = 0.50, 0.48
        sat = lerp(0.96, 0.88, u)
        cool = lerp(0.15, 0.45, u)

    # Shot 14: Defeated final barn exit walk (1345..1429)
    else:
        u = smoother((f - 1345) / 84.0)
        sc = lerp(1.07, 1.00, u)
        cx, cy = 0.48, 0.48
        sat = 0.90
        cool = 0.35

    return sc, cx, cy, dx, dy, rot, glow, warm_glow, sat, cool


# Cross-dissolve transitions: (cut_frame, half_width)
DISSOLVES = [
    (237, 4),   # f233..240: market -> cozy night sleep
    (1168, 4),  # f1164..1171: grief table -> kneeling morning barn
    (1345, 4),  # f1341..1348: flashback hut -> final exit walk
]

# Whip-pan directional blur slides: (cut_frame, half_width, direction)
WHIPS = [
    (185, 3, -1),   # f182..187: barn -> market sell
    (408, 3, -1),   # f405..410: barn -> day after day wealth
    (496, 3, -1),   # f493..498: market sack -> house upgrade
    (822, 3, -1),   # f819..824: gold mountain fantasy -> hourglass obsession
    (1260, 3, 1),   # f1257..1262: kneeling -> reflection flashback
]


def render_base(frames: list[np.ndarray], f: int) -> np.ndarray:
    f = max(0, min(len(frames) - 1, f))
    sc, cx, cy, dx, dy, rot, glow, warm_glow, sat, cool = cam_params_at(f)
    out = zoom_pan_frame(frames[f], sc, cx, cy, dx, dy, rot)
    return apply_grade(out, sat_mult=sat, cool_shift=cool, glow=glow, warm_glow=warm_glow)


def main():
    print(f"Loading {SRC}...")
    raw = load_frames(SRC)
    n = len(raw)
    print(f"Loaded {n} frames ({raw[0].shape[1]}x{raw[0].shape[0]})")

    diss_map = {}
    for c, hw in DISSOLVES:
        for f in range(c - hw, c + hw):
            diss_map[f] = (c, hw)

    whip_map = {}
    for c, hw, dr in WHIPS:
        for f in range(c - hw, c + hw):
            whip_map[f] = (c, hw, dr)

    planned_spans = [[c - hw - 1, c + hw + 1] for c, hw in DISSOLVES] + [[c - hw - 1, c + hw + 1] for c, hw, _ in WHIPS]
    planned_spans.extend([[113, 120], [325, 332], [733, 742], [1003, 1011]])

    for f in range(n):
        if f in diss_map:
            c, hw = diss_map[f]
            u = smoother((f - (c - hw) + 0.5) / (2 * hw))
            a = render_base(raw, f if f < c else c - 1)
            b = render_base(raw, c if f < c else f)
            out = cv2.addWeighted(a, 1.0 - u, b, u, 0.0)
        elif f in whip_map:
            c, hw, dr = whip_map[f]
            u = smoother((f - (c - hw) + 0.5) / (2 * hw))  # 0..1 eased across 6 frames
            # Seamless edge-to-edge two-frame whip-pan slide with peak directional blur in mid-motion
            a = render_base(raw, f if f < c else c - 1)
            b = render_base(raw, c if f < c else f)
            shift = int(round(u * W))
            out = np.empty_like(a)
            if shift <= 0:
                out[:] = a
            elif shift >= W:
                out[:] = b
            elif dr < 0:
                # Slide left: A exits left [shift:W -> 0:W-shift], B enters right [0:shift -> W-shift:W]
                out[:, : W - shift] = a[:, shift:]
                out[:, W - shift :] = b[:, :shift]
            else:
                # Slide right: A exits right [0:W-shift -> shift:W], B enters left [W-shift:W -> 0:shift]
                out[:, shift:] = a[:, : W - shift]
                out[:, :shift] = b[:, W - shift :]
            vel = math.sin(math.pi * u)  # 0 at ends, 1 at midpoint
            blur_r = int(round(3 + 38 * vel))
            if blur_r >= 3:
                out = directional_blur_h(out, blur_r)
        else:
            out = render_base(raw, f)

        cv2.imwrite(f"{SEQ_DIR}/element-{f:04d}.jpeg", out, [cv2.IMWRITE_JPEG_QUALITY, 97])
        if f in (50, 115, 185, 237, 327, 444, 540, 760, 960, 1005, 1168, 1260, 1345, 1429):
            cv2.imwrite(f"{STILL_DIR}/st_{f:04d}.jpg", out, [cv2.IMWRITE_JPEG_QUALITY, 94])
        if (f + 1) % 250 == 0 or f == n - 1:
            print(f"Processed {f + 1}/{n} frames", flush=True)

    with open("out/Greedy/shots.json", "w", encoding="utf-8") as fp:
        json.dump({"shots": SHOTS, "flash": [326, 331], "planned": planned_spans}, fp, indent=2)
    print("Saved D:/greedy_seq sequence and out/Greedy/shots.json")


if __name__ == "__main__":
    main()

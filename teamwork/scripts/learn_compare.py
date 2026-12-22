#!/usr/bin/env python3
"""
Reference Comparison & Post-Video Learning Analyzer (`teamwork/scripts/learn_compare.py`).

Measures rendered video pixels (with lower-middle caption band masked) and frame-to-frame
motion metrics against the calibrated `cartoon-3d-short` reference clusters (`day`,
`golden`, `night`), generates a side-by-side comparison sheet (`ref_compare_sbs.jpg`)
paired with `references/frames/`, and writes `teamwork/memory/retro_<project>.md`.
"""

from __future__ import annotations

import argparse
import datetime
from pathlib import Path
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

WORKSPACE_ROOT = Path(__file__).resolve().parents[2]
TEAMWORK_DIR = WORKSPACE_ROOT / "teamwork"
MEMORY_DIR = TEAMWORK_DIR / "memory"
REF_ROOT = WORKSPACE_ROOT / "references"
REF_FRAMES_DIR = REF_ROOT / "frames"

# Measured cluster targets from references/reports/{grade,lighting,outlines,motion}.md:
# Each entry maps metric_key -> (target_value, tolerance, lower_is_better_or_band, owner_agent, label)
# mode: "band" (within ±tol), "min" (>= target - tol), "max" (<= target + tol)
CLUSTER_TARGETS: dict[str, dict[str, tuple[float, float, str, str, str]]] = {
    "day": {
        "y_p50": (0.571, 0.065, "band", "02_world_lighting", "Median Luma Y' p50"),
        "y_p99": (0.967, 0.055, "band", "02_world_lighting / 05_post_vfx", "Highlight Y' p99"),
        "non_ink_y_p5": (0.234, 0.065, "min", "02_world_lighting / 03_materials_set", "Non-Ink Floor Y' p5 (no black crush)"),
        "cab_lit_p50": (33.8, 8.0, "band", "02_world_lighting / 03_materials_set", "Lit Chroma C*ab p50"),
        "cab_lit_p90": (54.9, 10.0, "band", "02_world_lighting / 04_characters_rig", "Lit Chroma C*ab p90"),
        "colourfulness": (82.8, 15.0, "band", "02_world_lighting", "Hasler Colourfulness"),
        "vignette_ratio": (0.856, 0.11, "band", "02_world_lighting", "Radial Vignette (corner/centre)"),
        "shadow_b": (-4.0, 6.0, "band", "02_world_lighting", "Shadow b* (coolness)"),
        "ink_pct": (2.3, 1.3, "band", "05_post_vfx", "Dark Ink Proxy Fraction (%)"),
        "lstar_floor_p1": (18.0, 2.0, "min", "03_materials_set", "Dark Non-Ink Material Floor L* p1"),
    },
    "golden": {
        "y_p50": (0.516, 0.065, "band", "02_world_lighting", "Median Luma Y' p50"),
        "y_p99": (0.955, 0.060, "band", "02_world_lighting / 05_post_vfx", "Highlight Y' p99"),
        "non_ink_y_p5": (0.185, 0.055, "min", "02_world_lighting / 03_materials_set", "Non-Ink Floor Y' p5"),
        "cab_lit_p50": (36.8, 8.5, "band", "02_world_lighting / 03_materials_set", "Lit Chroma C*ab p50"),
        "cab_lit_p90": (56.0, 11.0, "band", "02_world_lighting / 04_characters_rig", "Lit Chroma C*ab p90"),
        "colourfulness": (78.0, 15.0, "band", "02_world_lighting", "Hasler Colourfulness"),
        "vignette_ratio": (0.754, 0.11, "band", "02_world_lighting", "Radial Vignette (corner/centre)"),
        "shadow_b": (-5.8, 6.0, "band", "02_world_lighting", "Shadow b* (violet target -5.8)"),
        "split_b": (26.0, 11.0, "band", "02_world_lighting", "Warm-Highlight vs Cool-Shadow split_b"),
        "ink_pct": (2.3, 1.3, "band", "05_post_vfx", "Dark Ink Proxy Fraction (%)"),
        "lstar_floor_p1": (18.0, 2.0, "min", "03_materials_set", "Dark Non-Ink Material Floor L* p1"),
    },
    "night": {
        "y_p50": (0.243, 0.060, "band", "02_world_lighting", "Median Luma Y' p50"),
        "y_p99": (0.800, 0.140, "band", "02_world_lighting / 05_post_vfx", "Highlight Y' p99"),
        "non_ink_y_p5": (0.065, 0.045, "min", "02_world_lighting", "Non-Ink Floor Y' p5"),
        "cab_lit_p50": (26.0, 10.0, "band", "02_world_lighting", "Lit Chroma C*ab p50"),
        "cab_lit_p90": (48.0, 12.0, "band", "02_world_lighting", "Lit Chroma C*ab p90"),
        "colourfulness": (52.0, 16.0, "band", "02_world_lighting", "Hasler Colourfulness"),
        "vignette_ratio": (0.461, 0.14, "band", "02_world_lighting", "Radial Vignette (corner/centre)"),
        "shadow_b": (-33.1, 11.0, "band", "02_world_lighting", "Shadow b* (night cobalt)"),
        "ink_pct": (2.2, 1.4, "band", "05_post_vfx", "Dark Ink Proxy Fraction (%)"),
        "lstar_floor_p1": (12.0, 3.0, "min", "03_materials_set", "Dark Non-Ink Material Floor L* p1"),
    },
}

CLUSTER_REF_PREF = {
    "day": ["short02", "short01", "short05", "short12", "short04", "short09", "short10", "short16"],
    "golden": ["short07", "short15", "short17", "short06", "short13", "short14", "short19", "short03"],
    "night": ["short11", "short18", "short20", "short08", "short19", "short03", "short14", "short16"],
}


def compute_frame_metrics(rgb: np.ndarray, mask_captions: bool = True) -> dict[str, float]:
    """Measure luminance, chroma, ink density, shadow shift, colourfulness, and vignette."""
    h, w, _ = rgb.shape
    rf = rgb.astype(np.float32) / 255.0
    y_map = 0.2126 * rf[:, :, 0] + 0.7152 * rf[:, :, 1] + 0.0722 * rf[:, :, 2]

    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    l_star = lab[:, :, 0] * (100.0 / 255.0)
    a_star = lab[:, :, 1] - 128.0
    b_star = lab[:, :, 2] - 128.0
    c_ab = np.hypot(a_star, b_star)

    if mask_captions:
        # Mask the lower-middle MarginV-430 caption corridor (~52%..86% height)
        valid = np.ones((h, w), dtype=bool)
        valid[int(h * 0.52) : int(h * 0.86), :] = False
    else:
        valid = np.ones((h, w), dtype=bool)

    y_v = y_map[valid]
    l_v = l_star[valid]
    b_v = b_star[valid]
    c_v = c_ab[valid]

    ink_mask = y_v < 0.085
    non_ink = ~ink_mask
    y_non = y_v[non_ink] if np.any(non_ink) else y_v
    l_non = l_v[non_ink] if np.any(non_ink) else l_v

    y_p50 = float(np.percentile(y_v, 50))
    lit_sel = y_v >= y_p50
    shadow_thresh = float(np.percentile(y_non, 25)) if y_non.size else 0.1
    shad_sel = non_ink & (y_v <= shadow_thresh)

    lit_b = float(np.mean(b_v[lit_sel])) if np.any(lit_sel) else 0.0
    shadow_b = float(np.mean(b_v[shad_sel])) if np.any(shad_sel) else 0.0

    # Hasler-Susstrunk Colourfulness on masked RGB pixels
    r255 = rgb[:, :, 0][valid].astype(np.float32)
    g255 = rgb[:, :, 1][valid].astype(np.float32)
    b255 = rgb[:, :, 2][valid].astype(np.float32)
    rg = r255 - g255
    yb = 0.5 * (r255 + g255) - b255
    colourfulness = float(
        np.hypot(np.std(rg), np.std(yb)) + 0.3 * np.hypot(np.mean(rg), np.mean(yb))
    )

    # Vignette: outer corner patches (top-left/right + very bottom edge) vs upper-center band
    cw, ch = max(8, w // 7), max(8, h // 10)
    corners = np.concatenate(
        [
            y_map[:ch, :cw].ravel(),
            y_map[:ch, -cw:].ravel(),
            y_map[-ch:, :cw].ravel(),
            y_map[-ch:, -cw:].ravel(),
        ]
    )
    center = y_map[int(h * 0.18) : int(h * 0.45), int(w * 0.25) : int(w * 0.75)]
    vignette_ratio = float(np.mean(corners) / max(float(np.mean(center)), 1e-4))

    return {
        "y_p50": y_p50,
        "y_p99": float(np.percentile(y_v, 99)),
        "non_ink_y_p5": float(np.percentile(y_non, 5)),
        "cab_lit_p50": float(np.percentile(c_v[lit_sel], 50)) if np.any(lit_sel) else 0.0,
        "cab_lit_p90": float(np.percentile(c_v[lit_sel], 90)) if np.any(lit_sel) else 0.0,
        "colourfulness": colourfulness,
        "vignette_ratio": vignette_ratio,
        "shadow_b": shadow_b,
        "split_b": lit_b - shadow_b,
        "ink_pct": float(100.0 * np.mean(ink_mask)),
        "lstar_floor_p1": float(np.percentile(l_non, 1)),
    }


def analyze_video_samples(
    video_path: Path, sample_count: int = 8, qa_dir: Path | None = None
) -> tuple[list[tuple[float, np.ndarray]], dict[str, float], dict[str, float]]:
    """Extract evenly spaced RGB stills and temporal motion stats from video / perframe.npz."""
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {video_path}")

    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = float(cap.get(cv2.CAP_PROP_FPS) or 30.0)
    if total_frames <= 0:
        cap.release()
        raise RuntimeError(f"Empty video frame count: {video_path}")

    indices = np.linspace(
        min(15, max(0, total_frames // 20)),
        max(0, total_frames - 15),
        sample_count,
        dtype=int,
    )
    samples: list[tuple[float, np.ndarray]] = []
    sharpness_scores: list[float] = []
    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ok, bgr = cap.read()
        if ok and bgr is not None:
            rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            samples.append((idx / fps, rgb))
            # Upper-center subject ROI sharpness (y in [18%, 52%], x in [18%, 82%])
            sh, sw = bgr.shape[:2]
            y0, y1 = int(0.18 * sh), int(0.52 * sh)
            x0, x1 = int(0.18 * sw), int(0.82 * sw)
            roi_gray = cv2.cvtColor(bgr[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
            lap_var = float(cv2.Laplacian(roi_gray, cv2.CV_32F).var())
            sharpness_scores.append(lap_var)

    # Motion stats: prefer perframe.npz (exact full-render diff from short_qa.py)
    npz_path = (qa_dir / "perframe.npz") if qa_dir else (video_path.parent / "qa" / "perframe.npz")
    if npz_path.exists():
        data = np.load(str(npz_path))
        diffs = data["diff"].astype(np.float32)
    else:
        # Fallback fast full-pass downsample motion check
        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
        diffs_list: list[float] = []
        prev_small = None
        while True:
            ok, bgr = cap.read()
            if not ok or bgr is None:
                break
            small = cv2.resize(bgr, (180, 320))
            if prev_small is not None:
                diffs_list.append(float(np.mean(cv2.absdiff(small, prev_small))))
            prev_small = small
        diffs = np.asarray(diffs_list, dtype=np.float32)

    # Distinguish true hard cuts from continuous fast 3D whip sweeps:
    # A 4-7f whip sweep produces a cluster of elevated motion diffs across neighboring frames
    # (diff > max(8.0, 2.5 * med_diff) in at least 2 adjacent offsets within +-3f), whereas an abrupt
    # hard cut is an isolated single-frame scene discontinuity (corr < 0.65 without neighboring whip ramp).
    med_diff = float(np.median(diffs)) if diffs.size else 0.0
    spike_indices = np.where((diffs > 18.0) & (diffs > max(8.0, 4.0 * med_diff)))[0] if diffs.size else np.array([])
    high_thresh = max(8.0, 2.5 * med_diff)
    true_hard_cuts = 0
    fast_whips = 0
    if spike_indices.size > 0:
        checked_spikes = spike_indices[:40]
        for s_idx in checked_spikes:
            w_lo = max(0, int(s_idx) - 3)
            w_hi = min(len(diffs), int(s_idx) + 4)
            neighbors_high = int(np.sum(diffs[w_lo:w_hi] > high_thresh)) - 1
            f_a = int(s_idx)
            f_b = min(total_frames - 1, f_a + 1)
            cap.set(cv2.CAP_PROP_POS_FRAMES, f_a)
            ok_a, bgr_a = cap.read()
            cap.set(cv2.CAP_PROP_POS_FRAMES, f_b)
            ok_b, bgr_b = cap.read()
            if ok_a and ok_b and bgr_a is not None and bgr_b is not None:
                hsv_a = cv2.cvtColor(bgr_a, cv2.COLOR_BGR2HSV)
                hsv_b = cv2.cvtColor(bgr_b, cv2.COLOR_BGR2HSV)
                hist_a = cv2.calcHist([hsv_a], [0, 1], None, [16, 16], [0, 180, 0, 256])
                hist_b = cv2.calcHist([hsv_b], [0, 1], None, [16, 16], [0, 180, 0, 256])
                cv2.normalize(hist_a, hist_a, alpha=0, beta=1, norm_type=cv2.NORM_MINMAX)
                cv2.normalize(hist_b, hist_b, alpha=0, beta=1, norm_type=cv2.NORM_MINMAX)
                corr = float(cv2.compareHist(hist_a, hist_b, cv2.HISTCMP_CORREL))
                p_diff = float(diffs[s_idx])
                # A continuous 3-7f doorway or cross-mood whip produces >= 2 adjacent high-diff neighbors
                # even when entering a burgundy interior or sunset palette (corr < 0.45); true hard cuts
                # are isolated single-frame discontinuities (neighbors_high <= 1).
                is_whip_cluster = neighbors_high >= 2
                if is_whip_cluster:
                    fast_whips += 1
                elif corr < 0.65 or (neighbors_high == 0 and p_diff > 34.0):
                    true_hard_cuts += 1
                else:
                    fast_whips += 1
            else:
                fast_whips += 1

    cap.release()

    # Count static hold runs (diff < 0.5 for >= 4 consecutive frames)
    held_runs_4f = 0
    held_frames = 0
    cur_run = 0
    for d in diffs:
        if d < 0.5:
            cur_run += 1
        else:
            if cur_run >= 4:
                held_runs_4f += 1
                held_frames += cur_run
            cur_run = 0
    if cur_run >= 4:
        held_runs_4f += 1
        held_frames += cur_run

    hard_cut_spikes = int(len(spike_indices))

    motion_stats = {
        "total_frames": float(total_frames),
        "fps": fps,
        "duration_s": total_frames / fps,
        "diff_mean": float(np.mean(diffs)) if diffs.size else 0.0,
        "diff_median": med_diff,
        "held_runs_4f": float(held_runs_4f),
        "held_frames_pct": float(100.0 * held_frames / max(1, len(diffs))),
        "hard_cut_spikes": float(hard_cut_spikes),
        "true_hard_cuts": float(true_hard_cuts),
        "fast_whip_frames": float(fast_whips),
    }

    per_frame_metrics = [compute_frame_metrics(rgb, mask_captions=True) for _, rgb in samples]
    lap_arr = np.array(sharpness_scores, dtype=float) if sharpness_scores else np.array([100.0])
    agg_metrics = {
        k: float(np.mean([m[k] for m in per_frame_metrics]))
        for k in per_frame_metrics[0]
    }
    agg_metrics["blur_smear_count"] = float(np.sum(lap_arr < 45.0))
    agg_metrics["lap_sharpness_median"] = float(np.median(lap_arr))
    return samples, agg_metrics, motion_stats


def pick_reference_frames(profile: str, count: int) -> list[Path]:
    """Select available key stills matching cluster priority from references/frames/."""
    if not REF_FRAMES_DIR.exists():
        return []
    available = {p.name: p for p in sorted(REF_FRAMES_DIR.glob("*.jpg"))}
    picked: list[Path] = []
    for short_id in CLUSTER_REF_PREF.get(profile, CLUSTER_REF_PREF["day"]):
        for suffix in ("_0060.jpg", "_0180.jpg"):
            name = f"{short_id}{suffix}"
            if name in available and available[name] not in picked:
                picked.append(available[name])
                if len(picked) >= count:
                    return picked
    for p in available.values():
        if p not in picked:
            picked.append(p)
            if len(picked) >= count:
                break
    return picked


def evaluate_metrics(
    metrics: dict[str, float], motion: dict[str, float], profile: str
) -> list[dict[str, object]]:
    """Score measured metrics against selected cluster thresholds."""
    targets = CLUSTER_TARGETS[profile]
    rows: list[dict[str, object]] = []
    for key, (target, tol, mode, owner, label) in targets.items():
        val = metrics[key]
        delta = val - target
        if mode == "band":
            ok = abs(delta) <= tol
            warn = abs(delta) <= tol * 1.45
        elif mode == "min":
            ok = val >= (target - tol)
            warn = val >= (target - tol * 1.45)
        else:
            ok = val <= (target + tol)
            warn = val <= (target + tol * 1.45)
        status = "PASS" if ok else ("WARN" if warn else "FAIL")
        rows.append(
            {
                "key": key,
                "label": label,
                "measured": val,
                "target": target,
                "tol": tol,
                "delta": delta,
                "status": status,
                "owner": owner,
            }
        )

    # Motion & Sharpness checks
    held_runs = int(motion["held_runs_4f"])
    cuts = int(motion["hard_cut_spikes"])
    true_cuts = int(motion.get("true_hard_cuts", 0))
    fast_whips = int(motion.get("fast_whip_frames", 0))
    blur_smear = int(metrics.get("blur_smear_count", 0))
    rows.append(
        {
            "key": "held_runs_4f",
            "label": "Static Holds (>=4f @ diff<0.5)",
            "measured": float(held_runs),
            "target": 0.0,
            "tol": 0.0,
            "delta": float(held_runs),
            "status": "PASS" if held_runs == 0 else "FAIL",
            "owner": "01_cam_director / 04_characters_rig",
        }
    )
    rows.append(
        {
            "key": "true_hard_cuts",
            "label": "Abrupt Hard Cuts (Discontinuous Scene)",
            "measured": float(true_cuts),
            "target": 0.0,
            "tol": 0.0,
            "delta": float(true_cuts),
            "status": "PASS" if true_cuts == 0 else "FAIL",
            "owner": "01_cam_director",
        }
    )
    rows.append(
        {
            "key": "blur_smear_count",
            "label": "Subject Blur-Smear Samples (LapVar < 45)",
            "measured": float(blur_smear),
            "target": 0.0,
            "tol": 1.0,
            "delta": float(blur_smear),
            "status": "PASS" if blur_smear <= 1 else "WARN",
            "owner": "05_post_vfx / 01_cam_director",
        }
    )
    return rows


def build_side_by_side_sheet(
    samples: list[tuple[float, np.ndarray]],
    ref_paths: list[Path],
    out_path: Path,
    project: str,
    profile: str,
    eval_rows: list[dict[str, object]],
) -> None:
    """Create pairs sheet: Column 1-2 alternating OUR frames vs REFERENCE frames."""
    pairs = min(len(samples), len(ref_paths), 8)
    if pairs == 0:
        return

    tile_w, tile_h = 324, 576
    pad = 12
    banner_h = 96
    cols = 4  # [OUR 1 | REF 1 | OUR 2 | REF 2] per row -> 4 rows for 8 pairs
    rows_n = (pairs + 1) // 2
    sheet_w = pad + cols * (tile_w + pad)
    sheet_h = banner_h + pad + rows_n * (tile_h + 26 + pad)

    canvas = Image.new("RGB", (sheet_w, sheet_h), (24, 22, 28))
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default()

    passes = sum(1 for r in eval_rows if r["status"] == "PASS")
    fails = [r for r in eval_rows if r["status"] == "FAIL"]
    fail_summary = ", ".join(str(r["key"]) for r in fails[:4]) or "none"
    header_1 = f"PROJECT: {project}  |  CLUSTER: {profile.upper()}  |  PASS: {passes}/{len(eval_rows)}"
    header_2 = f"LEFT IN EACH PAIR = OUR RENDER   |   RIGHT = REFERENCE FRAME   |   FAILS: {fail_summary}"
    draw.text((16, 18), header_1, fill=(255, 245, 0), font=font)
    draw.text((16, 46), header_2, fill=(225, 225, 235), font=font)

    for idx in range(pairs):
        grid_row = idx // 2
        grid_pair_col = idx % 2
        y0 = banner_h + pad + grid_row * (tile_h + 26 + pad)
        x_our = pad + (grid_pair_col * 2) * (tile_w + pad)
        x_ref = pad + (grid_pair_col * 2 + 1) * (tile_w + pad)

        ts, our_rgb = samples[idx]
        our_img = Image.fromarray(our_rgb).resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        canvas.paste(our_img, (x_our, y0))
        draw.text((x_our + 4, y0 + tile_h + 4), f"OURS t={ts:.1f}s", fill=(160, 235, 255), font=font)

        ref_p = ref_paths[idx]
        ref_img = Image.open(ref_p).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        canvas.paste(ref_img, (x_ref, y0))
        draw.text((x_ref + 4, y0 + tile_h + 4), f"REF {ref_p.stem}", fill=(255, 210, 140), font=font)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(str(out_path), quality=92)


def build_action_recommendations(eval_rows: list[dict[str, object]], profile: str) -> list[str]:
    """Translate metric failures/warnings into concrete parameter adjustments per agent."""
    recs: list[str] = []
    for r in eval_rows:
        if r["status"] == "PASS":
            continue
        k = str(r["key"])
        delta = float(r["delta"])
        owner = str(r["owner"])
        if k == "y_p50":
            dir_txt = "too dark (raise GradeEffect midtone lift / key intensity)" if delta < 0 else "over-exposed (lower GradeEffect highlights / sun)"
            recs.append(f"- **[{owner}]** `Y' p50` delta `{delta:+.3f}` -> {dir_txt}.")
        elif k == "y_p99":
            dir_txt = "highlights muted (raise sun key / specular clouds / bloom threshold headroom)" if delta < 0 else "highlights blown out (tame sun/bloom intensity)"
            recs.append(f"- **[{owner}]** `Y' p99` delta `{delta:+.3f}` -> {dir_txt}.")
        elif k in {"non_ink_y_p5", "lstar_floor_p1"}:
            recs.append(f"- **[{owner}]** Shadow floor (`{k}` delta `{delta:+.3f}`). Check the darkest textured props for lost detail before changing fill or material lightness.")
        elif k in {"cab_lit_p50", "cab_lit_p90", "colourfulness"}:
            dir_txt = "washy/desaturated (boost `GradeEffect` `wM`/`wH` saturation & `shadeCol` tint)" if delta < 0 else "oversaturated (dial back `wM`/`wH` slightly)"
            recs.append(f"- **[{owner}]** `{k}` delta `{delta:+.2f}` -> {dir_txt}.")
        elif k == "shadow_b":
            recs.append(f"- **[{owner}]** Shadow tint `b*` delta `{delta:+.2f}` vs `{profile}` target -> push cool violet/blue `shadeCol` & shadow Grade Cr/Cb tint.")
        elif k == "split_b":
            recs.append(f"- **[{owner}]** Warm-vs-cool split `split_b` delta `{delta:+.2f}` -> strengthen warm golden key vs cool violet fill separation.")
        elif k == "vignette_ratio":
            dir_txt = "dark corners relative to centre" if delta < 0 else "bright corners relative to centre"
            recs.append(f"- **[{owner}]** `vignette_ratio` delta `{delta:+.3f}` gives {dir_txt}. Check set colours and practical lights at the edges before changing the vignette.")
        elif k == "ink_pct":
            dir_txt = "ink lines too sparse/thin (check 2K resolution pxScale in `ink.ts` & silhouette edge contrast)" if delta < 0 else "excess dark areas (`ink_pct` high — reduce indoor `concaveGain` or lift dark albedos)"
            recs.append(f"- **[{owner}]** `ink_pct` delta `{delta:+.2f}%` -> {dir_txt}.")
        elif k == "held_runs_4f":
            recs.append(f"- **[{owner}]** `{int(float(r['measured']))}` static holds >= 4f -> add continuous `0.15-0.35 %/f` push-in creep & micro head/body motion.")
        elif k == "true_hard_cuts":
            recs.append(f"- **[{owner}]** `{int(float(r['measured']))}` abrupt cuts detected -> replace with continuous 3D camera pan, hero-follow tracking, or doorway glide.")
        elif k == "blur_smear_count":
            recs.append(f"- **[{owner}]** `{int(float(r['measured']))}` dialogue sample(s) had blur smear (LapVar < 45) -> tune `WhipBlur` threshold to `>= 56 px/f` and restrict whip pans to silent gaps only.")
        elif k == "hard_cut_spikes":
            recs.append(f"- **[{owner}]** `{int(float(r['measured']))}` high frame-jump spikes -> smooth camera spline velocity or convert transition into whip pan / doorway glide.")
    return recs or ["- All automated reference metrics sit cleanly inside target tolerance! Inspect `ref_compare_sbs.jpg` visually for pose, prop density, and composition upgrades."]


def write_retrospective(
    out_md: Path,
    project: str,
    video_path: Path,
    profile: str,
    eval_rows: list[dict[str, object]],
    motion: dict[str, float],
    sbs_path: Path,
) -> None:
    """Write structured post-video comparison report for all agents, preserving existing signed scoreboards."""
    passes = sum(1 for r in eval_rows if r["status"] == "PASS")
    warns = sum(1 for r in eval_rows if r["status"] == "WARN")
    fails = sum(1 for r in eval_rows if r["status"] == "FAIL")
    recs = build_action_recommendations(eval_rows, profile)

    # Check if an existing signed scoreboard exists in out_md to preserve it
    existing_section3 = None
    if out_md.exists():
        try:
            prev_content = out_md.read_text(encoding="utf-8")
            if "## 3. Agent Visual Review Sign-Off" in prev_content and "| Agent | Focus Dimension |" in prev_content:
                parts = prev_content.split("## 3. Agent Visual Review Sign-Off", 1)
                existing_section3 = "## 3. Agent Visual Review Sign-Off" + parts[1]
        except Exception:
            existing_section3 = None

    lines = [
        f"# Reference Comparison Retrospective — `{project}`",
        "",
        f"- **Generated:** {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        f"- **Video:** `{video_path}` ({int(motion['total_frames'])} frames @ {motion['fps']:.2f} fps, `{motion['duration_s']:.2f} s`)",
        f"- **Reference Profile:** `{profile}` (lower caption band `52%-86%` masked)",
        "- Lighting metrics use one profile for the whole clip. Inspect interiors and lighting transitions in context. This count cannot measure acting or overall similarity.",
        f"- **Side-by-Side Contact Sheet:** `{sbs_path}`",
        f"- **Automated Gate Summary:** `{passes} PASS` / `{warns} WARN` / `{fails} FAIL` ({len(eval_rows)} checks)",
        f"- **Temporal Motion:** mean diff `{motion['diff_mean']:.2f}` | median diff `{motion['diff_median']:.2f}` | held >=4f `{motion['held_frames_pct']:.2f}%` | true cuts `{int(motion.get('true_hard_cuts', 0))}` | fast whip frames `{int(motion.get('fast_whip_frames', 0))}`",
        "",
        "## 1. Quantitative Look-Match vs Reference Corpus",
        "| Metric | Measured | Ref Target | Delta | Status | Responsible Agent |",
        "|---|---:|---:|---:|---|---|",
    ]
    for r in eval_rows:
        lines.append(
            f"| {r['label']} | `{float(r['measured']):.3f}` | `{float(r['target']):.3f}` | `{float(r['delta']):+.3f}` | **{r['status']}** | {r['owner']} |"
        )

    lines.extend(
        [
            "",
            "## 2. Priority Learning Actions for Next Video",
            *recs,
            "",
        ]
    )

    if existing_section3:
        lines.append(existing_section3.strip())
        lines.append("")
    else:
        lines.extend(
            [
                "## 3. Agent Visual Review Sign-Off (`07_verifier_qa` + `00_coordinator`)",
                "- Inspect `ref_compare_sbs.jpg` alongside this table and append final `/10` scores + exact parameter deltas into `teamwork/memory/LEARNING_LOG.md`.",
                "- [ ] `01_cam_director`: Continuity / framing / caption clearance checked",
                "- [ ] `02_world_lighting`: Sky, shadow tint & exposure curve tuned",
                "- [ ] `03_materials_set`: Texture crispness (`M<=6`) & prop density verified",
                "- [ ] `04_characters_rig`: Head brightness (`V>=0.86`), active props & blinks verified",
                "- [ ] `05_post_vfx`: Ink width (`2K` scaled), `Ink -> LensBlur` bokeh & bloom checked",
                "- [ ] `06_audio_captions`: Master `-14.5 LUFS`, `<= -1.0 dBTP`, `#FFF500` captions checked",
                "",
            ]
        )

    out_md.parent.mkdir(parents=True, exist_ok=True)
    out_md.write_text("\n".join(lines), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Benchmark a rendered video against cartoon-3d-short references.")
    parser.add_argument("--video", required=True, help="Path to rendered .mp4 video")
    parser.add_argument("--project", required=True, help="Project name (used for retro_<project>.md)")
    parser.add_argument("--profile", choices=["day", "golden", "night"], default="day", help="Reference lighting cluster")
    parser.add_argument("--qa-dir", default=None, help="Directory holding perframe.npz and output sheets")
    parser.add_argument("--samples", type=int, default=8, help="Number of comparison frames (up to 8)")
    args = parser.parse_args()

    video_path = Path(args.video)
    if not video_path.exists():
        print(f"ERROR: Video not found: {video_path}", file=sys.stderr)
        return 1

    qa_dir = Path(args.qa_dir) if args.qa_dir else (video_path.parent / "qa")
    sbs_path = qa_dir / "ref_compare_sbs.jpg"
    retro_path = MEMORY_DIR / f"retro_{args.project}.md"

    samples, metrics, motion = analyze_video_samples(video_path, sample_count=args.samples, qa_dir=qa_dir)
    eval_rows = evaluate_metrics(metrics, motion, args.profile)
    ref_paths = pick_reference_frames(args.profile, len(samples))
    build_side_by_side_sheet(samples, ref_paths, sbs_path, args.project, args.profile, eval_rows)
    write_retrospective(retro_path, args.project, video_path, args.profile, eval_rows, motion, sbs_path)

    passes = sum(1 for r in eval_rows if r["status"] == "PASS")
    print(f"[learn_compare] {args.project} ({args.profile}): {passes}/{len(eval_rows)} PASS")
    print(f"[learn_compare] SBS sheet -> {sbs_path}")
    print(f"[learn_compare] Retrospective -> {retro_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

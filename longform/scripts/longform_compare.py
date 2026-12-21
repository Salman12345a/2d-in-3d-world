#!/usr/bin/env python3
"""
16:9 Long-Form vs Reference Look-Match & Side-by-Side Comparison (`longform/scripts/longform_compare.py`).

Samples rendered 16:9 frames across a long-form video, compares Rec.709 Y', CIELAB C*ab, Hasler colourfulness,
shadow b*, dark ink %, vignette, and dark floor headroom against measured reference targets (`teamwork/scripts/learn_compare.py`
metrics adapted cleanly to 16:9 clean pictures), and creates `ref_compare_sbs.jpg` side-by-side next to `references/frames/`.
"""
from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
REF_FRAMES = ROOT / "references" / "frames"

TARGETS = {
    "day": {
        "y50": (0.571, 0.08), "y99": (0.967, 0.07), "y5": (0.234, 0.11),
        "c50": (33.8, 7.0), "hasler": (82.8, 13.0), "vig": (0.856, 0.12),
        "sb": (-5.0, 5.0), "ink": (2.2, 1.3), "lp1": (16.5, 8.0),
    },
    "golden": {
        "y50": (0.516, 0.09), "y99": (0.955, 0.08), "y5": (0.185, 0.10),
        "c50": (35.0, 8.5), "hasler": (80.0, 15.0), "vig": (0.754, 0.14),
        "sb": (-3.5, 5.0), "ink": (2.2, 1.3), "lp1": (15.5, 8.0),
    },
    "pbr": {
        "y50": (0.50, 0.14), "y99": (0.95, 0.08), "y5": (0.16, 0.12),
        "c50": (34.0, 11.0), "hasler": (76.0, 18.0), "vig": (0.82, 0.16),
        "sb": (-5.0, 9.0), "lp1": (15.0, 9.0),
    },
}

DEFAULT_REFS = [
    ("short01_0180.jpg", "Ref Forest/Village"),
    ("short02_0180.jpg", "Ref Living Interior"),
    ("short05_0180.jpg", "Ref Warm Bedroom"),
    ("short12_0180.jpg", "Ref Crate & Foliage"),
]


HINTS = {
    "ink": "Boost InkPass widthNear/widthFar (~4.0/2.6) & use tighter MS/CU hero framing so outline density reaches >= 1.5%.",
    "y50": "Lift GradeEffect midtone ky[3] (+0.025) so daylight scenes sit cleanly around Y' p50 ~ 0.57.",
    "y99": "Lift GradeEffect highlight ky[5] (+0.010) and key light intensity slightly so bright accents peak ~0.95.",
    "y5": "Verify dark ground textures & ink aren't over-crushed; keep albedo floor L* >= 18.",
    "sb": "Warm GradeEffect shadow tintS slightly toward reference violet-warm balance (`b* ~ -5`).",
    "lp1": "Raise near-black grade ky[0]/ky[1] slightly so shadow floor stays above L* 12-18 without milky wash.",
    "c50": "Adjust GradeEffect sat mids (~1.14) and diffuse earth saturation so lit chroma sits cleanly at 30-38.",
    "hasler": "Balance neon grass/cyan planes via muted earth chroma (~0.78x) + vibrant character highlights.",
    "vig": "Tune GradeEffect vignetting [outer, inner] (~0.20, 0.44) to match soft corner falloff (~0.85).",
}


def srgb_to_lab(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    xyz = lin @ M.T
    xyz[..., 0] /= 0.95047
    xyz[..., 2] /= 1.08883
    eps = 216 / 24389
    kap = 24389 / 27
    f = np.where(xyz > eps, np.cbrt(np.maximum(xyz, 0)), (kap * xyz + 16) / 116)
    L = 116 * f[..., 1] - 16
    a = 500 * (f[..., 0] - f[..., 1])
    b = 200 * (f[..., 1] - f[..., 2])
    return L, a, b


def measure_frame(img: np.ndarray) -> dict[str, float]:
    f32 = img.astype(np.float32) / 255.0
    Y = f32 @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    L, a, b = srgb_to_lab(f32)
    C = np.hypot(a, b)
    rg = f32[..., 0] - f32[..., 1]
    yb = 0.5 * (f32[..., 0] + f32[..., 1]) - f32[..., 2]
    hasler = float(np.hypot(np.std(rg), np.std(yb)) + 0.3 * np.hypot(np.mean(rg), np.mean(yb))) * 255.0
    ink_mask = Y < 0.08
    non_ink = Y[~ink_mask] if (~ink_mask).sum() > 100 else Y.ravel()
    lit = C[Y > 0.45] if (Y > 0.45).sum() > 100 else C.ravel()
    sh = b[Y < 0.35] if (Y < 0.35).sum() > 100 else b.ravel()
    h, w = Y.shape
    ch, cw = max(8, h // 6), max(8, w // 6)
    center = float(np.mean(Y[h // 2 - ch : h // 2 + ch, w // 2 - cw : w // 2 + cw])) + 1e-5
    corners = np.concatenate([Y[:ch, :cw].ravel(), Y[:ch, -cw:].ravel(), Y[-ch:, :cw].ravel(), Y[-ch:, -cw:].ravel()])
    return {
        "y50": float(np.median(Y)),
        "y99": float(np.percentile(Y, 99)),
        "y5": float(np.percentile(non_ink, 5)),
        "c50": float(np.median(lit)),
        "hasler": hasler,
        "vig": float(np.mean(corners)) / center,
        "sb": float(np.median(sh)),
        "ink": float(np.mean(ink_mask) * 100.0),
        "lp1": float(np.percentile(L, 1)),
    }


def extract_frames(video: Path, n_samples: int = 12) -> list[np.ndarray]:
    dur = float(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(video)],
            text=True,
        ).strip()
    )
    frames = []
    for t in np.linspace(1.5, max(2.0, dur - 2.0), n_samples):
        buf = subprocess.check_output(
            ["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", str(video), "-frames:v", "1", "-vf", "scale=640:360", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
        )
        frames.append(np.frombuffer(buf, np.uint8).reshape(360, 640, 3))
    return frames


def main() -> int:
    ap = argparse.ArgumentParser(description="Compare Long-Form 16:9 video cleanly against reference targets & sheets.")
    ap.add_argument("--video", required=True)
    ap.add_argument("--project", required=True)
    ap.add_argument("--qa-dir", required=True)
    ap.add_argument("--profile", choices=["day", "golden", "pbr"], default="pbr")
    args = ap.parse_args()

    vid = Path(args.video)
    qa_dir = Path(args.qa_dir)
    qa_dir.mkdir(parents=True, exist_ok=True)

    samples = extract_frames(vid, 12)
    rows = [measure_frame(s) for s in samples]
    med = {k: float(np.median([r[k] for r in rows])) for k in rows[0]}
    tgt = TARGETS[args.profile]

    passed, warn = 0, 0
    lines = [f"# Long-Form Reference Look-Match Report: {args.project} ({args.profile})\n"]
    lines.append("| Metric | Measured | Reference Target | Status |")
    lines.append("|---|---|---|---|")
    for k, (ref_v, tol) in tgt.items():
        val = med[k]
        ok = abs(val - ref_v) <= tol
        if ok:
            passed += 1
        else:
            warn += 1
        lines.append(f"| `{k}` | `{val:.3f}` | `{ref_v:.3f} +- {tol:.3f}` | `{'PASS' if ok else 'WARN'}` |")

    lines.append(f"\nSummary: `{passed}/{len(tgt)} PASS`, `{warn} WARN`")

    # Build side-by-side visual comparison collage (`4` longform samples beside `4` reference frames!)
    pick_idxs = [0, 2, 7, 10]
    tile_w, tile_h = 480, 270
    sbs = Image.new("RGB", (tile_w * 2, tile_h * 4), "#18141c")
    draw = ImageDraw.Draw(sbs)
    for r_idx, (s_idx, (ref_name, ref_lbl)) in enumerate(zip(pick_idxs, DEFAULT_REFS)):
        lf_img = Image.fromarray(samples[min(s_idx, len(samples) - 1)]).resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        sbs.paste(lf_img, (0, r_idx * tile_h))
        draw.rectangle([4, r_idx * tile_h + 4, 210, r_idx * tile_h + 24], fill="black")
        draw.text((8, r_idx * tile_h + 7), f"{args.project} sample {s_idx+1}", fill="yellow")

        rp = REF_FRAMES / ref_name
        if rp.exists():
            # Crop 16:9 center-band cleanly or letterbox-pad portrait reference for crisp comparison
            ri = Image.open(rp).convert("RGB")
            rw, rh = ri.size
            crop_h = min(rh, int(rw * 9 / 16))
            y0 = max(0, (rh - crop_h) // 2)
            ri_crop = ri.crop((0, y0, rw, y0 + crop_h)).resize((tile_w, tile_h), Image.Resampling.LANCZOS)
            sbs.paste(ri_crop, (tile_w, r_idx * tile_h))
            draw.rectangle([tile_w + 4, r_idx * tile_h + 4, tile_w + 210, r_idx * tile_h + 24], fill="black")
            draw.text((tile_w + 8, r_idx * tile_h + 7), ref_lbl, fill="cyan")

    sbs.save(str(qa_dir / "ref_compare_sbs.jpg"), quality=90)
    (qa_dir / "compare_report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    # Auto-generate/refresh `longform/memory/retro_<proj>.md` for closed-loop self-improvement
    retro_dir = ROOT / "longform" / "memory"
    retro_dir.mkdir(parents=True, exist_ok=True)
    retro_path = retro_dir / f"retro_{args.project}.md"
    qa_report_path = qa_dir / "report.md"
    qa_excerpt = qa_report_path.read_text(encoding="utf-8").strip() if qa_report_path.exists() else "Run longform_qa.py to populate audio/motion/seam summary."
    warns = [k for k, (rv, tol) in tgt.items() if abs(med[k] - rv) > tol]
    hint_lines = [f"- **`{k}` (`{med[k]:.3f}` vs `{tgt[k][0]:.3f}`):** {HINTS.get(k, '')}" for k in warns]
    if not hint_lines:
        hint_lines = ["- All 9 quantitative look-match metrics landed inside reference tolerances (`9/9 PASS`)."]

    retro_md = "\n".join([
        f"# Long-Form Retrospective — {args.project}",
        "",
        f"Auto-generated quantitative benchmark + structured review template from `longform_compare.py` (`{args.profile}` profile).",
        "",
        "## 1. Automated QA & Reference Metrics Summary",
        f"- **Look-Match Score:** `{passed}/{len(tgt)} PASS`, `{warn} WARN`",
        f"- **Side-by-Side Collage:** `out_longform/{args.project}/qa/ref_compare_sbs.jpg`",
        "",
        "```text",
        qa_excerpt,
        "```",
        "",
        *lines[1:],
        "",
        "## 2. Auto-Diagnosed Parameter Upgrades for Video N+1",
        *hint_lines,
        "",
        "## 3. Craft Audit & Next-Video Action Items (`0.0 - 10.0` — Complete Visual Check)",
        "| Craft Area | Focus Dimension | Score `/10` | Observed Strength | Automatic Upgrade Carried to `longform/` |",
        "|---|---|---|---|---|",
        "| **01 Dual Camera & Retention** | Continuous tracking, `whip_pan`, zero holds, hooks | `?/10` | | |",
        "| **02 Worlds, Lighting & Shade** | Multi-world mood arcs, horizon grounding, violet shade | `?/10` | | |",
        "| **03 Anti-Plastic Sets & Props** | Zero toy cones, open shelf cavities, organic rock/flora | `?/10` | | |",
        "| **04 Characters & Seam Parity** | `NOINK = 3` actors, expressive acting, `actors[]` handoffs | `?/10` | | |",
        "| **05 `1080p` Optics & Grade** | `min(w,h)/1080` ink thickness, bokeh, `y50`/`y99` | `?/10` | | |",
        "| **06 Clean Filtered Foley & Packaging** | `audio/dsp.py` clean SFX, `-14.5 LUFS`, `.srt`, thumbs | `?/10` | | |",
        "",
    ])
    retro_path.write_text(retro_md, encoding="utf-8")
    print("\n".join(lines))
    print(f"\n[longform_compare] Updated retrospective -> {retro_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""
16:9 Widescreen Long-Form QA & Seam Inspector (`longform/scripts/longform_qa.py`).

Checks full-length merged MP4 (or individual 1-minute part):
  - Resolution (1920x1080 @ 30fps), audio specs, EBU R128 loudness (-14.5 LUFS, <= -1.0 dBTP)
  - Black / white / static hold (>= 4f diff < 0.3) / unplanned frame-diff POPs
  - Dedicated Seam Check against voice_longform/<proj>/manifest.json boundary frames
  - Widescreen 16:9 contact sheets (192x108 tiles) + `seam_boundaries.jpg` strip

Usage:
  python longform/scripts/longform_qa.py out_longform/<proj>/<proj>_16x9.mp4 out_longform/<proj>/qa [--manifest voice_longform/<proj>/manifest.json]
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw


def _parse_frame_spans(items: list) -> set[int]:
    frames: set[int] = set()
    for span in items or []:
        if isinstance(span, int):
            frames.update(range(span - 1, span + 2))
        elif isinstance(span, (list, tuple)) and len(span) >= 2:
            frames.update(range(int(span[0]) - 1, int(span[1]) + 2))
    return frames


def main() -> int:
    ap = argparse.ArgumentParser(description="16:9 Long-Form QA and minute-seam validator.")
    ap.add_argument("video")
    ap.add_argument("outdir")
    ap.add_argument("--manifest", default="", help="Optional manifest.json to inspect exact Part seam frames")
    ap.add_argument("--handoff", default="", help="Optional handoff.json with plannedWhips, plannedCues & per-part worldId")
    ap.add_argument("--sfx-dir", default="", help="Optional audio_longform/<proj>/parts dir to audit stem HF hiss")
    ap.add_argument("--sheet-step-sec", type=int, default=30, help="Contact sheet sampling interval in seconds (default: 30s)")
    args = ap.parse_args()

    vid = args.video
    out = Path(args.outdir)
    out.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8")) if args.manifest and Path(args.manifest).exists() else None
    handoff = json.loads(Path(args.handoff).read_text(encoding="utf-8")) if args.handoff and Path(args.handoff).exists() else None
    root_dir = Path(__file__).resolve().parents[2]
    if handoff is None and manifest:
        auto_ho = root_dir / "work_longform" / manifest["project"] / "handoff.json"
        if auto_ho.exists():
            handoff = json.loads(auto_ho.read_text(encoding="utf-8"))

    planned_whips_list = (handoff or {}).get("plannedWhips", [])
    planned_cues_list = (handoff or {}).get("plannedCues", [])
    planned_whip_frames = _parse_frame_spans(planned_whips_list) | _parse_frame_spans(planned_cues_list)

    run = lambda *a: subprocess.run(a, capture_output=True, text=True)
    report: list[str] = []

    pr = json.loads(run("ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels:format=duration", "-of", "json", vid).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    au = [s for s in pr["streams"] if s["codec_type"] == "audio"]
    report.append(
        f"SPECS {v['width']}x{v['height']} {v['r_frame_rate']} fps, {v.get('nb_frames')} frames, {float(pr['format']['duration']):.3f} s; audio: "
        + (", ".join(f"{s['codec_name']} {s['sample_rate']} Hz {s['channels']}ch" for s in au) if au else "NONE")
    )
    if au:
        e = run("ffmpeg", "-i", vid, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
        tail = e[e.rfind("Summary:"):]
        loud = [l.strip() for l in tail.splitlines() if l.strip().startswith(("I:", "LRA:", "Peak:"))]
        report.append("LOUDNESS " + " | ".join(loud))

    # True streaming over 320x180 rawvideo pipe (~50 MB peak RAM, avoids >2GB subprocess buffer MemoryError)
    W, H, cw, ch = 320, 180, 192, 108
    n_est = int(v["nb_frames"]) if v.get("nb_frames") else max(1, int(round(float(pr["format"]["duration"]) * 30)))
    idxs = np.linspace(0, max(0, n_est - 1), min(30, n_est), dtype=int)
    needed: set[int] = {int(i) for i in idxs}
    if manifest and len(manifest.get("parts", [])) > 1:
        for idx in range(len(manifest["parts"]) - 1):
            sf_end = manifest["parts"][idx]["endFrame"]
            if 3 <= sf_end < n_est - 3:
                for off in (-3, -2, -1, 0, 1, 2):
                    needed.add(min(n_est - 1, max(0, sf_end + off)))

    frame_bytes = W * H * 3
    chunk = 512
    w_rgb = np.array([0.2126 / 255.0, 0.7152 / 255.0, 0.0722 / 255.0], np.float32)
    lmean_parts: list[np.ndarray] = []
    diff_parts: list[np.ndarray] = []
    kept: dict[int, Image.Image] = {}
    prev_last: np.ndarray | None = None
    n = 0

    proc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE,
        bufsize=chunk * frame_bytes,
    )
    assert proc.stdout is not None
    rem = b""
    while True:
        buf = proc.stdout.read(chunk * frame_bytes)
        if not buf and not rem:
            break
        data = rem + buf if rem else buf
        cnt = len(data) // frame_bytes
        used = cnt * frame_bytes
        rem = data[used:]
        if cnt == 0:
            if not buf:
                break
            continue
        raw_blk = np.frombuffer(data[:used], np.uint8).reshape(cnt, H, W, 3)
        blk = raw_blk.astype(np.float32)
        lmean_parts.append((blk @ w_rgb).mean(axis=(1, 2)))
        if prev_last is not None:
            diff_parts.append(np.array([float(np.abs(blk[0] - prev_last).mean())], dtype=np.float32))
        if cnt > 1:
            diff_parts.append(np.abs(blk[1:] - blk[:-1]).mean(axis=(1, 2, 3)))
        prev_last = blk[-1].copy()
        for fi in range(n, n + cnt):
            if fi in needed:
                kept[fi] = Image.fromarray(raw_blk[fi - n]).resize((cw, ch))
        n += cnt
        if not buf:
            break
    proc.stdout.close()
    rc = proc.wait()
    if rc != 0 and n == 0:
        raise RuntimeError(f"ffmpeg decode failed with exit {rc}")

    lmean = np.concatenate(lmean_parts) if lmean_parts else np.empty(0, np.float32)
    diff = np.concatenate(diff_parts) if diff_parts else np.empty(0, np.float32)
    med = np.array([np.median(diff[max(0, i - 8):i + 9]) for i in range(len(diff))])
    pops = [
        i + 1
        for i in range(len(diff))
        if diff[i] > 3 * med[i] + 1.5 and (i + 1) not in planned_whip_frames
    ]
    black = [i for i in range(n) if lmean[i] < 0.04]
    white = [i for i in range(n) if lmean[i] > 0.94]

    held_spans, run_start = [], None
    for i, d in enumerate(diff):
        if d < 0.3:
            run_start = i if run_start is None else run_start
        else:
            if run_start is not None and i - run_start >= 4:
                held_spans.append((run_start, i))
            run_start = None

    report.append(f"FRAMES {n}; black {black[:20]}; white {white[:20]}; held spans >=4f (<0.3) {held_spans[:20]}")
    report.append(f"PLANNED_WHIPS (world shifts): {planned_whips_list}")
    report.append(f"PLANNED_CUES (lighting/beat pops): {planned_cues_list}")
    report.append(f"UNPLANNED_POPS (diff > 3x local median + 1.5 outside planned): {pops[:40]}")
    report.append(f"MOTION mean diff {diff.mean():.2f}; frames diff<0.3: {int((diff < 0.3).sum())} ({(diff < 0.3).mean() * 100:.2f}%)")

    # Spectral SFX cleanliness audit (>2.5 kHz white-noise/hiss guard)
    sfx_dir = Path(args.sfx_dir) if args.sfx_dir else (root_dir / "audio_longform" / manifest["project"] / "parts" if manifest else None)
    if sfx_dir and sfx_dir.exists():
        sfx_lines = []
        for sf_path in sorted(sfx_dir.glob("part_*/sfx.wav")):
            d, sr = sf.read(str(sf_path), dtype="float32")
            m = d.mean(axis=1) if d.ndim > 1 else d
            if len(m) == 0:
                continue
            X = np.fft.rfft(m.astype(np.float64))
            freqs = np.fft.rfftfreq(len(m), 1.0 / sr)
            mask = freqs > 2500.0
            hf_e = (float(np.sum(np.abs(X[mask]) ** 2)) * 2.0) / (len(m) ** 2) if np.any(mask) else 1e-18
            hf_db = 20.0 * float(np.log10(max(np.sqrt(hf_e), 1e-18)))
            rms_db = 20.0 * float(np.log10(max(float(np.sqrt(np.mean(m.astype(np.float64) ** 2))), 1e-18)))
            flag = "OK" if hf_db <= -35.0 else "WARN_HF_NOISE"
            sfx_lines.append(f"  {sf_path.parent.name}: RMS={rms_db:.1f} dB, HF(>2.5k)={hf_db:.1f} dB [{flag}]")
        if sfx_lines:
            report.append("SFX_SPECTRUM:\n" + "\n".join(sfx_lines))

    # Save overview timeline sheet (30 evenly spaced frames across full video)
    idxs = [int(i) for i in np.linspace(0, max(0, n - 1), min(30, n), dtype=int) if int(i) in kept]
    S = Image.new("RGB", (cw * 6, ch * 5), "black")
    draw = ImageDraw.Draw(S)
    for k, fi in enumerate(idxs):
        x, y = (k % 6) * cw, (k // 6) * ch
        S.paste(kept[fi], (x, y))
        draw.rectangle([x, y, x + 64, y + 14], fill="black")
        draw.text((x + 3, y + 2), f"{fi} ({fi/30:.0f}s)", fill="yellow")
    S.save(str(out / "overview_16x9.jpg"), quality=88)

    # Audit & capture every Part N -> Part N+1 seam boundary if manifest provided
    if manifest and len(manifest.get("parts", [])) > 1:
        ho_parts = (handoff or {}).get("parts", {})
        seams = [
            (manifest["parts"][idx]["id"], manifest["parts"][idx + 1]["id"], manifest["parts"][idx]["endFrame"])
            for idx in range(len(manifest["parts"]) - 1)
            if 3 <= manifest["parts"][idx]["endFrame"] < n - 3
        ]
        seam_lines = []
        if seams:
            SS = Image.new("RGB", (cw * 6, ch * len(seams)), "black")
            sd = ImageDraw.Draw(SS)
            for row, (p_cur, p_nxt, seam_f) in enumerate(seams):
                sdiff = float(diff[seam_f - 1]) if seam_f - 1 < len(diff) else 0.0
                c_w = ho_parts.get(p_cur, {}).get("worldId", "?")
                n_w = ho_parts.get(p_nxt, {}).get("startWorldId", ho_parts.get(p_nxt, {}).get("worldId", "?"))
                tr = ho_parts.get(p_nxt, {}).get("transitionIn", "continuous")
                mode_lbl = f"WHIP({c_w}->{n_w})" if tr == "whip_pan" or (c_w != n_w and c_w != "?" and n_w != "?") else f"CONT({c_w})"
                seam_lines.append(f"  seam {p_cur}->{p_nxt} f={seam_f} ({seam_f/30:.2f}s) [{mode_lbl}]: diff={sdiff:.2f}")
                for col, offset in enumerate((-3, -2, -1, 0, 1, 2)):
                    fi = min(n - 1, max(0, seam_f + offset))
                    x, y = col * cw, row * ch
                    if fi in kept:
                        SS.paste(kept[fi], (x, y))
                    sd.rectangle([x, y, x + 76, y + 13], fill="black")
                    sd.text((x + 2, y + 1), f"f{fi} {mode_lbl[:8]}", fill="lime" if offset == 0 else "yellow")
            SS.save(str(out / "seam_boundaries.jpg"), quality=88)
        report.append("SEAMS:\n" + ("\n".join(seam_lines) or "  none"))

    (out / "report.md").write_text("\n".join(report) + "\n", encoding="utf-8")
    print("\n".join(report))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

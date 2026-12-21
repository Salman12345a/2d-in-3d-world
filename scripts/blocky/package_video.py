"""Master audio (-14.0 LUFS, <= -1.0 dBTP), optional ASS burn-in, and QA packaging for Blocky Story videos.

Usage:
  python scripts/blocky/package_video.py --raw-video out/<slug>/raw.mp4 --audio audio/<slug>/mix.wav --out out/<slug>/final.mp4 [--ass voice/<slug>/captions.ass]
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
from pathlib import Path


def backup_existing(path: Path) -> None:
    if not path.exists():
        return
    idx = 1
    while True:
        cand = path.with_name(f"{path.stem}_v{idx}{path.suffix}")
        if not cand.exists():
            shutil.move(str(path), str(cand))
            print(f"Backed up existing render -> {cand}")
            return
        idx += 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw-video", required=True, type=Path)
    ap.add_argument("--audio", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--ass", type=Path, default=None)
    args = ap.parse_args()

    args.out.parent.mkdir(parents=True, exist_ok=True)
    backup_existing(args.out)

    master_wav = args.out.with_name("_master_audio.wav")
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(args.audio),
            "-af", "loudnorm=I=-14.0:TP=-1.5:LRA=3.0",
            "-ar", "48000", "-ac", "2", str(master_wav),
        ],
        check=True,
    )

    cmd = ["ffmpeg", "-y", "-i", str(args.raw_video), "-i", str(master_wav)]
    if args.ass is not None:
        ass_escaped = str(args.ass.resolve()).replace("\\", "/").replace(":", "\\:")
        cmd += ["-vf", f"ass='{ass_escaped}'"]
    cmd += [
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-shortest",
        str(args.out),
    ]
    subprocess.run(cmd, check=True)
    master_wav.unlink(missing_ok=True)
    print(f"Packaged final video -> {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

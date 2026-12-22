"""Inspect the frames on both sides of a contact, including single-frame breaks.

Usage: python scripts/short_action_qa.py clip.mp4 out/qa/action --origin 608 --at 645 721
Only the input render appears on these sheets. No automated acting score.
"""
import argparse
import json
import subprocess
from fractions import Fraction
from pathlib import Path

from PIL import Image, ImageDraw

WIDTH, HEIGHT = 198, 352


def strip(frames, event, stride, radius, columns, path):
    numbers = [n for n in range(event - radius, event + radius + 1, stride) if n in frames]
    rows = (len(numbers) + columns - 1) // columns
    page = Image.new("RGB", ((WIDTH + 6) * columns + 6, (HEIGHT + 28) * rows + 6), "#161822")
    ink = ImageDraw.Draw(page)
    for index, frame in enumerate(numbers):
        x = 6 + (index % columns) * (WIDTH + 6)
        y = 6 + (index // columns) * (HEIGHT + 28)
        page.paste(frames[frame], (x, y))
        color = "#ffda64" if frame == event else "#ebefff"
        if frame == event:
            ink.rectangle((x - 2, y - 2, x + WIDTH + 1, y + HEIGHT + 1), outline=color, width=2)
        ink.text((x + 3, y + HEIGHT + 5), f"f{frame}   {frame - event:+d}", fill=color)
    page.save(path, quality=94, subsampling=0)
    return numbers


def extract(video, origin, events):
    probe = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "stream=width,height,r_frame_rate,avg_frame_rate", "-of", "json", str(video),
    ])
    info = json.loads(probe)["streams"][0]
    if any(Fraction(info[k]) != 30 for k in ("avg_frame_rate", "r_frame_rate")):
        raise ValueError("Expected a constant 30 fps Shorts render")
    if info["width"] * 16 != info["height"] * 9:
        raise ValueError("Expected a vertical 9:16 render")
    wanted = sorted({n for e in events for n in range(max(e - 14, origin), e + 15)})
    # Decode once in presentation order. 'n' starts at zero even for a trimmed rehearsal.
    select = "+".join(f"between(n,{e-origin-14},{e-origin+14})" for e in events)
    data = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(video), "-map", "0:v:0",
        "-vf", f"select='{select}',scale={WIDTH}:{HEIGHT}:flags=area",
        "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ])
    size = WIDTH * HEIGHT * 3
    if len(data) % size:
        raise ValueError("Incomplete decoded frame")
    return {n: Image.frombytes("RGB", (WIDTH, HEIGHT), data[i * size:(i + 1) * size])
            for i, n in enumerate(wanted[:len(data) // size])}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--at", type=int, nargs="+", required=True, help="Event frames in story time")
    parser.add_argument("--origin", type=int, default=0, help="Story frame for local frame zero")
    args = parser.parse_args()
    events = sorted(set(args.at))
    if args.origin < 0 or events[0] < args.origin:
        parser.error("Require 0 <= origin <= event frame")
    try:
        frames = extract(args.video, args.origin, events)
    except (ValueError, IndexError, OSError, subprocess.CalledProcessError) as exc:
        parser.error(f"Could not inspect video: {exc}")
    missing = [e for e in events if e not in frames]
    if missing:
        parser.error(f"Event outside video: {missing}")
    args.output.mkdir(parents=True, exist_ok=True)
    for event in events:
        for step, radius, cols in [(1, 3, 7), (2, 14, 5)]:
            path = args.output / f"action_{event:04d}_{step}f.jpg"
            numbers = strip(frames, event, step, radius, cols, path)
            print(f"{path}   {len(numbers)} frames   f{numbers[0]}..{numbers[-1]}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Generate 16:9 Curiosity Thumbnails (thumb_A.jpg, thumb_B.jpg) & Copy-Ready YouTube post_text.txt
for Long-Form `sleep_tv` ("Why You Can't Sleep Without the TV On").
"""
from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
STILLS = ROOT / "out_longform" / "sleep_tv" / "stills_gate_v2"
OUT_DIR = ROOT / "out_longform" / "sleep_tv"
MANIFEST = ROOT / "voice_longform" / "sleep_tv" / "manifest.json"
FONT_PATH = "C:/Windows/Fonts/ariblk.ttf"

CHAPTER_LABELS = [
    "Why Silence Wakes You Up When the TV Turns Off",
    "Rumination & Peggy Zoccola's Stress-Sleep Study",
    "Why You Rewatch the Same Old Comedy Over a Thriller",
    "Empty Apartments, Loneliness & Social Surrogacy",
    "What Light & Sound Do After Your Eyes Close",
    "Replacing the Glowing Screen Without Losing Comfort",
]


def fit_font(draw: ImageDraw.ImageDraw, text: str, max_w: int, start_sz: int = 112) -> ImageFont.FreeTypeFont:
    for sz in range(start_sz, 24, -2):
        font = ImageFont.truetype(FONT_PATH, sz)
        bbox = draw.textbbox((0, 0), text, font=font)
        if (bbox[2] - bbox[0]) <= max_w:
            return font
    return ImageFont.truetype(FONT_PATH, 24)


def draw_outlined(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, font: ImageFont.FreeTypeFont, fill: str, stroke: int = 10) -> None:
    draw.text(xy, text, font=font, fill=fill, stroke_width=stroke, stroke_fill="#1e1116")


def build_thumb_a(out_path: Path) -> None:
    """Blackout shock face vs warm TV/speaker calm (`CAN'T SLEEP IN SILENCE?!`)."""
    left = Image.open(STILLS / "SleepTvPart1_f0560.jpg").convert("RGB").resize((960, 720), Image.Resampling.LANCZOS)
    right = Image.open(STILLS / "SleepTvPart4_f1280.jpg").convert("RGB").resize((960, 720), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (1280, 720), "#1e1116")
    canvas.paste(left.crop((140, 0, 780, 720)), (0, 0))
    canvas.paste(right.crop((140, 0, 780, 720)), (640, 0))

    d = ImageDraw.Draw(canvas)
    d.line([(640, 0), (640, 720)], fill="#fff500", width=10)

    ov = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(450, 720):
        a = int(195 * ((y - 450) / 270.0))
        od.line([(0, y), (1280, y)], fill=(20, 12, 18, a))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(canvas)

    t1 = "WHY SILENCE WAKES YOU"
    f1 = fit_font(d, t1, 1180, 96)
    b1 = d.textbbox((0, 0), t1, font=f1)
    draw_outlined(d, ((1280 - (b1[2] - b1[0])) // 2, 540), t1, f1, "#fff500", 12)
    canvas.save(out_path, quality=92)


def build_thumb_b(out_path: Path) -> None:
    """Clinical sleep-light effect (`STILL EXPOSED AT NIGHT`)."""
    bg = Image.open(STILLS / "SleepTvPart5_f1150.jpg").convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
    ov = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(460, 720):
        a = int(195 * ((y - 460) / 260.0))
        od.line([(0, y), (1280, y)], fill=(20, 14, 18, a))
    canvas = Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(canvas)

    t1 = "WHY YOU NEED THE TV TO SLEEP"
    f1 = fit_font(d, t1, 1180, 86)
    b1 = d.textbbox((0, 0), t1, font=f1)
    draw_outlined(d, ((1280 - (b1[2] - b1[0])) // 2, 545), t1, f1, "#ffffff", 11)
    canvas.save(out_path, quality=92)


def write_post_text() -> None:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    chapters = "\n".join(
        f"{p['chapterTimestamp']} {CHAPTER_LABELS[i]}"
        for i, p in enumerate(manifest["parts"])
    )
    txt = (
        "TITLE OPTIONS:\n"
        "A) Why You Can't Fall Asleep Unless the TV Is On (The Psychology Explained)\n"
        "B) The Hidden Reason Silence Keeps You Awake at Night\n\n"
        "DESCRIPTION:\n"
        "Why does turning off the television make falling asleep harder, not easier? From daytime rumination and predictable comfort comedies to social surrogacy and nighttime light exposure studies at Ohio University, UC Berkeley, Buffalo, and Northwestern, here is what your brain is actually seeking when you leave a screen running at bedtime.\n\n"
        "CHAPTERS:\n"
        f"{chapters}\n\n"
        "HASHTAGS:\n"
        "#SleepPsychology #Overthinking #Insomnia #Psychology #AnimatedDocumentary\n"
    )
    (OUT_DIR / "post_text.txt").write_text(txt, encoding="utf-8")


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_thumb_a(OUT_DIR / "thumb_A.jpg")
    build_thumb_b(OUT_DIR / "thumb_B.jpg")
    write_post_text()
    print(f"[package_extras] Wrote thumb_A.jpg, thumb_B.jpg, post_text.txt -> {OUT_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

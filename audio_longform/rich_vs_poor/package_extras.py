#!/usr/bin/env python3
"""
Generate 16:9 Curiosity Thumbnails (thumb_A.jpg, thumb_B.jpg) & Copy-Ready YouTube post_text.txt
for Long-Form `rich_vs_poor` ("How Humanity Invented Rich and Poor").
"""
from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
STILLS = ROOT / "out_longform" / "rich_vs_poor" / "stills_pbr"
OUT_DIR = ROOT / "out_longform" / "rich_vs_poor"
MANIFEST = ROOT / "voice_longform" / "rich_vs_poor" / "manifest.json"
FONT_PATH = "C:/Windows/Fonts/ariblk.ttf"

CHAPTER_LABELS = [
    "What a 9,000-Year-Old Graveyard Revealed",
    "Why Hunter-Gatherers Stayed Equal",
    "The Moment Nature Stopped Being Shared",
    "The Grain Revolution & Stored Surpluses",
    "How Rulers, Writing & Tribute Were Born",
    "When Wealth Started Multiplying Without Limits",
    "Inherited Inequality vs. Modern Mobility",
    "What Inequality Really Reveals About Us",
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
    """Split-Screen Contrast: Ancient Mobile Foragers vs Crowned Citadel Ruler (`HOW RICH BEGAN?!`)."""
    left = Image.open(STILLS / "RichPoorPart2_f0480.jpg").convert("RGB").resize((960, 720), Image.Resampling.LANCZOS)
    right = Image.open(STILLS / "RichPoorPart5_f0260.jpg").convert("RGB").resize((960, 720), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (1280, 720), "#1e1116")
    canvas.paste(left.crop((20, 0, 660, 720)), (0, 0))
    canvas.paste(right.crop((160, 0, 800, 720)), (640, 0))

    d = ImageDraw.Draw(canvas)
    d.line([(640, 0), (640, 720)], fill="#fff500", width=10)

    ov = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(450, 720):
        a = int(195 * ((y - 450) / 270.0))
        od.line([(0, y), (1280, y)], fill=(20, 12, 18, a))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(canvas)

    t1 = "HOW RICH BEGAN?!"
    f1 = fit_font(d, t1, 1140, 114)
    b1 = d.textbbox((0, 0), t1, font=f1)
    draw_outlined(d, ((1280 - (b1[2] - b1[0])) // 2, 535), t1, f1, "#fff500", 12)
    canvas.save(out_path, quality=92)


def build_thumb_b(out_path: Path) -> None:
    """Clean Narrative Hook: Divided River & Wealthy Owner (`WHY SOME OWN EVERYTHING`)."""
    bg = Image.open(STILLS / "RichPoorPart3_f0260.jpg").convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
    ov = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(470, 720):
        a = int(195 * ((y - 470) / 250.0))
        od.line([(0, y), (1280, y)], fill=(20, 14, 18, a))
    canvas = Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(canvas)

    t1 = "WHY SOME OWN EVERYTHING"
    f1 = fit_font(d, t1, 1180, 88)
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
        "A) Why Humanity Was Equal for 290,000 Years — Then Suddenly Split Into Rich & Poor\n"
        "B) The Exact Invention That Created Rich and Poor\n\n"
        "DESCRIPTION:\n"
        "For hundreds of thousands of years, human groups lived without kings, fortunes, or extreme wealth gaps. Then stored surpluses, storable grain, and inheritable property rewrote human society from the ground up. Let's trace how inequality actually began—from 9,000-year-old graves to ancient citadels and modern towns.\n\n"
        "CHAPTERS:\n"
        f"{chapters}\n\n"
        "TAGS:\n"
        "anthropology, inequality history, rich vs poor, human history, 3d animation, cartoon documentary, agricultural revolution, wealth inequality, sociology\n"
    )
    (OUT_DIR / "post_text.txt").write_text(txt, encoding="utf-8")


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_thumb_a(OUT_DIR / "thumb_A.jpg")
    build_thumb_b(OUT_DIR / "thumb_B.jpg")
    write_post_text()
    print("[package_extras] Generated thumb_A.jpg, thumb_B.jpg, and post_text.txt cleanly.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

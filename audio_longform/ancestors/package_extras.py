#!/usr/bin/env python3
"""
Generate 16:9 Curiosity Thumbnails (thumb_A.jpg, thumb_B.jpg) & Copy-Ready YouTube post_text.txt
for Long-Form `ancestors` ("How Many Hours Did Our Ancestors Actually Work?").
"""
from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
STILLS = ROOT / "out_longform" / "ancestors" / "stills"
OUT_DIR = ROOT / "out_longform" / "ancestors"
MANIFEST = ROOT / "voice_longform" / "ancestors" / "manifest.json"
FONT_PATH = "C:/Windows/Fonts/ariblk.ttf"

CHAPTER_LABELS = [
    "No Alarm, No Electricity — The Modern Bargain",
    "Waking Up Without Money (Foraging & Knowledge)",
    "When the Food Runs Out (The Risk of Scarcity)",
    "Richard Lee & The 12-Hour Discovery",
    "The Agta Paradox: Why Farming Stole Our Time",
    "Shells, Mammoth-Ivory Flutes & Why We Create",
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
    """Split-Screen Contrast: Modern Alex Stressed vs Torchlit Cave Flute Artisan (`WE LOST OUR TIME?`)."""
    left = Image.open(STILLS / "AncestorsPart1_f0295.jpg").convert("RGB").resize((960, 720), Image.Resampling.LANCZOS)
    right = Image.open(STILLS / "AncestorsPart6_f0850.jpg").convert("RGB").resize((960, 720), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (1280, 720), "#1e1116")
    canvas.paste(left.crop((140, 0, 780, 720)), (0, 0))
    canvas.paste(right.crop((180, 0, 820, 720)), (640, 0))

    d = ImageDraw.Draw(canvas)
    # Crisp comic divider bar
    d.line([(640, 0), (640, 720)], fill="#fff500", width=10)
    # Bottom dark scrim gradient band for instant mobile legibility
    for y in range(470, 720):
        alpha = int(175 * ((y - 470) / 250.0))
        d.line([(0, y), (1280, y)], fill=(22, 14, 18)) if alpha > 165 else None

    ov = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(450, 720):
        a = int(195 * ((y - 450) / 270.0))
        od.line([(0, y), (1280, y)], fill=(20, 12, 18, a))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(canvas)

    t1 = "12 HRS A WEEK?!"
    f1 = fit_font(d, t1, 1140, 114)
    b1 = d.textbbox((0, 0), t1, font=f1)
    draw_outlined(d, ((1280 - (b1[2] - b1[0])) // 2, 535), t1, f1, "#fff500", 12)
    canvas.save(out_path, quality=92)


def build_thumb_b(out_path: Path) -> None:
    """Clean Ethnography Mystery: `12-19 HRS` Ju'hoansi Chart Scene (`HOW THEY SURVIVED`)."""
    bg = Image.open(STILLS / "AncestorsPart4_f1295.jpg").convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
    ov = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(0, 210):
        a = int(185 * (1.0 - y / 210.0))
        od.line([(0, y), (1280, y)], fill=(20, 14, 18, a))
    canvas = Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")
    d = ImageDraw.Draw(canvas)

    t1 = "WHAT RESEARCHERS FOUND"
    f1 = fit_font(d, t1, 1180, 88)
    b1 = d.textbbox((0, 0), t1, font=f1)
    draw_outlined(d, ((1280 - (b1[2] - b1[0])) // 2, 26), t1, f1, "#ffffff", 11)
    canvas.save(out_path, quality=92)


def write_post_text() -> None:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    chapters = "\n".join(
        f"{p['chapterTimestamp']} {CHAPTER_LABELS[i]}"
        for i, p in enumerate(manifest["parts"])
    )
    txt = (
        "TITLE OPTIONS:\n"
        "A) Did Our Ancestors Really Only Work 12 Hours a Week?\n"
        "B) Humanity's Strangest Bargain: Why We Lost Control Over Time\n\n"
        "DESCRIPTION:\n"
        "For generations, researchers assumed ancient hunter-gatherers worked every waking hour just to stay alive. Then anthropologists started measuring—from Ju'hoansi camps and Agta farming hills to perforated seashells and mammoth-ivory flutes hidden inside ancient caves.\n\n"
        "CHAPTERS:\n"
        f"{chapters}\n\n"
        "TAGS:\n"
        "anthropology, human history, ancient humans, hunter gatherer, 3d animation, cartoon documentary, richard lee, work hours history\n"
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

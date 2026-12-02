"""Generate two 1080x1920 curiosity Shorts thumbnails (A & B) from rendered Otis frames."""
from PIL import Image, ImageDraw, ImageFont

FONT_PATH = "C:/Windows/Fonts/ariblk.ttf"


def draw_thumb(bg_path, out_path, line1, line2, circle=None):
    im = Image.open(bg_path).convert("RGB").resize((1080, 1920), Image.Resampling.LANCZOS)
    draw = ImageDraw.Draw(im)
    f1 = ImageFont.truetype(FONT_PATH, 108)
    f2 = ImageFont.truetype(FONT_PATH, 134)

    # Top subtle dark gradient scrim for instant headline readability
    scrim = Image.new("RGBA", (1080, 520), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for y in range(520):
        a = int(175 * (1 - y / 520) ** 1.4)
        sd.line([(0, y), (1080, y)], fill=(12, 10, 20, a))
    im_rgba = im.convert("RGBA")
    im_rgba.alpha_composite(scrim, (0, 0))
    draw = ImageDraw.Draw(im_rgba)

    w1 = draw.textlength(line1, font=f1)
    draw.text(((1080 - w1) / 2, 76), line1, font=f1, fill="#FFFFFF", stroke_width=14, stroke_fill="#180F14")

    w2 = draw.textlength(line2, font=f2)
    draw.text(((1080 - w2) / 2, 198), line2, font=f2, fill="#FFD21F", stroke_width=16, stroke_fill="#180F14")

    if circle:
        cx, cy, r = circle
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline="#FF3B30", width=16)

    im_rgba.convert("RGB").save(out_path, quality=94)
    print("Saved", out_path)


draw_thumb("D:/otis_seq/element-1208.jpeg", "out/otis/thumb_A.jpg", "HE CUT THE", "ONLY ROPE?!", circle=(895, 505, 115))
draw_thumb("D:/otis_seq/element-1025.jpeg", "out/otis/thumb_B.jpg", "WHY DIDN'T", "IT FALL?!")

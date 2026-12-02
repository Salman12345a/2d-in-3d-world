"""Generate two 1080x1920 curiosity Shorts thumbnails (A & B) from rendered Three Fishermen frames."""
from PIL import Image, ImageDraw, ImageFont

FONT_PATH = "C:/Windows/Fonts/ariblk.ttf"


def fit_font(draw, text, max_size, max_width=970):
    size = max_size
    while size > 48:
        font = ImageFont.truetype(FONT_PATH, size)
        if draw.textlength(text, font=font) <= max_width:
            return font
        size -= 4
    return ImageFont.truetype(FONT_PATH, size)


def draw_thumb(bg_path, out_path, line1, line2, circle=None):
    im = Image.open(bg_path).convert("RGB").resize((1080, 1920), Image.Resampling.LANCZOS)

    scrim = Image.new("RGBA", (1080, 520), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for y in range(520):
        a = int(178 * (1 - y / 520) ** 1.4)
        sd.line([(0, y), (1080, y)], fill=(12, 10, 20, a))
    im_rgba = im.convert("RGBA")
    im_rgba.alpha_composite(scrim, (0, 0))
    draw = ImageDraw.Draw(im_rgba)

    f1 = fit_font(draw, line1, 94)
    f2 = fit_font(draw, line2, 114)

    w1 = draw.textlength(line1, font=f1)
    draw.text(((1080 - w1) / 2, 78), line1, font=f1, fill="#FFFFFF", stroke_width=13, stroke_fill="#180F14")

    w2 = draw.textlength(line2, font=f2)
    draw.text(((1080 - w2) / 2, 194), line2, font=f2, fill="#FFD21F", stroke_width=15, stroke_fill="#180F14")

    if circle:
        cx, cy, r = circle
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline="#FF3B30", width=16)

    im_rgba.convert("RGB").save(out_path, quality=94)
    print("Saved", out_path)


if __name__ == "__main__":
    draw_thumb("D:/fisher_seq/element-0290.jpeg", "out/fisher/thumb_A.jpg", "SAME 10 FISH —", "ONLY 1 GOT RICH?!")
    draw_thumb("D:/fisher_seq/element-1050.jpeg", "out/fisher/thumb_B.jpg", "WHY HE BOUGHT", "THIS FIRST?!", circle=(795, 915, 265))

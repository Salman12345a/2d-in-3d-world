"""Packaging, 2K ASS caption generator, verification, thumbnails, and post text for greedy3d.

Usage:
  1. Generate & verify 2K 1440x2560 ASS captions before render:
       python teamwork/scripts/greedy3d_package.py --captions-only
  2. Package silent Remotion render (out/greedy3d/greedy3d_raw.mp4) into final deliverable:
       python teamwork/scripts/greedy3d_package.py
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FONT_PATH = "C:/Windows/Fonts/ariblk.ttf"

TARGET_W = 1440
TARGET_H = 2560
TARGET_FPS = 30
TARGET_FRAMES = 1430
SCALE_2K = TARGET_W / 1080.0  # 4/3

# Proportional DoodleVerse 2K caption styling (matches 1080x1920 @ 96pt / MarginV 430)
CAP_FONT_SIZE = round(96 * SCALE_2K)       # 128
CAP_MARGIN_LR = round(60 * SCALE_2K)       # 80
CAP_MARGIN_V = round(430 * SCALE_2K)       # 573
CAP_SPACING = f"{1 * SCALE_2K:.2f}"        # 1.33
CAP_OUTLINE = f"{7 * SCALE_2K:.2f}"        # 9.33
CAP_SHADOW = f"{4 * SCALE_2K:.2f}"         # 5.33
CAP_MAX_WIDTH = 940.0 * SCALE_2K           # 1253.33

POST_TEXT = """TITLE OPTIONS:
A) He Had a Goose That Laid Solid Gold — Why Did He Lose It All?
B) Why One Impatient Decision Cost Him Everything

DESCRIPTION:
One morning, a poor farmer discovers his goose laid an egg of solid gold. Every day brings another golden egg, lifting him from a shabby hut into a grand manor. But impatience convinces him to demand an entire mountain of gold all at once — costing him his endless source of wealth forever.

HASHTAGS:
#wealth #patience #mindset #finance #greed #storytelling #shorts #animation
"""


def _ts(t: float) -> str:
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def _say(w: dict) -> str:
    return w["w"].rstrip(".,").upper()


def _parse_ass_events(path: Path) -> list[tuple[str, str, str]]:
    events: list[tuple[str, str, str]] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("Dialogue:"):
            parts = line.split(",", 9)
            events.append((parts[1], parts[2], parts[9]))
    return events


def generate_captions_2k(
    words_path: Path,
    out_ass: Path,
    backup_1080_ass: Path | None = None,
) -> tuple[int, int]:
    """Generate 1440x2560 ASS captions from words_clean.json without altering word timings."""
    clean = json.loads(words_path.read_text(encoding="utf-8"))
    max_w, max_c = 3, 16
    chunks: list[list[dict]] = []
    cur: list[dict] = []
    for w in clean:
        tail = w["w"][-1] in ".,?!" and len(w["w"]) <= 4
        if cur and not tail and (len(cur) == max_w or len(" ".join(x["w"] for x in cur + [w])) > max_c):
            chunks.append(cur)
            cur = []
        cur.append(w)
        if w["w"][-1] in ".,?!":
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)

    head = (
        "[Script Info]\n"
        "ScriptType: v4.00+\n"
        f"PlayResX: {TARGET_W}\n"
        f"PlayResY: {TARGET_H}\n"
        "WrapStyle: 2\n"
        "ScaledBorderAndShadow: yes\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, "
        "Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
        f"Style: Cap,Arial Black,{CAP_FONT_SIZE},&H00FFFFFF,&H00FFFFFF,&H00180F14,&H96000000,"
        f"-1,0,0,0,100,100,{CAP_SPACING},0,1,{CAP_OUTLINE},{CAP_SHADOW},2,{CAP_MARGIN_LR},{CAP_MARGIN_LR},{CAP_MARGIN_V},1\n\n"
        "[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )

    ev: list[str] = []
    for ci, c in enumerate(chunks):
        end = min(c[-1]["e"] + 0.45, chunks[ci + 1][0]["s"]) if ci + 1 < len(chunks) else c[-1]["e"] + 0.47
        for wi, w in enumerate(c):
            a = w["s"] if wi else c[0]["s"]
            b = c[wi + 1]["s"] if wi + 1 < len(c) else end
            txt = " ".join(
                ("{\\c&H00F5FF&}" + _say(x) + "{\\c&HFFFFFF&}") if j == wi else _say(x)
                for j, x in enumerate(c)
            )
            plain = " ".join(_say(x) for x in c)
            est_em = 0.78 * sum(ch != " " for ch in plain) + 0.33 * plain.count(" ")
            k = min(100, int(100 * CAP_MAX_WIDTH / (CAP_FONT_SIZE * est_em)))
            pop = (
                f"{{\\fscx{int(k * 0.82)}\\fscy{int(k * 0.82)}\\t(0,90,\\fscx{k}\\fscy{k})}}"
                if wi == 0
                else (f"{{\\fscx{k}\\fscy{k}}}" if k < 100 else "")
            )
            ev.append(f"Dialogue: 0,{_ts(a)},{_ts(b)},Cap,,0,0,0,,{pop}{txt}")

    out_ass.parent.mkdir(parents=True, exist_ok=True)
    out_ass.write_text(head + "\n".join(ev) + "\n", encoding="utf-8")

    if backup_1080_ass is not None and backup_1080_ass.exists():
        ref_ev = _parse_ass_events(backup_1080_ass)
        new_ev = _parse_ass_events(out_ass)
        if ref_ev != new_ev:
            raise AssertionError(
                f"2K ASS events diverged from 1080p backup {backup_1080_ass}: "
                f"{len(new_ev)} vs {len(ref_ev)} events"
            )
    return len(chunks), len(ev)


def verify_ass_2k(ass_path: Path) -> dict:
    """Validate 2K ASS PlayRes, Style properties, active color tag, and event timestamps."""
    text = ass_path.read_text(encoding="utf-8")
    assert f"PlayResX: {TARGET_W}" in text, "Missing PlayResX: 1440"
    assert f"PlayResY: {TARGET_H}" in text, "Missing PlayResY: 2560"
    assert "ScaledBorderAndShadow: yes" in text, "Missing ScaledBorderAndShadow: yes"
    assert f"Style: Cap,Arial Black,{CAP_FONT_SIZE}," in text, "Style font/size mismatch"
    assert f",{CAP_MARGIN_LR},{CAP_MARGIN_LR},{CAP_MARGIN_V},1" in text, "MarginL/R/V mismatch"
    assert "{\\c&H00F5FF&}" in text, "Missing #FFF500 (&H00F5FF&) active highlight tag"

    events = _parse_ass_events(ass_path)
    assert len(events) > 0, "No Dialogue events in ASS"

    def parse_t(s: str) -> float:
        h, m, sec = s.split(":")
        return int(h) * 3600 + int(m) * 60 + float(sec)

    prev_end = 0.0
    for idx, (st, en, _) in enumerate(events):
        t0, t1 = parse_t(st), parse_t(en)
        assert t1 > t0, f"Event {idx} non-positive duration: {st}..{en}"
        assert t0 >= prev_end - 1e-6, f"Event {idx} overlaps previous: {st} < {prev_end}"
        prev_end = t1
    return {"events": len(events), "end_s": prev_end}


def backup_existing(path: Path) -> Path | None:
    """Preserve prior output as *_v1.mp4, *_v2.mp4, ... before writing a new cut."""
    if not path.exists():
        return None
    idx = 1
    while True:
        cand = path.with_name(f"{path.stem}_v{idx}{path.suffix}")
        if not cand.exists():
            shutil.move(str(path), str(cand))
            print(f"Backed up existing video -> {cand}")
            return cand
        idx += 1


def probe_media(path: Path) -> dict:
    cmd = [
        "ffprobe",
        "-v", "error",
        "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels:format=duration",
        "-of", "json",
        str(path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


def measure_ebur128(path: Path, is_video: bool = True) -> dict[str, float]:
    cmd = ["ffmpeg", "-i", str(path)]
    if is_video:
        cmd += ["-map", "0:a:0"]
    cmd += ["-af", "ebur128=peak=true", "-f", "null", "-"]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    tail = res.stderr[res.stderr.rfind("Summary:"):]
    out: dict[str, float] = {}
    for line in tail.splitlines():
        s = line.strip()
        if s.startswith("I:"):
            out["I"] = float(s.split()[1])
        elif s.startswith("LRA:"):
            out["LRA"] = float(s.split()[1])
        elif s.startswith("Peak:"):
            out["TP"] = float(s.split()[1])
    if "I" not in out or "TP" not in out:
        raise RuntimeError(f"Failed to parse ebur128 summary for {path}:\n{tail}")
    return out


def _ffmpeg_sub_arg(ass_path: Path) -> str:
    resolved = ass_path.resolve()
    try:
        rel = resolved.relative_to(ROOT.resolve())
        return rel.as_posix()
    except ValueError:
        s = resolved.as_posix()
        return s.replace(":", "\\:")


def mux_and_burn(raw_mp4: Path, audio_wav: Path, ass_path: Path, out_mp4: Path) -> None:
    if not raw_mp4.exists():
        raise FileNotFoundError(f"Silent raw video not found: {raw_mp4}")
    if not audio_wav.exists():
        raise FileNotFoundError(f"Mastered audio not found: {audio_wav}")
    if not ass_path.exists():
        raise FileNotFoundError(f"2K ASS captions not found: {ass_path}")

    info = probe_media(raw_mp4)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    if int(v["width"]) != TARGET_W or int(v["height"]) != TARGET_H:
        raise ValueError(f"Expected {TARGET_W}x{TARGET_H} raw video, got {v['width']}x{v['height']}")
    nb = int(v.get("nb_frames") or 0)
    if nb != TARGET_FRAMES:
        raise ValueError(f"Expected {TARGET_FRAMES} frames in raw video, got {nb}")

    ainfo = probe_media(audio_wav)
    a_dur = float(ainfo["format"]["duration"])
    v_dur = float(info["format"]["duration"])
    if abs(a_dur - v_dur) > 0.04:
        raise ValueError(f"Audio/video duration mismatch: audio={a_dur:.3f}s vs video={v_dur:.3f}s")

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    backup_existing(out_mp4)

    sub_arg = _ffmpeg_sub_arg(ass_path)
    cmd = [
        "ffmpeg", "-y",
        "-i", str(raw_mp4.resolve()),
        "-i", str(audio_wav.resolve()),
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-vf", f"subtitles={sub_arg}",
        "-c:v", "libx264",
        "-preset", "slow",
        "-crf", "17",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "256k",
        "-ar", "48000",
        "-ac", "2",
        "-movflags", "+faststart",
        "-shortest",
        str(out_mp4.resolve()),
    ]
    print("Running FFmpeg mux + 2K caption burn...")
    res = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg mux failed:\n{res.stderr}")
    print(f"Muxed -> {out_mp4}")


def verify_final_mp4(out_mp4: Path) -> dict:
    info = probe_media(out_mp4)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    au = [s for s in info["streams"] if s["codec_type"] == "audio"]
    assert au, "Final MP4 missing audio stream"
    w, h = int(v["width"]), int(v["height"])
    nb = int(v.get("nb_frames") or 0)
    fps = v["r_frame_rate"]
    dur = float(info["format"]["duration"])
    assert (w, h) == (TARGET_W, TARGET_H), f"Unexpected resolution {w}x{h}"
    assert nb == TARGET_FRAMES, f"Unexpected frame count {nb} (expected {TARGET_FRAMES})"
    assert fps == f"{TARGET_FPS}/1", f"Unexpected fps {fps}"

    loud = measure_ebur128(out_mp4, is_video=True)
    assert -15.0 <= loud["I"] <= -14.0, f"Loudness {loud['I']} LUFS outside [-15.0, -14.0]"
    assert loud["TP"] <= -1.0, f"True peak {loud['TP']} dBTP exceeds -1.0 dBTP"

    report = {
        "resolution": f"{w}x{h}",
        "fps": fps,
        "frames": nb,
        "duration_s": round(dur, 3),
        "audio": f"{au[0]['codec_name']} {au[0]['sample_rate']}Hz {au[0]['channels']}ch",
        "ebur128_I": loud["I"],
        "ebur128_LRA": loud.get("LRA"),
        "ebur128_TP": loud["TP"],
    }
    print("Verified final MP4:", json.dumps(report))
    return report


def _fit_font(draw: ImageDraw.ImageDraw, text: str, max_size: int, stroke_w: int, max_width: int = 960) -> ImageFont.FreeTypeFont:
    size = max_size
    while size > 48:
        font = ImageFont.truetype(FONT_PATH, size)
        bbox = draw.textbbox((0, 0), text, font=font, stroke_width=stroke_w)
        if (bbox[2] - bbox[0]) <= max_width:
            return font
        size -= 4
    return ImageFont.truetype(FONT_PATH, size)


def _extract_frame(video_path: Path, frame_idx: int, out_png: Path) -> None:
    cmd = [
        "ffmpeg", "-y",
        "-i", str(video_path.resolve()),
        "-vf", f"select=eq(n\\,{frame_idx})",
        "-vframes", "1",
        str(out_png.resolve()),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not out_png.exists():
        raise RuntimeError(f"Failed to extract frame {frame_idx} from {video_path}:\n{res.stderr}")


def _draw_thumb(bg_path: Path, out_path: Path, line1: str, line2: str, circle: tuple[int, int, int] | None = None) -> None:
    im = Image.open(bg_path).convert("RGB").resize((1080, 1920), Image.Resampling.LANCZOS)

    scrim = Image.new("RGBA", (1080, 520), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for y in range(520):
        a = int(178 * (1.0 - y / 520.0) ** 1.4)
        sd.line([(0, y), (1080, y)], fill=(12, 10, 20, a))
    im_rgba = im.convert("RGBA")
    im_rgba.alpha_composite(scrim, (0, 0))
    draw = ImageDraw.Draw(im_rgba)

    f1 = _fit_font(draw, line1, 94, stroke_w=13, max_width=960)
    f2 = _fit_font(draw, line2, 114, stroke_w=15, max_width=960)

    b1 = draw.textbbox((0, 0), line1, font=f1, stroke_width=13)
    x1 = (1080 - (b1[2] - b1[0])) / 2 - b1[0]
    draw.text((x1, 74), line1, font=f1, fill="#FFFFFF", stroke_width=13, stroke_fill="#180F14")

    b2 = draw.textbbox((0, 0), line2, font=f2, stroke_width=15)
    x2 = (1080 - (b2[2] - b2[0])) / 2 - b2[0]
    draw.text((x2, 190), line2, font=f2, fill="#FFD21F", stroke_width=15, stroke_fill="#180F14")

    if circle:
        cx, cy, r = circle
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline="#FF3B30", width=16)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    im_rgba.convert("RGB").save(out_path, quality=94)
    print(f"Saved thumbnail -> {out_path}")


def build_thumbnails(
    source_video: Path,
    out_dir: Path,
    frame_a: int = 140,
    frame_b: int = 960,
    circle_b: tuple[int, int, int] | None = None,
) -> tuple[Path, Path]:
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        fa_png = tmp_dir / f"frame_{frame_a:04d}.png"
        fb_png = tmp_dir / f"frame_{frame_b:04d}.png"
        _extract_frame(source_video, frame_a, fa_png)
        _extract_frame(source_video, frame_b, fb_png)

        thumb_a = out_dir / "thumb_A.jpg"
        thumb_b = out_dir / "thumb_B.jpg"
        _draw_thumb(fa_png, thumb_a, "1 GOLDEN EGG", "WASN'T ENOUGH?!")
        _draw_thumb(fb_png, thumb_b, "WHY CUT IT", "OPEN NOW?!", circle=circle_b)
        return thumb_a, thumb_b


def write_post_text(out_dir: Path) -> Path:
    # Enforce zero emojis / pictographs
    emoji_re = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]")
    if emoji_re.search(POST_TEXT):
        raise AssertionError("POST_TEXT contains disallowed emojis")
    out_path = out_dir / "post_text.txt"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(POST_TEXT, encoding="utf-8")
    print(f"Wrote post text -> {out_path}")
    return out_path


def _parse_circle(spec: str | None) -> tuple[int, int, int] | None:
    if not spec:
        return None
    parts = [int(x.strip()) for x in spec.split(",")]
    if len(parts) != 3:
        raise ValueError("--thumb-b-circle must be x,y,r")
    return parts[0], parts[1], parts[2]


def main() -> int:
    ap = argparse.ArgumentParser(description="Package greedy3d 2K render with mastered audio, captions, thumbnails & post text.")
    ap.add_argument("--raw", type=Path, default=ROOT / "out/greedy3d/greedy3d_raw.mp4")
    ap.add_argument("--audio", type=Path, default=ROOT / "audio/greedy/mix.wav")
    ap.add_argument("--words", type=Path, default=ROOT / "voice/greedy/words_clean.json")
    ap.add_argument("--ass", type=Path, default=ROOT / "voice/greedy/captions_2k.ass")
    ap.add_argument("--backup-ass", type=Path, default=ROOT / "voice/greedy/captions.ass")
    ap.add_argument("--out", type=Path, default=ROOT / "out/greedy3d/greedy_farmer_3d.mp4")
    ap.add_argument("--thumb-a-frame", type=int, default=140)
    ap.add_argument("--thumb-b-frame", type=int, default=960)
    ap.add_argument("--thumb-b-circle", type=str, default=None, help="Optional x,y,r red highlight ring on thumb_B")
    ap.add_argument("--captions-only", action="store_true", help="Generate and verify 2K ASS captions only")
    ap.add_argument("--skip-mux", action="store_true", help="Skip muxing and run verification + thumbs on existing output")
    args = ap.parse_args()

    chunks, events = generate_captions_2k(args.words, args.ass, args.backup_ass)
    ass_stats = verify_ass_2k(args.ass)
    print(f"Verified 2K ASS {args.ass}: {chunks} chunks, {events} events, ends @ {ass_stats['end_s']:.2f}s")
    if args.captions_only:
        return 0

    if not args.skip_mux:
        mux_and_burn(args.raw, args.audio, args.ass, args.out)
    verify_final_mp4(args.out)
    if not args.skip_mux:
        subprocess.run([sys.executable, ROOT / "teamwork/scripts/short_learning.py",
                        "--video", args.out.resolve(), "--project", "greedy3d", "--profile", "golden"], check=True)

    thumb_src = args.raw if args.raw.exists() else args.out
    out_dir = args.out.parent
    build_thumbnails(
        thumb_src,
        out_dir,
        frame_a=args.thumb_a_frame,
        frame_b=args.thumb_b_frame,
        circle_b=_parse_circle(args.thumb_b_circle),
    )
    write_post_text(out_dir)
    return 0


if __name__ == "__main__":
    sys.exit(main())

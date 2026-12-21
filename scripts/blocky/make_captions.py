"""Generate channel-matched yellow-bold ASS captions + words_clean.json for Blocky Story videos.

Usage:
  python scripts/blocky/make_captions.py --words voice/<slug>/words.json --out-dir voice/<slug> --aspect 3:4
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ASPECT_DIMS = {
    "3:4": (1080, 1440),
    "9:16": (1080, 1920),
}


def ts(t: float) -> str:
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def build_chunks(words: list[dict], max_words: int = 2, max_chars: int = 15) -> list[list[dict]]:
    chunks: list[list[dict]] = []
    cur: list[dict] = []
    for w in words:
        text = w["w"].strip()
        if not text:
            continue
        cand = " ".join(x["w"].strip() for x in cur + [w])
        if cur and (len(cur) >= max_words or len(cand) > max_chars):
            chunks.append(cur)
            cur = []
        cur.append({**w, "w": text})
        if text[-1] in ".,?!":
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    return chunks


def write_ass(chunks: list[list[dict]], out_path: Path, width: int, height: int, margin_v: int | None = None) -> int:
    scale = height / 1440.0
    fs = round(70 * scale)
    mlr = round(64 * scale)
    mv = margin_v if margin_v is not None else round(340 * scale)
    ol = f"{6.5 * scale:.2f}"
    sh = f"{3.5 * scale:.2f}"

    # #FFF500 in ASS BGR hex is &H0000F5FF&
    head = (
        "[Script Info]\n"
        "ScriptType: v4.00+\n"
        f"PlayResX: {width}\n"
        f"PlayResY: {height}\n"
        "WrapStyle: 2\n"
        "ScaledBorderAndShadow: yes\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, "
        "Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
        f"Style: Cap,Arial Rounded MT Bold,{fs},&H0000F5FF,&H0000F5FF,&H00161212,&H96000000,"
        f"-1,0,0,0,100,100,0.5,0,1,{ol},{sh},2,{mlr},{mlr},{mv},1\n\n"
        "[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )
    events: list[str] = []
    for idx, c in enumerate(chunks):
        start_s = c[0]["s"]
        end_raw = c[-1]["e"] + 0.25
        end_s = min(end_raw, chunks[idx + 1][0]["s"]) if idx + 1 < len(chunks) else end_raw
        end_s = max(start_s + 0.06, end_s)
        txt = " ".join(x["w"].rstrip(".,!?") for x in c)
        if not txt:
            continue
        events.append(
            f"Dialogue: 0,{ts(start_s)},{ts(end_s)},Cap,,0,0,0,,{{\\fscx108\\fscy108\\t(0,65,\\fscx100\\fscy100)}}{txt}"
        )
    out_path.write_text(head + "\n".join(events) + "\n", encoding="utf-8")
    return len(events)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--words", required=True, type=Path)
    ap.add_argument("--out-dir", required=True, type=Path)
    ap.add_argument("--aspect", choices=["3:4", "9:16"], default="3:4")
    ap.add_argument("--max-words", type=int, default=2)
    args = ap.parse_args()

    raw = json.loads(args.words.read_text(encoding="utf-8"))
    args.out_dir.mkdir(parents=True, exist_ok=True)
    clean_path = args.out_dir / "words_clean.json"
    clean_path.write_text(json.dumps(raw, indent=2), encoding="utf-8")

    w, h = ASPECT_DIMS[args.aspect]
    chunks = build_chunks(raw, max_words=args.max_words)
    ass_path = args.out_dir / "captions.ass"
    n_ev = write_ass(chunks, ass_path, w, h)
    print(f"Wrote {clean_path} ({len(raw)} words) and {ass_path} ({n_ev} events @ {w}x{h})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

"""Clean voice/pipeline/words.json against Transcript.txt and build 2K ASS captions."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VOICE_DIR = ROOT / "voice" / "pipeline"
WORDS_RAW = VOICE_DIR / "words.json"
WORDS_CLEAN = VOICE_DIR / "words_clean.json"
OUT_ASS_2K = VOICE_DIR / "captions_2k.ass"
OUT_ASS_1080 = VOICE_DIR / "captions.ass"

TARGET_W = 1440
TARGET_H = 2560
SCALE_2K = TARGET_W / 1080.0
CAP_FONT_SIZE = round(96 * SCALE_2K)       # 128
CAP_MARGIN_LR = round(60 * SCALE_2K)       # 80
CAP_MARGIN_V = round(430 * SCALE_2K)       # 573
CAP_SPACING = f"{1 * SCALE_2K:.2f}"        # 1.33
CAP_OUTLINE = f"{7 * SCALE_2K:.2f}"        # 9.33
CAP_SHADOW = f"{4 * SCALE_2K:.2f}"         # 5.33

# Exact index corrections matching next_video_inputs/transcript/Transcript.txt
# while preserving 100% original Whisper timestamps.
WORD_OVERRIDES: dict[int, str] = {
    5: "in",
    7: "work,",
    20: "expenses?",
    52: "money",
    74: "fortune!",
    87: "pipeline,",
    88: "but",
    156: "income,",
    165: "income.",
}


def ts(t: float) -> str:
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def say(w: dict) -> str:
    return w["w"].rstrip(".,").upper()


def write_ass(chunks: list[list[dict]], out_path: Path, scale: float) -> tuple[int, int]:
    w_res = round(1080 * scale)
    h_res = round(1920 * scale)
    fs = round(96 * scale)
    mlr = round(60 * scale)
    mv = round(430 * scale)
    sp = f"{1 * scale:.2f}"
    ol = f"{7 * scale:.2f}"
    sh = f"{4 * scale:.2f}"
    max_w_px = 940.0 * scale

    head = (
        "[Script Info]\n"
        "ScriptType: v4.00+\n"
        f"PlayResX: {w_res}\n"
        f"PlayResY: {h_res}\n"
        "WrapStyle: 2\n"
        "ScaledBorderAndShadow: yes\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, "
        "Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
        f"Style: Cap,Arial Black,{fs},&H00FFFFFF,&H00FFFFFF,&H00180F14,&H96000000,"
        f"-1,0,0,0,100,100,{sp},0,1,{ol},{sh},2,{mlr},{mlr},{mv},1\n\n"
        "[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )
    ev: list[str] = []
    max_width = 0.0
    for ci, c in enumerate(chunks):
        end = min(c[-1]["e"] + 0.45, chunks[ci + 1][0]["s"]) if ci + 1 < len(chunks) else c[-1]["e"] + 0.40
        for wi, w in enumerate(c):
            a = w["s"] if wi else c[0]["s"]
            b = c[wi + 1]["s"] if wi + 1 < len(c) else end
            txt = " ".join(
                ("{\\c&H00F5FF&}" + say(x) + "{\\c&HFFFFFF&}") if j == wi else say(x)
                for j, x in enumerate(c)
            )
            plain = " ".join(say(x) for x in c)
            est_em = 0.78 * sum(ch != " " for ch in plain) + 0.33 * plain.count(" ")
            max_width = max(max_width, est_em * fs)
            ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{{\\fscx108\\fscy108\\t(0,65,\\fscx100\\fscy100)}}{txt}")
    out_path.write_text(head + "\n".join(ev) + "\n", encoding="utf-8")
    assert max_width <= max_w_px * 1.05, f"Caption width estimate {max_width:.0f} exceeds safe box {max_w_px:.0f}"
    return len(chunks), len(ev)


def main() -> int:
    raw = json.loads(WORDS_RAW.read_text(encoding="utf-8"))
    clean: list[dict] = []
    for idx, item in enumerate(raw):
        w = dict(item)
        if idx in WORD_OVERRIDES:
            w["w"] = WORD_OVERRIDES[idx]
        clean.append(w)
    WORDS_CLEAN.write_text(json.dumps(clean, indent=2), encoding="utf-8")

    max_w, max_c = 3, 13
    chunks: list[list[dict]] = []
    cur: list[dict] = []
    for w in clean:
        cand = " ".join(x["w"] for x in cur + [w])
        tail = w["w"][-1] in ".,?!" and len(w["w"]) <= 4 and len(cand) <= 14
        if cur and not tail and (len(cur) == max_w or len(cand) > max_c):
            chunks.append(cur)
            cur = []
        cur.append(w)
        if w["w"][-1] in ".,?!":
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)

    top_chunks = sorted((" ".join(say(x) for x in c) for c in chunks), key=len, reverse=True)[:5]
    print("Longest chunks:", top_chunks)

    n_chunks, n_events = write_ass(chunks, OUT_ASS_2K, SCALE_2K)
    write_ass(chunks, OUT_ASS_1080, 1.0)
    print(f"Wrote {WORDS_CLEAN}: {len(clean)} words")
    print(f"Wrote {OUT_ASS_2K}: {n_chunks} chunks, {n_events} events (@ {TARGET_W}x{TARGET_H}, fs={CAP_FONT_SIZE}, marginV={CAP_MARGIN_V})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

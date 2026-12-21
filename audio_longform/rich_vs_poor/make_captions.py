"""Generate 1920x1080 bottom-center DoodleVerse-style ASS captions from words.json."""
from pathlib import Path
import json
import sys


def format_ass_time(seconds: float) -> str:
    seconds = max(0.0, seconds)
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = seconds % 60
    return f"{hours}:{minutes:02d}:{secs:05.2f}"


def clean_word(text: str) -> str:
    return text.strip().rstrip(".,").upper()


def build_chunks(words: list[dict], max_words: int = 4, max_chars: int = 28) -> list[list[dict]]:
    chunks: list[list[dict]] = []
    cur: list[dict] = []
    for item in words:
        raw = str(item.get("w", "")).strip()
        if not raw or not clean_word(raw):
            continue
        word_len = len(clean_word(raw))
        cur_chars = sum(len(clean_word(w["w"])) for w in cur) + max(0, len(cur))
        if cur and (len(cur) >= max_words or cur_chars + word_len > max_chars):
            chunks.append(cur)
            cur = []
        cur.append({"w": raw, "s": float(item["s"]), "e": float(item["e"])})
        if raw[-1] in ".?!,;:" or len(cur) >= max_words:
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    return chunks


def generate_ass(words_path: Path, out_ass_path: Path) -> tuple[int, int, float]:
    words = json.loads(words_path.read_text(encoding="utf-8"))
    chunks = build_chunks(words, max_words=4, max_chars=28)

    play_res_x = 1920
    play_res_y = 1080
    font_size = 62
    margin_lr = 120
    margin_v = 58
    safe_width = play_res_x - 2 * margin_lr

    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {play_res_x}
PlayResY: {play_res_y}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Black,{font_size},&H00FFFFFF,&H00FFFFFF,&H00180F14,&H96000000,-1,0,0,0,100,100,1,0,1,5.5,3,2,{margin_lr},{margin_lr},{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    events: list[str] = []
    prev_event_end = 0.0
    for ci, chunk in enumerate(chunks):
        chunk_start = max(prev_event_end, chunk[0]["s"])
        next_start = chunks[ci + 1][0]["s"] if ci + 1 < len(chunks) else chunk[-1]["e"] + 0.65
        chunk_end = min(chunk[-1]["e"] + 0.45, max(chunk_start + 0.08, next_start))
        if chunk_end <= chunk_start:
            chunk_end = chunk_start + 0.08

        plain = " ".join(clean_word(x["w"]) for x in chunk)
        est_width = font_size * (0.78 * sum(ch != " " for ch in plain) + 0.33 * plain.count(" "))
        scale_k = min(100, max(55, int(100 * safe_width / max(1.0, est_width))))

        # Build monotonic word boundaries within [chunk_start, chunk_end] to prevent libass line stacking
        starts = [chunk_start]
        for wi in range(1, len(chunk)):
            starts.append(min(chunk_end, max(starts[-1] + 0.02, chunk[wi]["s"])))
        ends = starts[1:] + [chunk_end]

        for wi, word in enumerate(chunk):
            start_t = starts[wi]
            end_t = ends[wi]
            if end_t - start_t < 0.01:
                continue

            styled_parts = []
            for j, token in enumerate(chunk):
                upper_tok = clean_word(token["w"])
                if j == wi:
                    styled_parts.append(f"{{\\c&H00F5FF&}}{upper_tok}{{\\c&HFFFFFF&}}")
                else:
                    styled_parts.append(upper_tok)
            text_line = " ".join(styled_parts)

            if wi == 0:
                s0 = int(scale_k * 0.82)
                pop = f"{{\\fscx{s0}\\fscy{s0}\\t(0,90,\\fscx{scale_k}\\fscy{scale_k})}}"
            elif scale_k < 100:
                pop = f"{{\\fscx{scale_k}\\fscy{scale_k}}}"
            else:
                pop = ""

            events.append(f"Dialogue: 0,{format_ass_time(start_t)},{format_ass_time(end_t)},Cap,,0,0,0,,{pop}{text_line}")
            prev_event_end = max(prev_event_end, end_t)

    out_ass_path.parent.mkdir(parents=True, exist_ok=True)
    out_ass_path.write_text(header + "\n".join(events) + "\n", encoding="utf-8")
    last_end = max((c[-1]["e"] for c in chunks), default=0.0)
    return len(chunks), len(events), last_end


if __name__ == "__main__":
    w_path = Path(sys.argv[1] if len(sys.argv) > 1 else "voice_longform/rich_vs_poor/words.json")
    a_path = Path(sys.argv[2] if len(sys.argv) > 2 else "voice_longform/rich_vs_poor/captions_16x9.ass")
    n_chunks, n_events, last_end = generate_ass(w_path, a_path)
    print(f"Wrote {a_path}: {n_chunks} chunks, {n_events} events, last word end {last_end:.2f}s")

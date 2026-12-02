"""Clean Whisper word timings for The Goose & Golden Eggs ('Greedy') and generate DoodleVerse-style ASS captions."""
import json

raw = json.load(open("voice/greedy/words.json", encoding="utf-8"))

clean = []
for i, w in enumerate(raw):
    cur = dict(w)
    if i == 68:
        cur["w"] = "What"
    elif i == 89:
        cur["w"] = "goose,"
    elif i == 100:
        cur["w"] = "gold."
    elif i == 101:
        cur["w"] = "No"
    elif i == 102:
        cur["w"] = "treasure."
    elif i == 103:
        # Whisper gave zero duration (37.460-37.460); audio RMS onset confirmed speech begins at 37.32s
        cur["w"] = "Just"
        cur["s"] = 37.32
        cur["e"] = 37.52
    elif i == 104:
        cur["s"] = 37.52
        cur["e"] = 37.66

    if cur["e"] <= cur["s"]:
        nxt = raw[i + 1]["s"] - 0.04 if i + 1 < len(raw) else cur["s"] + 0.25
        cur["e"] = round(max(cur["s"] + 0.08, min(cur["s"] + 0.25, nxt)), 3)

    clean.append(cur)

with open("voice/greedy/words_clean.json", "w", encoding="utf-8") as f:
    json.dump(clean, f, indent=2)

# DoodleVerseAnimation captions.py style (1080x1920 PlayRes, Arial Black 96, #FFF500 spoken word, MarginV 430)
MAXW, MAXC, Y = 3, 16, 430
chunks, cur = [], []
for w in clean:
    tail = w["w"][-1] in ".,?!" and len(w["w"]) <= 4
    if cur and not tail and (len(cur) == MAXW or len(" ".join(x["w"] for x in cur + [w])) > MAXC):
        chunks.append(cur)
        cur = []
    cur.append(w)
    if w["w"][-1] in ".,?!":
        chunks.append(cur)
        cur = []
if cur:
    chunks.append(cur)

ts = lambda t: f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"
head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Black,96,&H00FFFFFF,&H00FFFFFF,&H00180F14,&H96000000,-1,0,0,0,100,100,1,0,1,7,4,2,60,60,{Y},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev = []
for ci, c in enumerate(chunks):
    end = min(c[-1]["e"] + 0.45, chunks[ci + 1][0]["s"]) if ci + 1 < len(chunks) else c[-1]["e"] + 0.47
    for wi, w in enumerate(c):
        a = w["s"] if wi else c[0]["s"]
        b = c[wi + 1]["s"] if wi + 1 < len(c) else end
        say = lambda x: x["w"].rstrip(".,").upper()
        txt = " ".join(("{\\c&H00F5FF&}" + say(x) + "{\\c&HFFFFFF&}") if j == wi else say(x) for j, x in enumerate(c))
        plain = " ".join(say(x) for x in c)
        k = min(100, int(100 * 940 / (96 * (0.78 * sum(ch != " " for ch in plain) + 0.33 * plain.count(" ")))))
        pop = f"{{\\fscx{int(k * .82)}\\fscy{int(k * .82)}\\t(0,90,\\fscx{k}\\fscy{k})}}" if wi == 0 else (f"{{\\fscx{k}\\fscy{k}}}" if k < 100 else "")
        ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{pop}{txt}")

with open("voice/greedy/captions.ass", "w", encoding="utf-8") as f:
    f.write(head + "\n".join(ev) + "\n")
print(f"Wrote voice/greedy/captions.ass ({len(chunks)} chunks, {len(ev)} events)")
print("Chunks:", " | ".join(" ".join(x["w"] for x in c) for c in chunks))

"""Clean Whisper word timings for the Ground Freezing short and generate DoodleVerse-style ASS captions."""
import json

raw = json.load(open("voice/freeze/words.json", encoding="utf-8"))

clean = []
for i, w in enumerate(raw):
    cur = dict(w)
    if cur["e"] <= cur["s"]:
        nxt = raw[i + 1]["s"] - 0.04 if i + 1 < len(raw) else cur["s"] + 0.25
        cur["e"] = round(min(cur["s"] + 0.25, nxt), 3)
    if i == 0:
        cur["w"] = "He"
    if i == 19:
        cur["w"] = "deeper,"
    if i == 32:
        cur["w"] = "tunnel."
    if i == 33:
        cur["w"] = "But"
    if i == 61:
        cur["w"] = "happen."
    if i == 62:
        cur["w"] = "But"
    if i == 105:
        cur["w"] = "outside!"
    if i == 115:
        cur["w"] = "protection."
    if i == 116:
        cur["w"] = "And"
    clean.append(cur)

with open("voice/freeze/words_clean.json", "w", encoding="utf-8") as f:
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
    end = min(c[-1]["e"] + 0.45, chunks[ci + 1][0]["s"]) if ci + 1 < len(chunks) else c[-1]["e"] + 0.55
    for wi, w in enumerate(c):
        a = w["s"] if wi else c[0]["s"]
        b = c[wi + 1]["s"] if wi + 1 < len(c) else end
        say = lambda x: x["w"].rstrip(".,").upper()
        txt = " ".join(("{\\c&H00F5FF&}" + say(x) + "{\\c&HFFFFFF&}") if j == wi else say(x) for j, x in enumerate(c))
        plain = " ".join(say(x) for x in c)
        k = min(100, int(100 * 940 / (96 * (0.78 * sum(ch != " " for ch in plain) + 0.33 * plain.count(" ")))))
        pop = f"{{\\fscx{int(k * .82)}\\fscy{int(k * .82)}\\t(0,90,\\fscx{k}\\fscy{k})}}" if wi == 0 else (f"{{\\fscx{k}\\fscy{k}}}" if k < 100 else "")
        ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{pop}{txt}")

with open("voice/freeze/captions.ass", "w", encoding="utf-8") as f:
    f.write(head + "\n".join(ev) + "\n")
print(f"Wrote voice/freeze/captions.ass ({len(chunks)} chunks, {len(ev)} events)")

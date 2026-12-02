"""Clean Whisper word spellings/hyphens and generate DoodleVerse-style ASS captions."""
import json

raw = json.load(open("voice/words.json", encoding="utf-8"))

# 1. Merge split hyphen tokens ("40" + "-mile" -> "40-mile") and split-word ("truss" + "is" -> "trusses")
merged = []
i = 0
while i < len(raw):
    cur = dict(raw[i])
    if i + 1 < len(raw) and raw[i + 1]["w"].startswith("-"):
        nxt = raw[i + 1]
        cur["w"] = cur["w"] + nxt["w"]
        cur["e"] = nxt["e"]
        i += 2
    elif cur["w"].lower() == "truss" and i + 1 < len(raw) and raw[i + 1]["w"].lower() == "is":
        nxt = raw[i + 1]
        cur["w"] = "trusses"
        cur["e"] = nxt["e"]
        i += 2
    else:
        i += 1
    merged.append(cur)

# 2. Fix proper nouns & Whisper punctuation artifacts
fixes = {
    "taffy": "taffy",
    "moiseif": "Moisseiff",
    "girdy.": "Gertie.",
    "coatesworth": "Coatsworth",
    "turn": "turned",
    "open.": "open,",
    "airy": "airy",
}
for x in merged:
    low = x["w"].lower()
    if low in fixes:
        x["w"] = fixes[low]
    if low == "instead.":
        x["w"] = "instead,"

with open("voice/words_clean.json", "w", encoding="utf-8") as f:
    json.dump(merged, f, indent=2)

# 3. DoodleVerseAnimation captions.py style (1080x1920 PlayRes, Arial Black 96, yellow spoken highlight, pop-in)
MAXW, MAXC, Y = 3, 16, 430
chunks, cur = [], []
for w in merged:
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
    end = min(c[-1]["e"] + 0.45, chunks[ci + 1][0]["s"]) if ci + 1 < len(chunks) else c[-1]["e"] + 0.6
    for wi, w in enumerate(c):
        a = w["s"] if wi else c[0]["s"]
        b = c[wi + 1]["s"] if wi + 1 < len(c) else end
        say = lambda x: x["w"].rstrip(".,").upper()
        txt = " ".join(("{\\c&H00F5FF&}" + say(x) + "{\\c&HFFFFFF&}") if j == wi else say(x) for j, x in enumerate(c))
        plain = " ".join(say(x) for x in c)
        k = min(100, int(100 * 940 / (96 * (0.78 * sum(ch != " " for ch in plain) + 0.33 * plain.count(" ")))))
        pop = f"{{\\fscx{int(k * .82)}\\fscy{int(k * .82)}\\t(0,90,\\fscx{k}\\fscy{k})}}" if wi == 0 else (f"{{\\fscx{k}\\fscy{k}}}" if k < 100 else "")
        ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{pop}{txt}")

with open("voice/captions.ass", "w", encoding="utf-8") as f:
    f.write(head + "\n".join(ev) + "\n")
print(f"Wrote voice/captions.ass ({len(chunks)} chunks, {len(ev)} dialogue events)")

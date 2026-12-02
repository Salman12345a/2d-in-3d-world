"""Convert next_video_inputs/voiceover/clever.mp3 -> voice/clever/voice.wav and extract word timestamps."""
import json
import math
import os
import subprocess
import soundfile as sf
from faster_whisper import WhisperModel

os.makedirs("voice/clever", exist_ok=True)
src_mp3 = "next_video_inputs/voiceover/clever.mp3"
wav = "voice/clever/voice.wav"

subprocess.run(
    ["ffmpeg", "-y", "-i", src_mp3, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", wav],
    check=True,
)
x, sr = sf.read(wav, dtype="float32")
dur = len(x) / sr
frames = math.ceil(dur * 30.0)
print(f"DUR={dur:.6f}s FRAMES={frames} SR={sr}")

model = WhisperModel("base.en", device="cpu", compute_type="int8")
segs, _ = model.transcribe(wav, word_timestamps=True)
words = []
for seg in segs:
    for w in seg.words or []:
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})

with open("voice/clever/words.json", "w", encoding="utf-8") as f:
    json.dump(words, f, indent=2)

print(f"WORDS={len(words)}")
for i, w in enumerate(words):
    gap = round(w["s"] - words[i - 1]["e"], 3) if i > 0 else round(w["s"], 3)
    flag = f"  <-- GAP {gap:.3f}s ({gap * 30:.1f}f)" if gap >= 0.14 else ""
    fs = round(w["s"] * 30)
    fe = round(w["e"] * 30)
    print(f"{i:03d}: {w['w']:16s} {w['s']:6.3f}-{w['e']:6.3f} (f={fs:04d}..{fe:04d}){flag}")

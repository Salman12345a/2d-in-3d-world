"""Transcribe voice/greedy/voice.wav with word timestamps + analyze 1129.mp4 perframe motion."""
import json
import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

WAV = "voice/greedy/voice.wav"
x, sr = sf.read(WAV, dtype="float32")
dur = len(x) / sr
frames = round(dur * 30)
print(f"DUR={dur:.3f}s FRAMES={frames} SR={sr}")

model = WhisperModel("base.en", device="cpu", compute_type="int8")
segs, _ = model.transcribe(WAV, word_timestamps=True)
words = []
for seg in segs:
    for w in seg.words or []:
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})

with open("voice/greedy/words.json", "w", encoding="utf-8") as f:
    json.dump(words, f, indent=2)

print(f"WORDS={len(words)}")
for i, w in enumerate(words):
    print(f"{i:03d}: {w['w']:18s} {w['s']:6.3f} - {w['e']:6.3f} (f={round(w['s'] * 30):04d})")

d = np.load("out/greedy/qa_src/perframe.npz")
diff = d["diff"]
mean = d["mean"]
print("\n--- SHOT / DIFF ANALYSIS ---")
for i in range(len(diff)):
    if diff[i] > 18 or mean[i + 1] < 0.05:
        print(f"f={i + 1:04d} (t={(i + 1) / 30:6.2f}s): diff={diff[i]:.2f}, luma={mean[i + 1]:.3f}")
print("Static spans (diff < 0.3 for >= 5f):")
st = None
for i in range(len(diff)):
    if diff[i] < 0.3:
        if st is None:
            st = i
    else:
        if st is not None and i - st >= 5:
            print(f"  f{st}-{i - 1} ({(i - st) / 30:.2f}s)")
        st = None
if st is not None and len(diff) - st >= 5:
    print(f"  f{st}-{len(diff) - 1} ({(len(diff) - st) / 30:.2f}s)")

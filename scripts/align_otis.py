"""Transcribe voice/otis/voice.wav with word timestamps + RMS envelope."""
import json
import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

WAV = "voice/otis/voice.wav"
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

with open("voice/otis/words.json", "w", encoding="utf-8") as f:
    json.dump(words, f, indent=2)

# 30 fps RMS energy for voice-reactive mouth / silence detection
hop = int(sr / 30)
rms = [round(float(np.sqrt(np.mean(x[k * hop : (k + 1) * hop] ** 2))), 4) for k in range(frames)]
with open("voice/otis/rms30.json", "w", encoding="utf-8") as f:
    json.dump(rms, f)

print(f"WORDS={len(words)}")
for i, w in enumerate(words):
    print(f"{i:03d}: {w['w']:16s} {w['s']:6.3f} - {w['e']:6.3f} (f={round(w['s']*30):04d})")

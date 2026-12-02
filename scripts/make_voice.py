"""Generate voice/voice.wav and voice/words.json from SCRIPT.md using edge-tts + faster-whisper."""
import asyncio, json, os, subprocess
import numpy as np
import soundfile as sf
import edge_tts
from faster_whisper import WhisperModel

TEXT = (
    "A forty-mile wind twisted a brand-new steel bridge like taffy until it snapped in half. "
    "It's July 1940, and the Tacoma Narrows Bridge in Washington is the third-longest suspension bridge on Earth. "
    "To keep it sleek and cheap, designer Leon Moisseiff swapped deep steel trusses for skinny eight-foot plates. "
    "Almost right away, even a gentle breeze makes the highway ripple up and down like ocean waves. "
    "Cars vanish into the dips, drivers get seasick, and locals nickname her Galloping Gertie. "
    "A normal town would shut it down—instead, thrill-seekers pay the toll just to ride it like a roller coaster. "
    "Then on November seventh, a forty-two-mile wind hits, and the deck stops bouncing and starts twisting forty-five degrees sideways. "
    "Reporter Leonard Coatsworth crawls off the rolling asphalt on all fours, leaving his car behind. "
    "Minutes later, the center span rips from its cables and plunges into Puget Sound. "
    "Luckily, every driver made it off before the concrete fell. "
    "Unluckily, the professor filming the crash had finished his wind-tunnel study on how to fix it just five days earlier. "
    "You see, the wind didn't just push harder—it triggered aeroelastic flutter. "
    "Ever hold a strip of paper in front of a fan? Once it tilts, the air catches underneath, flips it back, and feeds a bigger twist. "
    "Those solid side plates turned the deck into a wing that twisted itself apart. "
    "Since then, every major suspension bridge must pass a wind-tunnel test with open, airy trusses first. "
    "So today's bridges look way bulkier, all because one sleek ribbon of steel tried to fly."
)

os.makedirs("voice", exist_ok=True)
raw_mp3 = "voice/_raw.mp3"
raw_wav = "voice/_raw.wav"
out_wav = "voice/voice.wav"

async def synth():
    comm = edge_tts.Communicate(TEXT, voice="en-US-AndrewNeural", rate="+18%")
    await comm.save(raw_mp3)

asyncio.run(synth())
subprocess.run(["ffmpeg", "-y", "-i", raw_mp3, "-ar", "48000", "-ac", "1", raw_wav], check=True)

x, sr = sf.read(raw_wav, dtype="float32")
hop = int(0.01 * sr)
rms = np.array([np.sqrt(np.mean(x[i:i+hop]**2)) for i in range(0, len(x), hop)])
active = rms > 0.012
pad = np.convolve(active.astype(int), np.ones(5, dtype=int), mode="same") > 0

chunks = [np.zeros(int(0.04 * sr), dtype="float32")]
i = 0
first = True
while i < len(pad):
    if pad[i]:
        j = i
        while j < len(pad) and pad[j]:
            j += 1
        chunks.append(x[i*hop : min(len(x), j*hop)])
        first = False
        i = j
    else:
        j = i
        while j < len(pad) and not pad[j]:
            j += 1
        if not first and j < len(pad):
            gap_s = (j - i) * 0.01
            keep_s = min(gap_s, 0.11)
            chunks.append(x[i*hop : min(len(x), i*hop + int(keep_s * sr))])
        i = j
chunks.append(np.zeros(int(0.18 * sr), dtype="float32"))
y = np.concatenate(chunks)
sf.write(out_wav, y, sr, subtype="PCM_16")
dur = len(y) / sr
frames = round(dur * 30)
print(f"Wrote {out_wav}: {dur:.3f} s ({frames} frames @ 30fps, {len(TEXT.split())/dur:.2f} words/s)")

model = WhisperModel("base.en", device="cpu", compute_type="int8")
segments, _ = model.transcribe(out_wav, word_timestamps=True)
words = []
for seg in segments:
    for w in seg.words or []:
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
with open("voice/words.json", "w", encoding="utf-8") as f:
    json.dump(words, f, indent=2)
print(f"Wrote voice/words.json: {len(words)} words")
for k in range(0, len(words), 10):
    print(" ".join(f"{w['w']}({w['s']:.2f})" for w in words[k:k+10]))

"""Convert Gold Vs Shovels.mp3 -> voice/gold_shovels/voice.wav and align words.json."""
import json
import math
import subprocess
from pathlib import Path

import soundfile as sf
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parents[1]
VOICE_DIR = ROOT / "voice" / "gold_shovels"
VOICE_DIR.mkdir(parents=True, exist_ok=True)
SRC_MP3 = ROOT / "next_video_inputs" / "voiceover" / "Gold Vs Shovels.mp3"
WAV = VOICE_DIR / "voice.wav"
WORDS_JSON = VOICE_DIR / "words.json"


def main() -> int:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(SRC_MP3), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(WAV)],
        check=True,
    )
    x, sr = sf.read(str(WAV), dtype="float32")
    dur = len(x) / sr
    frames = math.ceil(dur * 30.0)
    print(f"DUR={dur:.6f}s FRAMES={frames} SR={sr}")

    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    segs, _ = model.transcribe(str(WAV), word_timestamps=True)
    words = []
    for seg in segs:
        for w in seg.words or []:
            words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})

    WORDS_JSON.write_text(json.dumps(words, indent=2), encoding="utf-8")
    print(f"WORDS={len(words)}")
    for i, w in enumerate(words):
        gap = round(w["s"] - words[i - 1]["e"], 3) if i > 0 else round(w["s"], 3)
        flag = f"  <-- GAP {gap:.3f}s ({gap * 30:.1f}f)" if gap >= 0.14 else ""
        fs = round(w["s"] * 30)
        fe = round(w["e"] * 30)
        print(f"{i:03d}: {w['w']:16s} {w['s']:6.3f}-{w['e']:6.3f} (f={fs:04d}..{fe:04d}){flag}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

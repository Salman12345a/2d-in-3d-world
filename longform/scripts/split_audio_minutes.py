#!/usr/bin/env python3
"""
Minute-by-Minute Sentence-Safe Audio Splitter & SRT Generator for Long-Form YouTube.

Converts an arbitrary N-minute narration audio (e.g. 10 minutes) into:
  - voice_longform/<project>/full_voice.wav   (48 kHz mono PCM, timing 100% unaltered)
  - voice_longform/<project>/words.json       (Whisper word timestamps)
  - voice_longform/<project>/subtitles.srt    (Clean optional YouTube SRT captions)
  - voice_longform/<project>/manifest.json    (Exact 30 fps frame & pause boundaries)
  - voice_longform/<project>/parts/part_NN/{voice.wav, words.json, part_spec.md}

Usage:
  python longform/scripts/split_audio_minutes.py --input longform_inputs/voiceover/story.mp3 --project story
  python longform/scripts/split_audio_minutes.py --input story.wav --project story --part-sec 60 --transcript story.txt
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess
from pathlib import Path

import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
VOICE_ROOT = ROOT / "voice_longform"
FPS = 30.0
SR = 48000


def fmt_srt_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    ms = round((sec - math.floor(sec)) * 1000)
    if ms >= 1000:
        ms -= 1000
        s += 1
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def fmt_chapter_time(sec: float) -> str:
    sec = max(0, int(round(sec)))
    h, rem = divmod(sec, 3600)
    m, s = divmod(rem, 60)
    return f"{h}:{m:02d}:{s:02d}" if h > 0 else f"{m:02d}:{s:02d}"


def run_whisper(wav_path: Path, model_name: str = "base.en") -> list[dict]:
    from faster_whisper import WhisperModel

    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    segs, _ = model.transcribe(str(wav_path), word_timestamps=True)
    words: list[dict] = []
    for seg in segs:
        for w in seg.words or []:
            txt = w.word.strip()
            if txt:
                words.append({"w": txt, "s": round(w.start, 3), "e": round(w.end, 3)})
    return words


def write_srt(words: list[dict], out_path: Path, max_words: int = 8, max_dur: float = 4.2) -> None:
    """Group aligned words cleanly into readable 16:9 YouTube SRT subtitle lines."""
    blocks: list[str] = []
    chunk: list[dict] = []

    def flush() -> None:
        if not chunk:
            return
        idx = len(blocks) + 1
        start = chunk[0]["s"]
        end = max(chunk[-1]["e"], start + 0.35)
        text = " ".join(w["w"] for w in chunk)
        blocks.append(f"{idx}\n{fmt_srt_time(start)} --> {fmt_srt_time(end)}\n{text}\n")
        chunk.clear()

    for i, w in enumerate(words):
        gap = (w["s"] - words[i - 1]["e"]) if i > 0 else 0.0
        would_exceed = bool(chunk) and (
            len(chunk) >= max_words or (w["e"] - chunk[0]["s"]) > max_dur or gap > 0.65
        )
        if would_exceed:
            flush()
        chunk.append(w)
        if w["w"].endswith((".", "!", "?", ";", ":")):
            flush()
    flush()
    out_path.write_text("\n".join(blocks), encoding="utf-8")


def choose_split_frames(
    words: list[dict], total_frames: int, part_sec: float = 60.0, min_part_sec: float = 35.0
) -> list[int]:
    """Choose sentence/pause split points snapped cleanly to 30fps frames near every target minute."""
    total_dur = total_frames / FPS
    num_parts = max(1, round(total_dur / part_sec))
    if num_parts <= 1:
        return [0, total_frames]

    # Build candidate split moments inside inter-word gaps (never mid-word).
    candidates: list[tuple[float, float]] = []  # (midpoint_sec, pause_score)
    for i in range(1, len(words)):
        prev_w, curr_w = words[i - 1], words[i]
        gap = curr_w["s"] - prev_w["e"]
        if gap < 0.04:
            continue
        mid = prev_w["e"] + gap * 0.5
        punct = 2.0 if prev_w["w"].endswith((".", "!", "?")) else (1.0 if prev_w["w"].endswith((",", ";", ":")) else 0.0)
        pause_score = gap * 10.0 + punct
        candidates.append((mid, pause_score))

    cuts = [0]
    min_frames = round(min_part_sec * FPS)
    for k in range(1, num_parts):
        target_t = k * (total_dur / num_parts)
        prev_cut_t = cuts[-1] / FPS
        remaining_parts = num_parts - k
        lo_t = prev_cut_t + min_part_sec
        hi_t = total_dur - remaining_parts * min_part_sec
        if lo_t >= hi_t:
            cuts.append(round(target_t * FPS))
            continue

        # Search candidates within ±14s of target minute mark inside [lo_t, hi_t].
        best_t = min(max(target_t, lo_t), hi_t)
        best_val = -1e9
        for cand_t, p_score in candidates:
            if cand_t < lo_t or cand_t > hi_t:
                continue
            dist = abs(cand_t - target_t)
            if dist > 16.0:
                continue
            score = p_score - (dist * 0.35)
            if score > best_val:
                best_val = score
                best_t = cand_t

        f_cut = round(best_t * FPS)
        f_cut = max(cuts[-1] + min_frames, min(total_frames - remaining_parts * min_frames, f_cut))
        cuts.append(f_cut)

    cuts.append(total_frames)
    return cuts


def main() -> int:
    ap = argparse.ArgumentParser(description="Split long narration audio into sentence-safe ~1-minute parts.")
    ap.add_argument("--input", required=True, help="Source full voiceover (.mp3/.wav/.m4a)")
    ap.add_argument("--project", required=True, help="Long-form project slug (e.g. clever_long)")
    ap.add_argument("--part-sec", type=float, default=60.0, help="Target seconds per part (default: 60)")
    ap.add_argument("--min-part-sec", type=float, default=35.0, help="Minimum seconds per part (default: 35)")
    ap.add_argument("--transcript", default="", help="Optional reference transcript path copied alongside outputs")
    ap.add_argument("--model", default="base.en", help="Whisper model name (default: base.en)")
    ap.add_argument("--reuse-words", action="store_true", help="Reuse existing voice_longform/<proj>/words.json")
    args = ap.parse_args()

    src = Path(args.input)
    if not src.exists():
        raise SystemExit(f"ERROR: Input audio not found: {src}")

    proj_dir = VOICE_ROOT / args.project
    parts_dir = proj_dir / "parts"
    parts_dir.mkdir(parents=True, exist_ok=True)

    full_wav = proj_dir / "full_voice.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(src), "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(full_wav)],
        check=True,
        capture_output=True,
    )

    samples, sr = sf.read(str(full_wav), dtype="float32")
    dur = len(samples) / sr
    total_frames = math.ceil(dur * FPS)

    words_path = proj_dir / "words.json"
    if args.reuse_words and words_path.exists():
        words = json.loads(words_path.read_text(encoding="utf-8"))
    else:
        words = run_whisper(full_wav, args.model)
        words_path.write_text(json.dumps(words, indent=2), encoding="utf-8")

    if args.transcript:
        t_src = Path(args.transcript)
        if t_src.exists():
            (proj_dir / "Transcript.txt").write_text(t_src.read_text(encoding="utf-8"), encoding="utf-8")

    srt_path = proj_dir / "subtitles.srt"
    write_srt(words, srt_path)

    cuts = choose_split_frames(words, total_frames, part_sec=args.part_sec, min_part_sec=args.min_part_sec)
    manifest_parts: list[dict] = []

    for idx in range(len(cuts) - 1):
        p_num = idx + 1
        pid = f"part_{p_num:02d}"
        sf_idx, ef_idx = cuts[idx], cuts[idx + 1]
        n_frames = ef_idx - sf_idx
        t0, t1 = sf_idx / FPS, ef_idx / FPS

        # Extract sample-accurate audio slice matching exact 30fps video duration.
        s0 = int(round(t0 * sr))
        s1 = min(len(samples), int(round(t1 * sr)))
        p_dir = parts_dir / pid
        p_dir.mkdir(parents=True, exist_ok=True)
        sf.write(str(p_dir / "voice.wav"), samples[s0:s1], sr, subtype="PCM_16")

        p_words = [
            {
                "w": w["w"],
                "s": round(max(0.0, w["s"] - t0), 3),
                "e": round(max(0.0, w["e"] - t0), 3),
                "global_s": w["s"],
            }
            for w in words
            if (w["s"] + w["e"]) * 0.5 >= t0 and (w["s"] + w["e"]) * 0.5 < (t1 if p_num < len(cuts) - 1 else dur + 1.0)
        ]
        (p_dir / "words.json").write_text(json.dumps(p_words, indent=2), encoding="utf-8")

        transcript_excerpt = " ".join(w["w"] for w in p_words)
        spec_md = (
            f"# {args.project} — {pid} (`{fmt_chapter_time(t0)}` .. `{fmt_chapter_time(t1)}`)\n\n"
            f"- **Frames:** `{n_frames}` frames (`global f={sf_idx}..{ef_idx - 1}` @ 30fps)\n"
            f"- **Duration:** `{n_frames / FPS:.3f} s` (`t0={t0:.3f}s` -> `t1={t1:.3f}s`)\n"
            f"- **Handoff Rule:** Seed `startState` from `{'INITIAL_ESTABLISH' if p_num == 1 else f'part_{p_num-1:02d}.endState'}`\n"
            f"- **Spoken Text ({len(p_words)} words):**\n\n> {transcript_excerpt}\n"
        )
        (p_dir / "part_spec.md").write_text(spec_md, encoding="utf-8")

        manifest_parts.append(
            {
                "part": p_num,
                "id": pid,
                "startFrame": sf_idx,
                "endFrame": ef_idx,
                "frames": n_frames,
                "startSec": round(t0, 3),
                "endSec": round(t1, 3),
                "durationSec": round(n_frames / FPS, 3),
                "chapterTimestamp": fmt_chapter_time(t0),
                "wordCount": len(p_words),
                "previewText": transcript_excerpt[:140] + ("..." if len(transcript_excerpt) > 140 else ""),
            }
        )

    manifest = {
        "project": args.project,
        "fps": FPS,
        "sampleRate": sr,
        "width": 1920,
        "height": 1080,
        "totalDurationSec": round(dur, 3),
        "totalFrames": total_frames,
        "partCount": len(manifest_parts),
        "parts": manifest_parts,
    }
    (proj_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    print(f"[split_audio_minutes] {args.project}: {dur:.2f}s ({total_frames} frames) -> {len(manifest_parts)} parts")
    for p in manifest_parts:
        print(f"  {p['id']}: {p['chapterTimestamp']} ({p['durationSec']:.2f}s, {p['frames']}f, {p['wordCount']}w)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

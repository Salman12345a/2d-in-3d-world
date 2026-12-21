#!/usr/bin/env python3
"""
Merge & Package Long-Form Minute Parts (`longform/scripts/merge_longform.py`).

Takes all rendered 1-minute silent MP4s (`out_longform/<proj>/parts/part_NN_raw.mp4`),
audits every Part N -> Part N+1 seam frame for continuous camera/hero flow,
concatenates them seamlessly, mixes untouched original voice + per-part Foley WAVs
to -14.5 LUFS / <= -1.0 dBTP (zero music), backs up prior finals as *_v1.mp4,
and exports a clean 1920x1080 MP4 + subtitles.srt + YouTube 00:00 chapters.

Usage:
  python longform/scripts/merge_longform.py --project my_story
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
VOICE_LF_DIR = ROOT / "voice_longform"
AUDIO_LF_DIR = ROOT / "audio_longform"
WORK_LF_DIR = ROOT / "work_longform"
OUT_LF_DIR = ROOT / "out_longform"
SR = 48000


def ffprobe_video(path: Path) -> dict:
    raw = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames:format=duration",
            "-of",
            "json",
            str(path),
        ],
        text=True,
    )
    info = json.loads(raw)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    return {
        "width": int(v["width"]),
        "height": int(v["height"]),
        "fps": v["r_frame_rate"],
        "frames": int(v.get("nb_frames") or round(float(info["format"]["duration"]) * 30)),
    }


def extract_edge_frames(path: Path, first: bool = True) -> np.ndarray:
    """Return first or last 2 RGB frames resized to 320x180 for fast seam diff check."""
    if first:
        args = ["ffmpeg", "-v", "error", "-i", str(path), "-frames:v", "2", "-vf", "scale=320:180", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    else:
        args = ["ffmpeg", "-v", "error", "-sseof", "-0.12", "-i", str(path), "-vf", "scale=320:180", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    buf = subprocess.check_output(args)
    arr = np.frombuffer(buf, np.uint8).reshape(-1, 180, 320, 3)
    return arr[:2] if first else arr[-2:]


def measure_sfx_hf_db(audio: np.ndarray, sr: int, cutoff_hz: float = 2500.0) -> tuple[float, float]:
    """Measure overall RMS (dBFS) and high-frequency (> cutoff_hz) spectral energy (dBFS)."""
    m = audio.mean(axis=1) if audio.ndim > 1 else audio
    n = len(m)
    if n == 0:
        return -120.0, -120.0
    total_rms = float(np.sqrt(np.mean(m.astype(np.float64) ** 2) + 1e-18))
    X = np.fft.rfft(m.astype(np.float64))
    freqs = np.fft.rfftfreq(n, 1.0 / sr)
    mask = freqs > cutoff_hz
    hf_energy = (float(np.sum(np.abs(X[mask]) ** 2)) * 2.0) / (n ** 2) if np.any(mask) else 1e-18
    hf_rms = float(np.sqrt(max(hf_energy, 1e-18)))
    return 20.0 * float(np.log10(total_rms)), 20.0 * float(np.log10(hf_rms))


def build_master_audio(proj: str, manifest: dict, out_wav: Path, allow_noisy_sfx: bool = False) -> None:
    """Mix original full_voice.wav (0 dB baseline) + filtered per-part Foley -> -14.5 LUFS, <= -1.0 dBTP."""
    full_voice = VOICE_LF_DIR / proj / "full_voice.wav"
    voice, sr = sf.read(str(full_voice), dtype="float32")
    if voice.ndim > 1:
        voice = voice.mean(axis=1)

    total_len = len(voice)
    sfx_timeline = np.zeros(total_len, dtype=np.float32)

    for p in manifest["parts"]:
        sfx_path = AUDIO_LF_DIR / proj / "parts" / p["id"] / "sfx.wav"
        if not sfx_path.exists():
            continue
        part_sfx, psr = sf.read(str(sfx_path), dtype="float32")
        if psr != sr:
            raise SystemExit(f"ERROR: {sfx_path} sample rate {psr} != {sr}")
        if part_sfx.ndim > 1:
            part_sfx = part_sfx.mean(axis=1)
        rms_db, hf_db = measure_sfx_hf_db(part_sfx, sr)
        print(f"  SFX {p['id']}: RMS={rms_db:.1f} dBFS | HF(>2.5kHz)={hf_db:.1f} dBFS")
        if hf_db > -35.0 and not allow_noisy_sfx:
            raise SystemExit(
                f"ERROR: {sfx_path} has harsh high-frequency energy ({hf_db:.1f} dBFS > -35.0 dBFS at >2.5 kHz). "
                "Replace unfiltered white-noise bursts with audio/dsp.py filtered synthesis (or pass --allow-noisy-sfx)."
            )
        start_idx = int(round((p["startFrame"] / 30.0) * sr))
        end_idx = min(total_len, start_idx + len(part_sfx))
        copy_n = max(0, end_idx - start_idx)
        if copy_n > 0:
            # 15ms linear edge fade avoids any cross-part DC/click step.
            seg = part_sfx[:copy_n].copy()
            fade_n = min(int(0.015 * sr), copy_n // 2)
            if fade_n > 0:
                ramp = np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
                seg[:fade_n] *= ramp
                seg[-fade_n:] *= ramp[::-1]
            sfx_timeline[start_idx:end_idx] += seg

    raw_mix = np.clip(voice + sfx_timeline, -0.98, 0.98)
    raw_stereo = np.stack([raw_mix, raw_mix], axis=-1)

    with tempfile.TemporaryDirectory() as td:
        pre_wav = Path(td) / "pre_mix.wav"
        sf.write(str(pre_wav), raw_stereo, sr, subtype="PCM_24")

        # Two-pass exact EBU R128 loudnorm (-14.5 LUFS, TP=-2.0 keeps AAC peak <= -1.0 dBTP!)
        p1 = subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(pre_wav),
                "-af", "loudnorm=I=-14.5:TP=-2.0:LRA=7:print_format=json",
                "-f", "null", "-",
            ],
            capture_output=True, text=True, check=True,
        )
        m = re.search(r"\{[\s\S]*?\}", p1.stderr)
        if not m:
            raise SystemExit("ERROR: Failed to parse loudnorm pass-1 stats.")
        st = json.loads(m.group(0))

        af2 = (
            f"loudnorm=I=-14.5:TP=-2.0:LRA=7:"
            f"measured_I={st['input_i']}:measured_TP={st['input_tp']}:"
            f"measured_LRA={st['input_lra']}:measured_thresh={st['input_thresh']}:"
            f"offset={st['target_offset']}:linear=true"
        )
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(pre_wav), "-af", af2, "-ar", str(sr), "-c:a", "pcm_s24le", str(out_wav)],
            check=True, capture_output=True,
        )


def preserve_backup(target: Path) -> None:
    if not target.exists():
        return
    idx = 1
    while True:
        cand = target.with_name(f"{target.stem}_v{idx}{target.suffix}")
        if not cand.exists():
            shutil.copy2(target, cand)
            print(f"[merge_longform] Preserved prior render -> {cand.name}")
            return
        idx += 1


def write_post_text(proj: str, manifest: dict, out_path: Path) -> None:
    chapters = "\n".join(f"{p['chapterTimestamp']} Part {p['part']:02d}" for p in manifest["parts"])
    text = (
        f"TITLE OPTIONS:\n"
        f"A) {proj.replace('_', ' ').title()} (Full Story)\n"
        f"B) Why Everything Changed at the Very End\n\n"
        f"DESCRIPTION:\n"
        f"Full continuous 3D animated story.\n\n"
        f"CHAPTERS:\n{chapters}\n\n"
        f"TAGS:\n3d animation, storytime, cartoon 3d, animated story\n"
    )
    out_path.write_text(text, encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser(description="Merge rendered 1-minute long-form parts seamlessly.")
    ap.add_argument("--project", required=True)
    ap.add_argument("--allow-seams", action="store_true", help="Warn instead of failing on high-diff part seams")
    ap.add_argument("--allow-noisy-sfx", action="store_true", help="Warn instead of failing if SFX HF > -35 dBFS")
    args = ap.parse_args()

    proj = args.project
    manifest_path = VOICE_LF_DIR / proj / "manifest.json"
    if not manifest_path.exists():
        raise SystemExit(f"ERROR: {manifest_path} not found. Run split_audio_minutes.py first.")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    parts_dir = OUT_LF_DIR / proj / "parts"
    part_files: list[Path] = []
    for p in manifest["parts"]:
        mp4 = parts_dir / f"{p['id']}_raw.mp4"
        if not mp4.exists():
            raise SystemExit(f"ERROR: Missing rendered part: {mp4}")
        meta = ffprobe_video(mp4)
        if meta["frames"] != p["frames"]:
            raise SystemExit(f"ERROR: {mp4.name} frames={meta['frames']} != manifest {p['frames']}")
        part_files.append(mp4)

    # Load world/transition metadata from handoff.json when available.
    handoff_path = WORK_LF_DIR / proj / "handoff.json"
    handoff_parts = (
        json.loads(handoff_path.read_text(encoding="utf-8")).get("parts", {})
        if handoff_path.exists()
        else {}
    )

    # Check every Part N -> Part N+1 seam boundary for abrupt pop cuts.
    for i in range(len(part_files) - 1):
        p_cur = manifest["parts"][i]["id"]
        p_nxt = manifest["parts"][i + 1]["id"]
        nxt_info = handoff_parts.get(p_nxt, {})
        cur_info = handoff_parts.get(p_cur, {})
        is_planned_whip = nxt_info.get("transitionIn") == "whip_pan" or (
            cur_info.get("worldId")
            and nxt_info.get("startWorldId", nxt_info.get("worldId"))
            and cur_info.get("worldId") != nxt_info.get("startWorldId", nxt_info.get("worldId"))
        )

        tail = extract_edge_frames(part_files[i], first=False)
        head = extract_edge_frames(part_files[i + 1], first=True)
        intra = float(np.abs(tail[-1].astype(np.int16) - tail[-2].astype(np.int16)).mean()) if len(tail) >= 2 else 3.0
        seam_diff = float(np.abs(head[0].astype(np.int16) - tail[-1].astype(np.int16)).mean())
        ratio = seam_diff / max(intra, 0.5)
        if is_planned_whip:
            status = f"PLANNED_WHIP({cur_info.get('worldId','?')}->{nxt_info.get('startWorldId', nxt_info.get('worldId','?'))})"
        else:
            status = "OK_CONTINUOUS" if (seam_diff < 12.0 or (seam_diff < 20.0 and ratio < 4.5)) else "WARN_SEAM_POP"
        print(f"  Seam {part_files[i].stem} -> {part_files[i+1].stem}: diff={seam_diff:.2f} (intra={intra:.2f}) [{status}]")
        if status == "WARN_SEAM_POP" and not args.allow_seams:
            raise SystemExit(
                f"ERROR: Unplanned seam pop in same-world join ({p_cur} -> {p_nxt}). "
                "Fix continuous handoff, mark world shift as whip_pan in handoff.json, or pass --allow-seams."
            )

    out_dir = OUT_LF_DIR / proj
    out_dir.mkdir(parents=True, exist_ok=True)
    master_wav = AUDIO_LF_DIR / proj / "master_mix.wav"
    master_wav.parent.mkdir(parents=True, exist_ok=True)
    build_master_audio(proj, manifest, master_wav, allow_noisy_sfx=args.allow_noisy_sfx)

    final_mp4 = out_dir / f"{proj}_16x9.mp4"
    preserve_backup(final_mp4)

    with tempfile.TemporaryDirectory() as td:
        concat_txt = Path(td) / "concat.txt"
        concat_txt.write_text("\n".join(f"file '{p.as_posix()}'" for p in part_files), encoding="utf-8")
        raw_merged = Path(td) / "merged_silent.mp4"
        subprocess.run(
            ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt), "-c", "copy", str(raw_merged)],
            check=True, capture_output=True,
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(raw_merged), "-i", str(master_wav),
                "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
                str(final_mp4),
            ],
            check=True, capture_output=True,
        )

    srt_src = VOICE_LF_DIR / proj / "subtitles.srt"
    if srt_src.exists():
        shutil.copy2(srt_src, out_dir / f"{proj}.srt")

    post_txt = out_dir / "post_text.txt"
    if not post_txt.exists():
        write_post_text(proj, manifest, post_txt)

    final_meta = ffprobe_video(final_mp4)
    print(f"[merge_longform] Merged {final_mp4.name}: {final_meta}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

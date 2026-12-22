# Frame-by-frame QA of a rendered vertical short (every frame at 30 fps): specs, loudness, per-frame luma / saturation /
# motion, black-white-frozen-pop detection (ignoring planned flashes and crossfades), per-shot colour stats and 2 s
# contact sheets (60 frames each, frame numbers burned in for the reviewer only).
# Usage: python scripts/short_qa.py <video.mp4> <outdir> [shots.json]
#   shots.json: [{"id":1,"a":0,"b":130}, ...] plus optional {"flash":[130,134], "xfade":[[1131,1137], ...]}
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

vid, out = sys.argv[1], sys.argv[2]
meta = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
shots = meta.get("shots", [])
planned = set()
for a, b in meta.get("xfade", []) + meta.get("planned", []) + ([meta["flash"]] if "flash" in meta else []):
    planned.update(range(a - 1, b + 1))
for s in shots:
    planned.update((s["a"] - 1, s["a"]))
os.makedirs(out, exist_ok=True)
run = lambda *a: subprocess.run(a, capture_output=True, text=True, encoding="utf8", errors="replace", check=True)
R = []

pr = json.loads(run("ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels:format=duration", "-of", "json", vid).stdout)
v = next(s for s in pr["streams"] if s["codec_type"] == "video")
au = [s for s in pr["streams"] if s["codec_type"] == "audio"]
R.append(f"SPECS {v['width']}x{v['height']} {v['r_frame_rate']} fps, {v.get('nb_frames')} frames, {float(pr['format']['duration']):.3f} s; audio: "
         + ", ".join(f"{s['codec_name']} {s['sample_rate']} Hz {s['channels']}ch" for s in au) if au else "NONE")
audio_stats = {}
if au:
    e = run("ffmpeg", "-i", vid, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
    tail = e[e.rfind("Summary:"):]
    I = [l.strip() for l in tail.splitlines() if l.strip().startswith(("I:", "LRA:", "Peak:"))]
    for key, tag in [("lufs", "I"), ("peak_dbtp", "Peak"), ("lra", "LRA")]:
        value = re.search(rf"{tag}:\s+(-?\d+(?:\.\d+)?)", tail)
        if value:
            audio_stats[key] = float(value[1])
    R.append("LOUDNESS " + " | ".join(I))
    e = run("ffmpeg", "-i", vid, "-map", "0:a:0", "-af", "silencedetect=n=-45dB:d=0.3", "-f", "null", "-").stderr
    R.append("SILENCES " + ("; ".join(l.split("] ")[-1] for l in e.splitlines() if "silence_" in l) or "none"))

W, H = 180, 320
# Bound peak RAM on production Shorts. Keep just the small RGB sheet frames.
cmd = ["ffmpeg", "-xerror", "-v", "error", "-i", vid, "-map", "0:v:0",
       "-vf", f"scale={W}:{H}:flags=area", "-fps_mode", "passthrough",
       "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
frames, batches, differences = [], [], []
prev = None
with subprocess.Popen(cmd, stdout=subprocess.PIPE) as process:
    while raw := process.stdout.read(W * H * 3 * 32):
        batch = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
        frames.extend(batch)
        values = batch.astype(np.float32) / 255
        lum = (values @ np.array([0.2126, 0.7152, 0.0722], np.float32)).reshape(len(batch), -1)
        mx, mn = values.max(-1), values.min(-1)
        sat = np.where(mx > .06, (mx - mn) / np.maximum(mx, 1e-6), 0)
        batches.append(dict(mean=lum.mean(1), std=lum.std(1), p2=np.percentile(lum, 2, 1),
                            p98=np.percentile(lum, 98, 1), sat=sat.reshape(len(batch), -1).mean(1)))
        joined = batch if prev is None else np.concatenate([prev, batch])
        differences.append(np.abs(np.diff(joined.astype(np.int16), axis=0)).mean(axis=(1, 2, 3)))
        prev = batch[-1:]
    if process.wait():
        raise RuntimeError("Could not decode the full video for review")
F, n = frames, len(frames)
if not n or (str(v.get("nb_frames", "")).isdigit() and int(v["nb_frames"]) != n):
    raise ValueError(f"Decoded {n} pictures, expected {v.get('nb_frames')}")
stats = {key: np.concatenate([batch[key] for batch in batches]) for key in batches[0]}
diff = np.concatenate(differences)
med = np.array([np.median(diff[max(0, i - 8):i + 9]) for i in range(len(diff))])
pops = [i + 1 for i in range(len(diff)) if diff[i] > 3 * med[i] + 1.0 and (i + 1) not in planned]
black = [i for i in range(n) if stats["mean"][i] < 0.04]
white = [i for i in range(n) if stats["mean"][i] > 0.93 and i not in planned]
frozen, run_start = [], None
for i in range(len(diff)):
    if diff[i] < 0.02:
        run_start = i if run_start is None else run_start
    else:
        if run_start is not None and i - run_start >= 12: frozen.append((run_start, i))
        run_start = None
if run_start is not None and len(diff) - run_start >= 12:
    frozen.append((run_start, len(diff)))
with open(os.path.join(out, "summary.json"), "w", encoding="utf8") as stream:
    json.dump(dict(frames=n, audio=audio_stats, black=black, white=white, frozen=frozen, pops=pops),
              stream, indent=2)
R.append(f"FRAMES {n}; black {black[:20]}; unplanned white {white[:20]}; frozen spans >=12f {frozen[:20]}")
R.append(f"POPS (unplanned frame-diff spikes > 3x local median): {pops[:40]}")
R.append(f"MOTION mean diff {diff.mean():.2f}; frames with diff<0.3 (held): {int((diff < 0.3).sum())} ({(diff < 0.3).mean() * 100:.0f}%)")

R.append("\nPER SHOT  (luma mean / std / p2 / p98 / saturation mean, medians over the shot)")
for s in shots or [{"id": 0, "a": 0, "b": n}]:
    a, b = s["a"], min(s["b"], n)
    if a >= b: continue
    R.append(f"  shot {s['id']:>2} f{a}-{b - 1}: " + " / ".join(f"{np.median(stats[k][a:b]):.3f}" for k in ("mean", "std", "p2", "p98", "sat")))
np.savez(os.path.join(out, "perframe.npz"), diff=diff, **stats)

# 2 s contact sheets, 10 x 6 frames of 108x192 each
cw, ch = 108, 192
for k in range(0, n, 60):
    S = Image.new("RGB", (cw * 10, ch * 6), "black"); d = ImageDraw.Draw(S)
    for j in range(min(60, n - k)):
        x, y = (j % 10) * cw, (j // 10) * ch
        S.paste(Image.fromarray(F[k + j]).resize((cw, ch)), (x, y))
        d.rectangle([x, y, x + 34, y + 12], fill="black"); d.text((x + 2, y + 1), str(k + j), fill="yellow")
    S.save(os.path.join(out, f"sheet_{k:04d}.jpg"), quality=85)
open(os.path.join(out, "report.md"), "w", encoding="utf-8").write("\n".join(R) + "\n")
print("\n".join(R))

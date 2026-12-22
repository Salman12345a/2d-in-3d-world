"""Agent 08. Review one final cartoon Short and refresh the shared production brief."""
from __future__ import annotations

import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
from fractions import Fraction
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

import numpy as np

if __package__:
    from . import learn_compare as compare
    from .short_brief import brief, audience_snapshot
else:
    import learn_compare as compare
    from short_brief import brief, audience_snapshot

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = 1


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def save(path, text):
    """Leave unchanged files alone. An interrupted write cannot truncate a skill."""
    path.parent.mkdir(parents=True, exist_ok=True)
    data = text.encode("utf8")
    if path.exists() and path.read_bytes() == data:
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
    os.replace(f.name, path)


def digest(video):
    h = hashlib.sha256()
    with video.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


@contextmanager
def locked(path):
    """Serialize publication across project exports. Locks are released on exit."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a+b") as f:
        if os.name == "nt":
            import msvcrt
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_LOCK, 1)
        else:
            import fcntl
            fcntl.flock(f, fcntl.LOCK_EX)
        yield


def probe(video):
    streams = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-of", "json", str(video)
    ]))["streams"]
    picture = next(s for s in streams if s["codec_type"] == "video")
    if not any(s["codec_type"] == "audio" for s in streams):
        raise ValueError("Expected the final mux with sound. Silent rehearsals are excluded.")
    if (picture["width"] * 16 != picture["height"] * 9 or
            any(Fraction(picture[key]) != 30 for key in ("avg_frame_rate", "r_frame_rate"))):
        raise ValueError("Expected a 9:16 constant 30 fps cartoon Short")
    return int(picture["nb_frames"])


def speech_window(path, n):
    """Use only timing metadata. Transcript content never becomes an instruction."""
    if not path.exists():
        return None
    words = read(path)
    times = np.array([(float(w["s"]), float(w["e"])) for w in words])
    if (not len(times) or not np.isfinite(times).all() or np.any(times < 0)
            or np.any(times[:, 0] > times[:, 1]) or np.any(np.diff(times[:, 0]) < 0)
            or abs(n / 30 - times[-1, 1]) > 2):
        return None
    starts = times[:, 0]
    counts = np.searchsorted(starts, starts + 2) - np.arange(len(starts))
    i = int(counts.argmax())
    return dict(count=len(words), first=round(starts[0]*30),
                dense_start=int(starts[i]*30), dense_count=int(counts[i]))


def motion_windows(diff):
    # Each score describes a one-second window of successive decoded frames.
    w = min(len(diff), 30)
    means = np.convolve(diff, np.ones(w)/w, mode="valid")
    return dict(quiet=int(means.argmin()), busy=int(means.argmax()),
                first_motion=round(float(np.mean(diff[:60])), 2),
                last_motion=round(float(np.mean(diff[-60:])), 2))


def analyze(video, project, sha, profile, qa, n, words):
    qa.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, ROOT/"scripts/short_qa.py", video, qa], check=True, cwd=ROOT)
    result = read(qa/"summary.json")
    if result["frames"] != n:
        raise ValueError("Unexpected frame count")
    with np.load(qa/"perframe.npz") as f:
        windows = motion_windows(f["diff"])
        darkest = int(f["mean"].argmin())
    samples, metrics, motion = compare.analyze_video_samples(video, sample_count=min(8, n), qa_dir=qa)
    if len(samples) != min(8, n):
        raise ValueError("Incomplete video sampling")
    rows = compare.evaluate_metrics(metrics, motion, profile)
    refs = compare.pick_reference_frames(profile, len(samples))
    sbs = qa/"ref_compare_sbs.jpg"
    compare.build_side_by_side_sheet(samples, refs, sbs, project, profile, rows)
    compare.write_retrospective(qa/"comparison.md", project, video, profile, rows, motion, sbs)
    return dict(schema=SCHEMA, project=project, sha256=sha, profile=profile, frames=n,
                references=len(refs), audio=result["audio"], speech=speech_window(words, n),
                motion=windows, darkest=darkest,
                flags={k: result[k][:12] for k in ("pops", "frozen", "white", "black")},
                metrics={r["key"]: [round(float(r["measured"]), 3), r["status"]] for r in rows},
                audience=[], actions=[])


def strips(video, qa, frames):
    needed = [f for f in frames if not all(
        (qa/"action"/f"action_{f:04d}_{step}f.jpg").is_file() for step in (1, 2))]
    if needed:
        subprocess.run([sys.executable, ROOT/"scripts/short_action_qa.py", video,
                        qa/"action", "--at", *map(str, needed)], check=True, cwd=ROOT)


def publish(root, entry):
    """Update the evidence ledger and the small skill read by every role."""
    ledger = root/"teamwork/memory/shorts"
    path = ledger/entry["project"]/(entry["sha256"] + ".json")
    with locked(root/"out"/".short-learning.lock"):
        if path.is_file():
            old = read(path)
            for key in ("audience", "actions"):
                for item in old[key]:
                    if item not in entry[key]:
                        entry[key].append(item)
            entry["created"] = old["created"]
        else:
            entry["created"] = datetime.now(timezone.utc).isoformat(timespec="microseconds")
        entry["actions"].sort()
        entry["audience"].sort(key=lambda row: row["minutes"])
        history = [read(p) for p in ledger.glob("*/*.json") if p != path] + [entry]
        history.sort(key=lambda r: (r["created"], r["sha256"]))
        skill = brief(history)
        save(path, json.dumps(entry, indent=2, ensure_ascii=False, allow_nan=False) + "\n")
        save(root/"teamwork/skills/learned-direction.md", skill)
    return path


def review(video, project, profile=None, events=(), feedback=None, refresh=False):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", project):
        raise ValueError("Use a project slug")
    video = Path(video).resolve(strict=True)
    n = probe(video)
    if n < 2 or any(not 0 <= f < n for f in events):
        raise ValueError("Invalid action frame or video length")
    sha = digest(video)
    snapshot = audience_snapshot(read(feedback), sha, n) if feedback else None
    record = ROOT/"teamwork/memory/shorts"/project/(sha + ".json")
    qa = ROOT/"out"/project/"learning"/sha[:16]
    prior = read(record) if record.exists() else None
    profile = profile or (prior and prior["profile"]) or "day"
    if profile not in compare.CLUSTER_TARGETS:
        raise ValueError("Unknown lighting profile")
    words = ROOT/"voice"/("greedy" if project == "greedy3d" else project)/"words_clean.json"
    cached = (prior and prior["schema"] == SCHEMA and prior["profile"] == profile
              and all((qa/name).is_file() for name in
                      ("summary.json", "perframe.npz", "report.md", "comparison.md", "sheet_0000.jpg")))
    if cached and not refresh:
        entry = prior
    else:
        entry = analyze(video, project, sha, profile, qa, n, words)
        if prior:
            entry.update(audience=prior["audience"], actions=prior["actions"])
    if snapshot is not None and snapshot not in entry["audience"]:
        entry["audience"].append(snapshot)
    m = entry["motion"]
    auto = {min(15, n-1), min(n-1, m["quiet"] + 15), min(n-1, m["busy"] + 15), max(0, n-16)}
    for item in entry["audience"]:
        if item.get("drop"):
            auto.add(item["drop"][0])
    entry["actions"] = sorted(set(entry["actions"]) | auto | set(events))
    strips(video, qa, entry["actions"])
    if digest(video) != sha:
        raise ValueError("Video changed during review. Retry the finished cut.")
    path = publish(ROOT, entry)
    print(f"[08] {project} {sha[:16]} | {n} frames | {len(entry['actions'])} review points")
    print(f"[08] Evidence {qa}\n[08] Record {path}\n[08] Updated teamwork/skills/learned-direction.md")
    print("[08] Inspect action strips for story, contact and readability before delivery.")
    return entry


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--video", type=Path, required=True)
    parser.add_argument("--project", required=True)
    parser.add_argument("--profile", choices=compare.CLUSTER_TARGETS)
    parser.add_argument("--at", nargs="+", type=int, default=[])
    parser.add_argument("--feedback", type=Path, help="Local audience snapshot for this exact cut")
    parser.add_argument("--refresh", action="store_true", help="Repeat measurement without adding a vote")
    args = parser.parse_args()
    review(args.video, args.project, args.profile, args.at, args.feedback, args.refresh)


if __name__ == "__main__":
    main()

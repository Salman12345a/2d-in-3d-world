"""Convert measurements and optional first-party audience data into scoped rehearsal tests."""
from collections import Counter
import math


def audience_snapshot(data, sha, frames):
    """Import aggregates only. Ignore arbitrary labels, comments and source text."""
    if data.get("sha256") != sha:
        raise ValueError("Audience data belongs to a different export")

    def number(x, lo=0, hi=math.inf):
        if type(x) not in (int, float) or not math.isfinite(x) or not lo <= x <= hi:
            raise ValueError("Invalid audience measurement")
        return x

    row = {"minutes": number(data["minutes"], 1)}
    for key in ("stayed_pct", "swiped_pct", "feed_pct", "search_pct", "browse_pct", "other_pct"):
        if key in data:
            row[key] = number(data[key], 0, 100)
    if "stayed_pct" in row and "swiped_pct" in row and abs(row["stayed_pct"]+row["swiped_pct"]-100) > .2:
        raise ValueError("Stay and swipe shares must add up to approximately 100")
    for key in ("views_approx", "engaged", "avg_seconds", "likes", "shares"):
        if key in data:
            row[key] = number(data[key])
    if "avg_seconds" in row:
        row["avg_pct_estimate"] = round(3000 * row["avg_seconds"] / frames, 1)
    # Percent watched may exceed 100 on a replay. Compare adjacent samples only.
    if "retention" in data:
        curve = [(number(s, 0, frames/30), number(p)) for s, p in data["retention"]]
        if len(curve) < 2 or any(a[0] >= b[0] for a, b in zip(curve, curve[1:])):
            raise ValueError("Supply increasing retention timestamps within this cut")
        row["retention"] = [list(point) for point in curve]
        drops = [(a[1]-b[1], a[0], b[0]) for a, b in zip(curve, curve[1:]) if a[1] > b[1]]
        if drops:
            delta, start, end = max(drops)
            row["drop"] = [min(frames-1, round(t*30)) for t in (start, end)] + [round(delta, 2)]
    if len(row) == 1:
        raise ValueError("No audience measurements supplied")
    return row


def audience_lines(entries):
    published = [r for r in entries if r["audience"]]
    if not published:
        return ["No audience measurements supplied. Test a clear visible change before the first explanation."]
    lines = []
    for r in published[-3:][::-1]:
        snap = r["audience"][-1]
        parts = [f"{r['project']} ({r['sha256'][:8]}) at about {snap['minutes']} minutes"]
        for k, label in (("stayed_pct", "% stayed"), ("swiped_pct", "% swiped"),
                         ("avg_seconds", " s average"), ("avg_pct_estimate", "% of runtime on average, estimated"),
                         ("feed_pct", "% Shorts feed"), ("shares", " shares")):
            if k in snap:
                parts.append(f"{snap[k]}{label}")
        if snap.get("engaged", 0) and "shares" in snap:
            parts.append(f"{1000*snap['shares']/snap['engaged']:.1f} shares per 1,000 engaged views")
        lines.append("- " + " · ".join(parts))
        if snap.get("drop"):
            start, end, delta = snap["drop"]
            lines.append(f"  Inspect f{start}–{end}, the largest reported adjacent decline ({delta} points). "
                         "Check sample spacing, audio, legibility and the preceding promise before proposing a cause.")
        elif "retention" not in snap:
            lines.append("  No time-resolved retention yet. A mean watch time cannot locate an exit.")
    lines.append("Compare similar lengths, topics, traffic sources and time since publication. "
                 "Track the stay rate and average duration among engaged views separately. "
                 "A higher stay rate with a weaker payoff needs another test.")
    return lines


def brief(history):
    """Use one latest cut per project for recurrence. Preserve earlier audience evidence."""
    latest = history[-1]
    current = {r["project"]: r for r in history}
    recent = sorted(current.values(), key=lambda r: r["created"])[-5:]
    m, a, t = latest["metrics"], latest["audio"], latest["motion"]
    n, speech = latest["frames"], latest["speech"]
    counts = Counter(k for r in recent for k, (_, status) in r["metrics"].items() if status != "PASS")
    repeat = [f"{k} ({c}/{len(recent)})" for k, c in counts.most_common() if c > 1]
    issues = [k for k, (_, status) in m.items() if status != "PASS"]
    flags = [f"{k} {v[:3]}" for k, v in latest["flags"].items() if v]
    def measure(key):
        value, status = m[key]
        return f"{value} ({status})"

    q, b = t["quiet"], t["busy"]
    tests = []
    observed = [r for r in history if r["audience"]]
    if observed:
        source = observed[-1]
        audience = source["audience"][-1]
        if audience.get("drop"):
            start, end, _ = audience["drop"]
            tests.append(f"Review {source['project']} f{start}–{end} and the preceding beat. "
                         "Rehearse one simpler staging choice and compare with the original at equal speed.")
        elif "stayed_pct" in audience:
            tests.append(f"Opening test from {source['project']} ({audience['stayed_pct']}% stayed). "
                         "Rehearse two five-second openings with identical words. Compare the visible choice "
                         "on frame one with the consequence already in motion. Check the chosen version muted.")
        if audience.get("shares") == 0 and audience.get("engaged"):
            tests.append("Try an ending that resolves the opening prop and gives the viewer a useful personal question. "
                         "Compare shares per 1,000 engaged views once samples are comparable.")
    if m["held_runs_4f"][0] or m["true_hard_cuts"][0] or flags:
        tests.append("Inspect reported discontinuities and the preceding hand or camera path before adding motion.")
    if a.get("peak_dbtp", 0) > -1 or not -15 <= a.get("lufs", 0) <= -14:
        tests.append("Check the voice stem, trim competing effects and remeasure the encoded master.")
    if m["blur_smear_count"][0]:
        tests.append("Rehearse the fastest move with a sharp speaker and check each contact frame.")
    if any(m[k][1] != "PASS" for k in ("y_p50", "lstar_floor_p1", "non_ink_y_p5")):
        tests.append("Compare a small local fill change against the original on the darkest prop. Preserve night intent and faces.")
    if m["vignette_ratio"][1] != "PASS":
        tests.append("Compare corner detail with the centre in the moving frame before changing any vignette.")
    if not observed:
        tests.append("Try one change to the opening picture. Let the consequence appear before the explanation.")
    prior = [r for r in history[:-1] if r["project"] == latest["project"] and r["profile"] == latest["profile"]]
    tag = latest["sha256"][:16]
    project_label = "project" if len(current) == 1 else "projects"
    recent_label = "project" if len(recent) == 1 else "projects"
    lines = [
        "# Lessons for the next cartoon Short", "",
        "Agent 08 regenerates this file. Keep verified craft decisions in the [production guide](popcorn-production.md) "
        "and the owning role. These measurements select checks for a rehearsal. They do not predict engagement.", "",
        f"Latest cut **{latest['project']}** · {tag} · {n/30:.2f} s · {latest['profile']} profile · "
        f"{len(history)} distinct cuts across {len(current)} {project_label}.",
        f"Private evidence in `out/{latest['project']}/learning/{tag}/`.",
        "Review signals for this cut — " + (", ".join(issues + flags) or "no technical flags") + ".",
        "Repeated signals across recent distinct projects — " + (", ".join(repeat) or "none established") + ".",
    ]
    if prior:
        prev = prior[-1]["metrics"]
        lines.append("Previous cut to current cut on the same lighting profile — " +
                     ", ".join(f"{k} {prev[k][0]} → {m[k][0]}" for k in
                               ("y_p50", "y_p99", "shadow_b", "colourfulness") if k in prev) + ".")
    if prior:
        passed = [key for key, (_, status) in m.items() if key in prev and prev[key][1] != "PASS" and status == "PASS"]
        regressed = [key for key, (_, status) in m.items() if key in prev and prev[key][1] == "PASS" and status != "PASS"]
        if passed:
            lines.append("Now within the reference band — " + ", ".join(passed) + ". Preserve the verified change in its original context.")
        if regressed:
            tests.insert(0, "Recheck the same frames for signals newly outside the reference band — " + ", ".join(regressed) + ".")
    lines += ["", "## Rehearsal priorities", ""] + [f"- {line}" for line in tests[:3]]
    lines += ["", "## Audience evidence", ""] + audience_lines(history)
    if speech:
        start = speech["dense_start"]
        speech_note = (f"{speech['count']} aligned words, first at f{speech['first']}. "
                       f"Check the {speech['dense_count']} word starts in f{start}–{min(n-1,start+59)} "
                       "for readable phrase breaks and clear foreground text.")
    else:
        speech_note = "No matching word times. Check the voice track against caption starts before using speech cues."
    lines += ["", "## Role checks", "",
        f"- **00 Direction** · Compare f0–{min(n-1,59)} with f{max(0,n-60)}–{n-1}. "
        f"Mean frame differences {t['first_motion']} and {t['last_motion']}. "
        "Can a muted viewer name the initial problem and its payoff? Test one opening variable at a time.",
        f"- **01 Camera** · Highest one-second movement at f{b}–{min(n-1,b+30)}. "
        f"Check the landing and edge clearance. Detected cuts {measure('true_hard_cuts')}.",
        f"- **02 Light** · Median luma {measure('y_p50')}, highlight {measure('y_p99')}, "
        f"shadow tint {measure('shadow_b')}. Compare the darkest frame f{latest['darkest']} to a matching lighting cue.",
        f"- **03 Set** · Dark material floor {measure('lstar_floor_p1')}, edge ratio {measure('vignette_ratio')}. "
        "Check separation of the decisive prop from signs and moving type in a small crop.",
        f"- **04 Acting** · Quietest one-second movement at f{q}–{min(n-1,q+30)}. "
        f"Held runs {measure('held_runs_4f')}. Inspect eyes, grip and delayed reaction with captions covered. "
        "Preserve intentional stillness if the thought reads.",
        f"- **05 Effects** · Blur samples {measure('blur_smear_count')}, ink fraction {measure('ink_pct')}. "
        f"Inspect the busiest move near f{min(n-1,b+15)} for occlusion of the face or transfer.",
        f"- **06 Sound and captions** · {a.get('lufs','unknown')} LUFS and {a.get('peak_dbtp','unknown')} dBTP. " + speech_note,
        f"- **07 QA** · {latest['references']} private reference pairs. Inspect 1f and 2f strips at "
        + ", ".join(f"f{x}" for x in latest["actions"]) + ". Verify the actual export by ear and at phone size.",
        f"- **08 Learning** · {len(recent)} {recent_label} in the recurrence window. Recheck the same frames after each fix. "
        "Keep a project-specific observation separate from a verified reusable technique.", "",
    ]
    return "\n".join(lines)

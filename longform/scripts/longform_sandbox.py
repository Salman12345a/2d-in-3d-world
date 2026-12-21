#!/usr/bin/env python3
"""
Long-Form Project & Sequential Minute-Handoff Orchestrator (`longform/scripts/longform_sandbox.py`).

Keeps Long-Form 100% isolated from Shorts (`src/videos/`, `teamwork/`, `out/`) while:
  1. Scaffolding `src/longform/<project>/` cleanly (importing shared `src/shared/kit/` read-only
     and patching 16:9 pixel scale `min(width, height) / 1080` automatically on copied shaders).
  2. Initializing `work_longform/<project>/CONTRACT.md` & `handoff.json` from `manifest.json`.
  3. Saving/inspecting exact continuous endState -> startState handoffs across `Part 01..Part NN`.

Usage:
  python longform/scripts/longform_sandbox.py create my_story --base-world clever
  python longform/scripts/longform_sandbox.py handoff my_story --part 1 --json '{"camPos":[0,3,8],"camLook":[0,2,0]}'
  python longform/scripts/longform_sandbox.py status my_story
"""
from __future__ import annotations

import argparse
import datetime
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHORTS_VIDEOS_DIR = ROOT / "src" / "videos"
LONGFORM_SRC_DIR = ROOT / "src" / "longform"
VOICE_LF_DIR = ROOT / "voice_longform"
AUDIO_LF_DIR = ROOT / "audio_longform"
WORK_LF_DIR = ROOT / "work_longform"
OUT_LF_DIR = ROOT / "out_longform"

SHARED_EXT_PATCHES = ("ink.ts", "lensblur.ts")

WORLD_TRANSITION_TS = """/**
 * Deterministic Multi-World Whip-Pan Transition Controller (`src/longform/<proj>/shared/world_transition.ts`).
 *
 * Dual Camera Law:
 *   - Same world  -> whipVel = [0, 0], continuous shake-free Hero-follow runs untouched.
 *   - World shift -> 5-7f directional whip-pan accelerates out of World A, swaps `activeWorld`
 *                    at peak smear (u >= 0.5), and settles smoothly into World B.
 */
export type WhipDir = "left" | "right" | "up" | "down";

export type WorldWhip = {
  /** Frame index (local to part or global) where the 5-7f world shift begins. */
  startFrame: number;
  /** Duration in frames (recommended: 6 frames = 0.20s @ 30fps). */
  durationFrames: number;
  fromWorld: string;
  toWorld: string;
  dir?: WhipDir;
  /** Peak UV smear magnitude (clamped safely <= 0.20 inside WhipBlur). */
  strength?: number;
};

export type WhipEval = {
  activeWorld: string;
  /** Camera lookAt angular swing offset [yawRad, pitchRad] during active whip frames. */
  yawOffsetRad: number;
  pitchOffsetRad: number;
  /** Normalized directional WhipBlur velocity [vx, vy] (0,0 outside transitions!). */
  whipVel: [number, number];
  isWhipping: boolean;
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export function evalWorldWhip(
  frame: number,
  transitions: readonly WorldWhip[],
  initialWorld: string
): WhipEval {
  let current = initialWorld;
  for (const tr of transitions) {
    const dur = Math.max(4, tr.durationFrames || 6);
    const end = tr.startFrame + dur;
    if (frame >= end) {
      current = tr.toWorld;
      continue;
    }
    if (frame >= tr.startFrame && frame < end) {
      const u = clamp01((frame - tr.startFrame + 0.5) / dur);
      const pastMid = u >= 0.5;
      current = pastMid ? tr.toWorld : tr.fromWorld;

      // Smooth bell curve velocity peaking cleanly at midpoint (u = 0.5).
      const bell = Math.sin(Math.PI * u);
      const smear = bell * bell * Math.min(0.2, tr.strength ?? 0.16);
      // Outgoing swing ramps away (+), incoming swing settles back from opposite side (- -> 0).
      const swingSign = pastMid ? -(1 - u) * 2.0 : u * 2.0;
      const swing = Math.sin(Math.PI * 0.5 * swingSign) * 0.55;

      const dir = tr.dir ?? "right";
      const sx = dir === "right" ? 1 : dir === "left" ? -1 : 0;
      const sy = dir === "up" ? 1 : dir === "down" ? -1 : 0;
      return {
        activeWorld: current,
        yawOffsetRad: sx * swing,
        pitchOffsetRad: sy * swing * 0.7,
        whipVel: [sx * smear, sy * smear],
        isWhipping: true,
      };
    }
  }
  return {
    activeWorld: current,
    yawOffsetRad: 0,
    pitchOffsetRad: 0,
    whipVel: [0, 0],
    isWhipping: false,
  };
}
"""

WORLDS_README = """# Worlds Directory (`worlds/`)

Place one module per distinct 3D world required by the story script, e.g.:
- `world_01_village.ts`
- `world_02_forest_road.ts`
- `world_03_palace_hall.ts`

Each module returns a `THREE.Group` (`root`) + its lighting/mood preset so `Scene` can toggle
`group.visible = (activeWorld === id)` seamlessly at the midpoint of each `5-7f` `whip_pan`
transition while keeping camera tracking 100% continuous inside every single world.
"""


def fix_shared_imports_and_scale(file_path: Path, apply_v2_tuning: bool = True) -> None:
    """Adjust relative src/shared/kit import depth & apply calibrated 16:9 Long-Form V2 shaders."""
    text = file_path.read_text(encoding="utf-8")
    # src/videos/<proj>/... imported `../../shared/kit`; src/longform/<proj>/shared/... needs `../../../shared/kit`
    text = text.replace("../../shared/kit", "../../../shared/kit")
    if file_path.name == "ink.ts":
        text = text.replace("h / 1920", "Math.min(w, h) / 1080")
        text = text.replace("height / 1920", "Math.min(width, height) / 1080")
        text = text.replace("resolution.y / 1920.0", "min(resolution.x, resolution.y) / 1080.0")
        if apply_v2_tuning:
            # Boost default 1080p ink stroke slightly so wide 16:9 outdoor vistas stay within ~1.5-2.2% ink target
            text = text.replace("widthNear: 3.6, widthFar: 2.3", "widthNear: 4.1, widthFar: 2.7")
    elif file_path.name == "lensblur.ts":
        text = text.replace("resolution.y / 1920.0", "min(resolution.x, resolution.y) / 1080.0")
    elif file_path.name == "grade.ts" and apply_v2_tuning:
        # Auto-tuned from ancestors V2 benchmark (`y50 0.491->0.565`, `y99 0.883->0.945`, `sb -11.1->-5.5`)
        text = text.replace(
            "ky: [0.012, 0.108, 0.305, 0.598, 0.885, 0.986, 1],",
            "ky: [0.014, 0.118, 0.325, 0.628, 0.900, 0.992, 1],",
        )
        text = text.replace(
            "tintS: [0.014, 0.002],",
            "tintS: [-0.006, 0.002],",
        )
    file_path.write_text(text, encoding="utf-8")


def build_contract_text(project: str, manifest: dict | None) -> str:
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    parts_rows = "| `part_01` | `00:00` | `0..1799` | `TBD` | `TBD` | `TBD` |\n"
    total_info = "`TBD (run split_audio_minutes.py first)`"
    if manifest:
        total_info = f"`{manifest['totalDurationSec']} s` (`{manifest['totalFrames']}` frames across `{manifest['partCount']}` parts)"
        rows = []
        for p in manifest["parts"]:
            rows.append(
                f"| `{p['id']}` | `{p['chapterTimestamp']}` | `{p['startFrame']}..{p['endFrame'] - 1}` (`{p['frames']}f`) "
                f"| `world_01` | `continuous` | `TBD Open-Loop Hook & Framing` | `TBD endState` |"
            )
        parts_rows = "\n".join(rows) + "\n"
    else:
        parts_rows = "| `part_01` | `00:00` | `0..1799` | `world_01` | `continuous` | `TBD Open-Loop Hook & Framing` | `TBD endState` |\n"

    return f"""# Master Long-Form Contract & Retention Map — {project}

Generated: {now}
Duration / Parts: {total_info}
Render Profile: `1920x1080 @ 30fps` (16:9 Full HD clean picture + `.srt`, Voice + Foley/SFX only)

## 1. Demand-Driven Multi-World Map (As Many Worlds As Script Needs)
Rule: **Same world -> 100% continuous shake-free Hero-follow (`WhipBlur = 0`). Shifting to a different world -> `5–7f` directional `whip_pan` + whoosh SFX (`evalWorldWhip`).**

| World ID | Module (`worlds/`) | Lighting Mood | Key Portals / Hero Landmarks | Narrative Role |
|---|---|---|---|---|
| `world_01` | `world_01_opening.ts` | `day / crisp morning` | Foreground peek + main hero zone | Cold hook & setup |
| `world_02` | `world_02_middle.ts` | `warm golden` | Connected road / gate / hall | Escalation & conflict |
| `world_03` | `world_03_climax.ts` | `dusk -> dawn` | Outer circular orbit plaza (`>= 4.5m`) | Climax & payoff |

## 2. Minute-by-Minute Retention, World Assignment & Handoff Ladder
Read `longform/VIEWER_RETENTION_GUIDE.md` before filling each minute:
| Part | Start | Frames | `worldId` | `transitionIn` (`continuous` / `whip_pan`) | Hook + Twist + Closing Question | Exact Handoff Out (`part_NN.endState`) |
|---|---|---|---|---|---|---|
{parts_rows}"""


def cmd_create(args: argparse.Namespace) -> int:
    proj = args.project
    proj_src = LONGFORM_SRC_DIR / proj
    shared_src = proj_src / "shared"
    worlds_src = proj_src / "worlds"
    parts_src = proj_src / "parts"

    if proj_src.exists() and not args.force:
        raise SystemExit(f"ERROR: '{proj_src}' already exists. Pass --force to refresh scaffold.")

    base_name = args.base_world
    if base_name == "pbr_2d":
        base_dir = LONGFORM_SRC_DIR / "pbr_base"
    elif base_name == "ancestors_v2":
        base_dir = LONGFORM_SRC_DIR / "ancestors" / "shared"
    else:
        base_dir = SHORTS_VIDEOS_DIR / base_name
    if not base_dir.exists():
        raise SystemExit(f"ERROR: Base world '{base_dir}' not found.")

    shared_src.mkdir(parents=True, exist_ok=True)
    worlds_src.mkdir(parents=True, exist_ok=True)
    parts_src.mkdir(parents=True, exist_ok=True)
    (AUDIO_LF_DIR / proj / "parts").mkdir(parents=True, exist_ok=True)
    (OUT_LF_DIR / proj / "parts").mkdir(parents=True, exist_ok=True)
    (WORK_LF_DIR / proj / "qa_parts").mkdir(parents=True, exist_ok=True)

    copied = []
    for item in sorted(base_dir.iterdir()):
        if item.is_file() and item.suffix in {".ts", ".tsx"}:
            dst = shared_src / item.name
            shutil.copy2(item, dst)
            fix_shared_imports_and_scale(dst, apply_v2_tuning=True)
            copied.append(item.name)

    wt_path = shared_src / "world_transition.ts"
    if not wt_path.exists() or args.force:
        wt_path.write_text(WORLD_TRANSITION_TS, encoding="utf-8")
    worlds_readme = worlds_src / "README.md"
    if not worlds_readme.exists() or args.force:
        worlds_readme.write_text(WORLDS_README, encoding="utf-8")

    manifest_path = VOICE_LF_DIR / proj / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else None

    contract_path = WORK_LF_DIR / proj / "CONTRACT.md"
    if not contract_path.exists() or args.force:
        contract_path.write_text(build_contract_text(proj, manifest), encoding="utf-8")

    handoff_path = WORK_LF_DIR / proj / "handoff.json"
    if not handoff_path.exists():
        handoff_init = {
            "project": proj,
            "baseWorld": args.base_world,
            "width": 1920,
            "height": 1080,
            "fps": 30,
            "plannedWhips": [],
            "plannedCues": [],
            "parts": {},
        }
        handoff_path.write_text(json.dumps(handoff_init, indent=2), encoding="utf-8")

    print(f"[longform_sandbox] Created isolated Multi-World Long-Form workspace for '{proj}'")
    print(f"  src/longform/{proj}/shared/ ({len(copied)} seeded + world_transition.ts; 16:9 pxScale patched)")
    print(f"  src/longform/{proj}/worlds/ (place script-demanded 3D worlds here)")
    print(f"  work_longform/{proj}/CONTRACT.md + handoff.json")
    if not manifest:
        print(f"  TIP: Run split_audio_minutes.py for '{proj}', then regenerate CONTRACT.md or fill frame table.")
    return 0


def cmd_handoff(args: argparse.Namespace) -> int:
    handoff_path = WORK_LF_DIR / args.project / "handoff.json"
    if not handoff_path.exists():
        raise SystemExit(f"ERROR: {handoff_path} does not exist. Run create first.")
    data = json.loads(handoff_path.read_text(encoding="utf-8"))
    state = json.loads(args.json)
    pid = f"part_{args.part:02d}"
    entry = {
        "recordedAt": datetime.datetime.now().isoformat(timespec="seconds"),
        "worldId": args.world,
        "transitionIn": args.transition,
        "endState": state,
    }
    data.setdefault("parts", {})[pid] = entry
    if args.whips_json:
        new_whips = json.loads(args.whips_json)
        existing = data.setdefault("plannedWhips", [])
        for w in new_whips:
            if w not in existing:
                existing.append(w)
    if args.cues_json:
        new_cues = json.loads(args.cues_json)
        existing_c = data.setdefault("plannedCues", [])
        for c_item in new_cues:
            if c_item not in existing_c:
                existing_c.append(c_item)
    handoff_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"[longform_sandbox] Recorded {pid} (world={args.world}, transitionIn={args.transition}) -> {handoff_path}")
    return 0


def cmd_lint(args: argparse.Namespace) -> int:
    """Fast automated anti-plastic geometry, 1080p scale, and clean-SFX static lint before renders."""
    proj = args.project
    proj_src = LONGFORM_SRC_DIR / proj
    audio_src = AUDIO_LF_DIR / proj
    errors: list[str] = []

    if proj_src.exists():
        ink_p = proj_src / "shared" / "ink.ts"
        if ink_p.exists() and ("/ 1920" in ink_p.read_text(encoding="utf-8")):
            errors.append(f"{ink_p}: found unpatched `/ 1920` pixel scaling (must use `Math.min(w, h) / 1080`).")
        for ts_file in list((proj_src / "worlds").glob("*.ts")) + list((proj_src / "parts").glob("*.ts")) + list((proj_src / "shared").glob("kit*.ts")):
            for lineno, line in enumerate(ts_file.read_text(encoding="utf-8").splitlines(), 1):
                if "ConeGeometry" in line and "// allow-cone" not in line:
                    errors.append(f"{ts_file.name}:{lineno}: unapproved `ConeGeometry` (use addBotanicalClump/addCampfire or add `// allow-cone` for stone stalactites).")
                if ".glb" in line or "GlbCast" in line or "loadGlb" in line:
                    errors.append(f"{ts_file.name}:{lineno}: deprecated `.glb` asset reference (use 2D `toon.ts` + `PbrCastManager` instead).")
        if (proj_src / "shared" / "PbrLongformComp.tsx").exists() and (proj_src / "shared" / "ink.ts").exists():
            errors.append(f"{proj_src}/shared/ink.ts: obsolete `ink.ts` found inside PBR world project (Soft-PBR worlds omit world InkPass).")

    if audio_src.exists():
        for py_file in audio_src.rglob("*.py"):
            txt = py_file.read_text(encoding="utf-8")
            for lineno, line in enumerate(txt.splitlines(), 1):
                if ("standard_normal(" in line or "random.normal(" in line) and "# allow-raw-noise" not in line:
                    errors.append(f"{py_file.name}:{lineno}: unfiltered white noise generator (use audio/dsp.py colored() + lp()/bp()).")

    if errors:
        print(f"[longform_sandbox lint] FAILED ({len(errors)} issue(s)):")
        for err in errors:
            print(f"  - {err}")
        return 1
    print(f"[longform_sandbox lint] PASS ({proj}: 0 toy-cone/scale/white-noise violations)")
    return 0


def cmd_status(args: argparse.Namespace) -> int:
    proj = args.project
    manifest_path = VOICE_LF_DIR / proj / "manifest.json"
    handoff_path = WORK_LF_DIR / proj / "handoff.json"
    parts_out = OUT_LF_DIR / proj / "parts"

    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {"parts": []}
    handoff = json.loads(handoff_path.read_text(encoding="utf-8")) if handoff_path.exists() else {"parts": {}}
    print(f"Long-Form Project Status: {proj} (plannedWhips={len(handoff.get('plannedWhips', []))})")
    for p in manifest.get("parts", []):
        pid = p["id"]
        pdata = handoff.get("parts", {}).get(pid)
        mp4 = parts_out / f"{pid}_raw.mp4"
        w_info = f"{pdata.get('worldId','?')}/{pdata.get('transitionIn','?')}" if pdata else "pending"
        print(f"  {pid} ({p['chapterTimestamp']}, {p['frames']}f) | handoff={w_info} | render={'OK' if mp4.exists() else 'pending'}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Manage isolated Long-Form YouTube 3D workspaces.")
    sub = ap.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("create", help="Create isolated src/longform/<proj>/ & work_longform/<proj>/")
    c.add_argument("project")
    c.add_argument("--base-world", default="pbr_2d", help="Baseline shared kit/shaders ('pbr_2d', 'ancestors_v2', or name inside src/videos/)")
    c.add_argument("--force", action="store_true")

    h = sub.add_parser("handoff", help="Save exact endState, actors & world metadata of Part N for Part N+1 continuity")
    h.add_argument("project")
    h.add_argument("--part", type=int, required=True)
    h.add_argument("--world", default="world_01", help="World ID active at the end of Part N")
    h.add_argument("--transition", choices=["continuous", "whip_pan"], default="continuous", help="How Part N entered its world")
    h.add_argument("--whips-json", default="", help="Optional JSON list of [startGlobalFrame, endGlobalFrame] planned world whips")
    h.add_argument("--cues-json", default="", help="Optional JSON list of [startGlobalFrame, endGlobalFrame] planned light/beat cues")
    h.add_argument("--json", required=True)

    s = sub.add_parser("status", help="Show progress of every 1-minute part")
    s.add_argument("project")

    lt = sub.add_parser("lint", help="Check Long-Form worlds/parts/audio for toy cones, 1080p scale & raw white-noise bugs")
    lt.add_argument("project")

    args = ap.parse_args()
    if args.cmd == "create":
        return cmd_create(args)
    if args.cmd == "handoff":
        return cmd_handoff(args)
    if args.cmd == "lint":
        return cmd_lint(args)
    return cmd_status(args)


if __name__ == "__main__":
    raise SystemExit(main())

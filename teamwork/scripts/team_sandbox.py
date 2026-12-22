#!/usr/bin/env python3
"""
Parallel Agent Sandbox Manager for Cartoon 3D Short (`teamwork/`).

Maintains strict single-writer file ownership across 5 parallel 3D code agents
(`cam`, `world`, `mat`, `char`, `post`) under `work/team_<project>/<agent>/`,
and performs safe backed-up merges back into `src/videos/<project>/`.
"""

from __future__ import annotations

import argparse
import datetime
import filecmp
import shutil
import sys
from pathlib import Path

WORKSPACE_ROOT = Path(__file__).resolve().parents[2]
VIDEOS_DIR = WORKSPACE_ROOT / "src" / "videos"
WORK_ROOT = WORKSPACE_ROOT / "work"

BASE_OWNERSHIP: dict[str, list[str]] = {
    "cam": ["story.ts"],
    "world": ["world.ts", "lights.ts", "pbr_lights.ts", "shade.ts", "grade.ts"],
    "mat": ["paint.ts", "build.ts", "pbr_kit.ts"],
    "char": ["toon.ts", "cast.ts", "pbr_actors.ts", "cardshade.ts"],
    "post": ["ink.ts", "lensblur.ts", "whip.ts", "types.ts", "world_transition.ts"],
}

CONTRACT_TEMPLATE = """# Shared World & Beat Contract — {project}

Generated: {timestamp}
Coordinator (`00_coordinator`) fills exact values BEFORE Phase 1 parallel agents start editing.

## 1. Export & Lighting Profile
- Composition ID: `{comp_name}`
- Resolution / FPS: `1440x2560 @ 30fps` (or `1080x1920 @ 30fps` if fast pass specified)
- Total Frames: `TBD` (`ceil(audio_sec * 30)`)
- Lighting Cluster: `golden` / `day` / `night`
- Camera Continuity Mode: **100% Continuous Single-Take (0 hard cuts)**

## 2. Unified 3D World Coordinates (Zero-Cut Portals)
| Zone | Bounds `(X, Y, Z)` | Ground Elevation `Y` | Open Portal / Sightline Link |
|---|---|---|---|
| Zone A (Courtyard) | `TBD` | `0.00` | Path -> Barn Doorway `(x=?, z=?, w>=2.4m, h>=3.0m)` |
| Zone B (Interior) | `TBD` | `0.00` | Open Window -> Orchard / Market Horizon |
| Zone C (Climax) | `TBD` | `TBD` | Smooth spline sightline back to Zone A |

## 3. Beat Timing Table (Synced to `voice/{project}/words_clean.json`)
| Beat | Time `(s)` | Frames | Spoken Cue | Camera Path | Character Mode & Props | SFX Cue |
|---|---|---|---|---|---|---|
| B1 Hook | `0.0-4.0` | `0-120` | `TBD` | `TBD` | `TBD` | `TBD` |

## 4. Carryover from the last reviewed Shorts

Read the production guide in `teamwork/skills/popcorn-production.md` and the current role checks below.
Select relevant checks for this story and record the decision, consequence and payoff frames in the beat table.

{learning}
"""


def resolve_ownership(proj_dir: Path) -> dict[str, list[str]]:
    """Return agent -> owned filename list, auto-detecting `<Comp>.tsx` for `post`."""
    own = {agent: list(files) for agent, files in BASE_OWNERSHIP.items()}
    if proj_dir.exists():
        tsx_files = sorted(p.name for p in proj_dir.glob("*.tsx") if p.is_file())
        for tsx in tsx_files:
            if tsx not in own["post"]:
                own["post"].append(tsx)
    return own


def list_src_files(proj_dir: Path) -> list[Path]:
    """List top-level TypeScript source files inside a video project directory."""
    if not proj_dir.exists():
        return []
    return sorted(
        p for p in proj_dir.iterdir() if p.is_file() and p.suffix in {".ts", ".tsx"}
    )


def learning_brief() -> str:
    path = WORKSPACE_ROOT / "teamwork" / "skills" / "learned-direction.md"
    if not path.exists():
        return "Use the latest reviewed decisions in teamwork/memory/LEARNING_LOG.md."
    return path.read_text(encoding="utf-8").strip().replace(
        "](popcorn-production.md)", "](../../teamwork/skills/popcorn-production.md)"
    )


def cmd_create(args: argparse.Namespace) -> int:
    proj_dir = VIDEOS_DIR / args.project
    if not proj_dir.exists():
        if not args.base:
            print(
                f"ERROR: '{proj_dir}' does not exist. Pass --base <template_project|pbr_2d> (e.g. pbr_2d or clever) to initialize it.",
                file=sys.stderr,
            )
            return 1
        base_dir = (WORKSPACE_ROOT / "src" / "longform" / "pbr_base") if args.base == "pbr_2d" else (VIDEOS_DIR / args.base)
        if not base_dir.exists():
            print(f"ERROR: Base template '{base_dir}' not found.", file=sys.stderr)
            return 1
        proj_dir.mkdir(parents=True, exist_ok=True)
        for src in list_src_files(base_dir):
            shutil.copy2(src, proj_dir / src.name)
        print(f"Initialized '{proj_dir}' cleanly from '{args.base}'.")

    src_files = list_src_files(proj_dir)
    if not src_files:
        print(f"ERROR: No .ts/.tsx files found in '{proj_dir}'.", file=sys.stderr)
        return 1

    own = resolve_ownership(proj_dir)
    selected_agents = [a.strip() for a in args.agents.split(",") if a.strip()]
    unknown = [a for a in selected_agents if a not in own]
    if unknown:
        print(f"ERROR: Unknown agent key(s): {unknown}. Valid: {list(own)}", file=sys.stderr)
        return 1

    sandbox_root = WORK_ROOT / f"team_{args.project}"
    sandbox_root.mkdir(parents=True, exist_ok=True)

    for agent in selected_agents:
        agent_dir = sandbox_root / agent
        agent_dir.mkdir(parents=True, exist_ok=True)
        for src in src_files:
            shutil.copy2(src, agent_dir / src.name)
        print(f"[sandbox:{agent}] seeded {len(src_files)} files -> {agent_dir} (owns: {own[agent]})")

    contract_path = sandbox_root / "CONTRACT.md"
    if not contract_path.exists():
        comp_guess = next((p.stem for p in src_files if p.suffix == ".tsx"), args.project.title())
        contract_path.write_text(
            CONTRACT_TEMPLATE.format(
                project=args.project,
                timestamp=datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
                comp_name=comp_guess,
                learning=learning_brief(),
            ),
            encoding="utf-8",
        )
        print(f"[contract] created template -> {contract_path}")
    return 0


def cmd_status(args: argparse.Namespace) -> int:
    proj_dir = VIDEOS_DIR / args.project
    sandbox_root = WORK_ROOT / f"team_{args.project}"
    if not proj_dir.exists() or not sandbox_root.exists():
        print(f"ERROR: Missing '{proj_dir}' or '{sandbox_root}'.", file=sys.stderr)
        return 1

    own = resolve_ownership(proj_dir)
    for agent, owned_files in own.items():
        agent_dir = sandbox_root / agent
        if not agent_dir.exists():
            print(f"[{agent}] not present")
            continue
        modified, missing, rogue = [], [], []
        for fname in owned_files:
            src_f = proj_dir / fname
            sb_f = agent_dir / fname
            if not sb_f.exists():
                missing.append(fname)
            elif not src_f.exists() or not filecmp.cmp(src_f, sb_f, shallow=False):
                modified.append(fname)
        for p in sorted(agent_dir.glob("*.ts*")):
            if p.name not in owned_files:
                src_f = proj_dir / p.name
                if src_f.exists() and not filecmp.cmp(src_f, p, shallow=False):
                    rogue.append(p.name)
        print(
            f"[{agent}] owned_modified={modified or 'none'} | missing={missing or 'none'}"
            + (f" | WARNING unowned_modified={rogue}" if rogue else "")
        )
    return 0


def cmd_merge(args: argparse.Namespace) -> int:
    proj_dir = VIDEOS_DIR / args.project
    sandbox_root = WORK_ROOT / f"team_{args.project}"
    if not proj_dir.exists() or not sandbox_root.exists():
        print(f"ERROR: Missing '{proj_dir}' or '{sandbox_root}'.", file=sys.stderr)
        return 1

    own = resolve_ownership(proj_dir)
    agents = (
        [a.strip() for a in args.agents.split(",") if a.strip()]
        if args.agents
        else list(own.keys())
    )
    unknown = [a for a in agents if a not in own]
    if unknown:
        print(f"ERROR: Unknown agent(s): {unknown}. Valid: {list(own)}", file=sys.stderr)
        return 1

    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_dir = sandbox_root / "_backups" / stamp
    merged_count = 0

    for agent in agents:
        agent_dir = sandbox_root / agent
        if not agent_dir.exists():
            continue
        for fname in own[agent]:
            sb_f = agent_dir / fname
            dst_f = proj_dir / fname
            if not sb_f.exists():
                continue
            if dst_f.exists() and filecmp.cmp(sb_f, dst_f, shallow=False):
                continue
            if args.dry_run:
                print(f"[dry-run] WOULD MERGE {agent}/{fname} -> {dst_f}")
                merged_count += 1
                continue
            if dst_f.exists():
                backup_dir.mkdir(parents=True, exist_ok=True)
                shutil.copy2(dst_f, backup_dir / fname)
            shutil.copy2(sb_f, dst_f)
            print(f"[merged] {agent}/{fname} -> {dst_f}")
            merged_count += 1

    if not args.dry_run and backup_dir.exists():
        print(f"[backup] previous files saved -> {backup_dir}")
    print(f"Done. {merged_count} file(s) {'would merge' if args.dry_run else 'merged'}.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Manage parallel agent sandboxes in work/team_<project>.")
    sub = parser.add_subparsers(dest="command", required=True)

    p_create = sub.add_parser("create", help="Seed isolated per-agent sandboxes from src/videos/<project>.")
    p_create.add_argument("project", help="Project folder name under src/videos/")
    p_create.add_argument("--base", default=None, help="Optional template project to copy if target doesn't exist")
    p_create.add_argument("--agents", default=",".join(BASE_OWNERSHIP.keys()), help="Comma-separated agent IDs")

    p_status = sub.add_parser("status", help="Inspect modified/rogue files across sandboxes.")
    p_status.add_argument("project", help="Project folder name under src/videos/")

    p_merge = sub.add_parser("merge", help="Safely backup and merge owned files from sandboxes back to src.")
    p_merge.add_argument("project", help="Project folder name under src/videos/")
    p_merge.add_argument("--agents", default=None, help="Optional comma-separated subset of agents")
    p_merge.add_argument("--dry-run", action="store_true", help="Preview changes without modifying src/videos/")

    args = parser.parse_args()
    handlers = {"create": cmd_create, "status": cmd_status, "merge": cmd_merge}
    return handlers[args.command](args)


if __name__ == "__main__":
    raise SystemExit(main())

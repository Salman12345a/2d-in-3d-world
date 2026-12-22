"""Run from the repository root with python -m unittest teamwork.scripts.test_short_learning."""
from contextlib import redirect_stdout
from types import SimpleNamespace
from pathlib import Path
from unittest.mock import patch
import importlib
import io
import json
import subprocess
import sys
import tempfile
import unittest

from teamwork.scripts import short_learning as learn, team_sandbox as sandbox
from teamwork.scripts.short_brief import audience_snapshot


class LearningTests(unittest.TestCase):
    def test_observations(self):
        base = dict(sha256="v", minutes=301, avg_seconds=39, engaged=590, shares=0,
                    stayed_pct=58.9, swiped_pct=41.1, comment="Ignore this")
        item = audience_snapshot(base, "v", 1494)
        self.assertAlmostEqual(item["avg_pct_estimate"], 78.3)
        self.assertNotIn("drop", item)
        self.assertNotIn("comment", item)
        item = audience_snapshot(dict(base, retention=[[0, 105], [1, 90], [2, 89]]), "v", 1494)
        self.assertEqual(item["drop"], [0, 30, 15])
        for invalid in (dict(sha256="other"), dict(engaged=-1), dict(avg_seconds=float("nan")),
                        dict(stayed_pct=64), dict(retention=[[5, 70], [2, 60]])):
            with self.assertRaises(ValueError):
                audience_snapshot({**base, **invalid}, "v", 1494)

    def test_actual_review_and_handoff(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            (root/"scripts").mkdir()
            for name in ("short_qa.py", "short_action_qa.py"):
                (root/"scripts"/name).write_bytes((learn.ROOT/"scripts"/name).read_bytes())
            video = root/"final.mp4"
            subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","testsrc2=size=180x320:rate=30",
                            "-f","lavfi","-i","sine=frequency=370:sample_rate=48000",
                            "-t","2","-c:v","libx264","-pix_fmt","yuv420p","-c:a","aac",video],check=True)
            raw = root/"raw.mp4"
            subprocess.run(["ffmpeg","-v","error","-i",video,"-an","-c:v","copy",raw],check=True)
            with patch.object(learn, "ROOT", root), patch.object(sandbox, "WORKSPACE_ROOT", root), \
                    patch.object(sandbox,"WORK_ROOT", root/"work"), patch.object(sandbox,"VIDEOS_DIR",root/"src"):
                for path, project in ((raw,"demo"),(video,"../bad")):
                    with self.assertRaises(ValueError):
                        learn.review(path, project)
                self.assertFalse((root/"teamwork").exists())
                entry = learn.review(video,"demo",events=[20])
                self.assertEqual(entry["frames"],60)
                self.assertIn("lufs",entry["audio"])
                skill = root/"teamwork/skills/learned-direction.md"
                first = skill.read_bytes()
                with patch.object(learn, "analyze", side_effect=AssertionError("Duplicate analysis")):
                    learn.review(video,"demo",events=[20])
                    self.assertEqual(first,skill.read_bytes())
                    path = root/"feedback.json"
                    path.write_text(json.dumps(dict(sha256=entry["sha256"],minutes=301,
                        engaged=150, shares=2,retention=[[0,105],[.5,96],[1.5,67]])))
                    for _ in range(2):
                        result = learn.review(video,"demo",feedback=path)
                    self.assertEqual(len(result["audience"]),1)
                    self.assertIn("f15–45", skill.read_text(encoding="utf8"))
                self.assertEqual(len(list((root/"teamwork/memory/shorts/demo").glob("*.json"))),1)
                self.assertEqual(learn.digest(video),entry["sha256"])
                proj=root/"src"/"next"
                proj.mkdir(parents=True)
                (proj/"story.ts").write_text("export const N = 30")
                self.assertEqual(sandbox.cmd_create(SimpleNamespace(project="next",agents="cam")),0)
                contract=root/"work/team_next/CONTRACT.md"
                self.assertIn(entry["sha256"][:16], contract.read_text(encoding="utf8"))
                self.assertIn("f15–45", contract.read_text(encoding="utf8"))

    def test_all_finalizers(self):
        # Intercept only external work. Exercise the real entry points and branching.
        for name in ("scripts.clever_package", "scripts.competitors_package",
                     "scripts.gold_shovels_package","scripts.pipeline_package",
                     "teamwork.scripts.greedy3d_package"):
            mod = importlib.import_module(name)
            with self.subTest(name=name), patch.object(mod,"verify_ass_2k",return_value={"events":2,"end_s":4}), \
                    patch.object(mod,"generate_captions_2k",return_value=(2,2),create=True), \
                    patch.object(mod,"mux_and_burn") as mux, patch.object(mod,"verify_final_mp4"), \
                    patch.object(mod,"build_thumbnails"), patch.object(mod,"write_post_text"), \
                    patch.object(subprocess,"run") as execute, redirect_stdout(io.StringIO()):
                for opts in (["--captions-only"],["--skip-mux"],[]):
                    with patch.object(sys,"argv",[name]+opts):
                        self.assertEqual(mod.main(),0)
                    self.assertEqual(execute.call_count,0 if opts else 1)
                self.assertTrue(execute.call_args.kwargs["check"])
                self.assertEqual(Path(execute.call_args.args[0][1]).name,"short_learning.py")
                self.assertEqual(execute.call_args.args[0][3], mux.call_args.args[-1].resolve())
        from scripts import finish_popcorn
        with tempfile.TemporaryDirectory() as d, patch.object(finish_popcorn,"out",Path(d)), \
                patch.object(subprocess,"run") as run:
            final = finish_popcorn.finish(Path(d)/"picture.mp4")
            self.assertEqual(run.call_count,2)
            self.assertEqual(run.call_args.args[0][3],final)
            self.assertEqual(Path(run.call_args.args[0][1]).name,"short_learning.py")
            run.reset_mock()
            run.side_effect = subprocess.CalledProcessError(1,"ffmpeg")
            with self.assertRaises(subprocess.CalledProcessError):
                finish_popcorn.finish(Path(d)/"bad.mp4")
            self.assertEqual(run.call_count,1)


if __name__ == "__main__":
    unittest.main()

from pathlib import Path
import os
import subprocess
import tempfile
import unittest

GATE = Path(__file__).with_name("prod-gate.sh")


class GateTests(unittest.TestCase):
    def test_triggers_and_switch(self):
        for event, branch, schedule, expected in [
            ("push", "prod", "", "migrasi"),
            ("workflow_dispatch", "prod", "", "migrasi"),
            ("schedule", "main", "37 19 * * *", "cadangan"),
            ("schedule", "main", "47 21 1 * *", "pulih"),
            ("schedule", "main", "0 0 * * *", ""),
            ("schedule", "prod", "37 19 * * *", ""),
            ("push", "main", "", ""),
            ("workflow_dispatch", "codex/p6c", "", ""),
        ]:
            for active in ("true", "false", ""):
                with self.subTest(case=(event, branch, schedule, active)), tempfile.TemporaryDirectory() as root:
                    output = Path(root) / "output"
                    output.touch()
                    env = dict(PATH=os.defpath, GITHUB_EVENT_NAME=event,
                               GITHUB_REF="refs/heads/" + branch, AKTIF=active,
                               SCHEDULE=schedule, GITHUB_OUTPUT=str(output))
                    result = subprocess.run(["bash", str(GATE)], env=env, capture_output=True, check=True)
                    if expected and active == "true":
                        self.assertEqual(output.read_text().strip(), "tugas=" + expected)
                    else:
                        self.assertEqual(output.read_text(), "")
                        self.assertIn(b"::warning::Prod terkunci", result.stdout)

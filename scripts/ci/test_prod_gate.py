import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

GATE = Path(__file__).with_name("prod-gate.sh")


class GateTests(unittest.TestCase):
    def run_gate(self, event, branch, active, environment=None, schedule="", manual=""):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            gh = root / "gh"
            gh.write_text('#!/bin/sh\ntouch "$API_CALLED"\ncat "$RESPONSE"\n')
            gh.chmod(0o700)
            response = root / "response"
            response.write_text(json.dumps(environment))
            output = root / "output"
            output.touch()
            env = dict(PATH=directory + ":" + os.defpath, GITHUB_EVENT_NAME=event,
                       GITHUB_REF="refs/heads/" + branch, AKTIF=active, OWNER_ID="21",
                       SCHEDULE=schedule, MANUAL=manual, RESPONSE=str(response),
                       API_CALLED=str(root / "called"), GITHUB_OUTPUT=str(output),
                       GITHUB_REPOSITORY="fixture/fixture")
            run = subprocess.run(["bash", str(GATE)], env=env, capture_output=True, check=True)
            task = output.read_text().strip()
            if not task:
                self.assertIn(b"::warning::", run.stdout)
            return task, (root / "called").exists()

    def test_locked_without_api(self):
        for event, branch, active in [("push", "codex/p6c", "true"), ("push", "prod", "false"),
                                      ("workflow_dispatch", "main", "true")]:
            self.assertEqual(self.run_gate(event, branch, active), ("", False))

    def test_owner_gate(self):
        reviewer = {"type": "User", "reviewer": {"id": 21}}
        def environment(reviewers):
            return {"name": "production", "protection_rules": [
                {"type": "required_reviewers", "reviewers": reviewers}]}
        for invalid in (None, {}, environment([]), environment([reviewer, reviewer]),
                        environment([{"type": "User", "reviewer": {"id": 22}}])):
            self.assertEqual(self.run_gate("push", "prod", "true", invalid), ("", True))
        valid = environment([reviewer])
        for event, branch, schedule, manual, task in [
                ("push", "prod", "", "", "migrasi"),
                ("workflow_dispatch", "prod", "", "pulih", "pulih"),
                ("schedule", "main", "37 19 * * *", "", "cadangan"),
                ("schedule", "main", "47 21 1 * *", "", "pulih")]:
            self.assertEqual(self.run_gate(event, branch, "true", valid, schedule, manual),
                             ("tugas=" + task, True))

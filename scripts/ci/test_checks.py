"""Jalankan pemilih CI pada commit satu berkas di repo Git sementara."""
from pathlib import Path
import os
import subprocess
import sys
import tempfile
import unittest


class BranchChecksTest(unittest.TestCase):
    def test_change_against_main(self):
        script = Path(__file__).with_name("checks.py").resolve()
        cases = {
            "docs/contoh.md": ("false", "false", "false", "false"),
            "apps/web/contoh.tsx": ("true", "false", "true", "false"),
            "supabase/contoh.sql": ("true", "true", "false", "false"),
            "scripts/ck/contoh.mjs": ("true", "true", "false", "false"),
            "scripts/auth-staging/contoh.py": ("true", "false", "false", "false"),
            "packages/domain/contoh.ts": ("true", "true", "true", "false"),
            "scripts/cadangan/contoh.py": ("true", "false", "false", "true"),
        }
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)

            def git(*args):
                subprocess.run(["git", "-c", "user.name=QA", "-c", "user.email=qa.invalid", *args],
                               cwd=root, check=True, stdout=subprocess.DEVNULL)

            git("init", "-q", "-b", "main")
            git("commit", "--allow-empty", "-qm", "Dasar")
            git("update-ref", "refs/remotes/origin/main", "HEAD")
            for index, (path, expected) in enumerate(cases.items()):
                branch = f"codex/contoh-{index}"
                git("switch", "-qc", branch, "main")
                file = root / path
                file.parent.mkdir(parents=True, exist_ok=True)
                file.touch()
                git("add", path)
                git("commit", "-qm", path)
                if path.startswith("scripts/ck/"):
                    (root / "README.md").touch()
                    git("add", "README.md")
                    git("commit", "-qm", "Dokumen setelah perubahan database")
                for ref, values in ((branch, expected), ("main", ("true", "true", "true", "true"))):
                    with self.subTest(path=path, ref=ref):
                        output = root / "output"
                        output.write_text("")
                        subprocess.run([sys.executable, script], cwd=root, check=True, env={
                            **os.environ, "GITHUB_REF": f"refs/heads/{ref}", "GITHUB_OUTPUT": str(output),
                        })
                        self.assertEqual(output.read_text().splitlines(),
                                         [f"{k}={v}" for k, v in zip(("code", "db", "web", "backup"), values)])

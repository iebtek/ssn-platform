"""Jalankan pemilih CI pada commit satu berkas di repo Git sementara."""
from pathlib import Path
from checks import pilih_spec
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
            "supabase/migrations/contoh.sql": ("true", "true", "true", "false"),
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
                        self.assertEqual(output.read_text().splitlines()[:4],
                                         [f"{k}={v}" for k, v in zip(("code", "db", "web", "backup"), values)])


                if path.startswith("docs/"):
                    subprocess.run([sys.executable, script], cwd=root, check=True, env={
                        **os.environ, "GITHUB_REF": "refs/heads/main", "GITHUB_OUTPUT": str(output),
                        "PUSH_BEFORE": subprocess.check_output(["git", "rev-parse", "main"], cwd=root, text=True).strip(),
                    })
                    self.assertEqual(output.read_text().splitlines()[-5:], [
                        "code=false", "db=false", "web=false", "backup=false", "specs=[]",
                    ])

    def test_area_specs(self):
        tersedia = [
            "bersama-komponen.spec.ts", "akses-peran-ck.spec.ts", "ck-tema-gelap.spec.ts",
            "p3-ui.spec.ts", "satuan-bahan.spec.ts", "p3a-fondasi.spec.ts", "alur-pembelian.spec.ts", "alur-stok.spec.ts",
            "p4-ui.spec.ts", "faktur.spec.ts", "p5-ui.spec.ts", "p9r-inventori-stok.spec.ts", "area.spec.ts",
        ]
        dasar = {"bersama-komponen.spec.ts", "akses-peran-ck.spec.ts", "ck-tema-gelap.spec.ts"}
        alur = {"alur-pembelian.spec.ts", "alur-stok.spec.ts"}
        cases = {
            "apps/web/app/central-kitchen/contoh-komponen/page.tsx": {"p3a-fondasi.spec.ts"},
            "apps/web/app/central-kitchen/bahan-baku/page.tsx": {"p3-ui.spec.ts", "satuan-bahan.spec.ts"},
            "apps/web/app/central-kitchen/supplier/page.tsx": {"p3-ui.spec.ts", "satuan-bahan.spec.ts"},
            "apps/web/app/central-kitchen/purchase-order/page.tsx": {"p4-ui.spec.ts", "faktur.spec.ts"} | alur,
            "apps/web/app/central-kitchen/faktur-pembelian/page.tsx": {"p4-ui.spec.ts", "faktur.spec.ts"} | alur,
            "apps/web/app/central-kitchen/inventori-stok/page.tsx": {"p5-ui.spec.ts", "p9r-inventori-stok.spec.ts"} | alur,
            "apps/web/app/central-kitchen/stok-opname/page.tsx": {"p5-ui.spec.ts"} | alur,
            "apps/web/app/central-kitchen/stok-terbuang/page.tsx": {"p5-ui.spec.ts"} | alur,
            "tests/area.spec.ts": {"area.spec.ts"},
        }
        for path, tambahan in cases.items():
            with self.subTest(path=path):
                self.assertEqual(pilih_spec([path, "docs/QA.md"], tersedia), [
                    "tests/" + nama for nama in sorted(dasar | tambahan)
                ])
        for path in [
            "apps/web/app/central-kitchen/_bersama/dokumen.tsx", "packages/ui/tema.css",
            "tests/local-auth.mjs", "playwright.config.ts", "package.json", "pnpm-lock.yaml",
            ".github/workflows/ci.yml", "supabase/migrations/contoh.sql",
        ]:
            with self.subTest(path=path):
                self.assertEqual(pilih_spec(["tests/area.spec.ts", path], tersedia), [])

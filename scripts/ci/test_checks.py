"""Jalankan pemilih CI pada commit satu berkas di repo Git sementara."""
from pathlib import Path
from checks import BERSAMA, pilih_spec, select
import os
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch


class BranchChecksTest(unittest.TestCase):
    def test_change_against_main(self):
        script = Path(__file__).with_name("checks.py").resolve()
        cases = {
            "docs/contoh.md": ("false", "false", "false", "false"),
            "apps/web/contoh.tsx": ("true", "false", "true", "false"),
            "supabase/contoh.sql": ("true", "true", "false", "false"),
            "supabase/tests/p46_absensi.test.sql": ("true", "true", "true", "false"),
            "supabase/migrations/contoh.sql": ("true", "true", "true", "false"),
            "scripts/ck/contoh.mjs": ("true", "true", "false", "false"),
            "scripts/data-contoh/hapus.sql": ("true", "true", "false", "false"),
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
            "apps/web/app/head-office/pengaturan-gaji/_bersama/form.tsx",
            "apps/web/app/central-kitchen/belum-dipetakan/page.tsx",
            "packages/db/src/database.types.generated.ts", "apps/web/app/gaya/workspaces.ts",
            "tests/local-auth.mjs", "playwright.config.ts", "package.json", "pnpm-lock.yaml",
            ".github/workflows/ci.yml", "supabase/migrations/contoh.sql",
        ]:
            with self.subTest(path=path):
                self.assertEqual(pilih_spec(["tests/area.spec.ts", path], tersedia), [])

    def test_wallet_edge_dan_tiruan_menyalakan_browser_terkait(self):
        wallet = {
            "p14c-3-kirim-wallet.spec.ts", "p14c-5-label-wallet.spec.ts", "p37-wallet.spec.ts",
            "p40-kompensasi-wallet.spec.ts", "p44-wallet-hapus.spec.ts", "p57-wallet.spec.ts",
            "p58-transfer.spec.ts",
        }
        tersedia = sorted((Path(__file__).resolve().parents[2] / "tests").glob("*.spec.ts"))
        nama_spec = {path.name for path in tersedia}
        for path, db in (
            ("supabase/functions/wallet-kirim/index.ts", True),
            ("supabase/functions/wallet-kirim/kirim.ts", True),
            ("supabase/functions/wallet-kirim/pembayaran.ts", True),
            ("scripts/finance/wallet-tiruan.mjs", False),
        ):
            for tambahan in ([], ["docs/QA.md", "tests/p3-data-induk.spec.ts"]):
                with self.subTest(path=path, tambahan=tambahan):
                    paths = [path, *tambahan]
                    expected = ["tests/" + f for f in sorted(set(BERSAMA) | wallet | {
                        item.removeprefix("tests/") for item in tambahan if item.startswith("tests/")
                    })]
                    self.assertEqual(pilih_spec(paths, nama_spec), expected)
                    with patch("checks.diff", return_value=paths), patch("checks.Path.glob", return_value=tersedia):
                        self.assertEqual(select("refs/heads/codex/p109"), (True, db, True, False, expected))

    def test_port_bersama_menyalakan_browser_penuh(self):
        for paths, db in (
            (["scripts/lokal/port.mjs"], False),
            (["scripts/lokal/port.mjs", "supabase/functions/wallet-kirim/index.ts"], True),
        ):
            with self.subTest(paths=paths), patch("checks.diff", return_value=paths):
                self.assertEqual(select("refs/heads/codex/p109"), (True, db, True, False, []))

    def test_tarif_dan_checkpoint_memilih_regresi_baru(self):
        gaji = {"p52-pengaturan-gaji.spec.ts", "p101-komponen-gaji.spec.ts"}
        checkpoint = {
            "p38-checkpoint.spec.ts", "p38-pengambilan-faktur.spec.ts", "p42-checkpoint.spec.ts", "p91-alur4.spec.ts",
            "p91-checkpoint-aman.spec.ts", "p91-checkpoint-luar.spec.ts", "p91-lebar-rute.spec.ts",
            "p91-pagination.spec.ts", "p91-panel-pengambilan.spec.ts", "p91-rute-benturan.spec.ts",
            "p91-rute-koreksi.spec.ts", "p91-tujuan-checkpoint.spec.ts",
        }
        tarif = "packages/domain/src/hrd/tarif-gaji.ts"
        antrean = "apps/web/app/head-office/checkpoint/antrean.ts"
        cases = (
            ([tarif], True, gaji),
            (["apps/web/app/head-office/pengaturan-gaji/tarif-gaji.tsx"], False, gaji),
            ([antrean], False, checkpoint),
            (["apps/web/app/head-office/checkpoint/bukti.tsx"], False, checkpoint),
            ([tarif, antrean, "docs/QA.md"], True, gaji | checkpoint),
        )
        tersedia = sorted((Path(__file__).resolve().parents[2] / "tests").glob("*.spec.ts"))
        nama_spec = {path.name for path in tersedia}
        for paths, db, specs in cases:
            with self.subTest(paths=paths):
                expected = ["tests/" + f for f in sorted(set(BERSAMA) | specs)]
                self.assertEqual(pilih_spec(paths, nama_spec), expected)
                with patch("checks.diff", return_value=paths), patch("checks.Path.glob", return_value=tersedia):
                    self.assertEqual(select("refs/heads/codex/p109"), (True, db, True, False, expected))

    def test_komponen_gaji_tetap_memilih_browser_penuh(self):
        halaman = "apps/web/app/head-office/komponen-gaji/page.tsx"
        panel = "apps/web/app/head-office/komponen-gaji/muat-panel.ts"
        pengaturan = "apps/web/app/head-office/pengaturan-gaji/tarif-gaji.tsx"
        tarif = "packages/domain/src/hrd/tarif-gaji.ts"
        tersedia = sorted((Path(__file__).resolve().parents[2] / "tests").glob("*.spec.ts"))
        nama_spec = {path.name for path in tersedia}
        for paths, db in (
            ([halaman], False),
            ([panel], False),
            ([pengaturan, halaman], False),
            ([panel, tarif], True),
        ):
            with self.subTest(paths=paths), patch("checks.diff", return_value=paths), patch(
                "checks.Path.glob", return_value=tersedia,
            ):
                self.assertEqual(
                    (pilih_spec(paths, nama_spec), select("refs/heads/codex/p109")),
                    ([], (True, db, True, False, [])),
                )

    def test_regresi_cakupan_ci_p109(self):
        wallet = "supabase/functions/wallet-kirim/kirim.ts"
        paths = [wallet, "packages/ui/src/belum-dipetakan.ts"]
        with patch("checks.diff", return_value=paths):
            self.assertEqual(select("refs/heads/codex/p109"), (True, True, True, False, []))

        paths = ["docs/modul/alat-pm/QA-P109.md"]
        with patch("checks.diff", return_value=paths):
            self.assertEqual(select("refs/heads/codex/p109"), (False, False, False, False, []))

        paths = ["apps/web/app/central-kitchen/supplier/page.tsx", "docs/QA.md"]
        tersedia = [Path(nama) for nama in (*BERSAMA, "p3-data-induk.spec.ts", "satuan-bahan.spec.ts")]
        tersedia.extend([Path("p91-tujuan-checkpoint.spec.ts"), Path("p101-komponen-gaji.spec.ts")])
        with patch("checks.diff", return_value=paths), patch("checks.Path.glob", return_value=tersedia):
            self.assertEqual(select("refs/heads/codex/p109"), (
                True, False, True, False,
                ["tests/" + nama for nama in sorted((*BERSAMA, "p3-data-induk.spec.ts", "satuan-bahan.spec.ts"))],
            ))

    def test_perubahan_historis(self):
        tipe_db = "packages/db/src/database.types.generated.ts"
        workspaces = "apps/web/app/gaya/workspaces.ts"
        navigasi = {"gaya.spec.ts", "area.spec.ts", "p14z-bilah-penjaga.spec.ts"}
        kasus = {
            "P46": ([
                tipe_db, workspaces,
                "apps/web/app/_hrd/absensi/depan.tsx",
                "apps/web/app/outlet/absen/page.tsx",
                "packages/domain/src/hrd/absensi.ts",
                "packages/domain/src/hrd/absensi.test.ts",
                "supabase/migrations/20261211004600_hrd_absensi.sql",
                "supabase/migrations/20261211004601_hrd_hasil_absen_wakil.sql",
                "supabase/tests/p46_absensi.test.sql",
                "tests/p14z-bilah-penjaga.spec.ts", "tests/p46-absen.spec.ts",
            ], navigasi | {"p46-absen.spec.ts"}),
            "P52": ([
                tipe_db, workspaces,
                "apps/web/app/head-office/pengaturan-gaji/page.tsx",
                "packages/domain/src/hrd/tarif-gaji.ts",
                "packages/domain/src/hrd/tarif-gaji.test.ts",
                "supabase/migrations/20261211005200_hrd_tarif_gaji.sql",
                "supabase/tests/p52_tarif_gaji.test.sql",
                "tests/area.spec.ts", "tests/p14z-bilah-penjaga.spec.ts",
                "tests/p52-pengaturan-gaji.spec.ts",
            ], navigasi | {"p52-pengaturan-gaji.spec.ts", "p101-komponen-gaji.spec.ts"}),
            "P59": ([
                tipe_db, "apps/web/app/head-office/data-karyawan/detail.tsx",
                "apps/web/app/head-office/pengguna/kelola.tsx",
                "supabase/migrations/20261211005900_hrd_riwayat_akses.sql",
                "supabase/migrations/20261211005901_hrd_terakhir_masuk.sql",
                "supabase/migrations/20261211005902_hrd_peran_akun_tertaut.sql",
                "supabase/tests/bug12_pulihkan_akun.test.sql", "supabase/tests/undangan.test.sql",
                "supabase/tests/p15a_akses.test.sql", "supabase/tests/p21b_hrd.test.sql",
                "supabase/tests/p59_riwayat_akses.test.sql", "supabase/tests/p59_terakhir_masuk.test.sql",
                "tests/p59-aksi-karyawan.ts", "tests/p59-kelola-akses.spec.ts",
                "tests/akses.spec.ts", "tests/p14a-peran-purchasing.spec.ts", "tests/p15a-hrd.spec.ts",
                "tests/p15b-hrd-komunikasi.spec.ts", "tests/p21b-hrd.spec.ts", "tests/p22-onboarding.spec.ts",
                "tests/p28-onboarding.spec.ts", "tests/p5-stok.spec.ts",
            ], {
                "akses.spec.ts", "p14a-peran-purchasing.spec.ts", "p15a-hrd.spec.ts",
                "p15b-hrd-komunikasi.spec.ts", "p21b-hrd.spec.ts", "p22-onboarding.spec.ts",
                "p28-onboarding.spec.ts", "p32-tabel-hrd.spec.ts", "p5-stok.spec.ts",
                "p59-kelola-akses.spec.ts",
            }),
        }
        tersedia = set(BERSAMA) | {"p36-maintenance.spec.ts", "p37-pengajuan.spec.ts"}
        for _, spec in kasus.values():
            tersedia.update(spec)
        for nama, (paths, spec) in kasus.items():
            with self.subTest(nama=nama), patch("checks.diff", return_value=paths), patch(
                "checks.Path.glob", return_value=[Path(nama_spec) for nama_spec in tersedia],
            ):
                self.assertEqual(select("refs/heads/codex/" + nama.lower()), (
                    True, True, True, False, ["tests/" + f for f in sorted(set(BERSAMA) | spec)],
                ))

    def test_sql_satu_modul(self):
        tersedia = [Path(nama) for nama in (*BERSAMA, "p46-absen.spec.ts", "p5-stok.spec.ts")]
        for path in (
            "supabase/migrations/20261211004610_hrd_absensi_indeks.sql",
            "supabase/tests/p46_absensi.test.sql",
        ):
            with self.subTest(path=path), patch("checks.diff", return_value=[path]), patch(
                "checks.Path.glob", return_value=tersedia,
            ):
                self.assertEqual(select("refs/heads/codex/p46"), (
                    True, True, True, False,
                    ["tests/" + f for f in sorted((*BERSAMA, "p46-absen.spec.ts"))],
                ))
        with patch("checks.diff", return_value=["supabase/migrations/20261211004610_hrd_absensi_indeks.sql"]), patch(
            "checks.Path.glob", return_value=[Path(nama) for nama in BERSAMA],
        ):
            self.assertEqual(select("refs/heads/codex/p46"), (True, True, True, False, []))

    def test_main_dengan_push_before_tetap_penuh(self):
        sebelum = "a" * 40
        paths = [
            "apps/web/app/outlet/absen/page.tsx",
            "supabase/migrations/20261211004600_hrd_absensi.sql",
            "tests/p46-absen.spec.ts",
            "docs/QA.md",
        ]
        with patch("checks.subprocess.run") as git, patch("checks.diff", return_value=paths) as diff:
            git.return_value.returncode = 0
            self.assertEqual(select("refs/heads/main", before=sebelum), (True, True, True, True, []))
            diff.assert_called_once_with(sebelum + "..HEAD")

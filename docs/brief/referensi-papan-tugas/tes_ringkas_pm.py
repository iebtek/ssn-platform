"""Tes P25 dengan respons GitHub tiruan dan repo Git sementara."""
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch

import ringkas_pm as ringkas

pantau = ringkas.pantau


class RingkasCITest(unittest.TestCase):
    def setUp(self):
        self.ci = dict(status="completed", conclusion="failure", head_branch="codex/uji",
                       head_sha="a" * 40, run_attempt=4, run_started_at="2026-12-08T02:00:00Z",
                       updated_at="2026-12-08T02:12:01Z")

    def test_berhasil_satu_baris_dan_tanpa_log(self):
        with patch.object(pantau, "info_ci", return_value=dict(self.ci, conclusion="success")), \
                patch.object(pantau, "jalankan") as panggil:
            hasil = ringkas.ringkas_ci(12)
        self.assertEqual(len(hasil), 1)
        self.assertIn("success · aaaaaaaaaaaa · 12m01s", hasil[0])
        panggil.assert_not_called()

    def test_berjalan_hanya_muat_job_aktif(self):
        with patch.object(pantau, "info_ci", return_value=dict(self.ci, conclusion=None, status="in_progress")), \
                patch.object(pantau, "job_ci", return_value=[
                    dict(name="check", status="in_progress"), dict(name="laporan", status="queued")]) as job:
            hasil = ringkas.ringkas_ci(12)
        self.assertEqual(hasil[1:], ["Job berjalan · check"])
        job.assert_called_once_with(12, 4)

    def test_gagal_galat_pertama_flaky_dan_batas_baris(self):
        langkah = [("check", "Browser")]
        identitas = "[webkit-360] › tests/uji.spec.ts:19:1 › Uji ulangan"
        log = [f"  1) {identitas} › langkah", "Error: " + "x" * 240,
               "Error: bukan galat pertama", "  1 flaky", identitas]
        log = "\n".join("check\tBrowser\t2026-12-08T02:01:02.1234567Z " + x for x in log)
        with patch.object(pantau, "info_ci", return_value=self.ci), \
                patch.object(pantau, "data_ci_gagal", return_value=(langkah + [("check", f"step-{i}") for i in range(40)], log)):
            hasil = ringkas.ringkas_ci(12)
        self.assertEqual(len(hasil), 30)
        self.assertIn("flaky: lulus saat ulang", hasil[2])
        self.assertEqual(len(hasil[2].split(" · ")[-1]), 200)
        self.assertNotIn("bukan galat pertama", "\n".join(hasil))
        self.assertIn("baris lain", hasil[-1])

    def test_galat_step_biasa(self):
        self.assertEqual(ringkas.rincian_step(["pemasangan", "ERR_PNPM Error: gagal", "Error: lain"]),
                         ["ERR_PNPM Error: gagal"])


class CekPMTest(unittest.TestCase):
    def test_berubah_tetap_batas_baris_dan_jam(self):
        with TemporaryDirectory() as dir_uji:
            path = Path(dir_uji)
            agents = [dict(agent=f"C#{n}", judul=f"Judul {n}", cabang=f"codex/uji{n}",
                           sesi=f"sesi-{n}", mulai=1) for n in range(1, 4)]
            agents[0]["effort"] = "medium"
            agents[1]["effort"] = "xhigh"
            pantau.simpan_json(path / "agents.json", agents)
            (path / "laporan-C2.txt").write_text("Hasil: bertanya")
            asli = {f: (path / f).read_bytes() for f in ("agents.json", "laporan-C2.txt")}
            aktif = dict(headBranch="main", status="in_progress", conclusion="", databaseId=22, attempt=1)
            selesai = dict(aktif, headBranch="codex/uji2", status="completed", conclusion="success")
            panel = Mock()
            panel.proses_codex.return_value = ""
            panel.keadaan_tercatat.return_value = {"proses_hidup": False}
            panel.status_agent.return_value = ("○ Stopped", "berhenti", None)
            with patch.object(ringkas, "muat_panel", return_value=panel), \
                    patch.multiple(pantau, PROGRES=path, DAFTAR=path / "agents.json"), \
                    patch.object(pantau, "proses", return_value=""), \
                    patch.object(pantau, "status_agent", side_effect=lambda a, _: (
                        ("BEKERJA", "TANYA", "SELESAI")[int(a["agent"][-1]) - 1], None)), \
                    patch.object(pantau, "daftar_ci", side_effect=lambda *args: [aktif, selesai]
                                 if "--branch" not in args else []) as gh, \
                    patch.object(ringkas, "main_per_tugas", return_value=({}, None)), \
                    patch.object(ringkas, "commit_origin", return_value={"codex/uji2": "a" * 12}) as origin, \
                    patch.object(ringkas.model_orchestrator, "status_model",
                                 return_value={"state": "unknown", "quota": None}) as model:
                pertama, ulang = ringkas.cek_pm(), ringkas.cek_pm()
                self.assertEqual((pertama[-1], ulang[-1]), ("BERUBAH", "TETAP"))
                self.assertLessEqual(len(ulang), 10)
                self.assertIn("TANYA · origin aaaaaaaaaaaa · laporan baru", ulang[1])
                self.assertIn("○ Stopped", ulang[2])
                self.assertTrue(ulang[0].endswith("GPT 6.2 Sol (belum terbukti)·M"))
                self.assertTrue(ulang[1].endswith("GPT 6.2 Sol (belum terbukti)·X"))
                self.assertFalse(any(baris.startswith("C#4 ") for baris in ulang))
                self.assertIn("main in_progress #22/1", ulang[3])
                self.assertIn("CI terakhir · codex/uji2 success", "\n".join(ulang))
                for state, cadangan, label in (
                    ("backup", "astra", "GPT-6.2-Astra"),
                    ("backup", "sol", "GPT-6.2-Sol"),
                    ("pending", "sol", "Kuota Claude tersedia"),
                    ("recovered", "sol", "Kembali ke Claude Sonnet"),
                ):
                    model.return_value = dict(state=state, quota=None, confirmedAt="2026-12-12T08:02:00+00:00",
                                              fallbackModel=cadangan)
                    perubahan = ringkas.cek_pm()
                    self.assertIn(label, next(b for b in perubahan if b.startswith("CI berjalan ")))
                    self.assertEqual(perubahan[-1], "BERUBAH")
                    self.assertEqual(ringkas.cek_pm()[-1], "TETAP")
                origin.return_value = {"codex/uji2": "b" * 12}
                self.assertEqual(ringkas.cek_pm()[-1], "BERUBAH")
                self.assertIn(("--branch", "codex/uji1", "--status", "completed", "--limit", "1"),
                              [call.args for call in gh.call_args_list])
            self.assertRegex((path / "pm-cek.txt").read_text(), r"^\d\d:\d\d\n$")
            self.assertEqual(asli, {f: (path / f).read_bytes() for f in asli})


class DiffTest(unittest.TestCase):
    def test_grup_filter_dan_isi(self):
        with TemporaryDirectory() as dir_uji:
            base = Path(dir_uji)

            def git(*args):
                return subprocess.check_output(["git", "-C", dir_uji, *args], text=True).strip()

            git("init", "-qb", "main")
            git("config", "user.name", "QA")
            git("config", "user.email", "")
            git("commit", "-qm", "Dasar", "--allow-empty")
            git("update-ref", "refs/remotes/origin/main", "HEAD")
            git("checkout", "-qb", "codex/uji")
            paths = ("apps/form.ts", "packages/db/database.types.generated.ts", "tests/uji.spec.ts",
                     "tests/uji.spec.ts-snapshots/uji.png", "docs/cara.md", "pnpm-lock.yaml", "skrip.sh")
            for nama in paths:
                berkas = base / nama
                berkas.parent.mkdir(parents=True, exist_ok=True)
                berkas.write_text(nama + "\n")
            git("add", "--", *paths)
            git("commit", "-qm", "Cabang")
            with patch.object(pantau, "REPO", base):
                hasil = ringkas.ringkas_diff("codex/uji", None)
                isi = ringkas.ringkas_diff("codex/uji", "apps")
                lain = ringkas.ringkas_diff("codex/uji", "lainnya")
            self.assertIn("7 berkas · +7 −0", hasil)
            self.assertIn("tests · 2 berkas", hasil)
            self.assertIn("tests/uji.spec.ts", hasil)
            self.assertNotRegex(hasil, r"database.types|snapshots|pnpm-lock|cara.md")
            self.assertIn("apps/form.ts", isi)
            self.assertNotIn("skrip.sh", isi)
            self.assertIn("skrip.sh", lain)
            self.assertNotIn("apps/form.ts", lain)


if __name__ == "__main__":
    unittest.main()

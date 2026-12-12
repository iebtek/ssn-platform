"""Regresi P21i dengan riwayat Git dan data CI fiktif."""
import importlib.util
import json
from datetime import datetime
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("papan", Path(__file__).with_name("papan-tugas.py"))
papan = importlib.util.module_from_spec(spec)
spec.loader.exec_module(papan)
panel = papan.panel


def run(sha, hasil="success", status="completed", id_run=11):
    return dict(headSha=sha, status=status, conclusion=hasil, databaseId=id_run, browser=True)


class StatusTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.addCleanup(setattr, panel, "REPO", panel.REPO)
        self.sumber = papan.Sumber(self.root, self.root)
        self.clear()
        self.addCleanup(self.clear)
        self.git("init", "-qb", "main")
        self.git("config", "user.name", "QA")
        self.git("config", "user.email", "")
        self.kini = datetime.now(panel.WIB)
        self.tulis("docs/backlog.md", "")
        for kode in ("P31", "P32", "P33", "P34"):
            self.tulis(f"docs/brief/{kode}-uji.md", f"# {kode}: Tugas {kode}\n")
        self.awal = self.commit("Awal")
        self.git("update-ref", "refs/remotes/origin/main", self.awal)
        self.tulis("papan.json", dict(todo=[dict(kode=k) for k in ("P31", "P32", "P33", "P34")]))
        self.tulis("tugas-ok.json", ["P32"])
        self.tulis("agents.json", [])

    def clear(self):
        panel._cache.clear()

    def git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.root), *args], text=True).strip()

    def tulis(self, nama, data):
        path = self.root / nama
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(data if isinstance(data, str) else json.dumps(data))

    def commit(self, judul):
        self.git("add", "-u")
        self.git("add", "--ignore-errors", "docs")
        if (self.root / "apps").exists():
            self.git("add", "apps")
        self.git("commit", "-qm", judul, "--allow-empty")
        return self.git("rev-parse", "HEAD")

    def gabung(self, kode, jalur):
        self.git("checkout", "-qb", "codex/" + kode.lower())
        self.tulis(jalur, kode)
        kepala = self.commit(kode)
        self.git("checkout", "-q", "main")
        self.git("merge", "--no-ff", "-qm", "Gabung " + kode, kepala)
        sha = self.git("rev-parse", "HEAD")
        self.git("update-ref", "refs/remotes/origin/main", sha)
        self.clear()
        return kepala, sha

    def data(self):
        self.sumber.baca()
        return self.sumber.kolom(self.kini)

    def test_mulai_dari_commit_lokal_atau_remote_dan_data_tetap(self):
        nama = ("papan.json", "agents.json", "tugas-ok.json")
        sebelum = [(self.root / n).read_bytes() for n in nama]
        self.git("branch", "codex/p33", self.awal)
        kolom, _ = self.data()
        self.assertIn("P33 Tugas P33", [k.judul for k in kolom[1]])
        self.git("checkout", "-q", "codex/p33")
        sha = self.commit("Mulai P33")
        self.git("branch", "codex/p34", self.awal)
        self.git("update-ref", "refs/remotes/origin/codex/p34", sha)
        self.clear()
        kolom, _ = self.data()
        self.assertEqual([k.judul for k in kolom[2]], ["P33 Tugas P33", "P34 Tugas P34"])
        self.assertNotIn("P33 Tugas P33", [k.judul for k in kolom[1]])
        self.assertNotIn("To Do masih tercatat", kolom[2][0].isi[-1])
        self.assertEqual(sebelum, [(self.root / n).read_bytes() for n in nama])

    def test_todo_yang_juga_tercatat_di_prod_diperingatkan(self):
        self.tulis("papan.json", dict(
            todo=[dict(kode="P33")],
            prod=[dict(kode="p33", tanggal=self.kini.date().isoformat(), dites=False)],
        ))
        kolom, _ = self.data()
        self.assertIn("Giliran: Owner", kolom[5][0].isi[2])
        self.assertIn("To Do masih tercatat", kolom[5][0].isi[-1])

    def test_done_alat_menunggu_ci_main_dan_ok_aplikasi_tetap_manual(self):
        _, alat = self.gabung("P31", "docs/alat.txt")
        _, app = self.gabung("P32", "apps/uji.txt")
        riwayat = [run(alat), run(app, "", "in_progress")]
        for terbaru in (run(alat, "failure"), run(alat, "", "in_progress"), run(alat)):
            self.tulis("github-papan.json", dict(main=[terbaru]))
            kolom, _ = self.data()
            self.assertEqual(bool(kolom[5]), terbaru["conclusion"] == "success")
        self.tulis("github-papan.json", dict(main=[run(app), *riwayat]))
        kolom, catatan = self.data()
        self.assertEqual([k.judul for k in kolom[4]], ["P32 Tugas P32"])
        self.assertEqual([k.judul for k in catatan], ["P31 Tugas P31"])
        self.assertIn("Done otomatis", " ".join(kolom[5][0].isi))
        tampilan = papan.Tampilan(self.sumber)
        tampilan.data()
        baris = tampilan.render(188, 49)
        self.assertTrue(all(panel.lebar(b) <= 188 for b in baris))
        self.assertLessEqual(len(baris), 49)

    def test_siaga_perlu_tiga_fakta_dan_kunci_tetap_tercatat(self):
        kepala, gabung = self.gabung("P31", "docs/alat.txt")
        log = [(gabung, "Gabung P31")]
        a = dict(agent="C#2", brief="P31", cabang="codex/p31", sesi="sesi-uji", chat="PM A", awal=self.awal)
        sebelum = dict(a)
        self.assertTrue(panel.agent_siaga(a, log, [run(gabung)], "")[0])
        self.assertIn("Kunci", panel.agent_siaga(a, log, [run(gabung)], "")[1])
        for riwayat, ps in (([], ""), ([run(gabung, "failure")], ""), ([run(gabung)], None),
                            ([run(gabung)], "codex exec resume sesi-uji")):
            self.assertFalse(panel.agent_siaga(a, log, riwayat, ps)[0])
        self.git("checkout", "-q", "codex/p31")
        self.assertNotEqual(kepala, self.commit("Revisi baru"))
        self.clear()
        self.assertFalse(panel.agent_siaga(a, log, [run(gabung)], "")[0])
        self.assertEqual(a, sebelum)

    def test_panel_188x49_menampilkan_siaga_dan_done_otomatis(self):
        from os import terminal_size

        _, gabung = self.gabung("P31", "docs/alat.txt")
        riwayat = [run(gabung)]
        log = [(gabung, "Gabung P31")]
        a = dict(agent="C#2", brief="P31", cabang="codex/p31", sesi="sesi-uji",
                 judul="Tugas P31", chat="PM A", awal=self.awal)
        self.tulis("agents.json", [a])
        brief = [dict(kode="P31", judul="Tugas P31", path=str(self.root / "docs/brief/P31-uji.md"))]
        with patch.multiple(panel, DAFTAR=str(self.root / "agents.json"), PAPAN=str(self.root / "papan.json"),
                            proses_codex=lambda: "", log_main=lambda: log, ci_main=lambda: riwayat,
                            berkas_sesi=lambda _: None, cabang_agent=lambda a: a["cabang"],
                            ci_laptop=lambda: ([], {}, [], []), tugas_ok=lambda: set(), tugas_prod=lambda: {},
                            gh_limpah=lambda: (False, None), daftar_brief=lambda: brief,
                            simpan_status_agent_papan=lambda _: None, tanda_cek_pm=lambda _: "Orchestrator Checkpoint"):
            with patch.object(panel.shutil, "get_terminal_size", return_value=terminal_size((188, 49))):
                layar = panel.tampil()
        self.assertIn("Siaga", layar)
        self.assertIn("Kunci chat masih tercatat", layar)
        self.assertIn("Done alat", layar)
        self.assertNotIn("waiting owner test", layar)
        self.assertTrue(all(panel.lebar(b) <= 188 for b in layar.splitlines()))
        self.assertLessEqual(len(layar.splitlines()), 49)

    def test_versi_alat_manual_yang_berbeda_diberi_tanda(self):
        _, gabung = self.gabung("P32", "apps/uji.txt")
        log = [(gabung, "Gabung P32")]
        rilis = dict(versi="alat", dites=True)
        self.assertEqual(panel.status_berkas("P32", log, [run(gabung)], rilis), "Done alat perlu dicek")


class LangkahTest(unittest.TestCase):
    def test_ci_memakai_percobaan_terkini_dan_langkah_browser(self):
        panel._cache.clear()
        self.addCleanup(panel._cache.clear)
        mulai = "2026-12-08T08:40:00Z"
        data = dict(name="check", status="in_progress", runner_name="runner-ci", started_at=mulai, steps=[
            dict(name="Run pnpm typecheck", number=19, status="in_progress", completed_at=mulai),
            dict(name="Uji browser sesuai profil dan cakupan", number=24, status="in_progress"),
            dict(name="Upload", number=25, status="pending"),
        ])
        jalur = dict(databaseId=11, attempt=2, headBranch="codex/uji", status="in_progress",
                     workflowName="CI", createdAt=mulai)
        jawab = [{}, [jalur], [{"jobs": []}, {"jobs": [data]}]]
        with patch.object(panel, "sh", side_effect=[json.dumps(r) for r in jawab]) as gh:
            snapshot = panel.ci_laptop()
        self.assertIn("/attempts/2/jobs", " ".join(gh.call_args.args))
        job = snapshot[1]["runner-ci"]
        self.assertEqual(job["ke"], 24)
        self.assertIn("Browser tests", " ".join(panel.langkah_runner(job, 80)))
        with patch.object(panel, "sh", return_value="a" * 40), patch.object(panel, "ci_info", return_value=("⏳", None)):
            _, ket, _, _ = panel.status_tugas(dict(kode="Uji"), {"Uji": dict(agent="—", cabang="codex/uji")}, snapshot[1], 900)
        self.assertIn("Browser tests", ket)
        self.assertNotIn("typecheck", ket)
        data["steps"][1]["status"] = "completed"
        self.assertEqual(panel.langkah_aktif(data["steps"])[0], "menunggu langkah berikutnya")

    def test_langkah_lama_tanpa_timestamp_tidak_mengalahkan_yang_lebih_baru(self):
        langkah = [dict(name="typecheck", status="in_progress", number=1),
                   dict(name="lint", status="completed", number=2),
                   dict(name="build", status="in_progress", number=3)]
        self.assertEqual(panel.langkah_aktif(langkah), ("build", 3, 3))


if __name__ == "__main__":
    unittest.main()

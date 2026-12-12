"""P26b: hasil Main historis untuk kartu dan hasil CI global."""
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import pantau_agent
import ringkas_pm
import tes_p21i as fixture

panel = fixture.panel


def run(sha, hasil, status="completed", id_run=1):
    return dict(headSha=sha, status=status, conclusion=hasil, databaseId=id_run, browser=True)


class MainTest(unittest.TestCase):
    def test_kartu_main_memakai_bukti_yang_relevan(self):
        gabung = "gabung"
        hijau = run("hijau", "success")
        merah = run("merah", "failure", id_run=2)
        jalan = run("jalan", "", "in_progress", 3)
        antre = run("antre", "", "queued", 4)
        batal = run("batal", "cancelled", id_run=5)
        lewati = run("lewati", "skipped", id_run=6)
        asing = run("asing", "success", id_run=7)
        with patch.object(panel, "leluhur", side_effect=lambda _, b: b != "asing"), \
                patch.object(panel, "sh", return_value=""):
            for riwayat, tanda in (
                ([merah, hijau], "✓"), ([jalan, hijau], "✓"), ([asing, merah], "✗"),
                ([jalan, merah], "◐"), ([antre], "◐"), ([batal, lewati, merah], "✗"),
                ([batal, lewati], "◐"), ([], "◐")
            ):
                with self.subTest(riwayat=riwayat):
                    data = dict(main=riwayat, log=[(gabung, "Gabung P31")], migrasi=[], agent=(None, None))
                    _, _, _, status = panel.status_tugas({"kode": "P31"}, {}, {}, 0, lokal=data)
                    self.assertEqual(status["tahap"]["Main"][0], tanda)

    def test_kotak_ci_tetap_merah_setelah_kartu_lulus(self):
        data = [run("merah", "failure"), run("hijau", "success")]
        with patch.object(panel, "ci_main", return_value=data), \
                patch.object(panel, "gh_limpah", return_value=(False, None)), \
                patch.object(panel, "leluhur", return_value=True):
            self.assertEqual(panel.ci_main_gabungan("gabung", data), data[1])
            kotak = panel.ci_penuh(80, ([], {}, [], []), 1, datetime.now(panel.WIB))
            self.assertIn("✗ failed", kotak[0])
            self.assertIn("merah", kotak[0])

    def test_cek_pm_menampilkan_main_hijau_dari_riwayat(self):
        data = [run("merah", "failure"), run("hijau", "success")]
        with TemporaryDirectory() as sementara:
            # Impor modul yang dipakai cek-pm, tetapi ganti pembacaan Git dan GitHub.
            def isi_panel(modul):
                modul.baca_log_main = lambda: [("gabung", "Gabung P31")]
                modul.ci_main = lambda: data
                modul.commit_gabung = panel.commit_gabung
                def cocok(kode, riwayat):
                    with patch.object(panel, "leluhur", return_value=True):
                        return panel.ci_main_gabungan(kode, riwayat)
                modul.ci_main_gabungan = cocok
                modul.simbol_run = panel.simbol_run
                modul.ci_main_teruji = panel.ci_main_teruji

            agents = [dict(agent="C#2", judul="Tugas", brief="P31", cabang="codex/p31")]
            keadaan = dict(agent={"C#2": dict(cabang="codex/p31", status="SELESAI")}, berjalan=[],
                           ci={}, ci_selesai={}, ci_gagal_dibaca=False)
            with patch.object(pantau_agent, "PROGRES", Path(sementara)), \
                    patch.object(pantau_agent, "daftar", return_value=agents), \
                    patch.object(pantau_agent, "keadaan_pantauan", return_value=keadaan), \
                    patch.object(ringkas_pm, "commit_origin", return_value={}), \
                    patch("importlib.machinery.SourceFileLoader.exec_module", side_effect=isi_panel):
                keluaran = ringkas_pm.cek_pm()
            self.assertLessEqual(len(keluaran), 10)
            self.assertIn("✓Main", next(b for b in keluaran if b.startswith("C#2 ")))


class PapanMainTest(unittest.TestCase):
    git = fixture.StatusTest.git
    commit = fixture.StatusTest.commit
    gabung = fixture.StatusTest.gabung
    clear = fixture.StatusTest.clear
    tulis = fixture.StatusTest.tulis
    data = fixture.StatusTest.data

    def setUp(self):
        fixture.StatusTest.setUp(self)

    def test_papan_dan_done_otomatis_bertahan_setelah_run_baru_merah(self):
        _, alat = self.gabung("P31", "docs/alat.txt")
        _, app = self.gabung("P33", "apps/uji.txt")
        self.tulis("agents.json", [dict(agent="C#2", judul="Tugas", brief="P33", cabang="codex/p33")])
        self.tulis("github-papan.json", dict(main=[run(app, "failure"), run(alat, "success")]))
        kolom, _ = self.data()
        self.assertEqual([k.judul for k in kolom[5]], ["P31 Tugas P31"])
        self.assertIn("Done otomatis", kolom[5][0].isi[1])
        self.assertIn("✗Main", " ".join(kolom[2][0].isi[1]))
        gagal = self.commit("Perubahan sesudah P33")
        self.tulis("github-papan.json", dict(main=[run(gagal, "failure"), run(app, "success")]))
        kolom, _ = self.data()
        self.assertIn("✓Main", " ".join(kolom[2][0].isi[1]))


if __name__ == "__main__":
    unittest.main()

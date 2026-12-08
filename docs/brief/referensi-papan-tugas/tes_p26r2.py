"""Bedakan kesimpulan workflow dengan bukti bahwa uji browser dijalankan."""
from datetime import datetime
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import ringkas_pm
import tes_p26b as fixture

panel = fixture.panel


def run(sha, hasil, browser, id_run):
    return dict(headSha=sha, status="completed", conclusion=hasil, databaseId=id_run, browser=browser)


class BuktiCITest(unittest.TestCase):
    def test_langkah_browser_yang_dilewati_tidak_dihitung(self):
        for hasil, ada in (("skipped", False), ("success", True), ("failure", True)):
            with self.subTest(hasil=hasil):
                jobs = [dict(steps=[
                    dict(name="Pasang browser", conclusion="success"),
                    dict(name="Uji browser sesuai profil dan cakupan", conclusion=hasil),
                ])]
                self.assertIs(panel.browser_dijalankan(jobs), ada)

    def test_cache_dibedakan_per_percobaan_dan_bisa_dibaca_offline(self):
        def jobs(hasil):
            return json.dumps({"jobs": [{"steps": [{"name": "Uji browser", "conclusion": hasil}]}]})

        run = dict(databaseId=111, attempt=1, status="completed")
        with TemporaryDirectory() as tmp, patch.object(panel, "PROGRES", tmp), patch.object(panel, "_cache", {}), \
                patch.object(panel, "sh", side_effect=[jobs("skipped"), jobs("success")]) as gh:
            self.assertIsNone(panel.bukti_browser(run, jaringan=False))
            self.assertFalse(panel.bukti_browser(run, jaringan=True))
            self.assertTrue(panel.bukti_browser(dict(run, attempt=2), jaringan=True))
            self.assertFalse(panel.bukti_browser(run, jaringan=False))
            self.assertEqual(gh.call_count, 2)

    def test_tugas_kode_memakai_bukti_uji_dan_alat_memakai_run_sendiri(self):
        lama = run("app", "success", True, 11)
        gagal = run("tests", "failure", True, 12)
        ringan = run("docs", "success", False, 13)
        riwayat = [ringan, gagal, lama]
        anc = {"app": {"app", "tests", "docs"}, "tests": {"tests", "docs"}, "docs": {"docs"}}
        for awalan in ("apps", "tests", "supabase", "packages"):
            with self.subTest(awalan=awalan), \
                    patch.object(panel, "leluhur", side_effect=lambda a, b: b in anc[a]), \
                    patch.object(panel, "perubahan_gabungan", side_effect=lambda sha:
                                 "docs/alat.md\0" if sha == "docs" else f"{awalan}/kode.ts\0"):
                self.assertEqual(panel.ci_main_gabungan("tests", riwayat), gagal)
                self.assertEqual(panel.ci_main_gabungan("app", riwayat), lama)
                self.assertEqual(panel.ci_main_gabungan("docs", riwayat), ringan)

    def test_run_ringan_hanya_mengesahkan_gabungan_alat_sendiri(self):
        ringan = run("selanjutnya", "success", False, 10)
        with patch.object(panel, "leluhur", return_value=True), \
                patch.object(panel, "perubahan_gabungan", return_value="docs/alat.md\0"):
            self.assertIsNone(panel.ci_main_gabungan("alat", [ringan]))
            self.assertEqual(panel.ci_main_gabungan("alat", [dict(ringan, headSha="alat")])["databaseId"], 10)

    def test_kotak_ci_global_dan_cek_pm_tetap_menampilkan_merah(self):
        gagal = run("gagal", "failure", True, 12)
        data = [run("alat", "success", False, 13), gagal, run("dulu", "success", True, 11)]
        with patch.object(panel, "ci_main", return_value=data), patch.object(panel, "gh_limpah", return_value=(False, None)):
            kotak = panel.ci_penuh(80, ([], {}, [], []), 1, datetime.now(panel.WIB))
            self.assertIn("✗ failed", kotak[0])
            self.assertIn("gagal", kotak[0])
        with TemporaryDirectory() as tmp, patch.multiple(
                ringkas_pm.pantau, PROGRES=Path(tmp), daftar=lambda: [],
                keadaan_pantauan=lambda *a, **kw: dict(agent={}, berjalan=[], ci={}, ci_selesai={}, ci_gagal_dibaca=False)), \
                patch.object(ringkas_pm, "main_per_tugas", return_value=({}, panel.ci_main_teruji(data))):
            ringkas = ringkas_pm.cek_pm()
            self.assertIn("CI main · failure #12 · gagal", ringkas)


if __name__ == "__main__":
    unittest.main()

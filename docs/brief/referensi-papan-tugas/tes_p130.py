"""Tes regresi P130 tanpa menjalankan Codex asli."""
from pathlib import Path
import unittest
from unittest.mock import patch

import pantau_agent as alat


class P130Test(unittest.TestCase):
    def test_buat_sesi_menambah_profil_hanya_bila_diminta(self):
        hasil = '{"type":"thread.started","thread_id":"01990000-0000-7000-8000-000000000130"}\n'
        hasil += '{"type":"turn.completed"}\n'
        with patch.object(alat, "worktree", return_value=Path(".")), \
                patch.object(alat.subprocess, "run", return_value=type("Hasil", (), {
                    "returncode": 0, "stdout": hasil})()) as jalankan:
            alat.buat_sesi({"agent": "C#2"}, "medium")
            biasa = jalankan.call_args.args[0]
            alat.buat_sesi({"agent": "C#2"}, "medium", ponytail=True)
            ponytail = jalankan.call_args.args[0]
        self.assertEqual(biasa[0:3], ["codex", "exec", "--json"])
        self.assertEqual(ponytail[0:5], ["codex", "exec", "-p", "ponytail", "--json"])

    def test_proses_lama_dan_proses_ponytail_cocok_sesi_yang_benar(self):
        agent = {"agent": "C#2", "sesi": "sesi-uji"}
        self.assertTrue(alat.berjalan(agent, "codex exec resume sesi-uji"))
        self.assertTrue(alat.berjalan(agent, "codex exec -p ponytail resume sesi-uji"))
        self.assertFalse(alat.berjalan(agent, "codex exec -p ponytail resume sesi-lain"))
        self.assertFalse(alat.berjalan(agent, "codex exec resume sesi-lain"))

    def test_catatan_dan_label_ponytail(self):
        agent = {"agent": "C#2", "judul": "Tugas", "cabang": "codex/p130"}
        alat.simpan_ponytail(agent, True)
        self.assertEqual(agent["ponytail"], True)
        self.assertEqual(alat.label_model_agen(agent), "6.2sol·H·PT")
        alat.simpan_ponytail(agent, False)
        self.assertNotIn("ponytail", agent)
        self.assertEqual(alat.label_model_agen(agent), "6.2sol·H")

    def test_nilai_ponytail_rusak_ditolak(self):
        with self.assertRaisesRegex(RuntimeError, "harus bernilai true"):
            alat.ponytail_agen({"agent": "C#2", "ponytail": False})
        with self.assertRaisesRegex(RuntimeError, "harus boolean"):
            alat.simpan_ponytail({"agent": "C#2"}, "ya")


if __name__ == "__main__":
    unittest.main()

"""Tes regresi P130 tanpa menjalankan Codex asli."""
import importlib.util
import json
from pathlib import Path
import unittest
from unittest.mock import Mock, patch

import tes_p66 as p66_tests
import tes_pantau_agent as pantau_tests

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

    def test_label_nilai_rusak_tetap_tampil_di_terminal_dan_web(self):
        agent = {"agent": "C#2", "judul": "Tugas", "cabang": "codex/p130", "ponytail": "ya"}
        self.assertEqual(alat.label_model_agen(agent), "6.2sol·H·PT?")

        path = Path(__file__).with_name("web-runner-ci.py")
        spec = importlib.util.spec_from_file_location("web_runner_ci_p130", path)
        web = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(web)
        self.assertEqual(web.model_agent(agent), "GPT 6.2 Sol · High · PT?")


class P130FlowTest(unittest.TestCase):
    def setUp(self):
        self.fixture = pantau_tests.PantauAgentTest("runTest")
        self.fixture.setUp()
        self.addCleanup(self.fixture.doCleanups)

    def test_tugas_baru_ponytail_mencatat_pilihan_dan_argumen(self):
        agent = self.fixture.agent
        args = alat.argparse.Namespace(agent="C#2", brief="docs/brief/P130.md", judul="Tugas uji",
                                       cabang="codex/p130", chat="PM A", paksa=False)
        with patch.object(alat, "buat_sesi", return_value="sesi-ponytail") as buat, \
                patch.object(alat, "kepala", return_value=self.fixture.awal):
            hasil = alat.ambil_terkunci(args, "medium", alat.MODEL_AGEN, True)
        buat.assert_called_once_with(hasil, "medium", alat.MODEL_AGEN, True)
        self.assertEqual(hasil["ponytail"], True)
        self.assertEqual(alat.daftar()[0]["ponytail"], True)

    def test_mulai_resume_menambahkan_profil_ponytail_ke_argumen_codex(self):
        agent = self.fixture.aktif()
        agent["ponytail"] = True
        self.fixture.simpan(agent)
        with patch.object(alat, "worktree", return_value=self.fixture.wt), \
                patch.object(alat.subprocess, "Popen", return_value=Mock()) as spawn:
            alat.mulai_resume(agent, "Pesan uji")
        self.assertEqual(spawn.call_args.args[0][0:6],
                         ["codex", "exec", "-p", "ponytail", "resume", "-m"])

    def test_lanjut_mempertahankan_menyalakan_dan_mematikan_ponytail(self):
        agent = self.fixture.aktif()
        agent["ponytail"] = True
        self.fixture.simpan(agent)
        with patch.object(alat, "proses", return_value=""), \
                patch.object(alat, "kepala", return_value=self.fixture.awal), \
                patch.object(alat, "mulai_resume", return_value=Mock()), \
                patch.object(alat, "tunggu_resume", return_value=0):
            hasil = alat.lanjut_tugas(alat.argparse.Namespace(agent="C#2", pesan="Matikan", effort=None,
                                                              model=None, ponytail=False))
            self.assertEqual(hasil, 0)
            self.assertNotIn("ponytail", alat.daftar()[0])
            hasil = alat.lanjut_tugas(alat.argparse.Namespace(agent="C#2", pesan="Nyalakan", effort=None,
                                                              model=None, ponytail=True))
        self.assertEqual(hasil, 0)
        self.assertTrue(alat.daftar()[0]["ponytail"])

    def test_pesan_antrean_mempertahankan_ponytail_saat_dikirim(self):
        agent = self.fixture.aktif()
        agent["ponytail"] = True
        self.fixture.simpan(agent)
        with patch.object(alat, "proses", return_value=f"codex exec resume {agent['sesi']}"):
            self.assertEqual(alat.lanjut_tugas(alat.argparse.Namespace(agent="C#2", pesan="Pesan antrean",
                                                                        effort=None, model=None, ponytail=None)), 0)
        antrean = alat.baca_antrean_pesan()
        self.assertIsNone(antrean[0]["ponytail"])
        with patch.object(alat, "proses", return_value=""), \
                patch.object(alat, "kepala", return_value=self.fixture.awal), \
                patch.object(alat.subprocess, "Popen", return_value=Mock(wait=Mock(return_value=0))) as spawn:
            alat.layani_antrean(agent, lambda _pesan: None)
        self.assertTrue(alat.daftar()[0]["ponytail"])
        self.assertEqual(spawn.call_args.args[0][0:6],
                         ["codex", "exec", "-p", "ponytail", "resume", "-m"])

    def test_ci_merah_meneruskan_profil_ponytail(self):
        agent = self.fixture.aktif()
        agent["ponytail"] = True
        self.fixture.simpan(agent)
        ci = dict(name="CI", head_branch="codex/uji", id=130, head_sha=self.fixture.awal,
                  run_attempt=1, status="completed", conclusion="failure")
        gh = json.dumps([dict(databaseId=130, attempt=1, status="completed", conclusion="failure")])
        with patch.multiple(alat, kepala=Mock(return_value=self.fixture.awal),
                            kepala_origin=Mock(return_value=self.fixture.awal),
                            status_agent=Mock(return_value=("SELESAI", self.fixture.awal)),
                            ringkasan_gagal=Mock(return_value="Uji P130"),
                            jalankan=Mock(return_value=gh)), \
                patch.object(alat.subprocess, "Popen", return_value=Mock()) as spawn:
            alat.penerusan(ci)
        self.assertEqual(spawn.call_args.args[0][0:6],
                         ["codex", "exec", "-p", "ponytail", "resume", "-m"])

    def test_opsi_ganda_ditolak_tanpa_mengubah_data_atau_cabang(self):
        fixture = p66_tests.SiapkanTugasTest("runTest")
        fixture.setUp()
        self.addCleanup(fixture.doCleanups)
        sebelum = fixture.agents.read_bytes(), fixture.papan.read_bytes(), fixture.status_git()
        hasil = fixture.jalan(*fixture.argumen(), "--ponytail", "--tanpa-ponytail")
        self.assertEqual(hasil.returncode, 2)
        self.assertIn("not allowed with argument", hasil.stderr)
        self.assertEqual((fixture.agents.read_bytes(), fixture.papan.read_bytes(), fixture.status_git()), sebelum)

    def test_nilai_rusak_ditolak_saat_peluncuran_dan_lanjutan_tanpa_ubah_data(self):
        agent = dict(self.fixture.agent, ponytail="ya")
        self.fixture.simpan(agent)
        sebelum = alat.DAFTAR.read_bytes()
        args = alat.argparse.Namespace(agent="C#2", kode="P130", brief="docs/brief/P130.md",
                                       judul="Tugas uji", cabang="codex/p130", chat="PM A", paksa=False,
                                       catatan=None, effort="medium", model=alat.MODEL_AGEN, ponytail=False)
        with self.assertRaisesRegex(RuntimeError, "harus bernilai true"):
            alat.siapkan_tugas(args)
        self.assertEqual(alat.DAFTAR.read_bytes(), sebelum)
        self.fixture.simpan(dict(self.fixture.aktif(), ponytail="ya"))
        sebelum = alat.DAFTAR.read_bytes()
        with self.assertRaisesRegex(RuntimeError, "harus bernilai true"):
            alat.lanjut_tugas(alat.argparse.Namespace(agent="C#2", pesan="Lanjut", effort=None,
                                                      model=None, ponytail=None))
        self.assertEqual(alat.DAFTAR.read_bytes(), sebelum)

    def test_lepas_agent_menghapus_catatan_ponytail(self):
        agent = self.fixture.aktif()
        agent["ponytail"] = True
        self.fixture.simpan(agent)
        with patch.object(alat, "pastikan_tidak_berjalan"), patch.object(alat, "lapor_cache"):
            alat.lepas(alat.argparse.Namespace(agent="C#2"))
        self.assertNotIn("ponytail", alat.daftar()[0])


if __name__ == "__main__":
    unittest.main()

"""Tes rantai P26. Git lokal boleh nyata; gh dan Codex seluruhnya tiruan."""
from contextlib import redirect_stdout
from io import StringIO
import json
import os
from pathlib import Path
import subprocess
import time
import unittest
from unittest.mock import Mock, patch

import pantau_agent as alat
import ringkas_pm
import tes_pantau_agent as fixture


class SusulanTest(unittest.TestCase):
    git = fixture.PantauAgentTest.git
    commit = fixture.PantauAgentTest.commit
    simpan = fixture.PantauAgentTest.simpan
    aktif = fixture.PantauAgentTest.aktif

    def setUp(self):
        fixture.PantauAgentTest.setUp(self)
        self.simpan(self.aktif())
        self.run_awal = self.run_ci(10, self.awal)
        self.run_lanjut = None
        self.origin = self.awal
        self.cek_run = []
        self.dispatch = []
        self.daftar_run = {}
        self.kode_keluar = 0
        self.push = True
        self.laporan = "Hasil: selesai"
        self.jalankan_asli = alat.jalankan
        self.popen_asli = subprocess.Popen

    def run_ci(self, run, sha, hasil="failure"):
        return dict(name="CI", head_branch="codex/uji", id=run, head_sha=sha, run_attempt=1,
                    status="completed", conclusion=hasil)

    def info(self, run):
        self.cek_run.append(run)
        return self.run_awal if run == 10 else self.run_lanjut

    def jalankan(self, *args, **kwargs):
        if args[:2] == ("git", "ls-remote"):
            return self.origin
        if args[:3] == ("gh", "run", "list"):
            sha = args[args.index("--commit") + 1]
            if sha == self.awal:
                return json.dumps([dict(databaseId=10, attempt=1, status="completed", conclusion="failure")])
            return json.dumps(self.daftar_run.get(sha, []))
        if args[:3] == ("gh", "workflow", "run"):
            self.dispatch.append(args)
            self.daftar_run[self.origin] = [dict(databaseId=11)]
            return ""
        return self.jalankan_asli(*args, **kwargs)

    def spawn(self, args, **kwargs):
        if args[0] != "codex":
            return self.popen_asli(args, **kwargs)

        def tunggu(timeout):
            self.assertEqual(timeout, 5400)
            if self.push:
                self.commit()
                self.origin = self.git("rev-parse", "HEAD")
                self.run_lanjut = self.run_ci(11, self.origin, "success")
                if self.sudah_ada:
                    self.daftar_run[self.origin] = [dict(databaseId=11)]
            (self.progres / "laporan-C2.txt").write_text(self.laporan)
            return self.kode_keluar

        return Mock(wait=tunggu)

    def rantai(self, *, sudah_ada=False):
        self.sudah_ada = sudah_ada
        keluar = StringIO()
        with patch.object(alat, "info_ci", side_effect=self.info), \
                patch.object(alat, "jalankan", side_effect=self.jalankan), \
                patch.object(alat, "ringkasan_gagal", return_value="Langkah gagal"), \
                patch.object(alat.subprocess, "Popen", side_effect=self.spawn), \
                patch.object(alat.time, "sleep"), redirect_stdout(keluar):
            hasil = alat.tunggu_ci(alat.argparse.Namespace(run=[10]))
        return hasil, keluar.getvalue().splitlines()

    def test_merah_push_dispatch_sekali_dan_hanya_lapor_final(self):
        self.assertEqual(self.rantai(), (0, ["11 CI codex/uji completed success"]))
        self.assertEqual(self.cek_run, [10, 11])
        self.assertEqual(self.dispatch, [("gh", "workflow", "run", "CI", "--ref", "codex/uji")])
        self.assertIn(self.origin, alat.baca(self.tools / "ci-setelah-push.json")["codex/uji"])

    def test_pakai_run_yang_sudah_ada(self):
        self.assertEqual(self.rantai(sudah_ada=True), (0, ["11 CI codex/uji completed success"]))
        self.assertEqual(self.dispatch, [])

    def test_tanpa_push_baru_tanya(self):
        self.push = False
        hasil, baris = self.rantai()
        self.assertEqual(hasil, 1)
        self.assertEqual(len(baris), 1)
        self.assertEqual(baris, ["TANYA C#2 codex/uji: berhenti tanpa push baru."])
        self.assertEqual(self.dispatch, [])

    def test_laporan_bertanya_setelah_push_tetap_berhenti(self):
        self.laporan = "Hasil: bertanya\nSisa: keputusan PM"
        hasil, baris = self.rantai()
        self.assertEqual(hasil, 1)
        self.assertEqual(baris, ["TANYA C#2 codex/uji: menunggu jawaban PM."])
        self.assertEqual(self.dispatch, [])

    def test_exit_gagal_tidak_dispatch(self):
        self.kode_keluar = 2
        hasil, baris = self.rantai()
        self.assertEqual(hasil, 1)
        self.assertIn("GALAT CI 10", baris[0])
        self.assertEqual(self.dispatch, [])

    def test_dispatch_tercatat_dan_belum_terlihat_tidak_dikirim_lagi(self):
        a = self.aktif()
        self.simpan(a)
        self.commit()
        sha = self.git("rev-parse", "HEAD")
        alat.simpan_json(self.tools / "ci-setelah-push.json", {a["cabang"]: {sha: time.time()}})
        with patch.object(alat, "kepala_origin", return_value=sha), \
                patch.object(alat, "run_untuk_commit", return_value=None), \
                patch.object(alat.time, "sleep"), patch.object(alat, "jalankan") as perintah:
            with self.assertRaisesRegex(RuntimeError, "belum terlihat"):
                alat.ci_setelah_push(a, sha)
        perintah.assert_not_called()

    def test_respons_dispatch_putus_tapi_run_ditemukan(self):
        a = self.aktif()
        self.simpan(a)
        self.commit()
        sha = self.git("rev-parse", "HEAD")
        with patch.object(alat, "kepala_origin", return_value=sha), \
                patch.object(alat, "run_untuk_commit", side_effect=[None, 11]), \
                patch.object(alat, "jalankan", side_effect=RuntimeError("Sambungan putus")) as perintah:
            self.assertEqual(alat.ci_setelah_push(a, sha), 11)
        self.assertEqual(perintah.call_count, 1)

    def test_siaga_mengabaikan_laporan_lama_di_cek_pm(self):
        a = dict(self.agent, mulai=1)
        self.simpan(a)
        (self.progres / "laporan-C2.txt").write_text("Hasil: bertanya\nPertanyaan: 1 A, 2 B")
        self.assertEqual(alat.status_agent(a, ""), ("SIAGA", None))
        self.assertEqual(alat.laporan_baru(a), "")
        with patch.object(alat, "daftar_ci", return_value=[]), \
                patch.object(ringkas_pm, "main_per_tugas", return_value=({}, None)):
            baris = ringkas_pm.cek_pm()
        agent = next(b for b in baris if b.startswith("C#2 "))
        self.assertIn("SIAGA", agent)
        self.assertIn("laporan —", agent)
        self.assertNotIn("TANYA", "\n".join(baris))


class PanelTest(unittest.TestCase):
    def test_panel_siaga_tanpa_membaca_sesi_lama(self):
        import importlib.util
        from tempfile import TemporaryDirectory

        path = Path(__file__).with_name("pantau-codex.py")
        spec = importlib.util.spec_from_file_location("panel", path)
        panel = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(panel)
        with TemporaryDirectory() as sementara:
            data = Path(sementara) / "agents.json"
            data.write_text(json.dumps([dict(agent="C#2", judul="Siaga", brief="", cabang="",
                                             sesi="sesi-lama", awal="commit-lama")]))
            baca_sesi = Mock(return_value="sesi-lama.jsonl")
            with patch.multiple(panel, DAFTAR=str(data), PAPAN=str(data), proses_codex=lambda: "",
                                log_main=lambda: [], ci_main=lambda: [], daftar_brief=lambda: [],
                                tugas_ok=lambda: set(), tugas_prod=lambda: {},
                                ci_laptop=lambda: ([], {}, [], []), cabang_agent=lambda a: a["cabang"],
                                berkas_sesi=baca_sesi, simpan_status_agent_papan=lambda _: None,
                                bagian_ci=lambda *a, **kw: [], tanda_cek_pm=lambda _: "Orchestrator Checkpoint —"), \
                    patch.object(panel.shutil, "get_terminal_size", return_value=os.terminal_size((100, 40))), \
                    patch.object(alat, "status_agent", return_value=("TANYA", None)):
                hasil = panel.tampil()
            baca_sesi.assert_not_called()
            self.assertIn("Siaga", hasil)
            self.assertNotIn("menunggu jawaban PM", hasil)


if __name__ == "__main__":
    unittest.main()

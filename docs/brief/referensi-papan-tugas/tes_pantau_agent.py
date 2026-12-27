"""Uji alat PM dengan worktree dan respons CI fiktif."""
from contextlib import ExitStack, redirect_stderr, redirect_stdout
import importlib.util
from io import StringIO
import json
import os
from pathlib import Path
import plistlib
import shutil
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

import pantau_agent as alat

SUMBER = Path(__file__).resolve().parent
SESI_UJI = "01990000-0000-7000-8000-000000000001"
SESI_BARU_UJI = "01990000-0000-7000-8000-000000000002"


class NamaAgenTest(unittest.TestCase):
    def test_nama_dari_data_dan_worktree_bawaan(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "agents.json"
            alat.simpan_json(path, [
                {"agent": "C#7", "worktree": ""},
                {"agent": "C#5", "worktree": ".worktrees/uji"},
                {"agent": "C#6"},
                {"agent": "PM"},
            ])
            with patch.object(alat, "DAFTAR", path):
                for nilai, nama in (("5", "C#5"), ("C6", "C#6"), ("C#7", "C#7")):
                    self.assertEqual(alat.nama_agen(nilai), nama)
                with self.assertRaisesRegex(alat.argparse.ArgumentTypeError, "C#5, C#6, C#7"):
                    alat.nama_agen("C#4")
            agen = alat.agen_terdaftar(alat.baca(path))
            self.assertEqual(alat.lokasi_worktree(agen["C#5"]), ".worktrees/uji")
            self.assertEqual(alat.lokasi_worktree(agen["C#6"]), ".worktrees/p8")
            self.assertEqual(alat.lokasi_worktree(agen["C#7"]), ".worktrees/p9")
            self.assertEqual(alat.berkas_agen(agen["C#7"], "", "json").name, "C7.json")
            self.assertEqual(alat.berkas_agen(agen["C#7"], "laporan-", "txt").name, "laporan-C7.txt")


class PantauAgentTest(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        self.root = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        self.wt = self.root / "ssn-platform" / ".worktrees" / "p4"
        self.wt.mkdir(parents=True)
        self.git("init", "-qb", "codex/uji")
        self.commit()
        self.awal = self.git("rev-parse", "HEAD")
        self.tools = self.root / "alat-pm"
        self.tools.mkdir()
        ps_uji = self.tools / "ps"
        ps_uji.write_text("#!/bin/sh\nexit 0\n")
        ps_uji.chmod(0o755)
        self.progres = self.root / "progres"
        self.progres.mkdir()
        stack.enter_context(patch.multiple(alat, ALAT=self.tools, DAFTAR=self.tools / "agents.json",
                                           REPO=self.root / "ssn-platform", PROGRES=self.progres))
        stack.enter_context(patch.object(alat, "proses", return_value=""))
        self.agent = dict(agent="C#2", judul="Siaga", sesi="sesi-fiktif", worktree=".worktrees/p4")
        self.simpan(self.agent)

    def git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.wt), *args], text=True).strip()

    def commit(self):
        self.git("-c", "user.name=QA", "-c", "user.email=", "commit", "-qm", "Data fiktif", "--allow-empty")

    def simpan(self, *agents):
        alat.simpan_json(alat.DAFTAR, agents)

    def aktif(self, mulai=None):
        return dict(self.agent, judul="Tugas uji", chat="PM A", brief="Uji", cabang="codex/uji",
                    awal=self.awal, mulai=mulai or time.time())

    def jalan_cli(self, skrip, *args):
        if "--lanjut" in args:
            args = (*args, "--tanpa-ponytail")
        env = dict(os.environ, PATH=os.pathsep.join(
            [str(self.tools), str(Path(sys.executable).parent), os.environ["PATH"]]))
        return subprocess.Popen(["bash", str(self.tools / skrip), *args], env=env,
                                text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def pasang_cli_uji(self):
        for nama in ("ambil-agent.sh", "lepas-agent.sh", "siapkan-tugas.sh", "pantau_agent.py"):
            shutil.copy2(SUMBER / nama, self.tools / nama)
        # Pisahkan direktori progres proses uji dari panel yang sedang berjalan.
        sumber = self.tools / "pantau_agent.py"
        sumber.write_text(sumber.read_text().replace('Path("/tmp/ssn-pantau")', f"Path({str(self.progres)!r})"))

    def codex_uji(self, sesi=SESI_UJI, kode=0):
        codex = self.tools / "codex"
        codex.write_text(
            "#!/usr/bin/env python3\n"
            "import json, os, sys\n"
            "from pathlib import Path\n"
            'with Path(__file__).with_name("panggilan.jsonl").open("a") as f:\n'
            '    f.write(json.dumps([os.getcwd(), sys.argv[1:]]) + "\\n")\n'
            f'print(json.dumps(dict(type="thread.started", thread_id={sesi!r})))\n'
            'print(json.dumps(dict(type="turn.completed", usage={})))\n'
            f"sys.exit({kode})\n"
        )
        codex.chmod(0o755)

    def ambil_cli(self, cabang):
        proses = self.jalan_cli("ambil-agent.sh", "2", "Uji", "Tugas uji", cabang, "PM A")
        keluaran, galat = proses.communicate(timeout=10)
        return proses.returncode, keluaran, galat

    def panggilan_cli(self):
        return [json.loads(baris) for baris in (self.tools / "panggilan.jsonl").read_text().splitlines()]

    def test_dua_proses_lanjut_ke_agent_sibuk_mempertahankan_kedua_pesan(self):
        self.pasang_cli_uji()
        self.codex_uji(kode=1)
        self.simpan(self.aktif())
        (self.tools / "ps").write_text(f"#!/bin/sh\nprintf '%s\\n' 'codex exec resume {self.agent['sesi']}'\n")
        sebelum = alat.DAFTAR.read_bytes()
        perintah = [self.jalan_cli("siapkan-tugas.sh", "--lanjut", "C#2", pesan)
                    for pesan in ("Pesan A", "Pesan B")]
        for anak in perintah:
            keluaran, galat = anak.communicate(timeout=10)
            self.assertEqual((anak.returncode, galat), (0, ""))
            self.assertEqual(keluaran.splitlines(), ["C#2 codex/uji: pesan diantrekan, belum terkirim."])
        antrean = alat.baca_antrean_pesan()
        self.assertEqual({item["pesan"] for item in antrean}, {"Pesan A", "Pesan B"})
        self.assertEqual([item["sejak"] for item in antrean], sorted(item["sejak"] for item in antrean))
        self.assertTrue(all(item["tujuan"] == alat.identitas_penugasan(self.aktif()) for item in antrean))
        self.assertEqual(alat.DAFTAR.read_bytes(), sebelum)
        self.assertFalse((self.tools / "panggilan.jsonl").exists())

    def test_p93_lanjut_memakai_model_pilihan_dan_menjaga_pesan(self):
        self.pasang_cli_uji()
        self.codex_uji(kode=7)
        self.simpan(self.aktif())
        model = "gpt-6.3-astra"
        pesan = "--cek lagi"
        anak = self.jalan_cli("siapkan-tugas.sh", "--lanjut", "--effort=medium", "--model", model, "C#2", pesan)
        keluaran, galat = anak.communicate(timeout=15)
        self.assertEqual(anak.returncode, 1, (keluaran, galat))
        self.assertIn("Codex berhenti (kode 7)", galat)
        (_, argv), = self.panggilan_cli()
        self.assertEqual(argv[:6], ["exec", "resume", "-m", model, "-c", "model_reasoning_effort=medium"])
        self.assertEqual(argv[-1], pesan)

    def test_p93_cek_pm_memakai_label_singkat(self):
        agent = self.aktif()
        self.assertEqual(alat.label_model_agen(agent), "6.2sol·H")
        self.assertEqual(alat.label_model_agen(dict(agent, model="gpt-6.2-sol", effort="medium")), "6.2sol·M")
        self.assertEqual(alat.label_model_agen(dict(agent, model="claude/claude-sonnet-5-5", effort="medium")),
                         "sonnet5.5·M")
        self.assertEqual(alat.label_model_agen(dict(agent, model="gpt-6.3-astra")), "6.3astra·H")
        self.assertEqual(alat.label_model_agen(dict(agent, model="gpt-6.2-sol", effort="xhigh")), "6.2sol·X")

    def test_p93_lepas_agent_menghapus_model(self):
        self.pasang_cli_uji()
        self.simpan(dict(self.aktif(), model="claude/claude-sonnet-5-5"))
        anak = self.jalan_cli("lepas-agent.sh", "C#2")
        keluaran, galat = anak.communicate(timeout=10)
        self.assertEqual(anak.returncode, 0, (keluaran, galat))
        agent, = alat.daftar()
        self.assertEqual(agent["judul"], "Siaga")
        self.assertNotIn("model", agent)

    def test_p93_tolak_model_di_luar_daftar_putih_sebelum_mengubah_data(self):
        self.pasang_cli_uji()
        self.codex_uji()
        papan = self.tools / "papan.json"
        alat.simpan_json(papan, {"todo": [{"kode": "P93", "judul": "Tugas uji"}]})
        perintah = (
            (self.agent, ("C#2", "P93", "docs/brief/uji.md", "Tugas uji", "PM A")),
            (self.aktif(), ("--lanjut", "C#2", "Pesan")),
        )
        for agent, args in perintah:
            self.simpan(agent)
            sebelum = alat.DAFTAR.read_bytes(), papan.read_bytes(), self.git("for-each-ref")
            for model in ("deepseek/uji", "openrouter/claude/uji", "gpt-lain", "claude/", ""):
                with self.subTest(args=args, model=model):
                    anak = self.jalan_cli("siapkan-tugas.sh", *args, "--model", model)
                    _, galat = anak.communicate(timeout=10)
                    self.assertEqual(anak.returncode, 2, galat)
                    self.assertIn("Model tidak diizinkan", galat)
                    self.assertEqual((alat.DAFTAR.read_bytes(), papan.read_bytes(), self.git("for-each-ref")), sebelum)
                    self.assertFalse((self.tools / ".agents.lock").exists())
                    self.assertFalse((self.tools / "panggilan.jsonl").exists())

    def test_perintah_antrean_melihat_dan_membuang_pesan_penugasan_yang_dilepas(self):
        self.pasang_cli_uji()
        self.codex_uji(kode=1)
        a = self.aktif()
        self.simpan(a)
        with patch.object(alat, "proses", return_value=f"codex exec resume {a['sesi']}"), redirect_stdout(StringIO()):
            kode = alat.lanjut_tugas(alat.argparse.Namespace(agent=a["agent"], pesan="Baris satu\nBaris dua", effort=None))
        self.assertEqual(kode, 0)
        identitas = alat.baca_antrean_pesan()[0]["id"]
        self.simpan(self.agent)

        def cli(tindakan):
            anak = self.jalan_cli("siapkan-tugas.sh", "--antrean", tindakan, identitas)
            stdout, stderr = anak.communicate(timeout=10)
            return anak.returncode, stdout, stderr

        kode, stdout, _ = cli("lihat")
        self.assertEqual(kode, 0)
        self.assertIn("Baris satu\nBaris dua", stdout)
        kode, _, stderr = cli("kirim-ulang")
        self.assertEqual(kode, 1)
        self.assertIn("Penugasan asal sudah berubah", stderr)
        self.assertEqual(len(alat.baca_antrean_pesan()), 1)
        kode, stdout, _ = cli("buang")
        self.assertEqual(kode, 0)
        self.assertIn(f"{identitas} dibuang", stdout)
        self.assertEqual(alat.baca_antrean_pesan(), [])
        self.assertFalse((self.tools / "panggilan.jsonl").exists())

    def test_kunci_sesi_dipegang_proses_anak_sampai_keluar(self):
        a = self.aktif()
        self.simpan(a)
        alat_codex = self.tools / "codex"
        alat_codex.write_text("#!/bin/sh\nread pesan\n")
        alat_codex.chmod(0o755)
        popen_asli = subprocess.Popen

        def codex_tiruan(argv, **opsi):
            return popen_asli([str(alat_codex), *argv[1:]], **dict(opsi, stdin=subprocess.PIPE))

        with patch.object(alat.subprocess, "Popen", side_effect=codex_tiruan) as spawn:
            anak = alat.mulai_resume(a, "Pesan pertama")
            try:
                self.assertTrue(alat.sesi_sibuk(a, ""))
                with self.assertRaises(alat.SesiSibuk):
                    alat.mulai_resume(a, "Pesan kedua", ci=True)
                self.assertEqual(spawn.call_count, 1)
            finally:
                anak.communicate(b"selesai\n", timeout=10)
        self.assertFalse(alat.sesi_sibuk(a, ""))

    def test_dua_proses_ambil_agent_bersamaan(self):
        self.pasang_cli_uji()
        self.codex_uji()
        with alat.kunci(self.tools / ".agents.lock"):
            proses = [self.jalan_cli("ambil-agent.sh", "2", "Uji", "Tugas uji", "codex/uji", chat)
                      for chat in ("PM A", "PM B")]
        keluaran = [p.communicate(timeout=10) for p in proses]
        self.assertEqual(sorted(p.returncode for p in proses), [0, 1], keluaran)
        pemenang = alat.daftar()[0]
        self.assertEqual(pemenang["awal"], self.awal)
        self.assertIn(f"C#2 sudah diambil chat {pemenang['chat']}", "".join(e[1] for e in keluaran))
        self.assertEqual(len(self.panggilan_cli()), 1)
        self.assertIn(f"Sesi: {SESI_UJI}", "".join(e[0] for e in keluaran))
        lepas = self.jalan_cli("lepas-agent.sh", "C#2")
        lepas.communicate(timeout=10)
        self.assertEqual(lepas.returncode, 0)
        self.assertEqual(alat.daftar()[0]["judul"], "Siaga")
        self.assertNotIn("chat", alat.daftar()[0])
        self.assertNotIn("effort", alat.daftar()[0])
        self.assertEqual(alat.daftar()[0]["sesi_cabang"], {"codex/uji": SESI_UJI})

    def test_cabang_baru_membuat_sesi_dan_revisi_memakai_sesi_lama(self):
        self.pasang_cli_uji()
        self.codex_uji()
        self.simpan({k: v for k, v in self.agent.items() if k != "sesi"})
        for cabang, sesi in (("codex/uji", SESI_UJI), ("codex/baru", SESI_BARU_UJI)):
            self.git("switch", "-C", cabang)
            self.codex_uji(sesi)
            self.assertEqual(self.ambil_cli(cabang), (0, f"C#2 diambil chat PM A.\nSesi: {sesi}\n", ""))
            self.assertEqual(alat.daftar()[0]["sesi"], sesi)
            with patch("builtins.print"):
                alat.lepas(alat.argparse.Namespace(agent="C#2"))

        self.git("switch", "codex/uji")
        self.assertEqual(self.ambil_cli("codex/uji"), (0, f"C#2 diambil chat PM A.\nSesi: {SESI_UJI}\n", ""))
        agent = alat.daftar()[0]
        self.assertEqual(agent["sesi"], SESI_UJI)
        self.assertEqual(agent["sesi_cabang"], {"codex/uji": SESI_UJI, "codex/baru": SESI_BARU_UJI})
        panggilan = self.panggilan_cli()
        self.assertEqual(len(panggilan), 2)
        for cwd, argv in panggilan:
            self.assertEqual(Path(cwd), self.wt.resolve())
            self.assertEqual(argv[:-1], ["exec", "--json", "--sandbox", "read-only", "-m", "gpt-6.2-sol",
                                         "-c", "model_reasoning_effort=high"])
            self.assertIn("Jawab hanya: siap.", argv[-1])

    def buat_cache(self):
        for cache in (self.wt / ".turbo", self.wt / "apps/web/.next"):
            cache.mkdir(parents=True)
            (cache / "data").write_bytes(b"x" * 4096)

    def test_lepas_membersihkan_hanya_cache_dan_melaporkan_ukuran(self):
        self.buat_cache()
        self.simpan(self.aktif())
        sumber = self.wt / "apps/web/sumber.ts"
        sumber.write_text("uji")
        dependensi = self.wt / "node_modules"
        dependensi.mkdir()
        (self.wt / ".turbo/tautan").symlink_to(sumber)
        keluar = StringIO()
        with redirect_stdout(keluar):
            alat.lepas(alat.argparse.Namespace(agent="C#2"))
        self.assertEqual("Siaga", alat.daftar()[0]["judul"])
        self.assertRegex(keluar.getvalue(), r"membebaskan sekitar [1-9][0-9]* byte")
        self.assertFalse((self.wt / ".turbo").exists())
        self.assertFalse((self.wt / "apps/web/.next").exists())
        self.assertEqual("uji", sumber.read_text())
        self.assertTrue(dependensi.is_dir())
        self.assertTrue((self.wt / ".git").exists())

    def test_lepas_menghapus_tertahan_hanya_dari_tugas_agent(self):
        aktif = dict(self.aktif(), brief="docs/brief/P81-status-contoh.md", cabang="codex/p70")
        self.simpan(aktif)
        tahan = {"alasan": "Menunggu tinjauan", "sejak": "2026-12-13 06:12"}
        for bagian in ("todo", "blocked", "prod"):
            with self.subTest(bagian=bagian), redirect_stdout(StringIO()):
                self.simpan(aktif)
                path = self.tools / "papan.json"
                lain = {"kode": "P70", "tertahan": tahan}
                alat.simpan_json(path, {bagian: [{"kode": "p81", "tertahan": tahan}, lain]})
                with patch.object(alat, "simpan_json", wraps=alat.simpan_json) as simpan:
                    alat.lepas(alat.argparse.Namespace(agent="C#2"))
                simpan.assert_any_call(path, {bagian: [{"kode": "p81"}, lain]})
                self.assertEqual({bagian: [{"kode": "p81"}, lain]}, alat.baca(path))
                self.assertEqual("Siaga", alat.daftar()[0]["judul"])

    def test_bersih_cache_menolak_agent_aktif_dan_sesi_berjalan(self):
        self.buat_cache()
        args = alat.argparse.Namespace(agent="C#2")
        self.simpan(self.aktif())
        with self.assertRaisesRegex(RuntimeError, "harus Siaga"):
            alat.bersih_cache(args)
        ps = f"/usr/local/bin/codex exec resume {self.agent['sesi']} uji"
        with patch.object(alat, "proses", return_value=ps):
            with self.assertRaisesRegex(RuntimeError, "masih berjalan"):
                alat.lepas(args)
            self.assertNotEqual("Siaga", alat.daftar()[0]["judul"])
            self.simpan(self.agent)
            with self.assertRaisesRegex(RuntimeError, "masih berjalan"):
                alat.bersih_cache(args)
        self.assertTrue((self.wt / ".turbo").is_dir())

    def test_bersih_cache_menolak_jalur_luar_dan_symlink_worktree(self):
        luar = self.root / "luar"
        cache = luar / ".turbo"
        cache.mkdir(parents=True)
        (self.wt.parent / "p9").symlink_to(luar, target_is_directory=True)
        (self.wt.parent / "p8").symlink_to(self.wt, target_is_directory=True)
        self.buat_cache()
        for jalur in (str(luar), ".worktrees/p9", ".worktrees/p8", ".worktrees"):
            with self.subTest(jalur=jalur):
                self.simpan(dict(self.agent, worktree=jalur))
                peringatan = StringIO()
                with redirect_stdout(StringIO()), redirect_stderr(peringatan):
                    self.assertEqual(1, alat.bersih_cache(alat.argparse.Namespace(agent="C#2")))
                self.assertEqual(1, len(peringatan.getvalue().splitlines()))
        self.assertTrue(cache.is_dir())
        self.assertTrue((self.wt / ".turbo").is_dir())

    def test_lepas_tetap_siaga_dan_menolak_symlink_cache_atau_induk(self):
        luar = self.root / "luar"
        (luar / "web/.next").mkdir(parents=True)
        (self.wt / ".turbo").symlink_to(luar, target_is_directory=True)
        (self.wt / "apps").symlink_to(luar, target_is_directory=True)
        self.simpan(self.aktif())
        peringatan = StringIO()
        with redirect_stdout(StringIO()), redirect_stderr(peringatan):
            self.assertIsNone(alat.lepas(alat.argparse.Namespace(agent="C#2")))
        self.assertEqual("Siaga", alat.daftar()[0]["judul"])
        self.assertEqual(1, len(peringatan.getvalue().splitlines()))
        self.assertIn("apps/web/.next", peringatan.getvalue())
        self.assertTrue((luar / "web/.next").is_dir())
        self.assertTrue((self.wt / ".turbo").is_symlink())

    def test_lepas_melaporkan_hapus_gagal_dan_mencoba_cache_berikutnya(self):
        self.buat_cache()
        self.simpan(self.aktif())
        asli = shutil.rmtree

        def hapus(nama, **opts):
            if nama == ".turbo":
                raise FileNotFoundError("Isi cache berubah saat penghapusan")
            return asli(nama, **opts)

        peringatan = StringIO()
        with patch.object(alat.shutil, "rmtree", side_effect=hapus), redirect_stdout(StringIO()), redirect_stderr(peringatan):
            alat.lepas(alat.argparse.Namespace(agent="C#2"))
        self.assertEqual("Siaga", alat.daftar()[0]["judul"])
        self.assertTrue((self.wt / ".turbo").is_dir())
        self.assertFalse((self.wt / "apps/web/.next").exists())
        self.assertEqual(1, len(peringatan.getvalue().splitlines()))
        self.assertIn(".turbo", peringatan.getvalue())

    def test_perintah_bersih_cache_membersihkan_agent_siaga_dan_bisa_diulang(self):
        self.buat_cache()
        self.pasang_cli_uji()
        for ulang in range(2):
            anak = subprocess.Popen(
                [sys.executable, str(self.tools / "pantau_agent.py"), "bersih-cache", "C#2"],
                text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            keluar, galat = anak.communicate(timeout=10)
            self.assertEqual(0, anak.returncode, galat)
            self.assertIn("byte cache", keluar)
            if ulang:
                self.assertIn("sekitar 0 byte", keluar)
        self.assertFalse((self.wt / ".turbo").exists())
        self.assertFalse((self.wt / "apps/web/.next").exists())

    def test_lepas_menyimpan_sesi_aktif_lama_yang_belum_dipetakan(self):
        self.simpan(self.aktif())
        with patch("builtins.print"):
            alat.lepas(alat.argparse.Namespace(agent="C#2"))
        self.assertEqual(alat.daftar()[0]["sesi_cabang"], {"codex/uji": self.agent["sesi"]})

        self.pasang_cli_uji()
        self.codex_uji()
        self.assertEqual(self.ambil_cli("codex/uji"),
                         (0, f"C#2 diambil chat PM A.\nSesi: {self.agent['sesi']}\n", ""))
        self.assertFalse((self.tools / "panggilan.jsonl").exists())

    def test_gagal_dan_keluaran_tidak_valid_tidak_mengubah_daftar(self):
        self.pasang_cli_uji()
        awal = alat.DAFTAR.read_bytes()
        for sesi, kode, pesan in ((SESI_UJI, 1, "kode keluar 1"), ("bukan-nomor-sesi", 0, "JSON sesi Codex tidak valid")):
            with self.subTest(sesi=sesi, kode=kode):
                self.codex_uji(sesi, kode)
                status, keluaran, galat = self.ambil_cli("codex/uji")
                self.assertEqual(status, 1)
                self.assertEqual(keluaran, "")
                self.assertIn(pesan, galat)
                self.assertEqual(alat.DAFTAR.read_bytes(), awal)

    def test_batas_waktu_pembuatan_sesi_tidak_mengubah_daftar(self):
        awal = alat.DAFTAR.read_bytes()
        args = alat.argparse.Namespace(agent="C#2", brief="Uji", judul="Uji", cabang="codex/uji",
                                      chat="PM A", paksa=False)
        run_asli = subprocess.run

        def timeout_codex(argv, **kwargs):
            if argv[0] == "codex":
                self.assertEqual(kwargs["timeout"], 120)
                raise subprocess.TimeoutExpired(argv, kwargs["timeout"])
            return run_asli(argv, **kwargs)

        with patch.object(alat.subprocess, "run", side_effect=timeout_codex):
            with self.assertRaisesRegex(RuntimeError, "batas 120 detik"):
                alat.ambil(args)
        self.assertEqual(alat.DAFTAR.read_bytes(), awal)

    def test_kunci_basi_harus_dipaksa_dan_proses_hidup_tetap_ditolak(self):
        self.simpan(self.aktif(time.time() - 7500))
        args = alat.argparse.Namespace(agent="C#2", brief="Uji", judul="Uji", cabang="codex/uji",
                                      chat="PM B", paksa=False)
        with self.assertRaisesRegex(RuntimeError, "kunci basi"):
            alat.ambil(args)
        alat.simpan_json(self.tools / "status-agent-papan.json", {
            "agents": {"C#2": {"cabang": "uji", "terakhir": time.time()}}
        })
        args.paksa = True
        with self.assertRaisesRegex(RuntimeError, "sudah diambil chat PM A"):
            alat.ambil(args)
        (self.tools / "status-agent-papan.json").unlink()
        with patch.object(alat, "proses", return_value="/bin/codex exec resume -m model sesi-fiktif"), \
                self.assertRaisesRegex(RuntimeError, "sudah diambil chat PM A"):
            alat.ambil(args)
        with patch("sys.stderr") as err, patch("builtins.print") as keluaran:
            alat.ambil(args)
        self.assertTrue(any("Peringatan" in str(panggilan) and panggilan.kwargs.get("file") is err
                            for panggilan in keluaran.call_args_list))
        self.assertEqual(alat.daftar()[0]["chat"], "PM B")

    def test_pertanyaan_baru_dan_prioritas_commit(self):
        a = self.aktif()
        path = alat.berkas_agen(a, "laporan-", "txt")
        path.write_text("1. Pilih cara simpan?\nA. Draf\nB. Final (rekomendasi)\n1 B")
        os.utime(path, (a["mulai"] - 10,) * 2)
        self.assertEqual(alat.status_agent(a, "")[0], "MENUNGGU")
        os.utime(path, None)
        self.assertEqual(alat.status_agent(a, "")[0], "TANYA")
        self.simpan(a)
        args = alat.argparse.Namespace(agent=["C#2"])
        with patch("builtins.print") as keluaran:
            self.assertEqual(alat.tunggu_agent(args), 0)
        self.assertEqual(keluaran.call_args_list[0].args[0], "C#2 TANYA")
        self.commit()
        self.assertEqual(alat.status_agent(a, ""), ("SELESAI", self.git("rev-parse", "HEAD")))
        self.assertEqual(alat.status_agent(a, "/opt/bin/codex exec resume sesi-fiktif lanjutan")[0], "BEKERJA")

    def test_tunggu_agent_lama_selesai_tanpa_ci(self):
        a = self.aktif()
        self.simpan(a)
        self.commit()
        sha = self.git("rev-parse", "HEAD")
        alat.berkas_agen(a, "laporan-", "txt").write_text("Hasil: selesai")
        keluaran = StringIO()
        with patch.object(alat, "ci_setelah_push") as ci, redirect_stdout(keluaran):
            kode = alat.tunggu_agent(alat.argparse.Namespace(agent=["C#2"]))
        self.assertEqual(kode, 0)
        self.assertEqual(keluaran.getvalue().splitlines(), [f"C#2 SELESAI {sha[:7]}", "Hasil: selesai"])
        ci.assert_not_called()

    def test_tunggu_ci_lama_melaporkan_merah_dengan_kode_nol(self):
        ci = dict(name="CI", head_branch="main", id=10, head_sha=self.awal,
                  status="completed", conclusion="failure")
        keluaran = StringIO()
        with patch.object(alat, "info_ci", return_value=ci), redirect_stdout(keluaran):
            kode = alat.tunggu_ci(alat.argparse.Namespace(run=[10]))
        self.assertEqual(kode, 0)
        self.assertEqual(keluaran.getvalue().splitlines(), ["10 CI main completed failure"])

    def test_panel_menunggu_jawaban_pm(self):
        spec = importlib.util.spec_from_file_location("panel", SUMBER / "pantau-codex.py")
        panel = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(panel)
        state = {"tanya_pm": True}
        self.assertEqual(panel.status_agent(state)[1], "tanya")
        self.assertIn("menunggu jawaban PM", "\n".join(
            panel.kotak_agent("C#2", None, {}, {"C#2": state}, {}, {}, 0, set(), {}, 55)))

    def test_ci_maks_dua_per_cabang_dengan_deduplikasi_dan_tombol_mati(self):
        self.simpan(self.aktif())
        data = dict(name="CI", head_branch="codex/uji", id=10, head_sha=self.awal,
                    run_attempt=1, status="completed", conclusion="failure")
        asli = alat.jalankan
        popen_asli = subprocess.Popen
        terbaru = dict(databaseId=10, attempt=1, status="completed", conclusion="success")

        def perintah(*args, **kwargs):
            if "ls-remote" in args:
                return self.awal
            if args[:3] == ("gh", "run", "list"):
                return json.dumps([terbaru])
            return asli(*args, **kwargs)

        with patch.object(alat, "jalankan", side_effect=perintah), \
                patch.object(alat, "ringkasan_gagal", return_value="tests/uji.spec.ts:9"), \
                patch.object(alat.subprocess, "Popen", wraps=subprocess.Popen) as spawn:
            # Stub hanya spawn Codex. subprocess.run untuk git tetap memakai proses asli.
            spawn.side_effect = lambda argv, **kw: None if argv[0] == "codex" else popen_asli(argv, **kw)
            def panggilan_codex():
                return [x for x in spawn.call_args_list if x.args[0][0] == "codex"]

            alat.penerusan(dict(data, head_branch="main"))
            alat.penerusan(dict(data, head_sha="0" * 40))
            alat.penerusan(dict(data, conclusion="cancelled"))
            (self.progres / "ci-resume-off").touch()
            alat.penerusan(data)
            self.assertEqual(panggilan_codex(), [])
            (self.progres / "ci-resume-off").unlink()
            with patch.object(alat, "proses", return_value="codex exec resume sesi-fiktif"):
                alat.penerusan(data)
            self.assertEqual(panggilan_codex(), [])
            alat.penerusan(data)
            self.assertEqual(panggilan_codex(), [])
            terbaru["conclusion"] = "failure"
            alat.penerusan(data)
            alat.penerusan(data)
            terbaru["attempt"] = 2
            alat.penerusan(dict(data, run_attempt=2))
            alat.penerusan(dict(data, id=12))
            panggilan = panggilan_codex()
            self.assertEqual(len(panggilan), 2)
            argv = panggilan[0].args[0]
            self.assertEqual(argv[1:7], ["exec", "resume", "-m", "gpt-6.2-sol", "-c",
                                          "model_reasoning_effort=high"])
            self.assertEqual(panggilan[0].kwargs["cwd"], self.wt.resolve())
            self.assertEqual(argv[8], str(self.progres / "laporan-C2.txt"))
            self.assertEqual(argv[9], self.agent["sesi"])
            self.assertIn("tests/uji.spec.ts:9", argv[-1])
            self.assertIn("batas dua", (self.progres / "ci-perlu-pm-uji.txt").read_text())

    def test_ci_memakai_effort_tercatat_dan_menolak_nilai_rusak(self):
        ci = dict(name="CI", head_branch="codex/uji", id=70, head_sha=self.awal,
                  run_attempt=1, status="completed", conclusion="failure")
        gh = json.dumps([dict(databaseId=70, attempt=1, status="completed", conclusion="failure")])
        self.simpan(dict(self.aktif(), effort="low"))
        sebelum = alat.DAFTAR.read_bytes()
        with patch.multiple(alat, kepala=Mock(return_value=self.awal), kepala_origin=Mock(return_value=self.awal),
                            status_agent=Mock(return_value=("SELESAI", self.awal)),
                            ringkasan_gagal=Mock(return_value="Uji P70"), jalankan=Mock(return_value=gh)), \
                patch.object(alat.subprocess, "Popen") as spawn:
            with self.assertRaisesRegex(RuntimeError, "harus medium, high, atau xhigh"):
                alat.penerusan(ci)
            spawn.assert_not_called()
            self.assertEqual(alat.DAFTAR.read_bytes(), sebelum)
            self.assertFalse((self.tools / "ci-resume.json").exists())
            self.simpan(dict(self.aktif(), effort="medium"))
            alat.penerusan(ci)
            self.assertEqual(spawn.call_args.args[0][:7], ["codex", "exec", "resume", "-m", "gpt-6.2-sol",
                                                           "-c", "model_reasoning_effort=medium"])
            self.assertEqual(alat.daftar()[0]["effort"], "medium")

    def test_ringkasan_log_dibatasi_dan_hanya_ambil_lokasi_tes(self):
        jobs = {"jobs": [{"name": "check", "conclusion": "failure", "steps": [
            {"name": "Uji browser", "conclusion": "failure"}]}]}
        log = "\n".join(f"galat tests/uji.spec.ts:{i} isi mentah" for i in range(65))
        with patch.object(alat, "jalankan", side_effect=[json.dumps(jobs), log]):
            ringkasan = alat.ringkasan_gagal(88, 2)
        self.assertEqual(len(ringkasan.splitlines()), 40)
        self.assertIn("check / Uji browser", ringkasan)
        self.assertNotIn("isi mentah", ringkasan)

    def test_rutinitas_mencatat_transisi_dan_memberi_satu_notifikasi(self):
        a = self.aktif()
        self.simpan(a)
        selesai = dict(databaseId=77, attempt=1, headBranch="codex/uji", status="completed", conclusion="failure")
        antre = dict(selesai, databaseId=78, status="queued", conclusion="")
        asli = alat.jalankan
        def perintah(*args, **kwargs):
            if args[0] == "gh":
                return json.dumps(runs)
            if args[0] == "/usr/bin/osascript":
                pesan.append(args[-1])
                return ""
            return asli(*args, **kwargs)

        runs, pesan = [], []
        with patch.object(alat, "jalankan", side_effect=perintah):
            alat.ringkas(None)
            alat.berkas_agen(a, "laporan-", "txt").write_text("Lanjut dengan opsi A?")
            runs.extend([antre, selesai])
            alat.ringkas(None)
            alat.ringkas(None)
        self.assertEqual(pesan, ["C#2: TANYA\nCI codex/uji: failure"])
        ringkasan = alat.baca(self.progres / "ringkasan-p21h.json")
        self.assertEqual(ringkasan["ci"]["codex/uji"]["status"], "queued")
        self.assertEqual(ringkasan["agent"]["C#2"]["status"], "TANYA")
        plist = plistlib.loads(plistlib.dumps(alat.isi_plist()))
        self.assertEqual(plist["StartInterval"], 1800)
        self.assertEqual(plist["ProgramArguments"][-1], "ringkas")


class TungguTugasTest(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        root = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        self.progres = root / "progres"
        self.progres.mkdir()
        (root / ".worktrees" / "p4").mkdir(parents=True)
        stack.enter_context(patch.multiple(alat, ALAT=root, DAFTAR=root / "agents.json",
                                           REPO=root, PROGRES=self.progres))
        self.awal = "a" * 40
        self.sha = "b" * 40
        self.cabang = "codex/uji"
        self.agent = dict(agent="C#2", judul="Tugas uji", chat="PM A", sesi=SESI_UJI,
                          worktree=".worktrees/p4", cabang=self.cabang, awal=self.awal, mulai=time.time())
        alat.simpan_json(alat.DAFTAR, [self.agent])
        self.laporan = self.progres / "laporan-C2.txt"
        self.laporan.write_text("Hasil: selesai")
        self.origin = self.sha
        self.keluaran = StringIO()
        self.cek_run = []
        self.dispatch = []
        self.codex = []
        self.terlihat = True
        self.perbaikan = self.push_perbaikan
        self.runs = {10: self.run_ci(10, self.sha), 11: self.run_ci(11, "c" * 40)}
        self.terdaftar = {}
        self.ps = stack.enter_context(patch.object(alat, "proses", return_value=""))
        self.jeda = stack.enter_context(patch.object(alat.time, "sleep"))
        stack.enter_context(patch.object(alat, "jalankan", side_effect=self.jalankan))
        stack.enter_context(patch.object(alat.subprocess, "Popen", side_effect=self.spawn))

    def run_ci(self, run, sha):
        return dict(name="CI", head_branch=self.cabang, id=run, head_sha=sha, run_attempt=1,
                    status="completed", conclusion="success")

    def jalankan(self, *args, **kwargs):
        if args[0] == "git":
            return {"branch": self.cabang, "rev-parse": self.sha,
                    "rev-list": str(int(args[-1].split("..")[0] != self.sha)),
                    "ls-remote": self.origin, "merge-base": args[-2]}[args[1]]
        if args[:2] == ("gh", "api"):
            run = int(args[-1].rsplit("/", 1)[1])
            self.cek_run.append(run)
            self.assertEqual(self.keluaran.getvalue(), "", "Laporan harus menunggu hasil CI.")
            return json.dumps(self.runs[run])
        if args[:3] == ("gh", "run", "list"):
            sha = args[args.index("--commit") + 1]
            run = self.terdaftar.get(sha)
            if run is None:
                return "[]"
            ci = self.runs[run]
            return json.dumps([dict(databaseId=run, attempt=ci["run_attempt"],
                                    status=ci["status"], conclusion=ci["conclusion"])])
        if args[:3] == ("gh", "workflow", "run"):
            self.assertEqual(args[3:], ("CI", "--ref", self.cabang))
            self.dispatch.append(self.origin)
            if self.terlihat:
                run = next(run for run, ci in self.runs.items() if ci["head_sha"] == self.origin)
                self.terdaftar[self.origin] = run
                return f"https://example.test/actions/runs/{run}"
            return ""
        if args[:3] == ("gh", "run", "view"):
            return '{"jobs":[]}' if "--json" in args else ""
        self.fail(f"Perintah di luar fixture: {args}")

    def spawn(self, argv, **kwargs):
        self.assertEqual(argv[:3], ["codex", "exec", "resume"])
        self.assertIn(self.agent["sesi"], argv)
        self.codex.append(argv)
        return Mock(wait=self.perbaikan)

    def push_perbaikan(self, timeout):
        self.assertEqual(timeout, 5400)
        self.sha = self.origin = self.runs[11]["head_sha"]
        self.laporan.write_text("Hasil: selesai\nPerbaikan sudah dipush")
        return 0

    def tunggu(self):
        with patch.object(sys, "argv", ["pantau_agent.py", "tunggu-tugas", "C#2"]), redirect_stdout(self.keluaran):
            kode = alat.main()
        return kode, self.keluaran.getvalue().splitlines()

    def antre(self, pesan, effort=None):
        dengan_proses = f"codex exec resume {self.agent['sesi']}"
        with patch.object(alat, "proses", return_value=dengan_proses), redirect_stdout(StringIO()) as hasil:
            kode = alat.lanjut_tugas(alat.argparse.Namespace(agent=self.agent["agent"], pesan=pesan, effort=effort))
        self.assertEqual((kode, hasil.getvalue().splitlines()), (0, [
            "C#2 codex/uji: pesan diantrekan, belum terkirim.",
        ]))

    def cli(self, *args):
        # Tes di berkas ini menguji di luar Ponytail; bawaan menyala diuji di tes_p152.py.
        if args[0] == "lanjut-tugas":
            args = (*args, "--tanpa-ponytail")
        with patch.object(sys, "argv", ["pantau_agent.py", *args]), \
                redirect_stdout(StringIO()) as stdout, redirect_stderr(StringIO()) as stderr:
            kode = alat.main()
        return kode, stdout.getvalue(), stderr.getvalue()

    def test_p93_lanjut_memakai_model_tercatat_dan_menyimpan_pengganti(self):
        sonnet = "claude/claude-sonnet-5-5"
        astra = "gpt-6.3-astra"
        alat.simpan_json(alat.DAFTAR, [dict(self.agent, model=sonnet)])
        with patch.object(alat, "tunggu_resume", return_value=0):
            for opsi, model in (((), sonnet), (("--model", astra), astra), ((), astra)):
                self.assertEqual(self.cli("lanjut-tugas", "C#2", "Pesan", *opsi), (0, "", ""))
                self.assertEqual(self.codex[-1][3:5], ["-m", model])
                self.assertEqual(alat.daftar()[0]["model"], model)

    def test_p93_antrean_lama_memakai_model_tercatat_dan_penggantian_ikut_urutan(self):
        sonnet = "claude/claude-sonnet-5-5"
        haiku = "claude/claude-haiku-5-5"
        alat.simpan_json(alat.DAFTAR, [dict(self.agent, model=sonnet)])
        self.antre("Pesan lama")
        antrean = alat.baca_antrean_pesan()
        antrean[0].pop("model", None)
        alat.simpan_antrean_pesan(antrean)
        self.ps.return_value = f"codex exec resume {self.agent['sesi']}"
        self.assertEqual(self.cli("lanjut-tugas", "C#2", "Ganti model", "--model", haiku)[0], 0)
        self.antre("Pakai model terbaru")
        self.assertEqual(alat.daftar()[0]["model"], sonnet)
        self.ps.return_value = ""
        self.perbaikan = lambda: 0
        alat.layani_antrean(self.agent, lambda _pesan: None)
        self.assertEqual([(argv[-1], argv[4]) for argv in self.codex],
                         [("Pesan lama", sonnet), ("Ganti model", haiku), ("Pakai model terbaru", haiku)])
        self.assertEqual(alat.daftar()[0]["model"], haiku)
        self.assertEqual(alat.baca_antrean_pesan(), [])

    def test_lanjut_mengambil_alih_antrean_biasa_setelah_pemantau_berhenti(self):
        self.antre("Pesan lama")
        self.perbaikan = lambda: 0
        kode, stdout, stderr = self.cli("lanjut-tugas", "C#2", "Pesan baru")
        self.assertEqual((kode, stderr), (0, ""))
        self.assertEqual([p[-1] for p in self.codex], ["Pesan lama", "Pesan baru"])
        self.assertEqual(alat.baca_antrean_pesan(), [])
        self.assertEqual(self.dispatch, [self.sha])
        self.assertIn("completed success", stdout)

    def test_pesan_galat_dapat_dikirim_ulang_tanpa_menimpa_arsip_pertama(self):
        self.antre("Pesan yang gagal\nBaris lengkap")
        pesan, = alat.baca_antrean_pesan()
        identitas = pesan["id"]
        self.perbaikan = lambda: 1
        kode, stdout, _ = self.cli("tunggu-tugas", "C#2")
        self.assertEqual(kode, 2)
        for tindakan in ("lihat", "kirim-ulang", "buang"):
            self.assertIn(f"--antrean {tindakan} {identitas}", stdout)
        arsip = alat.ALAT / "laporan-antrean" / f"C2-uji-{identitas}.txt"
        self.assertEqual(arsip.read_text(), "Hasil: selesai")
        self.laporan.write_text("Laporan sebelum pengiriman ulang")

        kode, stdout, _ = self.cli("lanjut-tugas", "C#2", "Pesan sesudah galat")
        self.assertEqual(kode, 2)
        self.assertIn(f"--antrean kirim-ulang {identitas}", stdout)
        self.assertEqual(len(self.codex), 1)
        kode, stdout, _ = self.cli("antrean-pesan", "lihat", identitas)
        self.assertEqual(kode, 0)
        self.assertIn(pesan["pesan"], stdout)

        self.perbaikan = lambda: 0
        kode, stdout, stderr = self.cli("antrean-pesan", "kirim-ulang", identitas)
        self.assertEqual((kode, stderr), (0, ""))
        self.assertEqual([p[-1] for p in self.codex], [pesan["pesan"], pesan["pesan"], "Pesan sesudah galat"])
        self.assertEqual(alat.baca_antrean_pesan(), [])
        self.assertEqual(arsip.read_text(), "Hasil: selesai")
        arsip_ulang, = arsip.parent.glob(f"C2-uji-{identitas}-*.txt")
        self.assertEqual(arsip_ulang.read_text(), "Laporan sebelum pengiriman ulang")

    def test_pesan_belum_pasti_hanya_dikirim_ulang_setelah_konfirmasi(self):
        self.antre("Pesan belum pasti")
        antrean = alat.baca_antrean_pesan()
        identitas = antrean[0]["id"]
        antrean[0]["mengirim"] = True
        alat.simpan_antrean_pesan(antrean)
        self.perbaikan = lambda: 0

        kode, stdout, _ = self.cli("lanjut-tugas", "C#2", "Pesan setelahnya")
        self.assertEqual(kode, 2)
        self.assertIn(f"--antrean kirim-ulang {identitas} --konfirmasi", stdout)
        kode, _, stderr = self.cli("antrean-pesan", "kirim-ulang", identitas)
        self.assertEqual(kode, 1)
        self.assertIn("Periksa hasil di sesi asal", stderr)
        self.assertEqual(self.codex, [])
        kode, _, stderr = self.cli("antrean-pesan", "kirim-ulang", identitas, "--konfirmasi")
        self.assertEqual((kode, stderr), (0, ""))
        self.assertEqual([p[-1] for p in self.codex], ["Pesan belum pasti", "Pesan setelahnya"])
        self.assertEqual(alat.baca_antrean_pesan(), [])

    def test_buang_tidak_bisa_mengubah_pesan_sebelum_pemantau_mencatat_hasil(self):
        self.antre("Pesan yang sedang dipantau")
        identitas = alat.baca_antrean_pesan()[0]["id"]

        def selesaikan():
            # Codex sudah tak terlihat di ps, tetapi hasil kirim masih dimiliki pemantau.
            for tindakan in (("buang", identitas), ("kirim-ulang", identitas, "--konfirmasi")):
                kode, _, stderr = self.cli("antrean-pesan", *tindakan)
                self.assertEqual(kode, 1)
                self.assertIn("Pemantau masih menangani antrean", stderr)
            return 0

        self.perbaikan = selesaikan
        kode, _, stderr = self.cli("tunggu-tugas", "C#2")
        self.assertEqual((kode, stderr), (0, ""))
        self.assertEqual(len(self.codex), 1)
        self.assertEqual(alat.baca_antrean_pesan(), [])

    def test_buang_pesan_tertahan_membuka_jalan_untuk_pesan_lain_dan_ci_merah(self):
        self.antre("Pesan yang akan dibuang")
        self.antre("Pesan berikut")
        antrean = alat.baca_antrean_pesan()
        antrean[0]["mengirim"] = True
        alat.simpan_antrean_pesan(antrean)
        self.runs[10]["conclusion"] = "failure"
        self.terdaftar[self.sha] = 10
        self.assertIsNone(alat.penerusan(self.runs[10]))
        self.assertEqual(self.codex, [])

        def jalankan(timeout=None):
            return 0 if timeout is None else self.push_perbaikan(timeout)

        self.perbaikan = jalankan
        kode, stdout, stderr = self.cli("antrean-pesan", "buang", antrean[0]["id"])
        self.assertEqual((kode, stderr), (0, ""))
        self.assertIn("dibuang", stdout)
        self.assertEqual(self.codex[0][-1], "Pesan berikut")
        self.assertIn("CI 10", self.codex[1][-1])
        self.assertEqual(len(self.codex), 2)
        self.assertEqual(alat.baca_antrean_pesan(), [])
        self.assertEqual(self.cek_run, [10, 11])

    def test_pemantau_cek_ulang_pesan_yang_masuk_saat_status_selesai(self):
        self.perbaikan = lambda: 0
        asli = alat.status_agent
        status_dibaca = False

        def sisipkan(a, daftar_proses):
            nonlocal status_dibaca
            status, sha = asli(a, daftar_proses)
            if status == "SELESAI" and not status_dibaca:
                status_dibaca = True
                self.antre("Pesan saat status selesai diputuskan")
            return status, sha

        with patch.object(alat, "status_agent", side_effect=sisipkan):
            kode, _ = self.tunggu()
        self.assertEqual(kode, 0)
        self.assertEqual([p[-1] for p in self.codex], ["Pesan saat status selesai diputuskan"])
        self.assertEqual(alat.baca_antrean_pesan(), [])

    def test_pemantau_mengirim_berurutan_sekali_dan_mengarsipkan_laporan_utuh(self):
        laporan_asli = b"Hasil: selesai\n" + b"Bagian awal\n" + b"x" * 1800 + b"\n"
        self.laporan.write_bytes(laporan_asli)
        self.antre("Pesan pertama\nBaris kedua", "high")
        self.antre("-Pesan kedua", "medium")
        antrean = alat.baca_antrean_pesan()

        def jalankan_pesan():
            self.laporan.write_text(f"Hasil: selesai\n{self.codex[-1][-1]}")
            return 0

        self.perbaikan = jalankan_pesan
        kode, baris = self.tunggu()
        self.assertEqual(kode, 0)
        self.assertEqual([p[-1] for p in self.codex], [item["pesan"] for item in antrean])
        self.assertEqual([p[6] for p in self.codex],
                         ["model_reasoning_effort=high", "model_reasoning_effort=medium"])
        self.assertTrue(all(p[-2] == self.agent["sesi"] for p in self.codex))
        self.assertEqual(baris.count("C#2 codex/uji: pesan antrean terkirim."), 2)
        folder = alat.ALAT / "laporan-antrean"
        arsip = [folder / f"C2-uji-{item['id']}.txt" for item in antrean]
        self.assertTrue(all(any(str(berkas) in b for b in baris) for berkas in arsip))
        self.assertEqual(arsip[0].read_bytes(), laporan_asli)
        self.assertEqual(arsip[1].read_text(), "Hasil: selesai\nPesan pertama\nBaris kedua")
        self.assertEqual(alat.baca_antrean_pesan(), [])
        alat.layani_antrean(alat.daftar()[0], self.fail)
        self.assertEqual(len(self.codex), 2)

    def test_pemantau_menahan_pesan_jika_agent_dilepas_atau_tujuan_berubah(self):
        for perubahan, alasan in (
            ({"judul": "Siaga", "cabang": ""}, "Agent sudah dilepas"),
            ({"cabang": "codex/lain"}, "Agent pindah cabang"),
            ({"sesi": SESI_BARU_UJI}, "Penugasan atau sesi agent sudah berubah"),
            ({"penugasan": "giliran-baru"}, "Penugasan atau sesi agent sudah berubah"),
        ):
            with self.subTest(perubahan=perubahan):
                alat.simpan_antrean_pesan([])
                alat.simpan_json(alat.DAFTAR, [self.agent])
                self.antre("Pesan khusus cabang lama")
                alat.simpan_json(alat.DAFTAR, [dict(self.agent, **perubahan)])
                keluaran = StringIO()
                with redirect_stdout(keluaran):
                    kode = alat.tunggu_tugas(alat.argparse.Namespace(agent=["C#2"]), penugasan=self.agent)
                self.assertEqual(kode, 2)
                self.assertIn(alasan, keluaran.getvalue())
                tersisa, = alat.baca_antrean_pesan()
                self.assertIn(alasan, tersisa["galat"])
                self.assertEqual(tersisa["pesan"], "Pesan khusus cabang lama")
        self.assertEqual(self.codex, [])

    def test_gagal_membuka_codex_mempertahankan_pesan_dan_penugasan(self):
        self.antre("Coba buka proses")
        sebelum = alat.DAFTAR.read_bytes()
        with patch.object(alat, "mulai_resume", side_effect=OSError("Proses uji gagal")) as buka:
            kode, baris = self.tunggu()
            self.assertEqual(kode, 2)
            self.assertTrue(any("Proses uji gagal" in pesan for pesan in baris))
            alat.layani_antrean(self.agent, lambda _pesan: None)
        buka.assert_called_once()
        self.assertEqual(alat.baca_antrean_pesan()[0]["pesan"], "Coba buka proses")
        self.assertEqual(alat.DAFTAR.read_bytes(), sebelum)

    def test_kode_gagal_tidak_mengirim_ulang_atau_melompati_pesan(self):
        self.antre("Pesan gagal")
        self.antre("Pesan sesudahnya")
        self.perbaikan = lambda: 1
        kode, baris = self.tunggu()
        self.assertEqual(kode, 2)
        self.assertTrue(any("Codex berhenti dengan kode 1" in pesan for pesan in baris))
        alat.layani_antrean(self.agent, lambda _pesan: None)
        self.assertEqual([p[-1] for p in self.codex], ["Pesan gagal"])
        satu, dua = alat.baca_antrean_pesan()
        self.assertIn("kode 1", satu["galat"])
        self.assertEqual(dua["pesan"], "Pesan sesudahnya")

    def test_pesan_masuk_saat_tunggu_ci_memperbaiki_tanpa_resume_bersamaan(self):
        self.runs[10]["conclusion"] = "failure"
        self.terdaftar[self.sha] = 10
        self.antre("Pesan saat proses sebelumnya")
        self.assertIsNone(alat.penerusan(self.runs[10]))
        self.assertEqual(self.codex, [])
        self.perbaikan = lambda: 0
        alat.layani_antrean(self.agent, lambda _pesan: None)
        self.assertEqual(len(self.codex), 1)
        self.codex.clear()

        def perbaikan(timeout=None):
            if timeout is None:
                self.laporan.write_text("Hasil: selesai\nPesan PM diproses")
                return 0
            with alat.kunci_sesi(self.agent):
                # Kunci proses anak melindungi sesi walau ps belum menampilkannya.
                with redirect_stdout(StringIO()) as hasil:
                    kode = alat.lanjut_tugas(alat.argparse.Namespace(
                        agent="C#2", pesan="Pesan saat CI merah", effort=None))
                self.assertEqual(kode, 0)
                self.assertIn("diantrekan", hasil.getvalue())
                alat.layani_antrean(self.agent, self.fail)
                self.assertEqual(len(self.codex), 1)
            return self.push_perbaikan(timeout)

        self.perbaikan = perbaikan
        self.keluaran = StringIO()
        with redirect_stdout(StringIO()) as keluaran:
            kode = alat.tunggu_ci(alat.argparse.Namespace(run=[10]))
        self.assertEqual(kode, 0)
        self.assertEqual(len(self.codex), 2)
        self.assertIn("CI 10", self.codex[0][-1])
        self.assertEqual(self.codex[1][-1], "Pesan saat CI merah")
        self.assertIn("pesan antrean terkirim", keluaran.getvalue())
        self.assertEqual(alat.baca_antrean_pesan(), [])
        self.assertEqual(self.cek_run, [10, 11])

    def test_pemantau_tetap_menunggu_bila_sesi_selesai_sesudah_cek_antrean(self):
        self.antre("Jawaban setelah sesi berhenti")
        self.perbaikan = lambda: 0
        sibuk = f"codex exec resume {self.agent['sesi']}"
        self.ps.side_effect = ["", sibuk, "", "", ""]
        hasil = alat.tunggu_status_agent(["C#2"], cetak_antrean=lambda _pesan: None)
        self.assertEqual(hasil[1:], ("SELESAI", self.sha))
        self.jeda.assert_called_once_with(30)
        self.assertEqual([p[-1] for p in self.codex], ["Jawaban setelah sesi berhenti"])
        self.assertEqual(alat.baca_antrean_pesan(), [])

    def test_pengiriman_terputus_tetap_tercatat_tanpa_pengiriman_ganda(self):
        self.antre("Pesan yang belum pasti diterima")

        def terputus():
            raise alat.BatasPantauan

        self.perbaikan = terputus
        with self.assertRaises(alat.BatasPantauan):
            alat.layani_antrean(self.agent, lambda _pesan: None)
        keluaran = []
        _, status = alat.layani_antrean(self.agent, keluaran.append)
        self.assertEqual(status, "ANTREAN TERTAHAN")
        self.assertIn("hasil pengiriman belum tercatat", keluaran[0].lower())
        self.assertTrue(alat.baca_antrean_pesan()[0]["mengirim"])
        self.assertEqual(len(self.codex), 1)

    def test_cek_pm_membaca_pesan_setelah_pemantau_berhenti(self):
        import ringkas_pm as ringkas

        self.antre("Baris pertama pesan\nBaris kedua pesan")
        antrean = alat.baca_antrean_pesan()
        antrean[0]["sejak"] = 1797127200
        alat.simpan_antrean_pesan(antrean)
        alat.simpan_json(alat.DAFTAR, [dict(self.agent, judul="Siaga", cabang="")])
        with patch.multiple(ringkas, main_per_tugas=Mock(return_value=({}, None)),
                            commit_origin=Mock(return_value={})), \
                patch.object(alat, "daftar_ci", return_value=[]), \
                patch.object(ringkas.model_orchestrator, "status_model", return_value={"state": "unknown", "quota": None}):
            pertama, ulang = ringkas.cek_pm(), ringkas.cek_pm()
        ringkasan = next(baris for baris in pertama if baris.startswith("Antrean pesan"))
        self.assertRegex(ringkasan, r"C#2 codex/uji sejak \d\d-\d\d \d\d:\d\d WIB")
        self.assertIn("Baris pertama pesan", ringkasan)
        self.assertNotIn("Baris kedua pesan", ringkasan)
        self.assertIn("agent sudah dilepas", ringkasan)
        identitas = antrean[0]["id"]
        for tindakan in ("lihat", "kirim-ulang", "buang"):
            self.assertIn(f"--antrean {tindakan} {identitas}", ringkasan)
        self.assertEqual((pertama[-1], ulang[-1]), ("BERUBAH", "TETAP"))
        self.assertEqual(alat.baca_antrean_pesan(), antrean)
        self.assertEqual(self.codex, [])

    def test_push_memicu_ci_sekali_dan_melapor_setelah_hijau(self):
        awal = "Bagian lama\n" + "x" * 1500
        self.laporan.write_text(awal)
        selesai = self.runs[10].copy()

        def selesaikan(_detik):
            self.runs[10] = selesai

        self.runs[10]["status"] = "in_progress"
        self.jeda.side_effect = selesaikan
        self.assertEqual(self.tunggu(), (0, [
            "C#2 SELESAI bbbbbbb", "x" * 1500, "10 CI codex/uji completed success",
        ]))
        self.assertEqual(self.dispatch, [self.sha])
        self.assertEqual(self.cek_run, [10, 10])
        self.assertEqual(self.codex, [])

    def test_ci_merah_diteruskan_dan_hanya_melaporkan_hasil_final(self):
        self.runs[10]["conclusion"] = "failure"
        self.assertEqual(self.tunggu(), (0, [
            "C#2 SELESAI ccccccc", "Hasil: selesai", "Perbaikan sudah dipush",
            "11 CI codex/uji completed success",
        ]))
        self.assertEqual(self.dispatch, ["b" * 40, "c" * 40])
        self.assertEqual(self.cek_run, [10, 11])
        self.assertEqual(len(self.codex), 1)

    def test_p93_ci_merah_memakai_model_yang_tercatat(self):
        model = "claude/claude-sonnet-5-5"
        alat.simpan_json(alat.DAFTAR, [dict(self.agent, model=model)])
        self.runs[10]["conclusion"] = "failure"
        self.assertEqual(self.tunggu()[0], 0)
        argv, = self.codex
        self.assertEqual(argv[3:7], ["-m", model, "-c", "model_reasoning_effort=high"])
        self.assertEqual(alat.daftar()[0]["model"], model)

    def test_ci_merah_setelah_batas_dua_penerusan_keluar_dua(self):
        self.runs[10]["conclusion"] = "failure"
        alat.simpan_json(alat.ALAT / "ci-resume.json", {self.cabang: ["8/1", "9/1"]})
        self.assertEqual(self.tunggu(), (2, [
            "C#2 SELESAI bbbbbbb", "Hasil: selesai", "10 CI codex/uji completed failure",
        ]))
        self.assertEqual(self.codex, [])

    def test_perbaikan_bertanya_menyertakan_laporan_baru_dan_ci_merah(self):
        self.runs[10]["conclusion"] = "failure"

        def bertanya(timeout):
            self.laporan.write_text("Hasil: bertanya\nPerlu keputusan PM")
            return 0

        self.perbaikan = bertanya
        self.assertEqual(self.tunggu(), (2, [
            "C#2 TANYA", "Hasil: bertanya", "Perlu keputusan PM",
            "TANYA C#2 codex/uji: menunggu jawaban PM.",
            "10 CI codex/uji completed failure",
        ]))
        self.assertEqual(self.dispatch, [self.sha])
        self.assertEqual(self.cek_run, [10])

    def test_tanya_langsung_tanpa_ci(self):
        self.laporan.write_text("Hasil: bertanya\nPertanyaan: 1 A")
        self.assertEqual(self.tunggu(), (2, ["C#2 TANYA", "Hasil: bertanya", "Pertanyaan: 1 A"]))
        self.assertEqual(self.dispatch, [])
        self.assertEqual(self.cek_run, [])
        self.jeda.assert_not_called()

    def test_status_agent_lain_berhenti_dengan_keluaran_lama(self):
        kasus = [
            ("GALAT", self.agent, "Hasil: gagal"),
            ("SIAGA", dict(self.agent, judul="Siaga"), "Hasil: selesai"),
            ("BELUM TERCATAT", dict(self.agent, awal=""), "Hasil: selesai"),
            ("PERLU CEK PM", dict(self.agent, awal=self.sha), "Hasil: selesai"),
        ]
        for status, agent, laporan in kasus:
            with self.subTest(status=status):
                self.laporan.write_text(laporan)
                alat.simpan_json(alat.DAFTAR, [agent])
                lama = StringIO()
                with redirect_stdout(lama):
                    alat.tunggu_agent(alat.argparse.Namespace(agent=["C#2"]))
                self.keluaran = StringIO()
                self.assertEqual(self.tunggu(), (2, lama.getvalue().splitlines()))
                self.assertIn(f"C#2 {status}", lama.getvalue())
        self.assertEqual(self.dispatch, [])
        self.jeda.assert_not_called()

    def test_limit_masih_menunggu_kuota(self):
        self.sha = self.origin = self.awal
        (self.progres / "log-C2.txt").write_text("usage limit")
        with patch.object(alat.os, "access", return_value=True), \
                patch.object(alat.subprocess, "run", return_value=Mock(returncode=0)) as run:
            self.assertEqual(self.tunggu(), (2, [
                "C#2 LIMIT", "Kuota Codex tersedia.", "Hasil: selesai",
            ]))
        self.assertEqual(run.call_args.args[0][1:], ["quota", "wait", "codex", "--timeout", "6h", "--quiet"])
        self.assertEqual(self.dispatch, [])

    def test_commit_lokal_belum_dipush_atau_origin_berbeda(self):
        for origin, pesan in (("", "belum ada push baru"), (self.awal, "belum ada push baru"),
                              ("d" * 40, "commit lokal tidak cocok dengan origin")):
            with self.subTest(origin=origin):
                self.origin = origin
                self.keluaran = StringIO()
                kode, baris = self.tunggu()
                self.assertEqual(kode, 2)
                self.assertIn(pesan, baris[-1])
        self.assertEqual(self.dispatch, [])
        self.assertEqual(self.cek_run, [])
        self.jeda.assert_not_called()

    def test_run_lama_dipakai_tanpa_dispatch_ulang(self):
        self.terdaftar[self.sha] = 10
        self.assertEqual(self.tunggu(), (0, [
            "C#2 SELESAI bbbbbbb", "Hasil: selesai", "10 CI codex/uji completed success",
        ]))
        self.assertEqual(self.dispatch, [])

    def test_dispatch_gagal_berhenti_dengan_galat_asli(self):
        sakelar = self.progres / "ci-resume-off"
        sakelar.touch()
        kode, baris = self.tunggu()
        self.assertEqual(kode, 2)
        self.assertIn("Penerusan otomatis dimatikan.", baris[-1])
        self.assertEqual(self.dispatch, [])
        sakelar.unlink()

        self.keluaran = StringIO()
        self.terlihat = False
        kode, baris = self.tunggu()
        self.assertEqual(kode, 2)
        self.assertIn("belum terlihat setelah 60 detik", baris[-1])
        self.assertEqual(self.dispatch, [self.sha])
        self.assertEqual(self.cek_run, [])

    def test_batas_agent_melaporkan_status_terakhir(self):
        self.ps.return_value = f"codex exec resume {self.agent['sesi']}"
        self.jeda.side_effect = lambda _: signal.raise_signal(signal.SIGALRM)
        self.assertEqual(self.tunggu(), (2, [
            "Batas 90 menit tercapai. Keadaan terakhir: C#2 BEKERJA.",
        ]))
        self.assertEqual(self.dispatch, [])

    def test_batas_ci_melaporkan_status_terakhir(self):
        self.runs[10]["status"] = "queued"
        self.jeda.side_effect = lambda _: signal.raise_signal(signal.SIGALRM)
        self.assertEqual(self.tunggu(), (2, [
            "C#2 SELESAI bbbbbbb", "Hasil: selesai",
            "Batas 120 menit tercapai. Keadaan terakhir: 10 CI codex/uji queued.",
        ]))
        self.assertEqual(self.dispatch, [self.sha])

    def test_batas_ci_juga_berlaku_saat_agent_memperbaiki(self):
        self.runs[10]["conclusion"] = "failure"
        self.perbaikan = lambda timeout: signal.raise_signal(signal.SIGALRM)
        kode, baris = self.tunggu()
        self.assertEqual(kode, 2)
        self.assertIn("Batas 120 menit tercapai.", baris[-1])
        self.assertIn("10 CI codex/uji completed failure. C#2 sedang memperbaiki.", baris[-1])
        self.assertEqual(self.cek_run, [10])


if __name__ == "__main__":
    unittest.main()

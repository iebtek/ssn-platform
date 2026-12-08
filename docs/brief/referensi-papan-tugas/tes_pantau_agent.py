"""Uji alat PM dengan worktree dan respons CI fiktif."""
from contextlib import ExitStack
import importlib.util
import json
import os
from pathlib import Path
import plistlib
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

import pantau_agent as alat

SUMBER = Path(__file__).resolve().parent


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
        env = dict(os.environ, PATH=os.pathsep.join(
            [str(self.tools), str(Path(sys.executable).parent), os.environ["PATH"]]))
        return subprocess.Popen(["bash", str(self.tools / skrip), *args], env=env,
                                text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def test_dua_proses_ambil_agent_bersamaan(self):
        for nama in ("ambil-agent.sh", "lepas-agent.sh", "pantau_agent.py"):
            shutil.copy2(SUMBER / nama, self.tools / nama)
        # Pisahkan direktori progres proses uji dari panel yang sedang berjalan.
        sumber = self.tools / "pantau_agent.py"
        sumber.write_text(sumber.read_text().replace('Path("/tmp/ssn-pantau")', f"Path({str(self.progres)!r})"))
        with alat.kunci(self.tools / ".agents.lock"):
            proses = [self.jalan_cli("ambil-agent.sh", "2", "Uji", "Tugas uji", "codex/uji", chat)
                      for chat in ("PM A", "PM B")]
        keluaran = [p.communicate(timeout=10) for p in proses]
        self.assertEqual(sorted(p.returncode for p in proses), [0, 1], keluaran)
        pemenang = alat.daftar()[0]
        self.assertEqual(pemenang["awal"], self.awal)
        self.assertIn(f"C#2 sudah diambil chat {pemenang['chat']}", "".join(e[1] for e in keluaran))
        lepas = self.jalan_cli("lepas-agent.sh", "C#2")
        lepas.communicate(timeout=10)
        self.assertEqual(lepas.returncode, 0)
        self.assertEqual(alat.daftar()[0]["judul"], "Siaga")
        self.assertNotIn("chat", alat.daftar()[0])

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

    def test_panel_menunggu_jawaban_pm(self):
        spec = importlib.util.spec_from_file_location("panel", SUMBER / "pantau-codex.py")
        panel = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(panel)
        state = {"tanya_pm": True}
        self.assertEqual(panel.status_agent(state)[1], "tanya")
        self.assertIn("menunggu jawaban PM", panel.baris_agent("C#2", state, "uji", 55))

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
                                          "model_reasoning_effort=medium"])
            self.assertEqual(panggilan[0].kwargs["cwd"], self.wt.resolve())
            self.assertEqual(argv[8], str(self.progres / "laporan-C2.txt"))
            self.assertIn("tests/uji.spec.ts:9", argv[-1])
            self.assertIn("batas dua", (self.progres / "ci-perlu-pm-uji.txt").read_text())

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


if __name__ == "__main__":
    unittest.main()

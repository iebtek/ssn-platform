"""Uji P66 lewat skrip publik, Git lokal, dan CLI Codex/GitHub tiruan."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SUMBER = Path(__file__).resolve().parent
BRIEF = "docs/brief/P66-uji.md"
SESI = "01990000-0000-7000-8000-000000000066"
KARTU = dict(kode="P66", judul="⏸ Tugas uji", antre_sejak="2026-12-11",
             tunggu_aba=True, chat="PM A")
TARGET = "codex/p66"


class SiapkanTugasTest(unittest.TestCase):
    def setUp(self):
        sementara = tempfile.TemporaryDirectory()
        self.addCleanup(sementara.cleanup)
        root = Path(sementara.name).resolve()
        self.repo = root / "ssn-platform"
        self.repo.mkdir()
        self.wt = self.repo / ".worktrees" / "jalur-uji"
        self.wt.parent.mkdir()
        self.remote = root / "origin.git"
        self.alat = root / "alat-pm"
        self.alat.mkdir()
        self.bin = root / "bin"
        self.bin.mkdir()
        self.progres = root / "progres"
        self.agents = self.alat / "agents.json"
        self.papan = self.alat / "papan.json"
        self.agent = dict(agent="C#2", judul="Siaga", worktree=".worktrees/jalur-uji")
        self.agent_lain = dict(agent="C#3", judul="Tugas lain")
        self.simpan_agent(self.agent)
        self.papan_awal = dict(
            todo=[KARTU, dict(KARTU, kode="P67")],
            blocked=[dict(KARTU, judul="Kartu lama")],
            kelompok={"contoh": ["P66", "P67"]},
        )
        self.tulis(self.papan, self.papan_awal)

        for nama in ("siapkan-tugas.sh", "ambil-agent.sh", "pantau_agent.py"):
            shutil.copy2(SUMBER / nama, self.alat / nama)
        salinan = self.alat / "pantau_agent.py"
        salinan.write_text(salinan.read_text().replace(
            'Path("/tmp/ssn-pantau")', f"Path({str(self.progres)!r})"))
        self.git_bin = shutil.which("git")
        (self.bin / "git").symlink_to(self.git_bin)
        (self.bin / "python3").symlink_to(sys.executable)
        self.env = dict(os.environ, PATH=os.pathsep.join([str(self.bin), "/usr/bin", "/bin"]))
        for jalur in (Path("/usr/bin/codex"), Path("/bin/codex")):
            self.assertFalse(jalur.exists())
        self.mode_codex = self.bin / "mode-codex"
        self.mode_codex.write_text("sukses")
        self.jalankan_tiruan("ps", "#!/bin/sh\nexit 0\n")
        self.jalankan_tiruan("codex", f'''#!/usr/bin/env python3
import json
import os
from pathlib import Path
import subprocess
import sys

bin_uji = Path(__file__).parent
mode = (bin_uji / "mode-codex").read_text()
with (bin_uji / "codex.jsonl").open("a") as rekam:
    rekam.write(json.dumps([os.getcwd(), sys.argv[1:], sys.stdin.read()]) + "\\n")
if sys.argv[1:3] != ["exec", "resume"]:
    if mode == "gagal sesi":
        sys.exit(1)
    print(json.dumps(dict(type="thread.started", thread_id={SESI!r})))
    print(json.dumps(dict(type="turn.completed")))
    if mode == "gagal membuka resume":
        Path(__file__).chmod(0o644)
    sys.exit(0)

laporan = Path(sys.argv[sys.argv.index("-o") + 1])
if mode == "resume berhenti":
    sys.exit(7)
print("log keluaran")
print("log galat", file=sys.stderr)
if mode == "tanya":
    laporan.write_text("Hasil: bertanya\\nPertanyaan: 1 A")
else:
    subprocess.run(["git", "-c", "user.name=QA", "-c", "user.email=",
                    "commit", "-qm", "Hasil uji", "--allow-empty"], check=True)
    subprocess.run(["git", "push", "origin", "HEAD"], check=True)
    cabang = subprocess.check_output(["git", "branch", "--show-current"], text=True).strip()
    sha = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
    (bin_uji / "run.json").write_text(json.dumps(dict(
        name="CI", head_branch=cabang, head_sha=sha, id=66, run_attempt=1,
        status="completed", conclusion="success")))
    laporan.write_text("Hasil: selesai")
''')
        self.jalankan_tiruan("gh", '''#!/usr/bin/env python3
from pathlib import Path
import json
import sys

bin_uji = Path(__file__).parent
args = sys.argv[1:]
with (bin_uji / "gh.jsonl").open("a") as rekam:
    rekam.write(json.dumps(args) + "\\n")
if args[:2] == ["run", "list"]:
    print("[]")
elif args[:2] == ["workflow", "run"]:
    print("https://example.test/actions/runs/66")
elif args[0] == "api":
    print((bin_uji / "run.json").read_text())
else:
    sys.exit(1)
''')

        self.git("init", "-q", "--bare", str(self.remote))
        self.git("init", "-qb", "main")
        (self.repo / BRIEF).parent.mkdir(parents=True)
        (self.repo / BRIEF).write_text("# Brief fiktif\n")
        self.git("add", "--", BRIEF)
        self.commit("Brief fiktif")
        self.git("remote", "add", "origin", str(self.remote))
        self.git("push", "-qu", "origin", "main")
        self.git("worktree", "add", "-qb", "codex/asal", str(self.wt))

    def git(self, *args, cwd=None):
        return subprocess.check_output([self.git_bin, *args], cwd=cwd or self.repo, text=True).strip()

    def commit(self, pesan):
        self.git("-c", "user.name=QA", "-c", "user.email=", "commit", "-qm", pesan, "--allow-empty")

    def tulis(self, berkas, isi):
        berkas.write_text(json.dumps(isi, ensure_ascii=False, indent=2) + "\n")

    def simpan_agent(self, agent):
        self.tulis(self.agents, [agent, self.agent_lain])

    def jalankan_tiruan(self, nama, isi):
        jalur = self.bin / nama
        jalur.write_text(isi)
        jalur.chmod(0o755)

    def argumen(self, kode="P66", brief=BRIEF):
        return "C#2", kode, brief, "Tugas uji", "PM A"

    def perintah(self, *args):
        # Tes di berkas ini menguji di luar Ponytail; bawaan menyala diuji di tes_p152.py.
        return ["/bin/bash", str(self.alat / "siapkan-tugas.sh"), *args, "--tanpa-ponytail"]

    def jalan(self, *args):
        return subprocess.run(self.perintah(*args), cwd=self.repo, env=self.env, stdin=subprocess.DEVNULL,
                              capture_output=True, text=True, timeout=15)

    def rekaman(self, nama):
        jalur = self.bin / f"{nama}.jsonl"
        return [json.loads(baris) for baris in jalur.read_text().splitlines()] if jalur.exists() else []

    def status_git(self):
        return (self.git("branch", "--show-current", cwd=self.wt),
                self.git("status", "--porcelain=v1", cwd=self.wt),
                self.git("for-each-ref"))

    def cek_tolak(self, pesan, *args, kode_keluar=1):
        sebelum = self.agents.read_bytes(), self.papan.read_bytes(), self.status_git(), self.rekaman("codex")
        hasil = self.jalan(*args)
        self.assertEqual(hasil.returncode, kode_keluar, hasil)
        self.assertIn(pesan, hasil.stderr)
        self.assertEqual((self.agents.read_bytes(), self.papan.read_bytes(), self.status_git(),
                          self.rekaman("codex")), sebelum)
        self.assertFalse(self.progres.exists())

    def test_sukses_dari_origin_main_mutakhir_dan_hanya_kartu_sendiri_berubah(self):
        # Kirim commit utama yang belum terlihat oleh origin/main lokal.
        brief_baru = "docs/brief/P66-brief-baru.md"
        (self.repo / brief_baru).write_text("# Brief terbaru\n")
        self.git("add", "--", brief_baru)
        self.commit("Kepala main terbaru")
        self.git("push", "-q", str(self.remote), "HEAD:main")
        terbaru = self.git("rev-parse", "HEAD")
        self.assertNotEqual(self.git("rev-parse", "origin/main"), terbaru)
        catatan = "Cek bukti uji.\nGunakan data fiktif."
        hasil = self.jalan(*self.argumen(brief=brief_baru), "--catatan", catatan)
        self.assertEqual(hasil.returncode, 0, hasil)
        self.assertIn(f"Sesi: {SESI}", hasil.stdout)
        self.assertIn("C#2 SELESAI", hasil.stdout)
        self.assertEqual(hasil.stdout.count("66 CI codex/p66 completed success"), 1)
        gh = self.rekaman("gh")
        self.assertEqual([a for a in gh if a[:2] == ["workflow", "run"]],
                         [["workflow", "run", "CI", "--ref", TARGET]])

        a, lainnya = json.loads(self.agents.read_text())
        self.assertEqual(lainnya, self.agent_lain)
        self.assertEqual((a["awal"], a["cabang"], a["chat"], a["sesi"]), (terbaru, TARGET, "PM A", SESI))
        self.assertEqual(self.git("rev-parse", "HEAD^", cwd=self.wt), terbaru)
        self.assertEqual(self.git("rev-parse", "main"), terbaru)

        papan = json.loads(self.papan.read_text())
        self.assertEqual(papan, dict(self.papan_awal,
                         todo=[dict(kode="P66", judul="Tugas uji", chat="PM A"), self.papan_awal["todo"][1]]))
        buat, lanjut = self.rekaman("codex")
        self.assertEqual(buat[0], str(self.wt))
        self.assertEqual(buat[1][:8], ["exec", "--json", "--sandbox", "read-only", "-m", "gpt-6.2-sol",
                                      "-c", "model_reasoning_effort=medium"])
        self.assertEqual(a["effort"], "medium")
        self.assertEqual(lanjut[0], str(self.wt))
        self.assertEqual(lanjut[1][:-1], ["exec", "resume", "-m", "gpt-6.2-sol", "-c",
                         "model_reasoning_effort=medium", "-o", str(self.progres / "laporan-C2.txt"), "--", SESI])
        self.assertEqual(lanjut[1][-1],
                         f"Tugas baru dari PM (PM A): kerjakan brief {brief_baru} di cabang {TARGET} "
                         "(worktree ini). Baca utuh brief itu, aturan bersama yang dirujuknya, dan AGENTS.md. "
                         "Satu commit per butir, tulis DEV/QA sesuai brief, jalankan tes terkait, push cabang. "
                         "Bila sumber bentrok atau butuh keputusan bisnis, berhenti dan tanya PM di jawaban akhir."
                         f"\n\n{catatan}")
        self.assertEqual(lanjut[2], "")
        log = (self.progres / "log-C2.txt").read_text()
        self.assertIn("log keluaran", log)
        self.assertIn("log galat", log)

    def test_tugas_baru_effort_high_dipakai_untuk_sesi_dan_peluncuran(self):
        self.mode_codex.write_text("tanya")
        hasil = self.jalan(*self.argumen(), "--effort", "high")
        self.assertEqual(hasil.returncode, 2, hasil)
        buat, lanjut = self.rekaman("codex")
        self.assertEqual((buat[1][7], lanjut[1][5]), ("model_reasoning_effort=high",) * 2)
        self.assertEqual(json.loads(self.agents.read_text())[0]["effort"], "high")

    def test_tugas_baru_effort_xhigh_dipakai_untuk_sesi_dan_peluncuran(self):
        self.mode_codex.write_text("tanya")
        hasil = self.jalan(*self.argumen(), "--effort", "xhigh")
        self.assertEqual(hasil.returncode, 2, hasil)
        buat, lanjut = self.rekaman("codex")
        self.assertEqual((buat[1][7], lanjut[1][5]), ("model_reasoning_effort=xhigh",) * 2)
        self.assertEqual(json.loads(self.agents.read_text())[0]["effort"], "xhigh")

    def test_p93_tugas_baru_memakai_model_pilihan(self):
        self.mode_codex.write_text("tanya")
        model = "claude/claude-sonnet-5-5"
        hasil = self.jalan(*self.argumen(), "--model", model)
        self.assertEqual(hasil.returncode, 2, hasil)
        buat, lanjut = self.rekaman("codex")
        self.assertEqual(buat[1][4:8], ["-m", model, "-c", "model_reasoning_effort=medium"])
        self.assertEqual(lanjut[1][2:6], ["-m", model, "-c", "model_reasoning_effort=medium"])
        self.assertEqual(json.loads(self.agents.read_text())[0]["model"], model)

    def test_tolak_effort_cli_tanpa_mengubah_state(self):
        for args in ((*self.argumen(), "--effort", "low"),
                     ("--lanjut", "C#2", "Jawaban PM", "--effort=low")):
            with self.subTest(args=args):
                self.cek_tolak("choose from 'medium', 'high', 'xhigh'", *args, kode_keluar=2)
        self.cek_tolak("expected one argument", *self.argumen(), "--effort", kode_keluar=2)

    def test_tolak_agent_sibuk(self):
        self.simpan_agent(dict(self.agent, judul="Tugas lain", chat="PM B"))
        self.cek_tolak("sudah diambil chat PM B", *self.argumen())

    def test_tolak_sesi_aktif_meski_agent_siaga(self):
        self.simpan_agent(dict(self.agent, sesi=SESI))
        self.jalankan_tiruan("ps", f"#!/bin/sh\nprintf '%s\\n' 'codex exec resume {SESI}'\n")
        self.cek_tolak("sudah diambil", *self.argumen())

    def test_tolak_worktree_kotor(self):
        (self.wt / "berkas-uji.txt").touch()
        self.cek_tolak("Worktree C#2 kotor", *self.argumen())

    def test_tolak_cabang_lokal_sudah_ada(self):
        self.git("branch", TARGET)
        self.cek_tolak("Lanjutkan sesi lama", *self.argumen())

    def test_tolak_cabang_remote_sudah_ada_tanpa_ref_lokal(self):
        self.git("--git-dir", str(self.remote), "branch", TARGET, "main")
        self.cek_tolak("Lanjutkan sesi lama", *self.argumen())

    def test_tolak_brief_hilang(self):
        self.cek_tolak("Berkas brief", *self.argumen(brief="docs/brief/hilang.md"))

    def test_tolak_brief_hilang_dari_main_terbaru_tanpa_menggeser_ref(self):
        self.git("rm", "--", BRIEF)
        self.commit("Brief dihapus dari main")
        self.git("push", "-q", str(self.remote), "HEAD:main")
        self.cek_tolak("Berkas brief", *self.argumen())

    def test_tolak_kartu_di_luar_todo(self):
        self.tulis(self.papan, dict(self.papan_awal, todo=[self.papan_awal["todo"][1]]))
        self.cek_tolak("harus ada tepat satu di todo", *self.argumen())

    def test_tolak_kode_di_luar_pola_papan(self):
        self.cek_tolak("pola KODE", *self.argumen(kode="P66/sub"))

    def test_pembuatan_sesi_gagal_tidak_mengambil_agent(self):
        self.mode_codex.write_text("gagal sesi")
        awal = self.agents.read_bytes(), self.papan.read_bytes()
        hasil = self.jalan(*self.argumen())
        self.assertEqual(hasil.returncode, 1, hasil)
        self.assertIn("Pembuatan sesi Codex gagal", hasil.stderr)
        self.assertEqual((self.agents.read_bytes(), self.papan.read_bytes()), awal)
        self.assertEqual(len(self.rekaman("codex")), 1)

    def test_gagal_membuka_resume_melepas_agent_dan_memulihkan_papan(self):
        self.mode_codex.write_text("gagal membuka resume")
        sebelum = self.agents.read_bytes()
        hasil = self.jalan(*self.argumen())
        self.assertEqual(hasil.returncode, 1, hasil)
        self.assertIn("codex", hasil.stderr)
        self.assertEqual(self.agents.read_bytes(), sebelum)
        self.assertEqual(json.loads(self.papan.read_text()), self.papan_awal)
        self.assertEqual(len(self.rekaman("codex")), 1)
        self.assertEqual(self.rekaman("gh"), [])

    def test_resume_berhenti_tanpa_hasil_melepas_agent_dan_memulihkan_papan(self):
        self.mode_codex.write_text("resume berhenti")
        awal = self.agents.read_bytes()
        hasil = self.jalan(*self.argumen())
        self.assertEqual(hasil.returncode, 1, hasil)
        self.assertIn("Codex berhenti (kode 7) tanpa hasil", hasil.stderr)
        self.assertEqual(self.agents.read_bytes(), awal)
        self.assertEqual(json.loads(self.papan.read_text()), self.papan_awal)
        self.assertEqual(len(self.rekaman("codex")), 2)
        self.assertEqual(self.rekaman("gh"), [])

    def test_lanjut_memakai_sesi_cabang_yang_sama_dan_mengabarkan_tanya(self):
        self.mode_codex.write_text("tanya")
        pertama = self.jalan(*self.argumen(kode="p66"))
        self.assertEqual(pertama.returncode, 2, pertama)
        data = json.loads(self.agents.read_text())
        papan = self.papan.read_bytes()
        pesan = "--jawaban PM\nLanjut dengan 1 A."
        hasil = self.jalan("--lanjut", "C#2", pesan)
        self.assertEqual(hasil.returncode, 2, hasil)
        self.assertEqual(hasil.stdout.splitlines(), ["C#2 TANYA", "Hasil: bertanya", "Pertanyaan: 1 A"])
        lama, kini = data[0], json.loads(self.agents.read_text())[0]
        self.assertGreater(kini.pop("mulai"), lama.pop("mulai"))
        self.assertEqual(kini, lama)
        self.assertEqual(self.papan.read_bytes(), papan)
        panggilan = self.rekaman("codex")
        self.assertEqual(len(panggilan), 3)
        self.assertEqual(panggilan[1][1][:-1], panggilan[2][1][:-1])
        self.assertEqual(panggilan[2][1][-2:], [SESI, pesan])
        self.assertEqual(self.rekaman("gh"), [])

    def test_lanjut_sesi_lama_memakai_high_dan_menerima_override(self):
        self.mode_codex.write_text("tanya")
        hasil = self.jalan(*self.argumen())
        self.assertEqual(hasil.returncode, 2, hasil)
        agent = json.loads(self.agents.read_text())[0]
        del agent["effort"]
        self.simpan_agent(agent)
        for pilihan, effort in (((), "high"), (("--effort=medium",), "medium"), (("--effort=xhigh",), "xhigh"), ((), "xhigh")):
            with self.subTest(pilihan=pilihan, effort=effort):
                hasil = self.jalan("--lanjut", *pilihan, "C#2", "--pesan uji")
                self.assertEqual(hasil.returncode, 2, hasil)
                argv = self.rekaman("codex")[-1][1]
                self.assertEqual(argv[5], f"model_reasoning_effort={effort}")
                self.assertEqual(argv[-2:], [SESI, "--pesan uji"])
                self.assertEqual(json.loads(self.agents.read_text())[0]["effort"], effort)

    def test_lanjut_gagal_mengembalikan_effort_sebelumnya(self):
        self.mode_codex.write_text("tanya")
        awal = self.jalan(*self.argumen())
        self.assertEqual(awal.returncode, 2, awal)
        sebelum = self.agents.read_bytes()
        self.mode_codex.write_text("resume berhenti")
        hasil = self.jalan("--lanjut", "C#2", "Jawaban PM", "--effort", "high")
        self.assertEqual(hasil.returncode, 1, hasil)
        self.assertEqual(self.rekaman("codex")[-1][1][5], "model_reasoning_effort=high")
        self.assertEqual(self.agents.read_bytes(), sebelum)

    def test_tolak_lanjut_agent_siaga(self):
        self.cek_tolak("tidak memegang tugas", "--lanjut", "C#2", "Jawaban PM")

    def test_persiapan_bersamaan_dengan_ambil_agent_manual(self):
        self.mode_codex.write_text("tanya")
        manual = ["/bin/bash", str(self.alat / "ambil-agent.sh"), "C#2", BRIEF,
                  "Tugas manual", "codex/asal", "PM B"]
        anak = [subprocess.Popen(argv, cwd=self.repo, env=self.env, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
                 for argv in (self.perintah(*self.argumen()), manual)]
        keluaran = [p.communicate(timeout=15) for p in anak]
        a = json.loads(self.agents.read_text())[0]
        if a["chat"] == "PM A":
            self.assertEqual([p.returncode for p in anak], [2, 1], keluaran)
            self.assertIn("sudah diambil chat PM A", keluaran[1][1])
            self.assertEqual(len(self.rekaman("codex")), 2)
        else:
            self.assertEqual([p.returncode for p in anak], [1, 0], keluaran)
            self.assertIn("sudah diambil chat PM B", keluaran[0][1])
            self.assertEqual(len(self.rekaman("codex")), 1)
            self.assertEqual(json.loads(self.papan.read_text()), self.papan_awal)

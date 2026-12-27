"""Uji panel web dengan fixture lokal, tanpa GitHub."""
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
import unittest
from datetime import datetime, timedelta, timezone
from http.client import HTTPConnection
from unittest.mock import patch

LOKASI = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("runner_ci", LOKASI / "web-runner-ci.py")
panel = importlib.util.module_from_spec(spec)
spec.loader.exec_module(panel)
KINI = datetime(2026, 12, 11, 7, tzinfo=timezone.utc)
HEADER_BACKLOG = "| Judul | Modul | Jenis | Tanggal | Catatan |\n|---|---|---|---|---|\n"


class DataTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        (self.root / "docs").mkdir()
        self.backlog = self.root / "docs/backlog.md"
        self.backlog.write_text(HEADER_BACKLOG, encoding="utf-8")

    def tulis(self, nama, data):
        (self.root / nama).write_text(json.dumps(data), encoding="utf-8")

    def git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.root), *args], text=True).strip()

    def commit_uji(self, judul):
        self.git("-c", "user.name=QA", "-c", "user.email=", "commit", "-qm", judul, "--allow-empty")
        return self.git("rev-parse", "HEAD")

    def mulai_git(self):
        self.git("init", "-qb", "main")
        kepala = self.commit_uji("Awal")
        self.git("update-ref", "refs/remotes/origin/main", kepala)
        return kepala

    def gabung_cabang_uji(self, cabang):
        self.git("-c", "user.name=QA", "-c", "user.email=", "merge", "--no-ff", "-qm", "Gabung tugas uji", cabang)

    def test_checkpoint_memakai_waktu_ubah_bukan_isi(self):
        path = self.root / "pm-cek.txt"
        self.assertIsNone(panel.checkpoint(self.root, KINI))
        path.write_text("isi tidak dipakai", encoding="utf-8")
        for minutes, status in [(0, "segar"), (35, "segar"), (36, "lama"), (60, "lama"), (61, "sangat-lama")]:
            with self.subTest(minutes=minutes):
                cap = (KINI - timedelta(minutes=minutes)).timestamp()
                os.utime(path, (cap, cap))
                self.assertEqual(
                    {"time": datetime.fromtimestamp(cap, panel.WIB).strftime("%H.%M"),
                     "minutes": minutes, "status": status},
                    panel.checkpoint(self.root, KINI),
                )

    def test_eta_agent_hanya_saat_aktif_dan_progres_baru(self):
        mulai = (KINI - timedelta(minutes=30)).timestamp()
        progress = dict(percent=60, updatedAt=(KINI - timedelta(minutes=2)).isoformat())
        agent = dict(status="working", progress=progress)
        hasil = panel.perkiraan_agent(agent, mulai, KINI, None)
        self.assertEqual("agent", hasil["kind"])
        self.assertEqual(KINI + timedelta(minutes=16, seconds=40), panel.waktu(hasil["at"]))
        self.assertIsNone(panel.perkiraan_agent(dict(agent, status="asking"), mulai, KINI, None))
        progress["updatedAt"] = (KINI - timedelta(minutes=16)).isoformat()
        self.assertIsNone(panel.perkiraan_agent(agent, mulai, KINI, None))

    def test_eta_ci_perlu_riwayat_dan_run_yang_sedang_berjalan(self):
        selesai = KINI - timedelta(minutes=20)
        sample = dict(workflowName="CI", attempt=1, conclusion="success", headBranch="codex/uji",
                      startedAt=(selesai - timedelta(minutes=15)).isoformat(), updatedAt=selesai.isoformat())
        aktif = dict(status="in_progress", attempt=1, startedAt=(KINI - timedelta(minutes=5)).isoformat())
        at = panel.perkiraan_ci(aktif, [dict(sample) for _ in range(5)], KINI)
        self.assertEqual(KINI + timedelta(minutes=10), panel.waktu(at))
        self.assertIsNone(panel.perkiraan_ci(aktif, [sample]*4 + [dict(sample, headBranch="main")], KINI))
        self.assertIsNone(panel.perkiraan_ci(dict(aktif, attempt=2), [sample]*5, KINI))
        ci = dict(status="running", estimateAt=at)
        agent = dict(status="waitingCI", stages={"ci": "running"}, progress=None)
        self.assertEqual({"kind":"ci", "at":at}, panel.perkiraan_agent(agent, None, KINI, ci))
        self.assertIsNone(panel.perkiraan_agent(dict(agent, stages={"ci":"pending"}), None, KINI, ci))

    def test_lajur_pertama_dan_statistik_contoh(self):
        data = panel.snapshot_contoh()
        self.assertEqual(20, data["slotCount"])
        self.assertEqual(6, len(data["agents"]))
        self.assertEqual([("C#4", "idle"), ("C#5", "idle"), ("C#6", "idle")],
                         [(a["code"], a["status"]) for a in data["agents"][3:]])
        self.assertEqual(29, len(data["jobs"]))
        self.assertEqual({"peak": 8, "occupied": 1, "minutes": 1091, "failed": 3}, data["stats"])
        self.assertEqual(["01", "02", "01"], [j["slot"] for j in data["jobs"][:3]])
        self.assertEqual("01", data["jobs"][-1]["slot"])

    def test_simulasi_memakai_cadangan_sol(self):
        contoh = panel.snapshot_contoh()["modelExamples"]
        self.assertIn("GPT-6.2-Sol", contoh["backup"]["body"])
        self.assertIn("GPT-6.2-Sol", contoh["pending"]["body"])
        self.assertEqual("Kembali ke Claude Sonnet", contoh["recovered"]["title"])

    def test_label_status_tes_yang_tidak_dijalankan(self):
        self.assertEqual("cancelled", panel.hasil_ci("completed", "cancelled"))
        self.assertEqual("skipped", panel.hasil_ci("completed", "skipped"))
        self.assertEqual("queued", panel.hasil_ci("queued", None))

    def test_potong_jendela_dan_batasi_lajur(self):
        jobs = [{
            "id": i, "name": "check", "start": KINI - panel.JENDELA - timedelta(minutes=10),
            "end": None, "wait": 0, "status": "running", "run": i, "branch": "main", "task": None,
        } for i in range(21)]
        rows, stats = panel.lajur(jobs, KINI, {}, [])
        self.assertEqual(20, len({r["slot"] for r in rows if r["slot"] != "–"}))
        self.assertEqual(21, stats["peak"])
        self.assertEqual(20, stats["occupied"])
        self.assertEqual(21 * 1440, stats["minutes"])
        self.assertEqual(1450, rows[0]["duration"])

    def test_dokumen_dari_git_hanya_markdown_reguler_dengan_kode_tepat(self):
        rev = "a" * 40
        paths = [
            "100644 blob x\tdocs/brief/P1-uji.md",
            "120000 blob x\tdocs/brief/P2-symlink.md",
            "100644 blob x\tdocs/brief/bug/BUG-1-uji.md",
            "100644 blob x\tdocs/modul/uji/DEV-P1.md",
            "100644 blob x\tdocs/modul/uji/QA-P10.md",
            "100644 blob x\tdocs/modul/uji/QA-P1.md",
            "100644 blob x\tdocs/modul/lain/QA-P1.md",
            "100644 blob x\tdocs/brief/referensi-papan-tugas/P9-cadangan.md",
            "100644 blob x\tdocs/brief/P46-P60-aturan-bersama.md",
            "100644 blob x\tdocs/brief/P46-P60-pertanyaan-terbuka.md",
        ]
        index = panel.indeks_dokumen(rev, "\0".join(paths))
        self.assertEqual({"brief", "dev"}, index["p1"].keys())
        self.assertTrue(index["p1"]["brief"].endswith(rev + "/docs/brief/P1-uji.md"))
        self.assertTrue(index["bug-1"]["brief"].endswith("/docs/brief/bug/BUG-1-uji.md"))
        self.assertTrue(index["p46"]["brief"].endswith("/P46-P60-aturan-bersama.md"))
        self.assertNotIn("p2", index)
        self.assertNotIn("p9", index)

    def test_urutan_tugas_status_agen_basi_dan_banner(self):
        todo = [
            dict(kode="P1", judul="To Do"),
            dict(kode="P2", judul="⏸ Tunggu", urgent=True, tunggu_aba=True),
            dict(kode="P3", judul="Giliran", giliran="Owner"),
            dict(kode="P4", judul="Darurat", urgent=True),
            dict(kode="P5", judul="Pekerjaan"),
        ]
        prod = [dict(kode=f"P{10+n}", judul="Selesai", dites=True, tanggal=f"2026-12-{n+1:02}")
                for n in range(8)]
        self.tulis("papan.json", dict(todo=todo, blocked=[dict(kode="P6", judul="Blokir")], prod=prod))
        self.tulis("agents.json", [dict(agent="C#1", brief="P5", cabang="codex/p5", judul="Pekerjaan",
                                       mulai=(KINI - timedelta(hours=1)).timestamp()),
                                  dict(agent="C#2", brief="P4", cabang="codex/p4", judul="Darurat",
                                       mulai=(KINI - timedelta(hours=1)).timestamp())])
        self.tulis("C1.json", dict(persen=82, langkah="3/4", sekarang="Menguji alur"))
        self.tulis("C2.json", dict(persen=67, langkah="2/3", sekarang="Tunggu PM"))
        (self.root / "laporan-C2.txt").write_text("Hasil: bertanya\n", encoding="utf-8")
        for nama, menit in (("C1.json", 30), ("C2.json", 31), ("laporan-C2.txt", 29)):
            cap = (KINI - timedelta(minutes=menit)).timestamp()
            os.utime(self.root / nama, (cap, cap))
        ci = {"codex/p5": {"status": "running", "run": 99, "duration": 3}}
        tasks, agents, hilang, _ = panel.lokal(self.root, self.root, self.root, KINI, ci)
        self.assertFalse(hilang)
        self.assertEqual(["active", "urgent", "owner", "todo", "held", "blocked"], [t["status"] for t in tasks[:6]])
        self.assertEqual(["P17", "P16", "P15", "P14", "P13"], [t["code"] for t in tasks[6:]])
        self.assertEqual(["waitingCI", "asking", "idle", "idle", "idle", "idle"], [a["status"] for a in agents])
        self.assertEqual([False, True, False, False, False, False], [a["stale"] for a in agents])
        self.assertEqual(99, agents[0]["ci"]["run"])
        self.assertEqual({"tasks": ["P3"], "main": [], "staging": ["P3"], "review": [], "questions": 1},
                         panel.perhatikan(tasks, agents))

    def test_enam_slot_tetap_ada_dan_agent_baru_memakai_laporan_sendiri(self):
        self.tulis("papan.json", {})
        agen_1 = dict(agent="C#1", judul="Siaga")
        self.tulis("agents.json", [agen_1])
        _, agents, hilang, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertEqual([f"C#{n}" for n in range(1, 7)], [a["code"] for a in agents])
        self.assertFalse(hilang)
        self.assertEqual("idle", agents[-1]["status"])
        self.assertIsNone(agents[-1]["task"])

        mulai = (KINI - timedelta(minutes=5)).timestamp()
        agen_7 = dict(agent="C#7", judul="Tugas uji", brief="P71", cabang="codex/p71", mulai=mulai)
        self.tulis("agents.json", [agen_1, agen_7])
        self.tulis("C7.json", dict(persen=42, langkah="2/5"))
        laporan = self.root / "laporan-C7.txt"
        laporan.write_text("Hasil: bertanya\n", encoding="utf-8")
        for path in (laporan, self.root / "C7.json"):
            os.utime(path, (KINI.timestamp(), KINI.timestamp()))
        _, agents, _, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertEqual("C#7", agents[-1]["code"])
        self.assertEqual("asking", agents[-1]["status"])
        self.assertEqual("P71", agents[-1]["task"])
        self.assertEqual(42, agents[-1]["progress"]["percent"])

    def test_pergantian_tugas_menolak_progres_dan_pertanyaan_lama(self):
        self.tulis("papan.json", {"todo": [{"kode": "P50"}, {"kode": "P72"}]})
        lama = (KINI - timedelta(minutes=2)).timestamp()
        baru = KINI.timestamp()
        agen = dict(agent="C#2", judul="Tugas awal", brief="P50", cabang="codex/p50", mulai=lama - 1)
        self.tulis("agents.json", [agen])
        self.tulis("C2.json", dict(persen=100, langkah="6/6", sekarang="Progres tugas awal"))
        progres = self.root / "C2.json"
        laporan = self.root / "laporan-C2.txt"
        laporan.write_text("Hasil: bertanya — Perlu keputusan PM.\n", encoding="utf-8")
        for path in (progres, laporan):
            os.utime(path, (lama, lama))

        def baca_agent():
            tasks, agents, _, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
            return agents[1], panel.perhatikan(tasks, agents)["questions"]

        lama_agent, pertanyaan = baca_agent()
        self.assertEqual(("P50", "asking", 100, 1),
                         (lama_agent["task"], lama_agent["status"], lama_agent["progress"]["percent"], pertanyaan))

        self.tulis("agents.json", [dict(agen, judul="Tugas baru", brief="P72", cabang="codex/p72", mulai=baru)])
        agent, pertanyaan = baca_agent()
        self.assertEqual("P72", agent["task"])
        self.assertIsNone(agent["progress"])
        self.assertFalse(agent["stale"])
        self.assertEqual(0, pertanyaan)

        self.tulis("C2.json", dict(persen=20, langkah="1/5", sekarang="Menguji panel baru"))
        os.utime(progres, (baru, baru))
        agent, pertanyaan = baca_agent()
        self.assertEqual((20, "1/5", "Menguji panel baru"),
                         tuple(agent["progress"][k] for k in ("percent", "step", "now")))
        self.assertEqual(0, pertanyaan)

        laporan.write_text("Hasil: bertanya. Perlu konfirmasi jadwal.\n", encoding="utf-8")
        os.utime(laporan, (baru, baru))
        agent, pertanyaan = baca_agent()
        self.assertEqual(("asking", 1), (agent["status"], pertanyaan))

        laporan.write_text("Hasil: selesai.\nCatatan: agent bertanya saat uji.\n", encoding="utf-8")
        os.utime(laporan, (baru, baru))
        self.assertEqual(0, baca_agent()[1])

        self.tulis("agents.json", [dict(agen, mulai=None)])
        self.assertIsNone(baca_agent()[0]["progress"])

    def test_antrean_kelompok_urut_mendesak_dan_mengecualikan_tugas_terisi(self):
        self.tulis("papan.json", {"todo": [
            dict(kode="P1", antre_sejak="2026-12-10T09:00:00+07:00"),
            dict(kode="P2", antre_sejak="2026-12-10T10:00:00+07:00", urgent=True),
            dict(kode="P3", antre_sejak="2026-12-10T08:00:00+07:00"),
            dict(kode="P4", antre_sejak="2026-12-09T08:00:00+07:00", urgent=True, tunggu_aba=True),
            dict(kode="P5", antre_sejak="2026-12-10T06:00:00+07:00", urgent=True),
            dict(kode="P6", antre_sejak="tidak valid"),
            dict(kode="P7"),
        ], "blocked": [dict(kode="P8", antre_sejak="2026-12-09T07:00:00+07:00")]})
        self.tulis("agents.json", [dict(agent="C#1", judul="Terisi", brief="P5", cabang="codex/p5")])
        tasks, _, _, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertEqual([("P2", "ready"), ("P3", "ready"), ("P1", "ready"), ("P6", "ready"),
                          ("P7", "ready"), ("P4", "draft")],
                         [(t["code"], t["queueStatus"]) for t in panel.antrean(tasks)])
        self.assertEqual(["P3", "P1", "P6", "P7"], [t["code"] for t in tasks if t["status"] == "todo"])
        self.assertEqual("urgent", next(t["status"] for t in tasks if t["code"] == "P2"))
        self.assertEqual("held", next(t["status"] for t in tasks if t["code"] == "P4"))
        self.assertFalse(panel.antrean([t for t in tasks if t["code"] in {"P5", "P8"}]))

    def test_antrean_lock_sejak_manual_blocked_dan_prioritas_opsional(self):
        awal = "2026-12-10T07:00:00+07:00"
        akhir = "2026-12-11T08:00:00+07:00"
        self.tulis("agents.json", [dict(agent="C#1", judul="Siaga"),
                                  dict(agent="C#6", judul="Siaga", prioritas="Alat PM")])
        self.tulis("papan.json", {"todo": [
            dict(kode="P1", antre_sejak=awal, menunggu_tugas=["P99"]),
            dict(kode="P2", antre_sejak=akhir, menunggu_tugas=["P99"], urgent=True, lock_sejak=awal),
            dict(kode="P3", antre_sejak=akhir, modul="Alat PM"),
            dict(kode="P4", antre_sejak=awal, tunggu_aba=True, menunggu_tugas=["P99"]),
        ], "blocked": [dict(kode="P5", menunggu_tugas=["P99"], tunggu_aba=True)]})
        tasks, agents, _, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        queue = panel.antrean(tasks)
        self.assertEqual([("P3", "ready"), ("P2", "waiting"), ("P1", "waiting"), ("P4", "draft")],
                         [(t["code"], t["queueStatus"]) for t in queue])
        self.assertEqual(awal, queue[1]["lockedSince"])
        self.assertEqual(akhir, queue[1]["queueSince"])
        self.assertIsNone(queue[-1]["lockedSince"])
        self.assertEqual("blocked", next(t["status"] for t in tasks if t["code"] == "P5"))
        self.assertNotIn("priority", agents[0])
        self.assertEqual("idle", agents[0]["status"])
        self.assertEqual("Alat PM", agents[5]["priority"])

    def test_status_bug_dan_draf(self):
        sejak = "2026-12-10T09:00:00+07:00"
        self.tulis("papan.json", {"todo": [
            dict(kode="BUG-1", jenis="bug"),
            dict(kode="BUG-2", jenis="bug", antre_sejak=sejak),
            dict(kode="BUG-3", jenis="bug", urgent=True),
            dict(kode="BUG-4", jenis="bug", urgent=True, antre_sejak=sejak),
            dict(kode="BUG-5", jenis="bug", judul="⏸ Tunggu"),
            dict(kode="BUG-6", jenis="bug", tunggu_aba=True, antre_sejak=sejak),
            dict(kode="BUG-7", jenis="bug", tahan_public=True),
            dict(kode="BUG-8", jenis="bug"),
        ]})
        self.tulis("agents.json", [dict(agent="C#1", brief="BUG-8", judul="Terisi", cabang="codex/bug-8")])
        tasks, _, hilang, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertFalse(hilang)
        self.assertEqual([
            ("BUG-4", "urgent", 1), ("BUG-3", "urgent", None), ("BUG-2", "todo", 2),
            ("BUG-8", "todo", None), ("BUG-5", "held", None), ("BUG-6", "held", None),
            ("BUG-7", "held", None), ("BUG-1", "backlog", None),
        ], [(t["code"], t["status"], t["queueRank"]) for t in tasks])
        self.assertEqual(["Menunggu LOCK Owner"] * 3,
                         [t["wait"] for t in tasks if t["status"] == "held"])

    def test_cabang_tanpa_commit_tetap_menunggu_di_kepala_main_dan_setelah_main_maju(self):
        self.mulai_git()
        self.git("branch", "codex/p49")
        self.tulis("agents.json", [])
        self.tulis("papan.json", {"todo": [dict(kode="P50", menunggu_tugas="P49")]})

        for posisi in ("kepala main", "main sudah maju"):
            with self.subTest(posisi=posisi):
                if posisi == "main sudah maju":
                    self.commit_uji("Kemajuan main")
                    self.git("update-ref", "refs/remotes/origin/main", "main")
                tasks, _, hilang, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
                self.assertFalse(hilang)
                self.assertEqual([("waiting", "Menunggu P49 digabung")], [(t["status"], t["wait"]) for t in tasks])

    def test_status_dan_antrean_pulih_saat_cabang_dependensi_digabung_no_ff(self):
        self.mulai_git()
        self.git("checkout", "-qb", "codex/p49")
        self.commit_uji("P49 contoh")
        self.git("checkout", "-q", "main")
        self.gabung_cabang_uji("codex/p49")
        sejak = "2026-12-10T09:00:00+07:00"
        self.tulis("agents.json", [])
        self.tulis("papan.json", {"todo": [
            dict(kode="P50", judul="⏸ Uji", tunggu_aba=True, menunggu_tugas=["P49"]),
            dict(kode="P51", antre_sejak=sejak, menunggu_tugas="p49"),
            dict(kode="P52", antre_sejak=sejak),
            dict(kode="BUG-1", jenis="bug"),
        ], "prod": [dict(kode="P10", dites=True)]})

        tasks, _, hilang, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertFalse(hilang)
        self.assertEqual(["todo", "waiting", "held", "backlog", "done"], [t["status"] for t in tasks])
        self.assertEqual([("P51", "Menunggu P49 digabung"), ("P50", "Menunggu LOCK Owner")],
                         [(t["code"], t["wait"]) for t in tasks if t["status"] in {"waiting", "held"}])
        self.assertEqual([("P52", "ready"), ("P51", "waiting"), ("P50", "draft")],
                         [(t["code"], t["queueStatus"]) for t in panel.antrean(tasks)])

        self.git("update-ref", "refs/remotes/origin/main", "main")
        tasks, _, hilang, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertFalse(hilang)
        self.assertEqual(["todo", "todo", "held", "backlog", "done"], [t["status"] for t in tasks])
        self.assertEqual([("P51", "ready"), ("P52", "ready"), ("P50", "draft")],
                         [(t["code"], t["queueStatus"]) for t in panel.antrean(tasks)])
        self.assertEqual("Menunggu LOCK Owner", next(t["wait"] for t in tasks if t["code"] == "P50"))

    def test_dependensi_memakai_riwayat_cabang_agent_dan_ref_remote_bug(self):
        self.mulai_git()
        self.git("checkout", "-qb", "codex/p49-review")
        self.commit_uji("P49 contoh")
        self.git("checkout", "-q", "main")
        self.gabung_cabang_uji("codex/p49-review")
        self.git("checkout", "-qb", "codex/bug-9")
        self.git("update-ref", "refs/remotes/origin/codex/bug-9", self.commit_uji("Bug contoh"))
        self.git("checkout", "-q", "main")
        self.gabung_cabang_uji("refs/remotes/origin/codex/bug-9")
        self.git("branch", "-d", "codex/bug-9")
        self.git("update-ref", "refs/remotes/origin/main", "main")
        (self.root / "docs/brief").mkdir()
        (self.root / "docs/brief/P49-uji.md").touch()
        self.tulis("agents.json", [dict(agent="C#1", judul="Siaga", sesi_cabang={"codex/p49-review": "sesi fiktif"})])
        self.tulis("papan.json", {"todo": [dict(kode="P50", judul="⏸ Tunggu", menunggu_tugas=["P49", "BUG-9"])]})
        tasks, _, hilang, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertFalse(hilang)
        self.assertEqual([("held", "Menunggu LOCK Owner")], [(t["status"], t["wait"]) for t in tasks])

    def test_dependensi_prod_dan_done_terpenuhi_kode_asing_tetap_tampil_maksimal_tiga(self):
        self.mulai_git()
        self.tulis("agents.json", [])
        self.tulis("papan.json", {"todo": [
            dict(kode="P50", menunggu_tugas=["P9", "P98", "P10", " P99 ", "p98", "P100", "P101", "P102"]),
            dict(kode="P51", menunggu_tugas="P9"),
        ], "prod": [dict(kode="P9"), dict(kode="P10", dites=True)]})
        tasks, _, hilang, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertFalse(hilang)
        self.assertEqual([("P9", "owner"), ("P51", "todo"), ("P50", "waiting"), ("P10", "done")],
                         [(t["code"], t["status"]) for t in tasks])
        self.assertEqual("Menunggu P98, P99, P100 +2 digabung", tasks[2]["wait"])

    def test_snapshot_dependensi_gagal_git_menampilkan_peringatan_tanpa_jatuh(self):
        self.tulis("agents.json", [])
        self.tulis("papan.json", {"todo": [dict(kode="P50", menunggu_tugas="P49"), dict(kode="P49")]})
        sumber = panel.Sumber(self.root, self.root, self.root)

        def periksa():
            data = sumber.snapshot()
            self.assertIn("referensi Git dependensi tugas", data["error"])
            self.assertEqual([("P49", "todo"), ("P50", "waiting")], [(t["code"], t["status"]) for t in data["tasks"]])
            self.assertEqual("Menunggu P49 digabung", data["tasks"][1]["wait"])

        with patch.object(sumber.gh, "ambil", return_value=([], {}, [])):
            periksa()
            self.mulai_git()
            periksa()
            self.git("checkout", "-qb", "codex/p49")
            self.commit_uji("P49 contoh")
            self.git("checkout", "-q", "main")
            self.gabung_cabang_uji("codex/p49")
            self.git("update-ref", "refs/remotes/origin/main", "main")
            run = subprocess.run
            for perintah in ("rev-list", "merge-base"):
                with self.subTest(perintah=perintah):
                    def git_gagal(args, **kwargs):
                        if args[3:4] == [perintah]:
                            return subprocess.CompletedProcess(args, 128, "", "Git gagal")
                        return run(args, **kwargs)

                    with patch.object(panel.subprocess, "run", side_effect=git_gagal):
                        periksa()
            data = sumber.snapshot()
            self.assertFalse(data["error"])
            self.assertEqual(["todo", "todo"], [t["status"] for t in data["tasks"]])

    def test_snapshot_backlog_memuat_modul_catatan_tanpa_kode_dan_tautan(self):
        self.backlog.write_text(HEADER_BACKLOG +
                                "| Ide contoh | CK | ide | | |\n"
                                "| Bug contoh | | bug | | |\n"
                                r"| Tugas \| pilihan | Alat PM | tugas | | Ditunda \| periksa lagi |" + "\n",
                                encoding="utf-8")
        self.tulis("agents.json", [])
        self.tulis("papan.json", {"todo": [{"kode": "P1"}]})
        sumber = panel.Sumber(self.root, self.root, self.root)
        dokumen = {"p1": {"brief": "https://example.invalid/p1"}}
        with (patch.object(sumber.gh, "ambil", return_value=([], {}, [])),
              patch.object(panel, "dokumen_terverifikasi", return_value=dokumen)):
            data = sumber.snapshot()
        self.assertFalse(data["error"])
        self.assertEqual(dokumen, data["documents"])
        backlog = [t for t in data["tasks"] if t["status"] == "backlog"]
        self.assertEqual([(None, "Ide contoh", "CK", ""), (None, "Bug contoh", "", ""),
                          (None, "Tugas | pilihan", "Alat Orchestrator", "Ditunda | periksa lagi")],
                         [(t["code"], t["title"], t["modul"], t["note"]) for t in backlog])

    def test_snapshot_tetap_tersedia_saat_backlog_hilang_atau_rusak(self):
        self.tulis("agents.json", [])
        self.tulis("papan.json", {"todo": [{"kode": "P1"}]})
        sumber = panel.Sumber(self.root, self.root, self.root)
        with patch.object(sumber.gh, "ambil", return_value=([], {}, [])):
            self.backlog.unlink()
            for isi in (None, b"\xff", b"Bukan tabel", (HEADER_BACKLOG + "| Baris rusak |\n").encode()):
                with self.subTest(isi=isi):
                    if isi is not None:
                        self.backlog.write_bytes(isi)
                    data = sumber.snapshot()
                    self.assertIn("backlog.md", data["error"])
                    self.assertEqual([("P1", "todo")], [(t["code"], t["status"]) for t in data["tasks"]])

    def test_p93_panel_memakai_label_panjang_untuk_model_pilihan(self):
        self.assertEqual(panel.model_agent({"model": "claude/claude-sonnet-5-5", "effort": "medium"}),
                         "Claude Sonnet 5.5 · Medium")
        self.assertEqual(panel.model_agent({"model": "claude/claude-haiku-5-5"}), "Claude Haiku 5.5 · High")
        self.assertEqual(panel.model_agent({"model": "gpt-6.3-astra"}), "GPT 6.3 Astra · High")
        self.assertEqual(panel.model_agent({"model": "gpt-6.2-sol", "effort": "xhigh"}), "GPT 6.2 Sol · Xhigh")

    def test_metadata_agent_dan_bukti_ci_cocok_dengan_head(self):
        self.tulis("papan.json", {"todo": [
            {"kode": "P1", "judul": "Tugas uji", "modul": "HRD"},
            {"kode": "P2", "judul": "Tugas lain", "modul": "Platform"},
        ], "epic": {"M4–M6": ["p1"]}})
        self.tulis("agents.json", [
            {"agent": "C#1", "brief": "P1", "judul": "Tugas uji", "cabang": "codex/p1", "effort": ""},
            {"agent": "C#2", "brief": "P2", "judul": "Tugas lain", "cabang": "codex/p2", "effort": "medium"},
        ])
        bukti = dict(git=lambda *args: "kepala", kepala_cabang=lambda *_: "kepala", log=[])
        ci = {"status": "pass", "run": 1, "duration": 5, "headSha": "lama", "simbol": "✅"}
        with patch.object(panel, "bukti_kartu", return_value=bukti):
            _, agents, _, _ = panel.lokal(self.root, self.root, self.root, KINI, {"codex/p1": ci})
            self.assertEqual(("GPT 6.2 Sol · High", "HRD", "M4–M6"),
                             tuple(agents[0][k] for k in ("model", "modul", "epic")))
            self.assertEqual("GPT 6.2 Sol · Medium", agents[1]["model"])
            self.assertEqual("pending", agents[0]["stages"]["ci"])
            ci = dict(ci, headSha="kepala")
            tasks, agents, _, _ = panel.lokal(self.root, self.root, self.root, KINI, {"codex/p1": ci})
            self.assertEqual("pass", agents[0]["stages"]["ci"])
            self.assertEqual("review", agents[0]["notice"])
            self.assertEqual("done", agents[0]["status"])
            self.assertEqual("pm", tasks[0]["status"])
            self.assertEqual(("HRD", "M4–M6"), (tasks[0]["modul"], tasks[0]["epic"]))
            self.assertEqual("", tasks[1]["epic"])

    def test_tertahan_valid_dan_diabaikan_saat_sudah_masuk_main(self):
        self.tulis("agents.json", [dict(agent="C#1", brief="P81", cabang="codex/p81", judul="Tugas contoh")])
        bukti = dict(git=lambda *_: "kepala", kepala_cabang=lambda *_: "kepala", log=[])
        tahan = dict(alasan="Tunggu hasil tinjauan", sejak="2026-12-13 06:12")
        hasil = dict(reason=tahan["alasan"], since="2026-12-13T06:12:00+07:00")

        def agent():
            return panel.lokal(self.root, self.root, self.root, KINI, {})[1][0]

        with patch.object(panel, "bukti_kartu", return_value=bukti):
            for nilai in (None, [], "teks", {}, {"sejak": tahan["sejak"]}, dict(tahan, alasan=" "),
                          dict(tahan, sejak=612), dict(tahan, sejak="2026-02-30 06:12"), tahan):
                with self.subTest(nilai=nilai):
                    self.tulis("papan.json", {"todo": [{"kode": "P81", "tertahan": nilai}]})
                    self.assertEqual(hasil if nilai == tahan else None, agent().get("held"))

            bukti.update(log=[("gabung", "Gabung P81: Tugas contoh")],
                         pilih_main=lambda *_: None)
            sedang_ci_main = agent()
            self.assertEqual("running", sedang_ci_main["stages"]["main"])
            self.assertEqual("main_pending", sedang_ci_main["notice"])
            self.assertNotIn("held", sedang_ci_main)

            bukti.update(pilih_main=lambda *_: {"status": "completed", "conclusion": "success"},
                         leluhur=lambda *_: True, migrasi=[{"status": "completed", "conclusion": "success",
                                                            "headSha": "gabung"}])
            menunggu_owner = agent()
            self.assertEqual("pass", menunggu_owner["stages"]["main"])
            self.assertEqual("staging", menunggu_owner["notice"])
            self.assertNotIn("held", menunggu_owner)

    def test_gerakan_agent_selesai_memakai_sumber_terbaru_dan_batas_menit(self):
        mulai = (KINI - timedelta(minutes=90)).timestamp()
        self.tulis("papan.json", {"todo": [{"kode": "P81"}]})
        self.tulis("agents.json", [dict(agent="C#1", brief="P81", cabang="codex/p81", judul="Tugas contoh", mulai=mulai)])
        bukti = dict(git=lambda *_: "kepala", kepala_cabang=lambda *_: "kepala", log=[])
        ci = dict(status="pass", run=123, duration=5, headSha="kepala", simbol="✅")

        def agent(run):
            return panel.lokal(self.root, self.root, self.root, KINI, {"codex/p81": run} if run else {})[1][0]

        with patch.object(panel, "bukti_kartu", return_value=bukti):
            self.assertEqual(("ci_start", 90), (agent(None)["notice"], agent(None)["quietMinutes"]))
            self.tulis("C1.json", {"persen": 100, "langkah": "6/6"})
            laporan = self.root / "laporan-C1.txt"
            laporan.write_text("Hasil: selesai\n", encoding="utf-8")
            for progres, lapor, tes_ci, hasil in ((30, 41, 51, 30), (41, 30, 51, 30),
                                                    (41, 51, 30, 30), (31, 41, 51, 31)):
                with self.subTest(progres=progres, laporan=lapor, ci=tes_ci):
                    for path, menit in ((self.root / "C1.json", progres), (laporan, lapor)):
                        cap = (KINI - timedelta(minutes=menit)).timestamp()
                        os.utime(path, (cap, cap))
                    info = agent(dict(ci, completedAt=(KINI - timedelta(minutes=tes_ci)).isoformat()))
                    self.assertEqual(("done", "review", hasil, False),
                                     (info["status"], info["notice"], info["quietMinutes"], info["stale"]))
            for status, simbol in (("running", "⏳"), ("queued", "⏳")):
                info = agent(dict(ci, status=status, simbol=simbol))
                self.assertEqual(("waitingCI", "ci_pending", True), (info["status"], info["notice"], info["stale"]))
                self.assertNotIn("quietMinutes", info)

    def test_gerakan_ci_memakai_percobaan_yang_terakhir_selesai(self):
        run = dict(databaseId=7, workflowName="CI", status="completed", conclusion="success", attempt=2,
                   headBranch="codex/p81", createdAt="2026-12-11T06:00:00Z", updatedAt="2026-12-11T06:55:00Z")
        terbaru = dict(run, databaseId=8, attempt=1, createdAt="2026-12-11T06:10:00Z", updatedAt="2026-12-11T06:25:00Z")
        with (patch.object(panel, "repo_github", return_value="contoh/panel"),
              patch.object(panel, "github", return_value=[run, terbaru]),
              patch.object(panel, "ambil_job", return_value=([], True))):
            _, ci, _ = panel.SumberGitHub(self.root).ambil(KINI, [])
        self.assertEqual(8, ci["codex/p81"]["run"])
        self.assertEqual("2026-12-11T06:55:00+00:00", ci["codex/p81"]["completedAt"])

    def test_agent_aktif_tidak_basi(self):
        sesi = "00000000-0000-4000-8000-000000000001"
        self.tulis("agents.json", [dict(agent="C#1", brief="P5", cabang="codex/p5", sesi=sesi, judul="Fiktif",
                                             mulai=(KINI - timedelta(hours=2)).timestamp())])
        self.tulis("papan.json", {})
        self.tulis("C1.json", {"persen": 5, "langkah": "1/2"})
        cap = (KINI - timedelta(hours=1)).timestamp()
        os.utime(self.root / "C1.json", (cap, cap))
        proses = subprocess.CompletedProcess([], 0, stdout=f"/usr/bin/codex exec resume {sesi} perintah\n")
        with patch.object(panel.subprocess, "run", return_value=proses):
            _, agents, _, _ = panel.lokal(self.root, self.root, self.root, KINI, {})
        self.assertEqual("working", agents[0]["status"])
        self.assertEqual(5, agents[0]["progress"]["percent"])
        self.assertFalse(agents[0]["stale"])

    def test_sumber_git_github_menyaring_actor_runner_dan_email(self):
        identitas = "aktor-privat-fiktif"
        surel = "uji" + chr(64) + "contoh.invalid"
        self.tulis("papan.json", {"todo": [{"kode": "P1", "judul": "Tugas " + surel}]})
        self.tulis("agents.json", [])
        run = {"databaseId": 7, "attempt": 2, "startedAt": "2026-12-11T06:05:00Z",
               "createdAt": "2026-12-11T06:00:00Z", "updatedAt": "2026-12-11T06:35:00Z",
               "headBranch": "codex/p1", "status": "completed", "conclusion": "success",
               "displayTitle": "Perbaikan P1 " + surel, "actor": {"login": identitas}}
        job = {"id": 3, "name": "Uji " + surel, "status": "completed", "conclusion": "success",
               "started_at": "2026-12-11T06:05:00Z", "completed_at": "2026-12-11T06:35:00Z",
               "labels": ["ubuntu-latest"], "runner_name": identitas}
        laptop = dict(job, id=4, name="Job laptop", labels=["self-hosted"])
        dengan_remote = subprocess.CompletedProcess([], 0, stdout="git@github.com:contoh/panel.git\n")
        with patch.object(panel.subprocess, "run", return_value=dengan_remote), patch.object(
            panel, "github", side_effect=[[run], [run], [{"jobs": [job]}, {"jobs": [laptop]}]]
        ) as gh:
            sumber = panel.SumberGitHub(self.root)
            jobs, ci, _ = sumber.ambil(KINI, [])
            self.assertEqual("contoh/panel", gh.call_args_list[0].args[3])
        tasks, agents, _, _ = panel.lokal(self.root, self.root, self.root, KINI, ci)
        rows, _ = panel.lajur(jobs, KINI, {"p1": tasks[0]["title"]}, [])
        self.assertEqual(1, len(rows))
        self.assertEqual((30, 5, 7), (rows[0]["duration"], rows[0]["wait"], rows[0]["run"]))
        keluar = json.dumps((rows, tasks, agents))
        self.assertNotIn(identitas, keluar)
        self.assertNotIn(surel, keluar)
        self.assertIn("[disamarkan]", keluar)

    def test_bukti_browser_memakai_percobaan_run_yang_tepat(self):
        sumber = panel.SumberGitHub(self.root)
        run = dict(databaseId=7, attempt=2, status="completed")
        data = {"jobs": [{"steps": [{"name": "Uji browser", "conclusion": "success"}]}]}
        with patch.object(panel, "repo_github", return_value="contoh/panel"), patch.object(
            panel, "github", return_value=data
        ) as gh:
            self.assertTrue(sumber.bukti_browser(run))
            self.assertTrue(sumber.bukti_browser(run))
            gh.assert_called_once_with("run", "view", "7", "-R", "contoh/panel",
                                       "--attempt", "2", "--json", "jobs")

    def test_snapshot_cache_dan_pulih_dari_galat(self):
        self.tulis("agents.json", [])
        self.tulis("papan.json", {})
        sumber = panel.Sumber(self.root, self.root, self.root)
        with patch.object(sumber.gh, "ambil", side_effect=[
            ([], {}, []), panel.GitHubGagal("limit"), ([], {}, [])
        ]) as gh:
            awal = sumber.snapshot()
            self.assertFalse(awal["example"])
            self.assertTrue(awal["updatedAt"])
            self.assertEqual(awal["updatedAt"], sumber.snapshot()["updatedAt"])
            self.assertEqual(1, gh.call_count)
            sumber.kedaluwarsa = 0
            galat = sumber.snapshot()
            self.assertIn("Batas permintaan API", galat["error"])
            self.assertEqual(awal["updatedAt"], galat["updatedAt"])
            sumber.kedaluwarsa = 0
            self.assertFalse(sumber.snapshot()["error"])

    def test_gh_belum_login_dan_batas_api_tanpa_stderr_mentah(self):
        for pesan, kode in (("run gh auth login", "login"), ("HTTP 403: API rate limit exceeded", "limit")):
            proses = subprocess.CompletedProcess([], 1, stdout="", stderr=pesan)
            with patch.object(panel.subprocess, "run", return_value=proses):
                with self.assertRaisesRegex(panel.GitHubGagal, f"^{kode}$"):
                    panel.github("run", "list")


class ServerTest(unittest.TestCase):
    def test_loopback_host_status_dan_rute_baca(self):
        with panel.server_panel(0, panel.snapshot_contoh) as server:
            saya = threading.Thread(target=server.serve_forever)
            saya.start()
            self.addCleanup(saya.join)
            self.addCleanup(server.shutdown)
            self.assertEqual("127.0.0.1", server.server_address[0])
            conn = HTTPConnection(*server.server_address, timeout=3)
            self.addCleanup(conn.close)
            conn.request("GET", "/")
            with conn.getresponse() as respons:
                self.assertIn(b"<title>Monitoring Dashboard</title>", respons.read())
            conn.request("GET", "/geist.woff2")
            with conn.getresponse() as respons:
                self.assertEqual("font/woff2", respons.getheader("Content-Type"))
                self.assertEqual(b"wOF2", respons.read()[:4])
            conn.request("GET", "/api/data")
            respons = conn.getresponse()
            self.assertEqual(200, respons.status)
            self.assertTrue(json.loads(respons.read())["example"])
            conn.request("GET", "/api/data", headers={"Host": "contoh.invalid"})
            with conn.getresponse() as respons:
                self.assertEqual(403, respons.status)
            conn.request("GET", "/contoh.json")
            with conn.getresponse() as respons:
                self.assertEqual(404, respons.status)


if __name__ == "__main__":
    unittest.main()

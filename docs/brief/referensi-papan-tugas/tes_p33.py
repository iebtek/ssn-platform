"""Regresi pemilik brief dengan cabang yang dipakai kembali."""
from datetime import datetime, timedelta
import json
from os import terminal_size, utime
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import ringkas_pm
from tes_p21i import papan, panel, run

AGENT = dict(agent="C#3", brief="docs/brief/P32-revisi.md", cabang="codex/p30",
             judul="Tugas P32", sesi="sesi-uji", awal="dasar")


def render(daftar, papan_uji, berkas, lebar):
    kini = datetime.now(panel.WIB)
    def git_uji(*args):
        if "rev-list" in args and args[-1] == "origin/main..origin/codex/p30":
            return "1"
        return "sha-p30" if args[-1] in ("origin/codex/p30", "refs/remotes/origin/codex/p30") else ""

    panel._cache.clear()
    try:
        with patch.multiple(
            panel, DAFTAR=str(daftar), PAPAN=str(papan_uji), cabang_agent=lambda a: a["cabang"],
            daftar_brief=lambda: berkas, proses_codex=lambda: "codex exec resume sesi-uji",
            berkas_sesi=lambda _: "sesi-uji", keadaan=lambda _: dict(
                mulai=kini.isoformat(), terakhir=kini.timestamp(), perintah="rg uji",
            ),
            log_main=lambda: [], ci_main=lambda: [], ci_laptop=lambda: ([], {}, [], []),
            bagian_ci=lambda *a, **kw: [""], cabang_ongoing=lambda: {"codex/p30": ("sha-p30", 1)},
            kepala_cabang=lambda cabang, *_: "sha-p30" if cabang == "codex/p30" else "",
            sh=git_uji,
            ci_info=lambda cabang: ("✅", None) if cabang == "codex/p30" else ("–", None),
            gh_limpah=lambda: (False, None), tugas_ok=lambda: set(), tugas_prod=lambda: {},
            simpan_status_agent_papan=lambda _: None, tanda_cek_pm=lambda _: "Orchestrator Checkpoint",
        ), patch.object(panel.shutil, "get_terminal_size", return_value=terminal_size((lebar, 49))), patch.object(
            panel.pantau_agent, "status_agent", return_value=("BEKERJA", None)
        ):
            return panel.ANSI.sub("", panel.tampil())
    finally:
        panel._cache.clear()


class BriefAgentTest(unittest.TestCase):
    def test_checkpoint_terminal_label_dan_warna(self):
        kini = datetime(2026, 12, 12, 14, tzinfo=panel.WIB)
        with TemporaryDirectory() as tmp, patch.object(panel, "PROGRES", tmp):
            self.assertEqual("Orchestrator Checkpoint —", panel.tanda_cek_pm(kini))
            path = Path(tmp) / "pm-cek.txt"
            path.write_text("13:00", encoding="utf-8")
            for umur, warna in ((35, panel.HIJAU), (36, panel.KUNING),
                                (60, panel.KUNING), (61, panel.MERAH)):
                with self.subTest(umur=umur):
                    cap = (kini - timedelta(minutes=umur)).timestamp()
                    utime(path, (cap, cap))
                    hasil = panel.tanda_cek_pm(kini)
                    self.assertIn(warna, hasil)
                    self.assertIn("Orchestrator Checkpoint 13:00", hasil)
                    self.assertIn("✓" if umur <= 35 else f"⚠ sudah {umur} mnt", hasil)

    def test_brief_dan_cadangan_cabang(self):
        dikenal = {kode.lower(): kode for kode in ("P30", "P32", "BUG-13", "P14c-1")}
        for brief, kode in [
            ("docs/brief/P32-revisi.md", "P32"),
            ("p32", "P32"),
            ("P30", "P30"),
            ("docs/brief/bug/BUG-13-uji.md", "BUG-13"),
            ("docs/brief/P14c-1-uji.md", "P14c-1"),
            ("", "P30"),
            ("docs/brief/P99-tidak-dikenal.md", "P30"),
        ]:
            with self.subTest(brief=brief):
                self.assertEqual(panel.pantau_agent.kode_tugas_agent(dict(AGENT, brief=brief), dikenal), kode)

    def test_panel_dan_papan_memakai_brief_walau_cabang_sama(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "agents.json").write_text(json.dumps([AGENT]))
            (root / "papan.json").write_text(json.dumps(dict(todo=[
                dict(kode="P30", agent="C#3"), dict(kode="P32", agent="C#3"),
            ])))
            (root / "tugas-ok.json").write_text("[]")
            berkas = [dict(kode=kode, judul=f"Tugas {kode}", path=None) for kode in ("P30", "P32")]
            sempit = render(root / "agents.json", root / "papan.json", berkas, 100)
            self.assertIn("● working", sempit)
            self.assertIn("P32 Tugas P32", sempit)
            self.assertNotIn("No open tasks", sempit)
            lebar = render(root / "agents.json", root / "papan.json", berkas, 188)
            ongoing = lebar.split("ONGOING TASK", 1)[1].split("PAPAN", 1)[0]
            p32 = next(b for b in ongoing.splitlines() if "Tugas P32" in b)
            self.assertIn("C#3", p32)
            self.assertIn("✓Psh", p32)
            self.assertIn("✓CI", p32)
            p30 = next(b for b in ongoing.splitlines() if "Tugas P30" in b)
            self.assertNotIn("C#3", p30)
            sumber = papan.Sumber(root, root)
            with patch.object(papan, "git", return_value="codex/p30"), patch.multiple(
                panel, proses_codex=lambda: None, mulai_cabang=lambda *_: False,
            ):
                sumber.baca()
                kolom, _ = sumber.kolom(datetime.now(panel.WIB))
            self.assertEqual([(a["brief"], a["cabang"]) for a in sumber.agents], [("P32", "codex/p30")])
            self.assertIn("C#3", str(kolom[2][0].isi))
            self.assertNotIn("C#3", str(kolom[1][0].isi))

    def test_enam_kotak_tanpa_label_chat(self):
        kini = datetime.now(panel.WIB)
        a = dict(AGENT, chat="orchestrator#1", modul="Finance")
        t = dict(kode="P32", judul="Tugas aktif", path=None)
        antre = dict(kode="P33", judul="Tugas antre", chat="orchestrator#1", antre_sejak=kini.isoformat())
        agen = {"P32": a}
        keadaan = {"C#3": {"tanya_pm": True}}
        with patch.multiple(panel, log_main=lambda: [], cabang_ongoing=lambda: {}):
            for W, jumlah in ((188, [3, 3]), (100, [2, 2, 2]), (24, [1] * 6)):
                with self.subTest(W=W):
                    baris = panel.kotak_para_agent(W, agen, keadaan, [t], set(), {}, {}, 0)
                    kepala = [b for b in baris if "┌─ C#" in panel.ANSI.sub("", b)]
                    self.assertEqual(jumlah, [panel.ANSI.sub("", b).count("┌─ C#") for b in kepala])
                    self.assertTrue(all(panel.lebar(b) == W for b in baris))
                    self.assertIn("Siaga", "\n".join(baris))
                    self.assertNotIn("orchestrator#1", "\n".join(baris))
            nama = [f"C#{n}" for n in range(1, 8)]
            tambahan = panel.kotak_para_agent(188, agen, keadaan, [t], set(), {}, {}, 0, nama)
            self.assertIn("C#7", "\n".join(tambahan))
            self.assertTrue(all(panel.lebar(b) == 188 for b in tambahan))
            baris, _ = panel.isi_antrean_agent([(antre, kini.timestamp())], kini, 70)
            ongoing = panel.kotak_ongoing(188, kini, {}, agen, [t], set(), {}, {}, 0)
            self.assertIn("Tugas antre", "\n".join(baris))
            self.assertIn("Finance", "\n".join(ongoing))
            self.assertNotIn("orchestrator#1", "\n".join(baris + ongoing))

    def test_cek_pm_mencari_gabungan_brief_bukan_cabang(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            papan_uji = dict(todo=[dict(kode=k) for k in ("P30", "P32")])
            (root / "papan.json").write_text(json.dumps(papan_uji))
            log = [("sha32", "Gabung P32"), ("sha30", "Gabung P30")]
            data = [run("sha32"), run("sha30", "failure")]
            with patch.multiple(ringkas_pm.pantau, ALAT=root, REPO=root), patch.object(
                ringkas_pm, "muat_panel", return_value=panel
            ), patch.multiple(panel, baca_log_main=lambda: log, ci_main=lambda: data, leluhur=lambda a, b: a == b):
                hasil, _ = ringkas_pm.main_per_tugas([AGENT])
            self.assertEqual(hasil, {"C#3": "✓"})

    def test_papan_membaca_tugas_agent_keempat_dan_label_epic(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            agen = dict(AGENT, agent="C#4")
            (root / "agents.json").write_text(json.dumps([agen]))
            (root / "papan.json").write_text(json.dumps(dict(todo=[dict(kode="P32")], epic={"Uji": ["P32"]})))
            (root / "tugas-ok.json").write_text("[]")
            sumber = papan.Sumber(root, root)
            with patch.object(papan, "git", return_value="codex/p30"):
                sumber.baca()
            self.assertEqual([("C#4", "P32")], [(a["agent"], a["brief"]) for a in sumber.agents])
            self.assertEqual("Uji", sumber.info("P32")["epic"])


if __name__ == "__main__":
    unittest.main()

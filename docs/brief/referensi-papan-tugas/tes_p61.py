"""Regresi AGENT QUEUE dengan data tiruan, tanpa proses luar."""
from datetime import datetime, timedelta
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch


def muat_panel(path):
    spec = importlib.util.spec_from_file_location("panel_p61", path)
    panel = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(panel)
    return panel


panel = muat_panel(Path(__file__).with_name("pantau-codex.py"))
kini = datetime(2026, 12, 11, 9, tzinfo=panel.WIB)


def tugas(kode, judul, menit, **aturan):
    return dict(kode=kode, judul=judul, antre_sejak=(kini - timedelta(minutes=menit)).isoformat(), **aturan)


siap = [
    tugas("P-UJI-A", "Siap biasa", 20),
    tugas("P-UJI-B", "Siap urgent", 10, urgent=True),
]
tertahan = [
    tugas("P-UJI-C", "Tertahan biasa", 50, tunggu_aba=True),
    tugas("P-UJI-D", "Tertahan urgent", 40, urgent=True, tunggu_aba=True),
]


def kotak_antrean(todo, panel_uji=panel):
    lebar = 151
    with patch.multiple(panel_uji, tanda_cek_pm=lambda _: "", ci_penuh=lambda *_: [], kotak_ongoing=lambda *_: []):
        layar = panel_uji.render_penuh(lebar, kini, {"todo": todo}, len(todo), 0, {}, {}, [], set(), {},
                                       ([], {}, [], []), 1800)
    kiri, _ = panel_uji.lebar_kolom(lebar, 2)
    baris = panel_uji.ANSI.sub("", layar).splitlines()
    awal = next(i for i, b in enumerate(baris) if "AGENT QUEUE" in b)
    akhir = next(i for i in range(awal + 1, len(baris)) if baris[i].startswith("└"))
    return [b[:kiri] for b in baris[awal:akhir + 1]]


class AntreanTest(unittest.TestCase):
    def test_campuran_mendahulukan_siap_dan_membagi_jumlah(self):
        baris = kotak_antrean(tertahan + siap)
        self.assertIn("2 To Do · 2 Menunggu aba-aba", baris[0])
        self.assertIn("1! P-UJI-B", baris[1])
        self.assertIn("2  P-UJI-A", baris[2])
        self.assertIn("3  P-UJI-D", baris[3])
        self.assertIn("4  P-UJI-C", baris[4])
        self.assertTrue(baris[3].endswith("tunggu aba-aba Owner │"))
        self.assertNotIn("40 mnt", baris[3])
        self.assertIn("Nomor 1 jalan begitu ada agent kosong.", baris[-2])

    def test_semua_tertahan_menunggu_owner(self):
        baris = kotak_antrean(tertahan)
        self.assertIn("0 To Do · 2 Menunggu aba-aba", baris[0])
        self.assertIn("Menunggu aba-aba Owner.", baris[-2])
        self.assertNotIn("agent kosong", "\n".join(baris))

    def test_tanpa_tunggu_aba_hanya_to_do(self):
        baris = kotak_antrean(siap)
        self.assertRegex(baris[0], r"^┌─ AGENT QUEUE ─+ 2 To Do ┐$")
        self.assertRegex(baris[1], r"^│ 1! P-UJI-B +Siap urgent +10 mnt │$")
        self.assertRegex(baris[2], r"^│ 2  P-UJI-A +Siap biasa +20 mnt │$")
        self.assertIn("Nomor 1 jalan begitu ada agent kosong.", baris[-2])
        self.assertIn("Empty", kotak_antrean([])[1])

    def test_urutan_waktu_di_dalam_prioritas_dan_empat_baris(self):
        todo = [
            tugas("P-UJI-E", "Siap paling awal", 30),
            tugas("P-UJI-F", "Tertahan paling awal", 60, tunggu_aba=True),
            *siap, *tertahan,
        ]
        self.assertEqual([t["kode"] for t, _ in panel.antrean_agent(todo, set(), set())],
                         ["P-UJI-B", "P-UJI-E", "P-UJI-A", "P-UJI-D", "P-UJI-F", "P-UJI-C"])
        baris = kotak_antrean(todo)
        self.assertIn("3 To Do · 3 Menunggu aba-aba", baris[0])
        self.assertIn("+2 more", baris[5])
        self.assertNotIn("P-UJI-F", "\n".join(baris))


if __name__ == "__main__":
    unittest.main()

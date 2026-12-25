"""P152: model penjawab per worker dari catatan magpie sintetis."""
from datetime import datetime, timedelta, timezone
import csv
import importlib.util
import io
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch

import pantau_agent as alat
import status_model

spec = importlib.util.spec_from_file_location("web_p152", Path(__file__).with_name("web-runner-ci.py"))
web = importlib.util.module_from_spec(spec)
spec.loader.exec_module(web)

KINI = datetime(2026, 12, 25, 12, tzinfo=timezone.utc)
SESI = "00000000-0000-4000-8000-000000000152"
SESI_LAIN = "00000000-0000-4000-8000-000000000999"
AGEN = {"agent": "C#2", "judul": "Uji", "cabang": "codex/p152", "sesi": SESI, "effort": "medium"}


def baris(served, menit=1, **ubah):
    return {"time": (KINI - timedelta(minutes=menit)).isoformat(), "agent": "codex", "session": SESI,
            "requested_model": "codex/gpt-6.2-sol", "served_model": served, "status": "200",
            "error": "false", "rejected": "false", "kind": "", "output_tokens": "10", **ubah}


def baca(*rows):
    return status_model.pemakaian_worker(rows, [SESI], KINI)


def label(served, **agen):
    return alat.penjawab_agen(dict(AGEN, **agen), baca(baris(served)))


class ModelPenjawabTest(unittest.TestCase):
    def test_nama_tiap_model_dan_cadangan(self):
        self.assertEqual(label("gpt-6.2-sol"), "GPT 6.2 Sol")
        self.assertEqual(label("claude-sonnet-5-6"), "Claude Sonnet 5.6 (cadangan)")
        self.assertEqual(label("gemini-helium"), "Gemini Helium (cadangan)")

    def test_di_luar_rantai_kecuali_memang_diminta(self):
        self.assertEqual(label("claude-haiku-5-5"), "⚠ Claude Haiku 5.5 (di luar rantai)")
        self.assertEqual(label("claude-haiku-5-5-20261001", model="claude/claude-haiku-5-5"),
                         "Claude Haiku 5.5-20261001")
        riwayat = web.riwayat_model(AGEN, baca(baris("claude-haiku-5-5", 3), baris("gpt-6.2-sol")))
        self.assertEqual([r["outside"] for r in riwayat], [True, False])

    def test_terbaru_berhasil_menang_dan_riwayat_dijumlah(self):
        hasil = baca(baris("gpt-6.2-sol", 9), baris("claude-sonnet-5-6", 5), baris("claude-sonnet-5-6", 4),
                     baris("gemini-helium", 1, status="500"), baris("gemini-helium", 1, error="true"))
        self.assertEqual(hasil[SESI], {"terakhir": "claude-sonnet-5-6",
                                       "riwayat": {"gpt-6.2-sol": [1, 10], "claude-sonnet-5-6": [2, 20]}})

    def test_pemeriksa_izin_sesi_lain_dan_data_rusak_diabaikan(self):
        self.assertEqual(baca(
            baris("claude-haiku-5-5", kind="guardian"),
            baris("claude-haiku-5-5", requested_model="codex/codex-auto-review"),
            baris("claude-haiku-5-5", session=SESI_LAIN),
            baris("claude-haiku-5-5", time="rusak"),
            baris("nama@contoh"),
            {},
        ), {})

    def test_kosong_dan_basi_menampilkan_model_diminta(self):
        for pemakaian in ({}, baca(), baca(baris("claude-sonnet-5-6", 121))):
            self.assertEqual(alat.label_model_agen(AGEN, pemakaian), "GPT 6.2 Sol (belum terbukti)·M")
        self.assertEqual(web.model_agent(AGEN, {}), "GPT 6.2 Sol (belum terbukti) · Medium")

    def test_magpie_gagal_atau_csv_rusak_tidak_menjatuhkan_panel(self):
        for efek in (OSError(), subprocess.TimeoutExpired("magpie", 8), ["a\n" + "x" * (csv.field_size_limit() + 1)]):
            with patch.object(status_model, "perintah", side_effect=efek):
                self.assertEqual(status_model.status_worker([AGEN]), {})

    def test_membaca_csv_hanya_bila_ada_sesi_worker(self):
        with patch.object(status_model, "perintah") as perintah:
            self.assertEqual(status_model.status_worker([dict(AGEN, judul="Siaga"), {}]), {})
        perintah.assert_not_called()
        teks = io.StringIO()
        penulis = csv.DictWriter(teks, baris("").keys())
        penulis.writeheader()
        penulis.writerow(baris("gemini-helium"))
        with patch.object(status_model, "perintah", return_value=teks.getvalue()):
            self.assertEqual(status_model.status_worker([AGEN], KINI)[SESI]["terakhir"], "gemini-helium")


class PonytailBawaanTest(unittest.TestCase):
    def test_tugas_baru_dan_lanjutan_menyala_tanpa_opsi(self):
        for argumen, fungsi in ((["siapkan-tugas", "C#2", "P152", "b.md", "Judul", "PM"], "siapkan_tugas"),
                                (["lanjut-tugas", "C#2", "Pesan"], "lanjut_tugas")):
            for opsi, harapan in (([], True), (["--tanpa-ponytail"], False)):
                with patch.object(alat.sys, "argv", ["alat", *argumen, *opsi]), \
                        patch.object(alat, "nama_agen", str), patch.object(alat, "PROGRES"), \
                        patch.object(alat, fungsi, return_value=0) as jalankan:
                    alat.main()
                self.assertIs(jalankan.call_args.args[0].ponytail, harapan)


if __name__ == "__main__":
    unittest.main()

import csv
import io
import json
from pathlib import Path
from datetime import datetime, timedelta, timezone
import tempfile
import unittest
from unittest.mock import patch
from uuid import UUID

import status_model as model

KINI = datetime(2026, 12, 12, 8, tzinfo=timezone.utc)
SESI = UUID(int=1)


def row(menit, served, **lain):
    return dict(agent="claude", session=str(SESI), requested_model="claude-sonnet-5-5",
                served_model=served, kind="", status="200", time=(KINI + timedelta(minutes=menit)).isoformat()) | lain


def kuota(used, **lain):
    return dict(kind="subscription", provider="claude", readAt=KINI.isoformat(),
                windows=[dict(used=used, resetsAt=(KINI + timedelta(hours=1)).isoformat())]) | lain


class ModelTest(unittest.TestCase):
    def test_transisi_riwayat_astra(self):
        backup = row(-10, "codex/gpt-6.2-astra")
        hasil = model.simpulkan([backup], [kuota(100)], SESI, KINI)
        self.assertEqual("backup", hasil["state"])
        self.assertIn("GPT-6.2-Astra pukul 14.50 WIB", model.pesan(hasil)[1])
        hasil = model.simpulkan([backup], [kuota(90)], SESI, KINI)
        self.assertEqual("pending", hasil["state"])
        self.assertIn("GPT-6.2-Astra", model.pesan(hasil)[1])
        hasil = model.simpulkan([row(-1, "claude-sonnet-5-5"), backup], [kuota(90)], SESI, KINI)
        self.assertEqual("recovered", hasil["state"])
        self.assertEqual("astra", hasil["fallbackModel"])
        self.assertIn("14.59 WIB", model.pesan(hasil)[1])

    def test_bukti_tidak_relevan_dan_basi(self):
        data = [row(-1, "gpt-6.2-astra", session=str(UUID(int=2))),
                row(-2, "gpt-6.2-astra", status="429"),
                row(-3, "gpt-6.2-astra", requested_model="claude-haiku-4-5"),
                row(-121, "gpt-6.2-astra"), row(1, "gpt-6.2-astra")]
        hasil = model.simpulkan(data, [kuota(100)], SESI, KINI)
        self.assertEqual("unknown", hasil["state"])
        self.assertEqual("exhausted", hasil["quota"])

    def test_reset_lewat_tanpa_pembacaan_baru(self):
        k = kuota(100, windows=[dict(used=100, resetsAt=KINI.isoformat())])
        hasil = model.simpulkan([row(-10, "gpt-6.2-astra")], [k], SESI, KINI)
        self.assertEqual("backup", hasil["state"])
        self.assertIsNone(hasil["quota"])

    def test_sonnet_tanpa_fallback_dan_data_silang(self):
        sonnet = row(-5, "claude-sonnet-5-5")
        lain = row(-8, "gpt-6.2-astra", session=str(UUID(int=2)))
        self.assertEqual("claude", model.simpulkan([sonnet, lain], [], SESI, KINI)["state"])
        tabrakan = row(-5, "gpt-6.2-astra")
        self.assertEqual("unknown", model.simpulkan([sonnet, tabrakan], [], SESI, KINI)["state"])

    def test_cli_csv_dicocokkan_ke_sesi_yang_ditetapkan(self):
        benar = row(-1, "claude-sonnet-5-5", provider_account="akun-fiktif")
        salah = row(-0.5, "gpt-6.2-astra", session=str(UUID(int=2)), provider_account="akun-lain")
        csv_uji = io.StringIO()
        tulis = csv.DictWriter(csv_uji, fieldnames=list(benar))
        tulis.writeheader()
        tulis.writerows([benar, salah])
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder) / "orchestrator-session.txt").write_text(str(SESI))
            jawaban = ["ok", csv_uji.getvalue(), json.dumps([kuota(90)])]
            with patch.object(model, "perintah", side_effect=jawaban) as cli:
                hasil = model.status_model(folder, KINI)
                self.assertEqual("claude", hasil["state"])
                self.assertNotIn("akun-fiktif", str(hasil))
                self.assertNotIn(str(SESI), str(hasil))
                self.assertEqual(("usage", "--csv", "--last", "24h"), cli.call_args_list[1].args)

    def test_cli_csv_flag_dan_konfirmasi_setelah_fallback(self):
        fallback = row(-12, "gpt-6.2-sol", error="false", rejected="false")
        tidak_sah = [
            row(-11, "claude-sonnet-5-5", error="true", rejected="false"),
            row(-10, "claude-sonnet-5-5", error="false", rejected="true"),
            row(-9, "claude-sonnet-5-5", error="false", rejected="false", status="429"),
            row(-8, "claude-sonnet-5-5", error="false", rejected="false", session=str(UUID(int=2))),
            row(-7, "claude-sonnet-5-5", error="gangguan fiktif", rejected="false"),
            row(-7, "claude-sonnet-5-5", error="false", rejected="false", kind="auto_mode_check_inferred"),
            row(-7, "gpt-6.2-sol", error="false", rejected="false", kind="compact"),
        ]
        pulih = row(-6, "claude-sonnet-5-5", error="false", rejected="false")
        sonnet_lagi = row(-3, "claude-sonnet-5-5", error="false", rejected="false")
        sesi_lain = row(-1, "gpt-6.2-astra", error="false", rejected="false", session=str(UUID(int=2)))
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder) / "orchestrator-session.txt").write_text(str(SESI))

            def baca(baris, used):
                buf = io.StringIO()
                writer = csv.DictWriter(buf, fieldnames=list(fallback))
                writer.writeheader()
                writer.writerows(baris)
                with patch.object(model, "perintah", side_effect=["ok", buf.getvalue(), json.dumps([kuota(used)])]):
                    return model.status_model(folder, KINI)

            for permintaan in tidak_sah:
                with self.subTest(time=permintaan["time"]):
                    hasil = baca([permintaan], 100)
                    self.assertEqual("unknown", hasil["state"])
                    self.assertNotIn("confirmedAt", hasil)
            sebelum_pulih = [fallback, *tidak_sah]
            hasil = baca(sebelum_pulih, 100)
            self.assertEqual("backup", hasil["state"])
            self.assertEqual(fallback["time"], hasil["confirmedAt"])
            self.assertIn("GPT-6.2-Sol", model.pesan(hasil)[1])
            hasil = baca(sebelum_pulih, 90)
            self.assertEqual("pending", hasil["state"])
            self.assertEqual(fallback["time"], hasil["confirmedAt"])
            self.assertIn("GPT-6.2-Sol", model.pesan(hasil)[1])
            hasil = baca([*sebelum_pulih, pulih, sonnet_lagi, sesi_lain], 90)
            self.assertEqual("recovered", hasil["state"])
            self.assertEqual("sol", hasil["fallbackModel"])
            self.assertEqual(pulih["time"], hasil["confirmedAt"])
            self.assertIn("14.54 WIB", model.pesan(hasil)[1])

    def test_baris_internal_uuid_sama_tidak_menimpa_bukti(self):
        fallback = row(-20, "gpt-6.2-astra")
        cek_izin = row(-15, "claude-sonnet-5-5", kind="auto_mode_check_inferred")
        compact = row(-12, "claude-sonnet-5-5", kind="compact")
        cek_model_lain = row(-1, "gpt-6.2-sol", kind="auto_mode_check_inferred")
        hasil = model.simpulkan([fallback, cek_izin], [kuota(90)], SESI, KINI)
        self.assertEqual("pending", hasil["state"])
        data = [fallback, cek_izin, compact, cek_model_lain]
        hasil = model.simpulkan(data, [kuota(100)], SESI, KINI)
        self.assertEqual(("backup", fallback["time"]), (hasil["state"], hasil["confirmedAt"]))
        pulih = row(-5, "claude-sonnet-5-5")
        hasil = model.simpulkan([*data, pulih], [kuota(90)], SESI, KINI)
        self.assertEqual(("recovered", pulih["time"]), (hasil["state"], hasil["confirmedAt"]))

    def test_kind_tidak_dikenal_atau_tidak_tersedia_tidak_jadi_bukti(self):
        tanpa_kind = row(-1, "gpt-6.2-astra")
        del tanpa_kind["kind"]
        baru = row(-2, "gpt-6.2-astra", kind="internal-fiktif")
        hasil = model.simpulkan([tanpa_kind, baru], [], SESI, KINI)
        self.assertEqual("unknown", hasil["state"])

    def test_sol_terbaru_menggantikan_astra_dan_konfirmasi_lama(self):
        fallback = row(-30, "gpt-6.2-astra")
        pulih_lama = row(-25, "claude-sonnet-5-5")
        sol = row(-10, "gpt-6.2-sol")
        cek_izin = row(-8, "claude-sonnet-5-5", kind="auto_mode_check_inferred")
        sesi_lain = row(-7, "claude-sonnet-5-5", session=str(UUID(int=2)))
        data = [fallback, pulih_lama, sol, cek_izin, sesi_lain]
        hasil = model.simpulkan(data, [kuota(100)], SESI, KINI)
        self.assertEqual(("backup", "sol", sol["time"]),
                         (hasil["state"], hasil["fallbackModel"], hasil["confirmedAt"]))
        self.assertIn("GPT-6.2-Sol pukul 14.50 WIB", model.pesan(hasil)[1])
        self.assertNotIn("Astra", model.pesan(hasil)[1])
        sonnet = row(-4, "claude-sonnet-5-5")
        hasil = model.simpulkan([*data, sonnet], [kuota(90)], SESI, KINI)
        self.assertEqual(("recovered", "sol", sonnet["time"]),
                         (hasil["state"], hasil["fallbackModel"], hasil["confirmedAt"]))

    def test_sol_basi_atau_ambigu_tidak_membuktikan_cadangan(self):
        lama = row(-121, "gpt-6.2-sol")
        bentrok = [row(-4, "gpt-6.2-sol"), row(-4, "gpt-6.2-astra")]
        for data in ([lama], bentrok):
            hasil = model.simpulkan(data, [kuota(100)], SESI, KINI)
            self.assertEqual(("unknown", "exhausted"), (hasil["state"], hasil["quota"]))
            self.assertNotIn("fallbackModel", hasil)
            self.assertNotIn("confirmedAt", hasil)

    def test_magpie_putus(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(model, "perintah", side_effect=OSError):
            self.assertEqual({"state": "unknown", "quota": None}, model.status_model(folder, KINI))

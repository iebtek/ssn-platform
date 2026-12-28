"""Uji pagar workflow dan transaksi data contoh P179."""

from contextlib import redirect_stdout
from io import StringIO
import json
import os
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch
from uuid import uuid4

import p179
from data_contoh import wallet


ROOT = Path(__file__).resolve().parents[2]
JALUR = os.environ.get("SSN_JALUR", "")
GITHUB = {
    "GITHUB_ACTIONS": "true",
    "GITHUB_EVENT_NAME": "workflow_dispatch",
    "GITHUB_REF": "refs/heads/main",
    "GITHUB_REPOSITORY": "uji/ssn",
    "GITHUB_WORKFLOW_REF": "uji/ssn/.github/workflows/p179-data-contoh-staging.yml@refs/heads/main",
    "GITHUB_RUN_ATTEMPT": "1",
}


def hasil_uji():
    return {
        "status": "cek", "aman": True, "karyawan": 0, "jadwal": 0, "absen": 0,
        "putusan": 0, "penyesuaian": 0, "rekening": False, "tarif_umum": True,
        "denda": True, "jam_kerja": True, "periode_terbuka": True,
        "rekap_sebelum": 2, "rekap_sesudah": 2, "karyawan_lama_terdampak": 0,
        "tertahan": 0, "jadwal_bisa_dihapus": True,
    }


class Workflow(unittest.TestCase):
    def test_pagar_workflow_sebelum_koneksi(self):
        for key, value in (
            ("GITHUB_ACTIONS", "false"),
            ("GITHUB_EVENT_NAME", "push"),
            ("GITHUB_REF", "refs/heads/codex/p179"),
            ("GITHUB_WORKFLOW_REF", "uji/ssn/.github/workflows/lain.yml@refs/heads/main"),
            ("GITHUB_RUN_ATTEMPT", "2"),
        ):
            for aksi in ("isi", "hapus"):
                with self.subTest(key=key, aksi=aksi), patch.object(p179, "staging") as db, redirect_stdout(StringIO()):
                    self.assertEqual(p179.main([aksi], {**GITHUB, key: value}), 1)
                    db.assert_not_called()
        with patch.object(p179, "staging", return_value=hasil_uji()) as db, redirect_stdout(StringIO()):
            self.assertEqual(p179.main(["cek"], {**GITHUB, "GITHUB_RUN_ATTEMPT": "2"}), 0)
            db.assert_called_once()

    def test_kueri_membatasi_transaksi(self):
        self.assertIn("READ ONLY", p179.kueri("cek"))
        self.assertIn("ISOLATION LEVEL SERIALIZABLE", p179.kueri("isi"))
        self.assertIn("ISOLATION LEVEL SERIALIZABLE", p179.kueri("hapus"))
        self.assertNotIn("SUPABASE_ACCESS_TOKEN", p179.kueri("isi"))

    def test_tujuan_tls_dan_hasil_agregat(self):
        ref = wallet.STAGING["project_id"]
        url = f"postgresql://postgres:{uuid4().hex}@db.{ref}.supabase.co/postgres"
        env = {**GITHUB, "STAGING_PROJECT_REF": ref, "STAGING_DB_CA": "CA sintetis", "STAGING_DB_URL": url}
        raw = json.dumps(hasil_uji())
        with patch.object(p179.shutil, "which", return_value="/usr/bin/psql"), patch.object(p179.subprocess, "run") as run:
            for beda in (
                {"STAGING_PROJECT_REF": "ref-salah"},
                {"STAGING_DB_CA": ""},
                {"STAGING_DB_URL": "postgresql://host-tiruan.invalid/postgres"},
                {"STAGING_DB_URL": url + "?host=lain.invalid"},
                {"STAGING_DB_URL": url + "?sslmode=disable"},
            ):
                with self.subTest(beda=beda), self.assertRaisesRegex(p179.Ditolak, "^tujuan_tidak_valid$"):
                    p179.staging("cek", {**env, **beda})
            run.return_value = subprocess.CompletedProcess([], 0, raw, "")
            self.assertTrue(p179.staging("cek", env)["aman"])
            dipakai = run.call_args
            self.assertEqual(dipakai.kwargs["env"]["PGSSLMODE"], "verify-full")
            self.assertTrue(dipakai.kwargs["env"]["PGSSLROOTCERT"].endswith("/root.crt"))
            self.assertNotIn("://", " ".join(dipakai.args[0]))

    def test_hasil_menolak_data_non_agregat(self):
        hasil = hasil_uji()
        hasil["nama"] = "CONTOH P179 01"
        with self.assertRaisesRegex(p179.Ditolak, "^hasil_tidak_valid$"):
            p179.hasil_aman(json.dumps(hasil))


class Supabase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if JALUR not in ("2", "ci", "ci2"):
            raise unittest.SkipTest("Pilih SSN_JALUR=2 atau jalur CI untuk integrasi P179.")
        cls.psql = ["docker", "exec", "-i", "supabase_db_ssn-ck-jalur-" + JALUR,
                    "psql", "-XqAtw", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"]
        try:
            subprocess.run(["docker", "inspect", cls.psql[3]], check=True, capture_output=True, timeout=10)
        except (OSError, subprocess.CalledProcessError, subprocess.TimeoutExpired) as error:
            raise unittest.SkipTest("Supabase jalur 2 tidak tersedia.") from error

    def db(self, query):
        proses = subprocess.run(self.psql, input=query, capture_output=True, text=True, timeout=90)
        if proses.returncode:
            self.fail(proses.stderr)
        return [json.loads(baris) for baris in proses.stdout.splitlines() if baris]

    def aksi(self, aksi, query=None):
        hasil = self.db(query or p179.kueri(aksi))
        self.assertEqual(len(hasil), 1)
        return p179.hasil_aman(json.dumps(hasil[0]))

    def fixture_tarif(self):
        script = """
        import { masukanOutlet } from './packages/domain/test/p53-fixture.mjs';
        console.log(JSON.stringify(masukanOutlet().tarif.umum));
        """
        return json.loads(subprocess.check_output(
            ["node", "--input-type=module", "-e", script], cwd=ROOT, text=True
        ))

    def setUp(self):
        self.aksi("hapus")
        tarif = self.fixture_tarif()
        outlet = json.dumps(tarif["outlet"]).replace("'", "''")
        ck = json.dumps(tarif["ck"]).replace("'", "''")
        self.revisi = self.db(
            "INSERT INTO hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) "
            f"VALUES (DATE '2026-12-01','{outlet}'::jsonb,'{ck}'::jsonb) RETURNING revisi;"
        )[0]

    def tearDown(self):
        try:
            self.aksi("hapus")
        finally:
            self.db(f"DELETE FROM hrd.gaji_tarif_umum WHERE revisi={self.revisi};")

    def test_isi_idempoten_dan_hapus(self):
        awal = self.aksi("cek")
        self.assertEqual(awal["status"], "cek")
        terisi = self.aksi("isi")
        self.assertEqual((terisi["status"], terisi["karyawan"], terisi["jadwal"], terisi["absen"],
                          terisi["putusan"], terisi["penyesuaian"]), ("terisi", 1, 1, 12, 12, 1))
        ulang = self.aksi("isi")
        self.assertEqual(ulang["status"], "sudah_lengkap")
        self.assertEqual(self.aksi("cek")["karyawan"], 1)
        self.assertEqual(self.aksi("hapus")["status"], "terhapus")
        self.assertEqual(self.aksi("hapus")["status"], "sudah_kosong")

    def test_rollback_di_tengah(self):
        with self.assertRaises(AssertionError):
            self.db(p179.kueri("isi").replace(
                "/* P179_SESUDAH_KARYAWAN */", "RAISE EXCEPTION 'P179_UJI_TENGAH';"
            ))
        hasil = self.aksi("cek")
        self.assertEqual((hasil["karyawan"], hasil["jadwal"], hasil["absen"]), (0, 0, 0))

    def test_hapus_menahan_periode_tertutup(self):
        self.aksi("isi")
        query = p179.kueri("hapus").replace(
            "BEGIN ISOLATION LEVEL SERIALIZABLE;",
            "BEGIN ISOLATION LEVEL SERIALIZABLE; INSERT INTO hrd.p54_periode_tutup "
            "(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber) VALUES "
            "(DATE '2026-12-01',md5('P179:uiji')::uuid,'P179-uji','{}','{}');",
        ).replace("COMMIT;", "ROLLBACK;")
        hasil = self.aksi("hapus", query)
        self.assertEqual((hasil["status"], hasil["karyawan"]), ("tertahan", 1))
        self.assertEqual(self.aksi("hapus")["status"], "terhapus")

    def test_tarif_kosong_tidak_mengisi_global(self):
        query = p179.kueri("isi").replace(
            "BEGIN ISOLATION LEVEL SERIALIZABLE;",
            "BEGIN ISOLATION LEVEL SERIALIZABLE; DELETE FROM hrd.gaji_tarif_umum;",
        ).replace("COMMIT;", "ROLLBACK;")
        hasil = self.aksi("isi", query)
        self.assertEqual(hasil["status"], "tarif_kosong")
        self.assertEqual(hasil["karyawan"], 0)


if __name__ == "__main__":
    unittest.main()

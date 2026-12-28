"""Uji pagar workflow dan transaksi data contoh P179."""

import asyncio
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
        "tertahan": 0, "jadwal_bisa_dihapus": True, "alasan": "", "cakupan_tarif": 0,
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
        self.assertIn("p179.simulasi = 'on'", p179.kueri("cek"))
        self.assertIn("ISOLATION LEVEL SERIALIZABLE", p179.kueri("isi"))
        self.assertIn("ISOLATION LEVEL SERIALIZABLE", p179.kueri("hapus"))
        self.assertNotIn("SUPABASE_ACCESS_TOKEN", p179.kueri("isi"))

    def test_tujuan_tls_dan_hasil_agregat(self):
        ref = wallet.STAGING["project_id"]
        url = f"postgresql://postgres:{uuid4().hex}@db.{ref}.supabase.co/postgres"
        env = {**GITHUB, "STAGING_PROJECT_REF": ref, "STAGING_DB_CA": "CA sintetis", "STAGING_DB_URL": url}
        with patch.object(p179.shutil, "which", return_value="/usr/bin/psql"), patch.object(p179, "jalankan", return_value=hasil_uji()) as run:
            for beda in (
                {"STAGING_PROJECT_REF": "ref-salah"},
                {"STAGING_DB_CA": ""},
                {"STAGING_DB_URL": "postgresql://host-tiruan.invalid/postgres"},
                {"STAGING_DB_URL": url + "?host=lain.invalid"},
                {"STAGING_DB_URL": url + "?sslmode=disable"},
            ):
                with self.subTest(beda=beda), self.assertRaisesRegex(p179.Ditolak, "^tujuan_tidak_valid$"):
                    p179.staging("cek", {**env, **beda})
            run.assert_not_called()
            self.assertTrue(p179.staging("cek", env)["aman"])
            dipakai = run.call_args
            self.assertEqual(dipakai.args[2]["PGSSLMODE"], "verify-full")
            self.assertTrue(dipakai.args[2]["PGSSLROOTCERT"].endswith("/root.crt"))
            self.assertNotIn("://", " ".join(dipakai.args[1]))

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
        if JALUR in ("ci", "ci2") and os.environ.get("GITHUB_ACTIONS") != "true":
            raise ValueError("Jalur CI hanya untuk GitHub Actions.")

    def db(self, query):
        proses = subprocess.run(self.psql, input=query, capture_output=True, text=True, timeout=90)
        if proses.returncode:
            self.fail(proses.stderr)
        return [json.loads(baris) for baris in proses.stdout.splitlines() if baris]

    def aksi(self, aksi, query=None):
        return asyncio.run(p179.jalankan(aksi, self.psql, query=query))

    def dengan_fixture(self, aksi, sql):
        return self.aksi(aksi, p179.kueri(aksi).replace(
            "BEGIN ISOLATION LEVEL SERIALIZABLE;", "BEGIN ISOLATION LEVEL SERIALIZABLE;\n" + sql, 1,
        ))

    def fixture_tarif(self):
        script = """
        import { masukanOutlet } from './packages/domain/test/p53-fixture.mjs';
        console.log(JSON.stringify(masukanOutlet().tarif.umum));
        """
        return json.loads(subprocess.check_output(
            ["node", "--input-type=module", "-e", script], cwd=ROOT, text=True
        ))

    def setUp(self):
        self.assertEqual(self.db("SELECT to_json(count(*)) FROM hrd.karyawan WHERE id='P179-01';"), [0])
        tarif = self.fixture_tarif()
        outlet = json.dumps(tarif["outlet"]).replace("'", "''")
        ck = json.dumps(tarif["ck"]).replace("'", "''")
        self.revisi = self.db(
            "INSERT INTO hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) "
            f"VALUES (DATE '2026-12-01','{outlet}'::jsonb,'{ck}'::jsonb) RETURNING revisi;"
        )[0]
        self.addCleanup(self.db, f"DELETE FROM hrd.gaji_tarif_umum WHERE revisi={self.revisi};")
        self.db("""
          INSERT INTO hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
          VALUES ('UJI-P179-LAMA','01','Pembanding P179','Staff',true,true,DATE '2025-01-01');
        """)
        self.addCleanup(self.db, "DELETE FROM hrd.karyawan WHERE id='UJI-P179-LAMA';")
        self.versi = self.db("""
          INSERT INTO hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
          VALUES ('01',DATE '2026-12-01','Pembanding P179','owner') RETURNING id;
        """)[0]
        self.addCleanup(self.db, f"DELETE FROM hrd.jadwal_outlet_anggota WHERE versi_id={self.versi};"
                                 f"DELETE FROM hrd.jadwal_outlet_versi WHERE id={self.versi};")
        self.db(f"""
          INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
          VALUES ({self.versi},1,'UJI-P179-LAMA','Pembanding P179','Staff','01',true,'1111111');
          INSERT INTO hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
            offline,lokasi,foto,perlu_dicek)
          SELECT md5('uji-p179-lama:'||jenis)::uuid,jenis,'UJI-P179-LAMA','UJI-P179-LAMA','01',
            DATE '2026-12-02',waktu,waktu,false,'dalam_radius','P179 pembanding - '||jenis,false
          FROM (VALUES ('masuk',TIMESTAMPTZ '2026-12-02 10:00+07'),('pulang',TIMESTAMPTZ '2026-12-02 21:45+07')) a(jenis,waktu);
        """)
        self.addCleanup(self.db, "DELETE FROM hrd.absen_kejadian WHERE subjek_id='UJI-P179-LAMA';")
        self.addCleanup(self.aksi, "hapus")

    def jejak(self):
        return self.db("""
          SELECT json_build_array(
            (SELECT count(*) FROM hrd.karyawan WHERE id='P179-01'),
            (SELECT count(*) FROM hrd.jadwal_outlet_versi WHERE alasan='[P179] Jadwal contoh'),
            (SELECT count(*) FROM hrd.absen_kejadian WHERE subjek_id='P179-01'),
            (SELECT count(*) FROM hrd.p54_penyesuaian WHERE karyawan_id='P179-01'),
            (SELECT last_value FROM hrd.jadwal_outlet_versi_id_seq),
            (SELECT is_called FROM hrd.jadwal_outlet_versi_id_seq)
          );
        """)

    def test_isi_idempoten_dan_hapus(self):
        jejak = self.jejak()
        awal = self.aksi("cek")
        self.assertEqual(awal["status"], "cek")
        self.assertEqual(awal["rekap_sesudah"], awal["rekap_sebelum"] + 1)
        self.assertEqual(self.jejak(), jejak)
        terisi = self.aksi("isi")
        self.assertEqual((terisi["status"], terisi["karyawan"], terisi["jadwal"], terisi["absen"],
                          terisi["putusan"], terisi["penyesuaian"]), ("terisi", 1, 8, 12, 6, 1))
        self.assertEqual(self.db("""
          SELECT json_build_array(
            (SELECT count(*) FROM hrd.absen_kejadian
              WHERE subjek_id='P179-01' AND foto LIKE 'CONTOH P179 - foto tidak diunggah - %'),
            (SELECT count(*) FROM hrd.p48_putusan WHERE subjek='P179-01' AND jenis='foto')
          );
        """), [[12, 0]])
        self.assertEqual(self.aksi("isi")["status"], "sudah_lengkap")
        self.assertEqual(self.aksi("hapus")["status"], "terhapus")
        self.assertEqual(self.aksi("hapus")["status"], "sudah_kosong")

    def test_rollback_di_tengah(self):
        with self.assertRaisesRegex(p179.Ditolak, "^transaksi_gagal$"):
            self.aksi("isi", p179.kueri("isi").replace(
                "/* P179_SESUDAH_KARYAWAN */", "RAISE EXCEPTION 'P179_UJI_TENGAH';"
            ))
        self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

    def test_perubahan_gaji_tanpa_perubahan_jumlah_dibatalkan(self):
        for aksi in ("cek", "isi"):
            with self.subTest(aksi=aksi):
                query = p179.kueri(aksi).replace("/* P179_SESUDAH_KARYAWAN */", """
                  INSERT INTO hrd.p54_penyesuaian(bulan,karyawan_id,bonus,catatan)
                  VALUES (DATE '2026-12-01','UJI-P179-LAMA',5000,'Pembanding P179');
                """)
                hasil = self.aksi(aksi, query)
                self.assertEqual((hasil["status"], hasil["alasan"], hasil["karyawan_lama_terdampak"]),
                                 ("dibatalkan", "karyawan_lama_terdampak", 1))
                self.assertEqual(hasil["rekap_sesudah"], hasil["rekap_sebelum"] + 1)
                self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])
                self.assertEqual(self.db("SELECT to_json(count(*)) FROM hrd.p54_penyesuaian "
                                         "WHERE karyawan_id='UJI-P179-LAMA';"), [0])

    def test_absen_sah_pertama_mengubah_keanggotaan_walau_total_sama(self):
        query = p179.kueri("cek").replace("'sumber',hrd.p54_masukan(r.bulan),", """
          'sumber',jsonb_set(hrd.p54_masukan(r.bulan),'{orang}',(
            SELECT jsonb_agg(CASE WHEN o->>'id'='UJI-P179-LAMA'
              THEN jsonb_set(o,'{hari}','[]') ELSE o END)
            FROM jsonb_array_elements(hrd.p54_masukan(r.bulan)->'orang') o
            WHERE o->>'id' IN ('UJI-P179-LAMA','P179-01')
          )),
        """)
        hasil = self.aksi("cek", query)
        self.assertEqual((hasil["status"], hasil["karyawan_lama_terdampak"]), ("dibatalkan", 1))
        self.assertEqual((hasil["rekap_sebelum"], hasil["rekap_sesudah"]), (1, 1))
        self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

    def test_jadwal_dan_alpa_berkah(self):
        alpa = """
          SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY d.n,a.karyawan_id,a.status),'[]')
          FROM generate_series(0,30) d(n)
          CROSS JOIN LATERAL hrd.berkah_alpa_hari('01',DATE '2026-12-01'+d.n) a;
        """
        sebelum = self.db(alpa)
        self.assertIn({"karyawan_id": "UJI-P179-LAMA", "status": "alpa"}, sebelum[0])
        self.assertEqual(self.aksi("isi")["status"], "terisi")
        self.assertEqual(self.db(alpa), sebelum)
        self.assertEqual(self.db("""
          SELECT json_agg(d.n+1 ORDER BY d.n) FROM generate_series(0,30) d(n)
          WHERE hrd.jadwal_efektif_karyawan('P179-01','01',DATE '2026-12-01'+d.n)='masuk';
        """), [[1, 2, 3, 4, 5, 7]])

    def test_cek_berhenti_tanpa_roster(self):
        hasil = self.dengan_fixture("cek", """
          UPDATE hrd.jadwal_outlet_versi SET berlaku_mulai=DATE '2026-12-02'
          WHERE outlet_id='01' AND berlaku_mulai<=DATE '2026-12-01';
        """)
        self.assertEqual((hasil["status"], hasil["alasan"]), ("roster_tidak_tersedia", "roster_tidak_tersedia"))
        self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

    def test_hapus_menahan_periode_tertutup(self):
        self.assertEqual(self.aksi("isi")["status"], "terisi")
        hasil = self.dengan_fixture("hapus", """
          INSERT INTO hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
          VALUES (DATE '2026-12-01',md5('P179:uji')::uuid,'P179-uji','{}','{}');
        """)
        self.assertEqual((hasil["status"], hasil["alasan"], hasil["karyawan"]), ("tertahan", "periode_ditutup", 1))
        self.assertEqual(self.aksi("hapus")["status"], "terhapus")

    def test_hapus_menahan_jejak_di_luar_skrip(self):
        self.assertEqual(self.aksi("isi")["status"], "terisi")
        for alasan, sql in (
            ("karyawan_riwayat", "INSERT INTO hrd.karyawan_riwayat(karyawan_id,aksi) VALUES ('P179-01','Uji');"),
            ("p57_salin_rekening", "INSERT INTO hrd.p57_salin_rekening(karyawan_id,pelaku) VALUES ('P179-01',md5('P179:uji')::uuid);"),
            ("berkah_hasil_cron", """
              INSERT INTO hrd.berkah_bulan(bulan) VALUES (DATE '2026-12-01') ON CONFLICT DO NOTHING;
              INSERT INTO hrd.berkah_voucher(bulan,voucher,tanggal,mulai,nominal)
              VALUES (DATE '2026-12-01',1,DATE '2026-12-11',DATE '2026-11-27',20000) ON CONFLICT DO NOTHING;
              INSERT INTO hrd.berkah_hasil(bulan,voucher,karyawan_id,outlet_id,nama,dasar,status,kejadian)
              VALUES (DATE '2026-12-01',1,'P179-01','01','CONTOH P179 01','layak','layak','[]');
            """),
        ):
            with self.subTest(alasan=alasan):
                hasil = self.dengan_fixture("hapus", sql)
                self.assertEqual((hasil["status"], hasil["alasan"], hasil["tertahan"]), ("tertahan", alasan, 1))
                self.assertEqual(self.jejak()[0][:4], [1, 8, 12, 1])

    def test_tarif_kosong_tidak_mengisi_global(self):
        hasil = self.dengan_fixture("isi", "DELETE FROM hrd.gaji_tarif_umum;")
        self.assertEqual((hasil["status"], hasil["karyawan"]), ("tarif_kosong", 0))
        self.assertGreaterEqual(hasil["cakupan_tarif"], 1)


if __name__ == "__main__":
    unittest.main()

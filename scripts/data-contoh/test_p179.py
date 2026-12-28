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
        "rekap_sebelum": 2, "rekap_sesudah": 2, "karyawan_lama_terdampak": 0, "karyawan_pindah_tidak_tampil": 0,
        "tertahan": 0, "jadwal_bisa_dihapus": True, "jadwal_tertahan": 0, "alasan": "", "cakupan_tarif": 0,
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
        if JALUR not in ("2", "3", "ci", "ci2"):
            raise unittest.SkipTest("Pilih SSN_JALUR=2, 3, atau jalur CI untuk integrasi P179.")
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
        self.db(f"""
          INSERT INTO hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
            offline,lokasi,foto,perlu_dicek)
          SELECT md5('uji-p179-lama:'||jenis)::uuid,jenis,'UJI-P179-LAMA','UJI-P179-LAMA','01',
            DATE '2026-12-02',
            (DATE '2026-12-02' + CASE jenis WHEN 'masuk' THEN j.jam_masuk ELSE j.jam_pulang END) AT TIME ZONE 'Asia/Jakarta',
            (DATE '2026-12-02' + CASE jenis WHEN 'masuk' THEN j.jam_masuk ELSE j.jam_pulang END) AT TIME ZONE 'Asia/Jakarta',
            false,'dalam_radius','P179 pembanding - '||jenis,false
          FROM hrd.jam_kerja_efektif('01',DATE '2026-12-02') j
          CROSS JOIN (VALUES ('masuk'),('pulang')) a(jenis);
        """)
        self.addCleanup(self.db, "DELETE FROM hrd.absen_kejadian WHERE subjek_id='UJI-P179-LAMA';")
        self.addCleanup(self.aksi, "hapus")

    def tambah_roster_lama(self, berlaku_mulai, pola="1111111", alasan="Pembanding P179"):
        versi = self.db(f"""
          INSERT INTO hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
          VALUES ('01',DATE '{berlaku_mulai}','{alasan}','owner') RETURNING id;
        """)[0]
        self.addCleanup(self.db, f"DELETE FROM hrd.jadwal_outlet_anggota WHERE versi_id={versi};"
                                 f"DELETE FROM hrd.jadwal_outlet_versi WHERE id={versi};")
        if pola is not None:
            self.db(f"""
              INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
              VALUES ({versi},1,'UJI-P179-LAMA','Pembanding P179','Staff','01',true,'{pola}');
            """)
        return versi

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
                          terisi["putusan"], terisi["penyesuaian"]), ("terisi", 1, 2, 12, 6, 1))
        self.assertEqual(self.db("""
          SELECT json_build_array(
            (SELECT count(*) FROM hrd.absen_kejadian
              WHERE subjek_id='P179-01' AND foto LIKE 'CONTOH P179 - foto tidak diunggah - %'),
            (SELECT count(*) FROM hrd.p48_putusan WHERE subjek='P179-01' AND jenis='foto'),
            (SELECT count(*) FROM hrd.jadwal_outlet_anggota a JOIN hrd.jadwal_outlet_versi v ON v.id=a.versi_id
              WHERE v.alasan='[P179] Jadwal contoh'),
            (SELECT count(*) FROM hrd.jadwal_outlet_anggota a JOIN hrd.jadwal_outlet_versi v ON v.id=a.versi_id
              WHERE v.alasan='[P179] Jadwal contoh' AND a.karyawan_id<>'P179-01'),
            (SELECT a.pola FROM hrd.jadwal_outlet_anggota a JOIN hrd.jadwal_outlet_versi v ON v.id=a.versi_id
              WHERE v.alasan='[P179] Jadwal contoh' AND a.karyawan_id='P179-01')
          );
        """), [[12, 0, 1, 0, "1111110"]])
        self.assertEqual(self.db("""
          SELECT json_agg(d.n+1 ORDER BY d.n) FROM generate_series(0,30) d(n)
          WHERE hrd.jadwal_efektif_karyawan('P179-01','01',DATE '2026-12-01'+d.n)='masuk';
        """), [[1, 2, 3, 4, 5, 7]])
        self.assertEqual(self.db("""
          SELECT to_json(hrd.jadwal_efektif_karyawan('P179-01','01',DATE '2026-12-06'));
        """), ["libur"])
        self.assertEqual(self.db("""
          SELECT to_json(count(*)) FROM generate_series(7,30) d(n)
          WHERE hrd.jadwal_efektif_karyawan('P179-01','01',DATE '2026-12-01'+d.n) IS NOT NULL;
        """), [0])
        self.assertEqual(self.aksi("isi")["status"], "sudah_lengkap")
        hapus = self.aksi("hapus")
        self.assertEqual((hapus["status"], hapus["jadwal_bisa_dihapus"], hapus["jadwal_tertahan"]),
                         ("terhapus", True, 0))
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
        # Keputusan 1A: tanpa absen di sebelum maupun sesudah, pindah ke tidakTampil diizinkan.
        tanpa_absen = p179.kueri("cek").replace("'sumber',hrd.p54_masukan(r.bulan),", """
          'sumber',jsonb_set(hrd.p54_masukan(r.bulan),'{orang}',(
            SELECT jsonb_agg(CASE WHEN o->>'id'='UJI-P179-LAMA'
              THEN jsonb_set(o,'{hari}','[]') ELSE o END)
            FROM jsonb_array_elements(hrd.p54_masukan(r.bulan)->'orang') o
            WHERE o->>'id' IN ('UJI-P179-LAMA','P179-01')
          )),
        """)
        hasil = self.aksi("cek", tanpa_absen)
        self.assertEqual(
            (hasil["status"], hasil["karyawan_lama_terdampak"], hasil["karyawan_pindah_tidak_tampil"]),
            ("cek", 0, 1),
        )
        self.assertEqual((hasil["rekap_sebelum"], hasil["rekap_sesudah"]), (1, 1))
        self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

        # Bila karyawan lama punya absen sah di sebelum lalu hilang dari rekap, tetap dibatalkan.
        punya_absen = p179.kueri("cek").replace("'sumber',hrd.p54_masukan(r.bulan),", """
          'sumber',jsonb_set(hrd.p54_masukan(r.bulan),'{orang}',(
            SELECT jsonb_agg(o)
            FROM jsonb_array_elements(hrd.p54_masukan(r.bulan)->'orang') o
            WHERE o->>'id' IN ('UJI-P179-LAMA','P179-01')
          )),
        """).replace(
            "THEN (SELECT data FROM p179_potret) END",
            """THEN (
              SELECT jsonb_set(data,'{sumber,orang}',(
                SELECT jsonb_agg(CASE WHEN o->>'id'='UJI-P179-LAMA'
                  THEN jsonb_set(o,'{hari}','[]') ELSE o END)
                FROM jsonb_array_elements(data->'sumber'->'orang') o
              )) FROM p179_potret
            ) END""",
        )
        ditolak = self.aksi("cek", punya_absen)
        self.assertEqual(
            (ditolak["status"], ditolak["alasan"], ditolak["karyawan_lama_terdampak"],
             ditolak["karyawan_pindah_tidak_tampil"]),
            ("dibatalkan", "karyawan_lama_terdampak", 1, 0),
        )
        self.assertEqual((ditolak["rekap_sebelum"], ditolak["rekap_sesudah"]), (1, 1))
        self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

    def test_bulan_tanpa_absen_mengizinkan_pindah_tidak_tampil(self):
        self.db("DELETE FROM hrd.absen_kejadian WHERE subjek_id='UJI-P179-LAMA';")
        self.db("""
          INSERT INTO hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
          VALUES ('UJI-P179-NONWAJIB','01','Nonwajib P179','Staff',true,false,DATE '2025-01-01');
        """)
        self.addCleanup(self.db, "DELETE FROM hrd.karyawan WHERE id='UJI-P179-NONWAJIB';")

        def lingkup(aksi):
            # Saring ke fixture tes agar meniru bulan tanpa absen pada database yang sudah berisi data uji lain.
            return p179.kueri(aksi).replace("'sumber',hrd.p54_masukan(r.bulan),", """
              'sumber',jsonb_set(hrd.p54_masukan(r.bulan),'{orang}',(
                SELECT jsonb_agg(o)
                FROM jsonb_array_elements(hrd.p54_masukan(r.bulan)->'orang') o
                WHERE o->>'id' IN ('UJI-P179-LAMA','UJI-P179-NONWAJIB','P179-01')
              )),
            """)

        jejak = self.jejak()
        awal = self.aksi("cek", lingkup("cek"))
        self.assertEqual(
            (awal["status"], awal["aman"], awal["rekap_sebelum"], awal["rekap_sesudah"],
             awal["karyawan_pindah_tidak_tampil"], awal["karyawan_lama_terdampak"]),
            ("cek", True, 2, 2, 1, 0),
        )
        self.assertEqual(self.jejak(), jejak)
        terisi = self.aksi("isi", lingkup("isi"))
        self.assertEqual(
            (terisi["status"], terisi["rekap_sebelum"], terisi["rekap_sesudah"],
             terisi["karyawan_pindah_tidak_tampil"], terisi["karyawan_lama_terdampak"]),
            ("terisi", 2, 2, 1, 0),
        )
        self.assertEqual(self.aksi("isi", lingkup("isi"))["status"], "sudah_lengkap")
        self.assertEqual(self.aksi("hapus")["status"], "terhapus")

        gaji_berubah = self.aksi("isi", lingkup("isi").replace("/* P179_SESUDAH_KARYAWAN */", """
          INSERT INTO hrd.p54_penyesuaian(bulan,karyawan_id,bonus,catatan)
          VALUES (DATE '2026-12-01','UJI-P179-NONWAJIB',5000,'Pembanding P179');
        """))
        self.assertEqual(
            (gaji_berubah["status"], gaji_berubah["alasan"],
             gaji_berubah["karyawan_lama_terdampak"], gaji_berubah["karyawan_pindah_tidak_tampil"]),
            ("dibatalkan", "karyawan_lama_terdampak", 1, 1),
        )
        self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

        dengan_beku = self.aksi("isi", lingkup("isi").replace(
            "BEGIN ISOLATION LEVEL SERIALIZABLE;",
            """BEGIN ISOLATION LEVEL SERIALIZABLE;
          INSERT INTO hrd.p54_tf1_beku(bulan,karyawan_id,nominal)
          VALUES (DATE '2026-12-01','UJI-P179-LAMA',100000);""",
            1,
        ))
        self.assertEqual(
            (dengan_beku["status"], dengan_beku["alasan"], dengan_beku["karyawan_lama_terdampak"]),
            ("dibatalkan", "karyawan_lama_terdampak", 1),
        )
        self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

        berkah_berubah = self.aksi("cek", lingkup("cek").replace(
            "THEN (SELECT data FROM p179_potret) END",
            "THEN (SELECT jsonb_set(data,'{berkah}',(data->'berkah') || jsonb_build_array("
            "jsonb_build_object('bulan','2026-12-01','voucher',1,"
            "'karyawan_id','UJI-P179-LAMA','status','alpa','kejadian','[]'::jsonb,'jenis','proyeksi'))) "
            "FROM p179_potret) END",
        ))
        self.assertEqual(
            (berkah_berubah["status"], berkah_berubah["alasan"],
             berkah_berubah["karyawan_lama_terdampak"], berkah_berubah["karyawan_pindah_tidak_tampil"]),
            ("dibatalkan", "karyawan_lama_terdampak", 1, 0),
        )

        # Karyawan lama tanpa absen yang ada riwayat absen tertunda (belum sah) tetap ditahan.
        pending = self.aksi("cek", lingkup("cek").replace(
            "BEGIN ISOLATION LEVEL SERIALIZABLE;",
            """BEGIN ISOLATION LEVEL SERIALIZABLE;
          INSERT INTO hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,
            offline,lokasi,foto,perlu_dicek)
          SELECT md5('uji-p179-pending:masuk')::uuid,'masuk','UJI-P179-LAMA','UJI-P179-LAMA','01',
            DATE '2026-12-02',(DATE '2026-12-02' + j.jam_masuk) AT TIME ZONE 'Asia/Jakarta',
            (DATE '2026-12-02' + j.jam_masuk) AT TIME ZONE 'Asia/Jakarta',
            false,'dalam_radius','P179 pending - masuk',true
          FROM hrd.jam_kerja_efektif('01',DATE '2026-12-02') j;""",
            1,
        ))
        self.assertEqual(
            (pending["status"], pending["alasan"],
             pending["karyawan_lama_terdampak"], pending["karyawan_pindah_tidak_tampil"]),
            ("dibatalkan", "karyawan_lama_terdampak", 1, 0),
        )
        self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

    def test_roster_outlet_01_tidak_tertimpa(self):
        for nama, tanggal, pola, status, alasan, terdampak in (
            ("kosong_1_des", "2026-12-01", None, "benturan", "benturan", 0),
            ("kosong_8_des", "2026-12-08", None, "benturan", "benturan", 0),
            ("isi_8_des", "2026-12-08", "1111111", "dibatalkan", "karyawan_lama_terdampak", 1),
            ("aktif_15_nov", "2026-11-15", "1111111", "dibatalkan", "karyawan_lama_terdampak", 1),
        ):
            with self.subTest(kasus=nama):
                versi = self.tambah_roster_lama(tanggal, pola=pola)
                for aksi in ("cek", "isi"):
                    hasil = self.aksi(aksi)
                    self.assertEqual(
                        (hasil["status"], hasil["aman"], hasil["alasan"], hasil["karyawan_lama_terdampak"]),
                        (status, False, alasan, terdampak),
                    )
                    self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])
                self.db(f"DELETE FROM hrd.jadwal_outlet_anggota WHERE versi_id={versi};"
                        f"DELETE FROM hrd.jadwal_outlet_versi WHERE id={versi};")
        self.tambah_roster_lama("2026-11-15", pola="1111111")
        self.tambah_roster_lama("2026-11-30", pola=None)
        self.assertEqual(self.aksi("isi")["status"], "terisi")
        self.assertEqual(self.aksi("hapus")["status"], "terhapus")

    def test_jadwal_dan_alpa_berkah(self):
        self.tambah_roster_lama("2026-12-10")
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
        self.assertEqual(self.db("""
          SELECT json_agg(d.n+1 ORDER BY d.n) FROM generate_series(0,30) d(n)
          WHERE hrd.jadwal_efektif_karyawan('UJI-P179-LAMA','01',DATE '2026-12-01'+d.n)='masuk';
        """), [list(range(10, 32))])
        self.assertEqual(self.aksi("hapus")["status"], "terhapus")
        self.assertEqual(self.db("""
          SELECT to_json(count(*)) FROM hrd.jadwal_outlet_versi
          WHERE outlet_id='01' AND alasan='Pembanding P179' AND berlaku_mulai=DATE '2026-12-10';
        """), [1])

    def test_jadwal_lama_dec1_membatalkan_cek_dan_isi(self):
        versi = self.tambah_roster_lama("2026-12-01")
        sebelum = self.db(f"""
          SELECT json_build_array(
            (SELECT count(*) FROM hrd.jadwal_outlet_versi WHERE id={versi}),
            (SELECT count(*) FROM hrd.jadwal_outlet_anggota WHERE versi_id={versi})
          );
        """)
        for aksi in ("cek", "isi"):
            with self.subTest(aksi=aksi):
                hasil = self.aksi(aksi)
                self.assertEqual((hasil["status"], hasil["alasan"], hasil["karyawan_lama_terdampak"]),
                                 ("dibatalkan", "karyawan_lama_terdampak", 1))
                self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])
        self.assertEqual(self.db(f"""
          SELECT json_build_array(
            (SELECT count(*) FROM hrd.jadwal_outlet_versi WHERE id={versi}),
            (SELECT count(*) FROM hrd.jadwal_outlet_anggota WHERE versi_id={versi})
          );
        """), sebelum)

    def test_jadwal_lama_dec5_tanpa_dec1_membatalkan(self):
        self.db("UPDATE hrd.karyawan SET wajib_absen=false WHERE id='UJI-P179-LAMA';")
        self.tambah_roster_lama("2026-12-05")
        for aksi in ("cek", "isi"):
            with self.subTest(aksi=aksi):
                hasil = self.aksi(aksi)
                self.assertEqual((hasil["status"], hasil["alasan"], hasil["karyawan_lama_terdampak"]),
                                 ("dibatalkan", "karyawan_lama_terdampak", 1))
                self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

    def test_denda_berubah_membatalkan(self):
        self.db("""
          UPDATE hrd.absen_kejadian a
          SET waktu=(DATE '2026-12-02' + j.jam_masuk + interval '10 minutes') AT TIME ZONE 'Asia/Jakarta',
            diterima_pada=(DATE '2026-12-02' + j.jam_masuk + interval '10 minutes') AT TIME ZONE 'Asia/Jakarta'
          FROM hrd.jam_kerja_efektif('01',DATE '2026-12-02') j
          WHERE a.subjek_id='UJI-P179-LAMA' AND a.jenis='masuk';
        """)
        for aksi in ("cek", "isi"):
            with self.subTest(aksi=aksi):
                query = p179.kueri(aksi).replace("/* P179_SESUDAH_KARYAWAN */", """
                  INSERT INTO hrd.jadwal_denda(berlaku_mulai,aturan)
                  VALUES (DATE '2026-12-01',
                    '{"jenjang":[{"menit":6,"nominal":15000},{"menit":21,"nominal":25000}],"lebih_dari":5,"pengali":2}'::jsonb);
                """)
                hasil = self.aksi(aksi, query)
                self.assertEqual((hasil["status"], hasil["alasan"], hasil["karyawan_lama_terdampak"]),
                                 ("dibatalkan", "karyawan_lama_terdampak", 1))
                self.assertEqual(self.jejak()[0][:4], [0, 0, 0, 0])

    def test_hapus_melaporkan_jadwal_yang_tidak_bisa_dihapus(self):
        self.assertEqual(self.aksi("isi")["status"], "terisi")
        kasus = (
            ("anggota_lain", "jadwal_berubah", """
              INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
              SELECT id,2,'UJI-P179-LAMA','Pembanding P179','Staff','01',true,'1111111'
              FROM hrd.jadwal_outlet_versi WHERE alasan='[P179] Jadwal contoh' AND berlaku_mulai=DATE '2026-12-01';
            """),
            ("versi_dibatalkan", "jadwal_berubah", """
              UPDATE hrd.jadwal_outlet_versi
              SET dibatalkan_pada=clock_timestamp(),dibatalkan_oleh=md5('P179:uji')::uuid,
                peran_pembatal='owner',alasan_pembatalan='Uji batal',
                revisi_pembatalan=999999
              WHERE alasan='[P179] Jadwal contoh' AND berlaku_mulai=DATE '2026-12-08';
            """),
            ("pola_diubah", "jadwal_berubah", """
              UPDATE hrd.jadwal_outlet_anggota a SET pola='1111111'
              FROM hrd.jadwal_outlet_versi v
              WHERE a.versi_id=v.id AND v.alasan='[P179] Jadwal contoh' AND v.berlaku_mulai=DATE '2026-12-01';
            """),
            ("versi_di_luar_rentang", "jadwal_berubah", """
              INSERT INTO hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
              VALUES ('01',DATE '2026-12-15','[P179] Jadwal contoh','owner');
            """),
            ("rujukan_jadwal_lain", "rujukan_asing", """
              WITH v AS (
                INSERT INTO hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
                VALUES ('01',DATE '2026-12-10','Jadwal HRD Uji','owner') RETURNING id
              )
              INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
              SELECT id,1,'P179-01','CONTOH P179 01','Staff','01',true,'1111110' FROM v;
            """),
        )
        for nama, alasan, sql in kasus:
            with self.subTest(kasus=nama):
                hasil = self.dengan_fixture("hapus", sql)
                self.assertEqual(
                    (hasil["status"], hasil["alasan"], hasil["jadwal_bisa_dihapus"], hasil["jadwal_tertahan"]),
                    ("tertahan", alasan, False, 1),
                )
                self.assertEqual(self.jejak()[0][:4], [1, 2, 12, 1])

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
                self.assertEqual(self.jejak()[0][:4], [1, 2, 12, 1])

    def test_tarif_kosong_tidak_mengisi_global(self):
        hasil = self.dengan_fixture("isi", "DELETE FROM hrd.gaji_tarif_umum;")
        self.assertEqual((hasil["status"], hasil["karyawan"]), ("tarif_kosong", 0))
        self.assertGreaterEqual(hasil["cakupan_tarif"], 1)


if __name__ == "__main__":
    unittest.main()

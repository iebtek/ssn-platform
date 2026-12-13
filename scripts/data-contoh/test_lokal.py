"""Kontrak P83 pada jalur Supabase lokal yang ditetapkan repo."""

from contextlib import redirect_stderr, redirect_stdout
from http.client import BadStatusLine, IncompleteRead
from io import BytesIO, StringIO
import json
import os
import re
import subprocess
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, Mock, patch
from urllib.error import HTTPError, URLError

import data_contoh as p83
from foto import Storage
import uji_diagnosis
import test_p87

JALUR = os.environ.get("SSN_JALUR", "")
PORT = {"1": 60101, "ci": 60401, "ci2": 60501}
UJI = "P83-uji-lama"
BULAN = "2026-11"


def db(query):
    proses = subprocess.run(
        ["docker", "exec", "-i", "supabase_db_ssn-ck-jalur-" + JALUR,
         "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
        input=query, capture_output=True, text=True, check=False,
    )
    if proses.returncode:
        galat = re.search(r"(?:ERROR|FATAL):[^\n]*", proses.stderr)
        raise AssertionError(galat.group() if galat else "Koneksi DB lokal gagal.")
    return [json.loads(baris) for baris in proses.stdout.splitlines() if baris]


class P83(unittest.TestCase):
    def test_penjaga(self):
        for ref in ("", "proyek-lain"):
            with self.assertRaisesRegex(ValueError, "Ref tujuan"):
                p83.koneksi_staging({"STAGING_PROJECT_REF": ref})
        with patch.object(p83.wallet, "psql") as psql:
            with self.assertRaisesRegex(ValueError, "Alamat database"):
                p83.koneksi_staging({
                    "STAGING_PROJECT_REF": p83.wallet.STAGING["project_id"],
                    "STAGING_DB_CA": "sertifikat-uji",
                    "STAGING_DB_URL": "postgresql://bukan-staging.invalid/postgres",
                })
            psql.assert_not_called()

    def test_storage_menolak_ref_dan_cabang_sebelum_koneksi(self):
        ref_staging = p83.wallet.STAGING["project_id"]
        with patch.object(p83.wallet, "build_opener") as buka:
            for ref in (None, "", "ref-prod-uji", "proyek-lain"):
                with self.subTest(ref=ref), self.assertRaisesRegex(ValueError, "Ref tujuan"):
                    p83.ambil_kunci_storage(ref, "akses-uji")
            with self.assertRaisesRegex(ValueError, "dari main"):
                p83.storage_staging(ref_staging, {
                    "GITHUB_ACTIONS": "true", "GITHUB_REF": "refs/heads/codex/p83",
                })
            with self.assertRaisesRegex(ValueError, "belum tersedia"):
                p83.ambil_kunci_storage(ref_staging, "")
            buka.assert_not_called()

    def test_storage_hanya_membuka_kunci_server_dan_menyamarkannya_dulu(self):
        ref = p83.wallet.STAGING["project_id"]
        env = {"GITHUB_ACTIONS": "true", "GITHUB_REF": "refs/heads/main",
               "SUPABASE_ACCESS_TOKEN": "akses-uji"}
        fixture = ".".join(("header", "payload", "tanda-uji"))
        pembuka = Mock()
        pembuka.open.return_value = BytesIO(json.dumps([
            {"name": "anon", "type": "legacy", "api_key": "nilai-uji-diabaikan"},
            {"name": "service_role", "type": "legacy", "api_key": fixture},
        ]).encode())
        urutan = Mock()
        with patch.object(p83.wallet, "build_opener", return_value=pembuka) as buat, (
            patch.object(p83, "Storage", urutan.storage)
        ), patch("builtins.print", urutan.mask):
            p83.storage_staging(ref, env)
        self.assertIsInstance(buat.call_args.args[0], p83.wallet.NoRedirect)
        pembuka.open.assert_called_once()
        permintaan = pembuka.open.call_args.args[0]
        self.assertEqual(permintaan.full_url, f"https://api.supabase.com/v1/projects/{ref}/api-keys?reveal=true")
        self.assertEqual(permintaan.get_method(), "GET")
        self.assertEqual([e[0] for e in urutan.mock_calls], ["mask", "storage"])
        urutan.mask.assert_called_once_with("::add-mask::" + fixture, flush=True)
        urutan.storage.assert_called_once_with(f"https://{ref}.supabase.co", fixture)
        self.assertNotIn("SUPABASE_SERVICE_ROLE_KEY", env)

    def test_cek_melewati_management_api(self):
        with patch.object(p83.sys, "argv", ["data_contoh.py", "cek"]), (
            patch.object(p83, "koneksi_staging", return_value=({}, "ref-uji"))
        ), patch.object(p83, "jalankan", return_value=[]) as jalankan, (
            patch.object(p83, "storage_staging")
        ) as storage:
            p83.main()
        storage.assert_not_called()
        self.assertIsNone(jalankan.call_args.args[3])

    def test_storage_memisahkan_galat_http_dan_koneksi(self):
        ref = p83.wallet.STAGING["project_id"]
        isi = Mock(spec=BytesIO)
        for galat, pesan in (
            (HTTPError("alamat-uji", 403, "pesan-uji", {}, isi), "HTTP 403"),
            (HTTPError("alamat-uji", "kode-uji", "pesan-uji", {}, isi), "galat HTTP"),
            (URLError("pesan-uji"), "koneksi gagal."),
        ):
            with self.subTest(pesan=pesan), patch.object(p83.wallet, "build_opener") as buat:
                buat.return_value.open.side_effect = galat
                with self.assertRaises(p83.wallet.GalatTahap) as hasil:
                    p83.ambil_kunci_storage(ref, "akses-uji")
                self.assertEqual(str(hasil.exception), "Storage P83 / Management API: " + pesan)
        isi.read.assert_not_called()

    def test_storage_memisahkan_respons_rusak_dan_kunci_tidak_tersedia(self):
        ref = p83.wallet.STAGING["project_id"]
        for isi, pesan in (
            (b"penanda-uji", "respons tidak valid."),
            (b'{"galat":"penanda-uji"}', "respons tidak valid."),
            (b'["penanda-uji"]', "respons tidak valid."),
            (b'[{"name":"service_role","api_key":"penanda-uji"}]', "respons tidak valid."),
            (b'[{"name":"service_role","api_key":null}]', "kunci server Staging tidak tersedia."),
            (b'[]', "kunci server Staging tidak tersedia."),
        ):
            with self.subTest(pesan=pesan), patch.object(p83.wallet, "build_opener") as buat:
                buat.return_value.open.return_value = BytesIO(isi)
                with self.assertRaises(p83.wallet.GalatTahap) as hasil:
                    p83.ambil_kunci_storage(ref, "akses-uji")
                self.assertEqual(str(hasil.exception), "Storage P83 / Management API: " + pesan)

    def test_storage_melaporkan_galat_protokol_tanpa_detail(self):
        ref = p83.wallet.STAGING["project_id"]
        env = {"GITHUB_ACTIONS": "true", "GITHUB_REF": "refs/heads/main",
               "SUPABASE_ACCESS_TOKEN": "akses-uji"}
        penanda = "PENANDA-SENSITIF-SINTETIS"
        for jenis in (IncompleteRead, BadStatusLine):
            with self.subTest(jenis=jenis.__name__):
                pembuka = MagicMock()
                if jenis is IncompleteRead:
                    respons = pembuka.open.return_value.__enter__.return_value
                    respons.read.side_effect = IncompleteRead(penanda.encode(), 10)
                else:
                    pembuka.open.side_effect = BadStatusLine(f"https://alamat.invalid/\r\nX-Uji: {penanda}")

                stdout, stderr = StringIO(), StringIO()
                with (
                    patch.dict(os.environ, env, clear=True),
                    patch.object(p83.sys, "argv", ["data_contoh.py", "isi"]),
                    patch.object(p83, "koneksi_staging", return_value=({}, ref)),
                    patch.object(p83.wallet, "build_opener", return_value=pembuka),
                    patch.object(p83, "jalankan") as jalankan,
                    redirect_stdout(stdout), redirect_stderr(stderr),
                    self.assertRaises(SystemExit) as hasil,
                ):
                    p83.main()
                pesan = str(hasil.exception)
                self.assertNotIn(penanda, pesan + stdout.getvalue() + stderr.getvalue())
                self.assertEqual(pesan, "Storage P83 / Management API: respons tidak valid.")
                self.assertEqual(stdout.getvalue(), "")
                self.assertEqual(stderr.getvalue(), "")
                jalankan.assert_not_called()

    def test_isi_bersihkan_foto_baru_saat_perkiraan_berubah(self):
        data = {
            "periode_tutup": False, "outlet_nonaktif_dilewati": 1,
            "terdampak": {"2026-11": 0, "2026-12": 0}, "jalur": ["foto-baru"],
        }
        ditolak = {"status": "dibatalkan", "terdampak": {"2026-11": 1, "2026-12": 0}}
        db_uji = Mock(side_effect=[[data], [ditolak], [["foto-baru", "foto-lama"]]])
        storage = Mock()
        self.assertEqual(p83.jalankan("isi", False, db_uji, storage), [ditolak])
        storage.unggah.assert_called_once_with(["foto-baru"])
        storage.hapus.assert_called_once_with(["foto-baru"])
        self.assertIn("READ ONLY", db_uji.call_args_list[0].args[0])
        self.assertIn("SERIALIZABLE", db_uji.call_args_list[1].args[0])

    def test_hapus_storage_setelah_transaksi_db(self):
        alur = Mock()
        ringkasan = {"hapus": {"karyawan": 1}}
        alur.db.side_effect = [[ringkasan], [["foto-uji"]]]
        hasil = p83.jalankan("hapus", False, alur.db, alur.storage)
        self.assertEqual(hasil, [ringkasan, {"foto_dihapus": 1}])
        self.assertEqual([panggilan[0] for panggilan in alur.mock_calls], ["db", "db", "storage.hapus"])
        self.assertIn("SERIALIZABLE", alur.db.call_args_list[0].args[0])
        self.assertIn("READ ONLY", alur.db.call_args_list[1].args[0])
        alur.storage.hapus.assert_called_once_with(["foto-uji"])

    def periksa_periode_ditutup(self, cara, cek):
        awal_foto = cek()["foto_tersedia"]
        db("""
            INSERT INTO hrd.p54_periode_tutup(bulan,ditutup_oleh,tanda_sumber,snapshot,sumber)
            VALUES ('2026-12-01',md5('P83:uji:pelaku')::uuid,'P83-uji','{}','{}');
        """)
        try:
            self.assertEqual(cara("isi", True)[0]["status"], "periode ditutup")
            self.assertEqual(cek()["foto_tersedia"], awal_foto)
            self.assertEqual(cek()["karyawan"], 0)
        finally:
            db("DELETE FROM hrd.p54_periode_tutup WHERE bulan='2026-12-01' AND tanda_sumber='P83-uji';")

    def periksa_hapus_setelah_diuji(self, cara, cek):
        awal_berkah = cek()["seblak_berkah"]
        db("""
            BEGIN;
            INSERT INTO hrd.berkah_bulan(bulan) VALUES ('2099-11-01'),('2099-12-01');
            INSERT INTO hrd.berkah_outlet(bulan,outlet_id,dapat,bonus) VALUES ('2099-11-01','01',false,false);
            INSERT INTO hrd.berkah_voucher(bulan,voucher,tanggal,mulai,nominal)
            VALUES ('2099-11-01',1,'2099-11-13','2099-10-23',1);
            INSERT INTO hrd.berkah_hasil(bulan,voucher,karyawan_id,outlet_id,nama,dasar,status,kejadian,dibayar_pada)
            SELECT '2099-11-01',1,id,outlet_id,nama_lengkap,'layak','layak','[]',
              CASE WHEN id='P83-02' THEN statement_timestamp() END
            FROM hrd.karyawan WHERE id IN ('P83-01','P83-02','P83-03','P83-uji-lama');
            INSERT INTO hrd.berkah_review(hasil_id,status)
              SELECT id,'Sudah' FROM hrd.berkah_hasil WHERE bulan='2099-11-01';
            INSERT INTO hrd.p57_transfer(id,bulan,karyawan_id,jenis,voucher_id,outlet_id,nominal,tanggal,biaya_admin,dibuat_oleh)
              SELECT md5('P83:uji:transfer')::uuid,bulan,karyawan_id,'seblak_berkah',id,outlet_id,1,'2099-11-13',0,
                md5('P83:uji:pelaku')::uuid
              FROM hrd.berkah_hasil WHERE bulan='2099-11-01' AND karyawan_id='P83-03';

            INSERT INTO hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
            VALUES ('2026-11-01','P83-04',1,statement_timestamp(),'{}');
            UPDATE hrd.pengajuan SET status='Disetujui',diperiksa=statement_timestamp(),
              pemeriksa=md5('P83:uji:pelaku')::uuid
            WHERE pengaju='P83-01' AND jenis='banding' AND tanggal='2026-12-04';
            INSERT INTO hrd.pengajuan_riwayat(pengajuan_id,aksi,pelaku)
              SELECT id,'Disetujui',md5('P83:uji:pelaku')::uuid FROM hrd.pengajuan
              WHERE pengaju='P83-01' AND jenis='banding' AND tanggal='2026-12-04';
            INSERT INTO hrd.p48_putusan(id,jenis,sumber,subjek,tanggal,putusan,bukti,akun)
              SELECT md5('P83:uji:foto:'||subjek_id)::uuid,'foto','crew',subjek_id,tanggal,'ok',
                ARRAY[id],md5('P83:uji:pelaku')::uuid FROM hrd.absen_kejadian
              WHERE subjek_id IN ('P83-01','P83-04') AND tanggal='2026-11-03' AND jenis='masuk';
            COMMIT;
        """)
        try:
            hasil = cara("hapus")[0]["hapus"]
            self.assertEqual(hasil["berkah_hasil"], {"dihapus": 1, "dipertahankan": 2})
            self.assertEqual(hasil["berkah_review"], {"dihapus": 1, "dipertahankan": 2})
            self.assertEqual(hasil["pengajuan_riwayat"], {"dihapus": 1, "dipertahankan": 0})
            self.assertEqual(hasil["p48_putusan"], {"dihapus": 1, "dipertahankan": 1})
            self.assertGreater(hasil["absen"]["dipertahankan"], 0)
            self.assertEqual(db("""
                SELECT json_build_array(
                  (SELECT count(*) FROM hrd.berkah_hasil WHERE bulan='2099-11-01' AND karyawan_id='P83-uji-lama'),
                  (SELECT count(*) FROM hrd.berkah_review r JOIN hrd.berkah_hasil h ON r.hasil_id=h.id
                    WHERE h.bulan='2099-11-01' AND h.karyawan_id='P83-uji-lama'),
                  (SELECT count(*) FROM hrd.berkah_voucher WHERE bulan='2099-11-01'),
                  (SELECT count(*) FROM hrd.pengajuan WHERE pengaju='P83-01' AND jenis='banding'),
                  (SELECT count(*) FROM hrd.p54_slip_resmi WHERE karyawan_id='P83-04'));
            """), [[1, 1, 1, 0, 1]])
            status_berkah = cek()["seblak_berkah"]
            self.assertEqual(status_berkah["bulan_diatur"], awal_berkah["bulan_diatur"] + 1)
            self.assertEqual(status_berkah["voucher_belum_dikunci"], awal_berkah["voucher_belum_dikunci"] + 1)
        finally:
            db("""
                DELETE FROM hrd.p57_transfer WHERE id=md5('P83:uji:transfer')::uuid;
                DELETE FROM hrd.berkah_review r USING hrd.berkah_hasil h WHERE r.hasil_id=h.id AND h.bulan='2099-11-01';
                DELETE FROM hrd.berkah_hasil WHERE bulan='2099-11-01';
                DELETE FROM hrd.berkah_voucher WHERE bulan='2099-11-01';
                DELETE FROM hrd.berkah_outlet WHERE bulan='2099-11-01';
                DELETE FROM hrd.berkah_bulan WHERE bulan IN ('2099-11-01','2099-12-01');
                DELETE FROM hrd.p54_slip_resmi WHERE bulan='2026-11-01' AND karyawan_id='P83-04';
            """)

    def test_supabase_lokal(self):
        if JALUR not in PORT or (JALUR != "1" and os.environ.get("GITHUB_ACTIONS") != "true"):
            self.skipTest("Pilih Supabase lokal jalur 1 atau jalur CI.")
        with TemporaryDirectory(prefix="p83-status-") as sementara:
            folder = Path(sementara) / "supabase"
            folder.mkdir()
            config = Path("supabase/config.jsonc").read_text()
            config = config.replace('"ssn-platform-local"', f'"ssn-ck-jalur-{JALUR}"')
            config = re.sub(r"\b5432\d\b", lambda m: str(PORT[JALUR]+int(m[0])-54321), config)
            (folder / "config.jsonc").write_text(config)
            hasil = subprocess.run([str(Path("node_modules/.bin/supabase").resolve()), "status", "-o", "json"],
                                   cwd=sementara, capture_output=True, text=True)
            self.assertEqual(hasil.returncode, 0, "Status Supabase lokal tidak tersedia.")
            meta = json.loads(hasil.stdout)
        asal = f"http://127.0.0.1:{PORT[JALUR]}"
        self.assertEqual(meta.get("API_URL"), asal)
        storage = Storage(asal, meta.get("SERVICE_ROLE_KEY") or "")
        cara = lambda aksi, izin=False: p83.jalankan(aksi, izin, db, storage)

        def cek():
            return cara("cek")[0]

        def simpan_gaji_uji():
            js = """
            import { masukanOutlet } from './packages/domain/test/p53-fixture.mjs';
            const { outlet, ck } = masukanOutlet().tarif.umum;
            console.log(JSON.stringify([outlet,ck]));
            """
            outlet, ck = json.loads(subprocess.check_output(
                ["node", "--input-type=module", "-e", js], text=True,
            ))
            return db("INSERT INTO hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) VALUES "
                      f"(date '2026-11-01','{json.dumps(outlet)}','{json.dumps(ck)}') RETURNING revisi;")[0]

        def periksa_gaji():
            sumber = db("SELECT hrd.p54_masukan(date '2026-11-01');")[0]
            js = """
            import assert from 'node:assert/strict';
            import { readFileSync } from 'node:fs';
            import { siapkanRekapGaji } from './packages/domain/src/hrd/rekap-gaji.ts';
            const { orang } = siapkanRekapGaji('2026-11-01',JSON.parse(readFileSync(0,'utf8')));
            const contoh = orang.filter(o => /^P83-\\d{2}$/.test(o.id));
            assert.ok(contoh.some(o => o.hasil?.komponen.tf1 > 0));
            assert.ok(contoh.some(o => o.hasil?.komponen.menitLemburCK > 0));
            assert.ok(contoh.some(o => o.hasil?.komponen.hariLembur > 0));
            assert.ok(contoh.some(o => o.terlambat.length > 5));
            """
            proses = subprocess.run(["node", "--input-type=module", "-e", js],
                                    input=json.dumps(sumber), capture_output=True, text=True)
            self.assertEqual(proses.returncode, 0, "Kasus hitung gaji P83 tidak lengkap.")

        awal = cek()
        self.assertEqual(awal["karyawan"], 0, "DB uji harus bebas data contoh P83.")
        self.assertEqual(awal["bulan"][BULAN]["terdampak"], 0)
        self.assertFalse(awal["bulan"][BULAN]["tertutup"])
        self.assertFalse(awal["bulan"]["2026-12"]["tertutup"])
        self.periksa_periode_ditutup(cara, cek)
        sebelum = db("SELECT to_json(md5(coalesce(json_agg(to_jsonb(k) ORDER BY id)::text,''))) FROM hrd.karyawan k;")
        versi = db("""INSERT INTO hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
            VALUES ('01','2026-11-20','Jadwal uji lama','owner') RETURNING id;""")[0]
        db(f"""INSERT INTO hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
            VALUES ('{UJI}','01','Crew Uji Lama','Staff',true,true,'2026-01-01');
            INSERT INTO hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
            VALUES ({versi},1,'{UJI}','Crew Uji Lama','Staff','01',true,'1111111');""")
        tarif = None
        try:
            perkiraan = cek()
            self.assertEqual(perkiraan["bulan"][BULAN]["terdampak"], 1)
            gagal = cara("isi")[0]
            self.assertEqual(gagal["status"], "dibatalkan")
            self.assertEqual(gagal["terdampak"][BULAN], 1)
            batal = cek()
            self.assertEqual(batal["foto_tersedia"], awal["foto_tersedia"])
            for jenis in ("karyawan", "jadwal", "absen", "pengajuan"):
                self.assertEqual(batal[jenis], 0)
            berhasil = cara("isi", True)[0]
            self.assertEqual(berhasil["status"], "terisi")
            self.assertEqual(berhasil["terdampak"], gagal["terdampak"])
            terisi = cek()
            self.assertEqual(terisi["karyawan"], 12)
            self.assertGreater(terisi["absen"], 700)
            self.assertEqual(terisi["lokasi"]["01"]["berlaku_sampai"], "2026-11-19")
            self.assertEqual(terisi["foto_kurang"], 0)
            self.assertEqual(cara("isi")[0]["terdampak"][BULAN], 0)
            self.assertEqual(cek(), terisi)
            self.assertEqual(db(f"""SELECT json_build_array(
                hrd.riwayat_jadwal('{UJI}',date '2026-11-10'),
                hrd.p48_sebab('{UJI}',date '2026-11-10'),
                hrd.jadwal_versi_pada('01',date '2026-11-20'));"""), [[None, [], versi]])
            tarif = simpan_gaji_uji()
            periksa_gaji()
            self.periksa_hapus_setelah_diuji(cara, cek)
        finally:
            cara("hapus")
            db(f"""DELETE FROM hrd.jadwal_outlet_anggota WHERE versi_id={versi};
                DELETE FROM hrd.jadwal_outlet_versi WHERE id={versi};
                DELETE FROM hrd.karyawan WHERE id='{UJI}';""")
            if tarif is not None:
                db(f"DELETE FROM hrd.gaji_tarif_umum WHERE revisi={tarif};")
        self.assertEqual(cek(), awal)
        self.assertEqual(db("SELECT to_json(md5(coalesce(json_agg(to_jsonb(k) ORDER BY id)::text,''))) FROM hrd.karyawan k;"), sebelum)
        db("UPDATE hrd.outlet SET aktif=false WHERE id='05';")
        try:
            hasil_ulang = cara("isi")[0]
            self.assertEqual(hasil_ulang["status"], "terisi")
            self.assertEqual(hasil_ulang["outlet_nonaktif_dilewati"], 1)
            self.assertEqual(cek()["karyawan"], 10)
            self.assertEqual(db("""
                SELECT json_build_array(
                  (SELECT count(*) FROM hrd.pengajuan WHERE pengaju='P83-01'
                    AND jenis='banding' AND status='Menunggu HRD'),
                  (SELECT count(*) FROM hrd.p48_putusan WHERE subjek='P83-01' AND sumber='crew'));
            """), [[1, 0]])
        finally:
            cara("hapus")
            db("UPDATE hrd.outlet SET aktif=true WHERE id='05';")
        self.assertEqual(cek(), awal)


if __name__ == "__main__":
    suite = ("P83", "uji_diagnosis")
    if os.environ.get("GITHUB_ACTIONS") == "true":
        # Workflow CI sudah menyalakan jalur DB. Gagal bila integrasi P87 tidak dapat dijalankan.
        suite += ("test_p87",)
    unittest.main(defaultTest=suite)

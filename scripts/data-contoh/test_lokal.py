"""Kontrak P83 pada jalur Supabase lokal yang ditetapkan repo."""

import json
import os
import re
import subprocess
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import data_contoh as p83
from foto import Storage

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
        finally:
            cara("hapus")
            db(f"""DELETE FROM hrd.jadwal_outlet_anggota WHERE versi_id={versi};
                DELETE FROM hrd.jadwal_outlet_versi WHERE id={versi};
                DELETE FROM hrd.karyawan WHERE id='{UJI}';""")
            if tarif is not None:
                db(f"DELETE FROM hrd.gaji_tarif_umum WHERE revisi={tarif};")
        self.assertEqual(cek(), awal)
        self.assertEqual(db("SELECT to_json(md5(coalesce(json_agg(to_jsonb(k) ORDER BY id)::text,''))) FROM hrd.karyawan k;"), sebelum)
        self.assertEqual(cara("isi")[0]["status"], "terisi")
        cara("hapus")
        self.assertEqual(cek(), awal)


if __name__ == "__main__":
    unittest.main()

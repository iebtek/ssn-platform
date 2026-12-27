"""Uji workflow dan RPC P90. Koneksi database dibatasi ke kontainer lokal jalur uji."""

from collections import Counter
from contextlib import redirect_stdout
from hashlib import md5
from io import StringIO
import json
import os
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch
from uuid import UUID, uuid4

import p90
from data_contoh import wallet

ROOT = Path(__file__).resolve().parents[2]
JALUR = os.environ.get("SSN_JALUR")
GITHUB = {
    "GITHUB_ACTIONS": "true",
    "GITHUB_EVENT_NAME": "workflow_dispatch",
    "GITHUB_REF": "refs/heads/main",
    "GITHUB_REPOSITORY": "uji/ssn",
    "GITHUB_WORKFLOW_REF": "uji/ssn/.github/workflows/contoh-alur4-staging.yml@refs/heads/main",
    "GITHUB_RUN_ATTEMPT": "1",
}
PENERIMA = ("owner", "manager", "logistik", "crew", "inventory")


def kutip(nilai):
    return "'" + nilai.replace("'", "''") + "'"


def uid(peran):
    return f"md5('p90-uji-{peran}')::uuid"


def sebagai(peran):
    return f"""
SELECT set_config('request.jwt.claim.sub', {uid(peran)}::text, true) \\g /dev/null
SET LOCAL ROLE authenticated;
"""


def id_p90(jenis, n):
    return f"md5('P90:{jenis}:{n}')::uuid"


def verifikasi(n, nilai, alasan=""):
    return f"""public.hrd_verifikasi_maintenance(jsonb_build_object(
      'ids', jsonb_build_array({id_p90("maintenance", n)}), 'verifikasi', {kutip(nilai)}, 'alasan', {kutip(alasan)}))"""


def validasi(n, nilai):
    return f"""public.hrd_ubah_maintenance(jsonb_build_object('id', {id_p90("maintenance", n)},
      'revisi', 0, 'aksi', 'validasi', 'validasi', {kutip(nilai)}, 'tingkat', 'Ringan', 'pelaksana', 'Sendiri',
      'jatuh_tempo', '2026-12-20T16:00:00+07:00', 'nominal_manual', 0, 'catatan', 'Data contoh'))"""


def checkpoint(n, nilai, alasan=""):
    return f"""public.hrd_putuskan_checkpoint(jsonb_build_object(
      'ids', jsonb_build_array({id_p90("checkpoint", n)}), 'keputusan', {kutip(nilai)}, 'alasan', {kutip(alasan)}))"""


def harus_gagal(panggilan, bukti, sqlstate="P0001"):
    return f"""
DO $$ BEGIN
  BEGIN
    PERFORM {panggilan};
    RAISE EXCEPTION USING ERRCODE='XX000', MESSAGE='P90 uji harus gagal';
  EXCEPTION WHEN SQLSTATE '{sqlstate}' THEN
    IF SQLERRM <> {kutip(bukti)} THEN RAISE; END IF;
  END;
END $$;
"""


class Workflow(unittest.TestCase):
    def test_github(self):
        for key, nilai in (
            ("GITHUB_ACTIONS", "false"),
            ("GITHUB_EVENT_NAME", "push"),
            ("GITHUB_REF", "refs/heads/codex/p90"),
            ("GITHUB_WORKFLOW_REF", "uji/ssn/.github/workflows/lain.yml@refs/heads/main"),
            ("GITHUB_RUN_ATTEMPT", "2"),
        ):
            for aksi in ("isi", "hapus"):
                with self.subTest(pagar=key, aksi=aksi), patch.object(p90, "staging") as db, redirect_stdout(StringIO()):
                    self.assertEqual(p90.main([aksi], {**GITHUB, key: nilai}), 1)
                    db.assert_not_called()
        self.assertEqual(p90.aksi_github(["cek"], {**GITHUB, "GITHUB_RUN_ATTEMPT": "2"}), "cek")
        self.assertIn("READ ONLY", p90.kueri("cek"))
        self.assertIn("ISOLATION LEVEL SERIALIZABLE", p90.kueri("isi"))

    def test_tujuan_tls_dan_galat(self):
        ref = wallet.STAGING["project_id"]
        url = f"postgresql://postgres:{uuid4().hex}@db.{ref}.supabase.co/postgres"
        env = {**GITHUB, "STAGING_PROJECT_REF": ref, "STAGING_DB_CA": "CA sintetis", "STAGING_DB_URL": url}
        with patch.object(p90.shutil, "which", return_value="/usr/bin/psql"), patch.object(p90.subprocess, "run") as run:
            for beda in (
                {"STAGING_PROJECT_REF": "ref-salah"},
                {"STAGING_DB_CA": ""},
                {"STAGING_DB_URL": url + "?host=lain.invalid"},
                {"STAGING_DB_URL": url + "?sslmode=disable"},
            ):
                with self.assertRaisesRegex(p90.Ditolak, "^tujuan_tidak_valid$"):
                    p90.staging("cek", {**env, **beda})
            run.assert_not_called()
            raw = json.dumps(dict.fromkeys(p90.HITUNG, 0) | dict.fromkeys(p90.PAGAR, True) | {"status": "cek"})
            run.return_value = subprocess.CompletedProcess([], 0, raw, "")
            self.assertTrue(p90.staging("cek", env)["aman"])
            dipakai = run.call_args
            self.assertEqual(dipakai.kwargs["env"]["PGSSLMODE"], "verify-full")
            self.assertEqual(dipakai.kwargs["env"]["PGGSSENCMODE"], "disable")
            self.assertTrue(dipakai.kwargs["env"]["PGSSLROOTCERT"].endswith("/root.crt"))
            self.assertNotIn("://", " ".join(dipakai.args[0]))
            for kode, stdout, stderr, status in (
                (2, "", "SSL certificate DETAIL-TIRUAN", "verifikasi_tls_gagal"),
                (3, "", "ERROR: DETAIL-TIRUAN", "transaksi_gagal"),
                (3, "", "ERROR:  40001\nDETAIL-TIRUAN", "data_berubah_atau_terkunci"),
                (0, '{"data":"DETAIL-TIRUAN"}', "", "hasil_tidak_valid"),
            ):
                run.return_value = subprocess.CompletedProcess([], kode, stdout, stderr)
                keluaran = StringIO()
                with redirect_stdout(keluaran):
                    self.assertEqual(p90.main(["cek"], env), 1)
                self.assertEqual(json.loads(keluaran.getvalue()), {"status": status})


class Supabase(unittest.TestCase):
    def setUp(self):
        if not (JALUR in ("1", "3") or (JALUR in ("ci", "ci2") and os.environ.get("GITHUB_ACTIONS") == "true")):
            self.fail("Pilih SSN_JALUR=1, 3, atau jalur CI untuk integrasi P90.")
        self.psql = ["docker", "exec", "-i", "supabase_db_ssn-ck-jalur-" + JALUR,
                     "psql", "-XqAtw", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
                     "-U", "postgres", "-d", "postgres"]

    def db(self, query, galat=None):
        r = subprocess.run(self.psql, input=query, capture_output=True, text=True, timeout=70)
        if galat is not None:
            self.assertNotEqual(r.returncode, 0)
            self.assertIn(galat, r.stderr)
            return []
        ringkas = next((b for b in r.stderr.splitlines() if b.startswith("ERROR:")), "psql")
        self.assertEqual(r.returncode, 0, ringkas)
        return [json.loads(row) for row in r.stdout.splitlines() if row]

    def aksi(self, aksi):
        hasil, = self.db(p90.kueri(aksi))
        return p90.hasil_aman(json.dumps(hasil))

    def fixture(self):
        r = subprocess.run(["node", "--input-type=module", "-e", """
          import { masukanOutlet } from './packages/domain/test/p53-fixture.mjs';
          import { alamatUji } from './tests/local-auth.mjs';
          const { outlet, ck } = masukanOutlet().tarif.umum;
          const akun = JSON.parse(process.argv[1]).map(p => [p, alamatUji("qa-p90-sql-" + p)]);
          console.log(JSON.stringify({ outlet, ck, akun }));
        """, json.dumps(PENERIMA)], cwd=ROOT, capture_output=True, text=True, check=True)
        data = json.loads(r.stdout)
        akun = ", ".join(f"({kutip(peran)}, {kutip(alamat)})" for peran, alamat in data["akun"])
        tarif = ", ".join(kutip(json.dumps(data[k])) for k in ("outlet", "ck"))
        return (f"INSERT INTO hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) VALUES (DATE '2026-12-01',{tarif});\n"
                + p90.sql("uji_fixture").replace("/* IDENTITAS_QA */", akun))

    def lonceng(self):
        return """
SELECT coalesce(jsonb_agg(jsonb_build_array(u.peran, p.penerima, p.judul, p.alamat, p.teks)
  ORDER BY p.id), '[]')
FROM hrd.pemberitahuan p LEFT JOIN public.profil f ON f.id = p.penerima
LEFT JOIN public.undangan u ON u.id = f.undangan_id
WHERE EXISTS (SELECT FROM (""" + p90.sql("rencana") + """) r WHERE p.alamat IN (r.tautan, r.tautan_tugas));
"""

    def efek_luar(self):
        # Pemeriksaan hanya membandingkan sidik isi tabel, tanpa mengeluarkan baris mentah.
        return r"""
SELECT format('SELECT to_json(md5(coalesce(string_agg(md5(to_jsonb(x)::text), '''' ORDER BY md5(to_jsonb(x)::text)), '''')))
    FROM %I.%I x %s', schemaname, tablename,
    CASE WHEN (schemaname, tablename) = ('hrd', 'pemberitahuan')
      THEN $$WHERE alamat NOT IN (SELECT tautan FROM p90_rencana UNION ALL SELECT tautan_tugas FROM p90_rencana)$$ ELSE '' END)
FROM pg_tables WHERE schemaname IN ('fin', 'ck', 'storage', 'net')
  OR (schemaname = 'hrd' AND (tablename LIKE '%wallet%' OR tablename LIKE '%wa\_%' OR tablename IN
    ('pemberitahuan', 'ambil_barang', 'p54_transfer_resmi', 'gaji_tarif_karyawan')))
ORDER BY schemaname, tablename
\gexec
"""

    def putusan_tersimpan(self):
        return """
SELECT jsonb_build_object(
  'maintenance', (SELECT jsonb_agg(to_jsonb(m) ORDER BY m.id) FROM hrd.kerusakan m WHERE pelapor = 'P90-01'),
  'checkpoint', (SELECT jsonb_agg(to_jsonb(c) ORDER BY c.id) FROM hrd.log_checkpoint c WHERE pelaku = md5('P90:pelaku')::uuid));
"""

    def potret(self):
        return """
SELECT jsonb_agg(jsonb_build_object('bulan', b::date,'sumber',hrd.p54_masukan(b::date),
  'overlay',hrd.p54_overlay(b::date)) ORDER BY b)
FROM generate_series(DATE '2026-11-01', DATE '2027-01-01', INTERVAL '1 month') b;
"""

    def bagian_aksi(self, aksi, tambahan=""):
        # Jalankan transaksi nyata dalam satu sesi lokal dan lepaskan objek bantu antar aksi.
        sql = p90.kueri(aksi).split(p90.INISIASI, 1)[1].removesuffix("COMMIT;\n")
        if aksi != "cek":
            sql += """
DROP VIEW p90_lonceng_diharapkan, p90_lonceng_aktual, p90_lonceng_luar, p90_keadaan,
  p90_slot, p90_pemicu, p90_rencana;
DROP TABLE p90_hasil, p90_sebelum;
DROP TABLE IF EXISTS p90_slot_isi;
"""
        return sql + tambahan

    def test_integrasi_putusan_lonceng_dan_gaji(self):
        self.assertEqual(self.aksi("cek")["cocok"], 0)
        rencana = "CREATE TEMP VIEW p90_rencana AS " + p90.sql("rencana") + ";\n"
        efek = rencana + self.efek_luar() + "DROP VIEW p90_rencana;\n"
        pemisah = "SELECT to_json('pemisah'::text);\n"
        sql = ("BEGIN ISOLATION LEVEL SERIALIZABLE;\n" + p90.INISIASI + self.fixture() + "\n"
               + self.potret() + efek + pemisah + self.bagian_aksi("cek") + efek + pemisah
               + self.bagian_aksi("isi") + self.potret() + self.lonceng() + efek + pemisah
               + self.putusan() + self.potret() + self.lonceng() + self.putusan_tersimpan() + efek + pemisah
               + self.bagian_aksi("isi") + self.lonceng() + self.putusan_tersimpan() + efek + pemisah
               + self.nomor_normal() + self.bagian_aksi("hapus") + efek + pemisah
               + self.bagian_aksi("hapus") + "ROLLBACK;\n")
        paket = [[]]
        for item in self.db(sql):
            if item == "pemisah":
                paket.append([])
            else:
                paket[-1].append(item)
        awal, cek, isi, putus, ulang, hapus, kosong = paket
        self.assertTrue(cek[0]["aman"])
        self.assertEqual(awal[1:], cek[1:])
        self.assertEqual(isi[0]["status"], "terisi")
        self.assertEqual(tuple(isi[0][k] for k in ("karyawan", "maintenance", "checkpoint", "cocok")), (1, 4, 4, 9))
        self.assertEqual(ulang[0]["status"], "sudah_lengkap")
        self.assertEqual(ulang[1:3], putus[1:3])
        self.assertEqual(hapus[0]["status"], "terhapus")
        self.assertEqual(hapus[0]["lonceng"], 0)
        self.assertEqual(kosong[0]["status"], "sudah_kosong")
        for dampak in (isi[3:], putus[3:], ulang[3:], hapus[1:]):
            self.assertEqual(dampak, awal[1:])
        with self.subTest("lonceng per peran dan akun"):
            self.assert_lonceng(isi[2], putus[1])
        gaji = subprocess.run(["node", str(ROOT / "scripts/data-contoh/p90_uji_rekap.mjs")],
                              input=json.dumps([awal[0], isi[1], putus[0]]), capture_output=True, text=True, timeout=25)
        self.assertEqual(gaji.returncode, 0, "Rekap gaji berubah atau pembanding kehadiran tidak tersedia.")

    def assert_lonceng(self, isi, putus):
        self.assertTrue(all(peran in ("owner", "manager") and judul == "Laporan kerusakan baru"
                            and teks.endswith("perlu divalidasi.") for peran, _, judul, _, teks in isi))
        self.assertTrue(all(n == 4 for n in Counter((peran, orang) for peran, orang, *_ in isi).values()))
        self.assertTrue(all(n == 1 for n in Counter((orang, alamat) for _, orang, _, alamat, _ in isi).values()))
        def akun(peran):
            return str(UUID(md5(f"p90-uji-{peran}".encode()).hexdigest()))
        for peran in ("owner", "manager"):
            self.assertEqual(sum(orang == akun(peran) for _, orang, *_ in isi), 4)
        baru = Counter(map(tuple, putus)) - Counter(map(tuple, isi))
        self.assertEqual(sum((Counter(map(tuple, isi)) - Counter(map(tuple, putus))).values()), 0)
        self.assertTrue(all(peran == "logistik" for peran, *_ in baru))
        for orang, jumlah in Counter(orang for peran, orang, *_ in baru.elements()).items():
            self.assertEqual(jumlah, 2)
            self.assertEqual({judul for _, uid, judul, _, _ in baru if uid == orang},
                             {"Tugas maintenance baru", "Hasil maintenance belum sesuai"})
        self.assertEqual(sum(jumlah for (_, orang, *_), jumlah in baru.items() if orang == akun("logistik")), 2)
        self.assertFalse(any(orang in (akun("crew"), akun("inventory")) for _, orang, *_ in putus))

    def putusan(self):
        return (
            sebagai("inventory") + harus_gagal(validasi(1, "Valid"), "AKSES_DITOLAK", "42501")
            + harus_gagal(verifikasi(3, "Sesuai"), "AKSES_DITOLAK", "42501")
            + harus_gagal(checkpoint(1, "Setujui"), "AKSES_DITOLAK", "42501") + "RESET ROLE;\n"
            + sebagai("owner")
            + f"""
DO $$ BEGIN
  IF (SELECT array_agg(a->>'status' ORDER BY a->>'aset')
      FROM jsonb_array_elements(public.hrd_daftar_maintenance()->'laporan') a
      WHERE a->>'aset' LIKE 'CONTOH P90 %') IS DISTINCT FROM
      ARRAY['Perlu validasi','Perlu validasi','Perlu verifikasi','Perlu verifikasi']
    OR public.hrd_detail_maintenance({id_p90("maintenance", 3)})->'foto' IS DISTINCT FROM '[]'::jsonb
    OR (SELECT array_agg(a->>'status' ORDER BY a->>'keterangan')
      FROM jsonb_array_elements(public.hrd_laporan_checkpoint('{{"bulan":"2026-12-01"}}')->'baris') a
      WHERE a->>'keterangan' LIKE 'CONTOH P90 %' AND a->'foto'='null'::jsonb)
      IS DISTINCT FROM ARRAY['Perlu dicek','Perlu dicek','Tepat','Telat']
  THEN RAISE EXCEPTION 'P90 uji daftar'; END IF;
END $$;
"""
            + harus_gagal(verifikasi(4, "Belum sesuai", "  "), "Periksa keputusan dan alasan verifikasi.")
            + harus_gagal(checkpoint(2, "Tolak", "  "), "Pilih kejadian dan isi alasan bila ditolak.")
            + f"""
DO $$ BEGIN
  PERFORM {validasi(1, "Valid")};
  PERFORM {validasi(2, "Tidak valid")};
  PERFORM {verifikasi(3, "Sesuai")};
  PERFORM {verifikasi(4, "Belum sesuai", "Alasan uji")};
  PERFORM {checkpoint(1, "Setujui")};
  PERFORM {checkpoint(2, "Tolak", "Alasan uji")};
END $$;
RESET ROLE;
DO $$ BEGIN
  IF (SELECT array_agg(hrd.status_maintenance(m) ORDER BY aset) FROM hrd.kerusakan m WHERE pelapor = 'P90-01')
      IS DISTINCT FROM ARRAY['Belum dikerjakan','Dikecualikan','Terverifikasi','Belum sesuai']
    OR (SELECT array_agg(hrd.status_checkpoint(c) ORDER BY keterangan) FROM hrd.log_checkpoint c
      WHERE pelaku = md5('P90:pelaku')::uuid) IS DISTINCT FROM ARRAY['Tepat','Tidak dihitung','Tepat','Telat']
  THEN RAISE EXCEPTION 'P90 uji hasil putusan'; END IF;
END $$;
"""
        )

    def nomor_normal(self):
        return """
SAVEPOINT nomor_normal;
INSERT INTO storage.objects(bucket_id, name)
VALUES ('hrd-maintenance', md5('p90-uji-crew')::uuid || '/p90-uji.jpg');
CREATE TEMP TABLE p90_urutan_awal AS SELECT coalesce(max(split_part(nomor,'-',3)::int),0)+1 AS n
FROM hrd.kerusakan WHERE (dibuat AT TIME ZONE 'Asia/Jakarta')::date = (statement_timestamp() AT TIME ZONE 'Asia/Jakarta')::date;
GRANT SELECT ON p90_urutan_awal TO authenticated;
""" + sebagai("crew") + """
DO $$ DECLARE laporan uuid;
BEGIN
  laporan := public.hrd_lapor_kerusakan(jsonb_build_object('lokasi','Outlet','aset','Aset baru uji',
    'deskripsi','Laporan baru uji','foto',jsonb_build_array(auth.uid()::text || '/p90-uji.jpg')));
  IF split_part(public.hrd_detail_maintenance(laporan)->>'nomor','-',3)::int
     IS DISTINCT FROM (SELECT n FROM p90_urutan_awal) THEN RAISE EXCEPTION 'P90 uji nomor'; END IF;
END $$;
RESET ROLE;
ROLLBACK TO nomor_normal;
"""

    def test_prasyarat_dan_rollback(self):
        self.assertTrue(self.aksi("cek")["aman"])
        self.db(p90.kueri("isi").replace("/* SESUDAH_TULIS */", "RAISE EXCEPTION 'P90 uji rollback';"), "P90 uji rollback")
        self.assertEqual(self.aksi("cek")["cocok"], 0)
        self.db(p90.kueri("isi").replace("/* SESUDAH_TULIS */",
                "DELETE FROM hrd.log_checkpoint WHERE id = md5('P90:checkpoint:1')::uuid;"), "P9001")
        self.assertEqual(self.aksi("cek")["cocok"], 0)
        for sql, status in (
            ("INSERT INTO hrd.maintenance_bulan(bulan,ringkasan) VALUES (DATE '2026-12-01','{}');", "bulan_terkunci"),
            ("INSERT INTO hrd.karyawan(id,outlet_id,nama_lengkap,jabatan) VALUES ('P90-01','HO','Benturan','Staff');", "tertahan"),
            ("UPDATE hrd.outlet SET aktif=false WHERE id='HO';", "prasyarat_gagal"),
            ("ALTER TABLE hrd.log_checkpoint DISABLE TRIGGER tolak_foto_titipan;", "tertahan"),
            ("CREATE TRIGGER p90_asing AFTER INSERT ON hrd.karyawan FOR EACH ROW EXECUTE FUNCTION hrd.tolak_foto_titipan();", "tertahan"),
        ):
            with self.subTest(status=status):
                hasil, = self.db("BEGIN ISOLATION LEVEL SERIALIZABLE;\n" + p90.INISIASI + sql + "\n"
                                 + self.bagian_aksi("isi") + "ROLLBACK;")
                self.assertEqual(hasil["status"], status)
                self.assertFalse(hasil["aman"])

    def test_tiga_pemicu_wajib(self):
        for tabel, pemicu, fungsi in (
            ("karyawan", "gaji_catat_tarif_lama", "gaji_catat_tarif_lama"),
            ("kerusakan", "pemberitahuan_maintenance", "kabari_maintenance"),
            ("log_checkpoint", "periksa_umur_foto", "periksa_umur_foto_logistik"),
        ):
            for sql in (
                f"DROP TRIGGER {pemicu} ON hrd.{tabel};",
                f"DROP FUNCTION hrd.{fungsi}() CASCADE;",
            ):
                with self.subTest(sql=sql):
                    hasil, = self.db("BEGIN ISOLATION LEVEL SERIALIZABLE;\n" + p90.INISIASI + sql + "\n"
                                     + self.bagian_aksi("isi") + "ROLLBACK;")
                    self.assertEqual(hasil["status"], "tertahan")
                    self.assertFalse(hasil["aman"])

    def test_hapus_tertahan_bila_ada_rujukan(self):
        awal, hapus, isi_ulang = self.db(
            "BEGIN ISOLATION LEVEL SERIALIZABLE;\n" + p90.INISIASI + self.bagian_aksi("isi")
            + """
INSERT INTO hrd.kerusakan_foto(jalur, laporan, jenis)
VALUES ('p90-uji-rujukan', md5('P90:maintenance:1')::uuid, 'laporan');
"""
            + self.bagian_aksi("hapus")
            + "DELETE FROM hrd.log_checkpoint WHERE id = md5('P90:checkpoint:1')::uuid;\n"
            + self.bagian_aksi("isi") + "ROLLBACK;"
        )
        self.assertEqual(awal["status"], "terisi")
        self.assertEqual(hapus["status"], "tertahan")
        self.assertEqual(hapus["tertahan"], 9 + awal["lonceng"])
        self.assertEqual(isi_ulang["status"], "tertahan")
        self.assertEqual(isi_ulang["checkpoint"], 3)

    def test_benturan_transaksi(self):
        with subprocess.Popen(self.psql, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              stderr=subprocess.PIPE, text=True) as penulis:
            try:
                penulis.stdin.write("BEGIN; UPDATE hrd.outlet SET aktif=aktif WHERE id='HO'; SELECT 'siap';\n")
                penulis.stdin.flush()
                self.assertEqual(penulis.stdout.readline().strip(), "siap")
                self.db(p90.kueri("isi"), "55P03")
            finally:
                penulis.communicate("ROLLBACK;\n", timeout=10)
        self.assertEqual(self.aksi("cek")["cocok"], 0)


if __name__ == "__main__":
    unittest.main()

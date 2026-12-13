"""Pagar workflow dan integrasi P87. Fixture hanya di Supabase lokal dan di-rollback."""

from contextlib import redirect_stdout
from io import StringIO
import json
import os
import re
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch
from uuid import uuid4

import p87

ROOT = Path(__file__).resolve().parents[2]
JALUR = os.environ.get("SSN_JALUR")
PK = ("87000000-0000-4000-8000-000000000001", "87000000-0000-4000-8000-000000000002")
GITHUB = {
    "GITHUB_ACTIONS": "true",
    "GITHUB_EVENT_NAME": "workflow_dispatch",
    "GITHUB_REF": "refs/heads/main",
    "GITHUB_REPOSITORY": "uji/ssn",
    "GITHUB_WORKFLOW_REF": "uji/ssn/.github/workflows/pengajuan-contoh-staging.yml@refs/heads/main",
    "GITHUB_RUN_ATTEMPT": "1",
}


def literal(nilai):
    return "'" + nilai.replace("'", "''") + "'"


def masuk(peran):
    return f"""
      SELECT set_config('request.jwt.claim.sub',pg_temp.p87_uid('{peran}')::text,true) \\g /dev/null
      SET LOCAL ROLE authenticated;
    """


def status(isi):
    return f"""
      DO $$ BEGIN IF (SELECT status FROM p87_hasil) IS DISTINCT FROM '{isi}' THEN
        RAISE EXCEPTION 'P87_UJI_STATUS_{isi}'; END IF; END $$;
      TRUNCATE p87_hasil;
    """


def cek_dalam_transaksi():
    # Jalankan isi kueri cek pada fixture yang masih berada dalam transaksi rollback.
    return p87.kueri("cek").split(p87.INISIASI, 1)[1].removesuffix("COMMIT;\n")


def snapshot(fase):
    return f"""
    SELECT jsonb_build_object('fase','{fase}','bulan',b::date,'target',DATE '2026-12-01',
       'sumber',s,'tanda',hrd.p54_tanda(b::date,s),'overlay',hrd.p54_overlay(b::date))
    FROM generate_series(DATE '2026-11-01',DATE '2027-01-01',interval '1 month') b
    CROSS JOIN LATERAL hrd.p54_masukan(b::date) s ORDER BY b;
    """


def putuskan(ajuan, putusan, catatan=""):
    data = json.dumps({"id": ajuan, "putusan": putusan, "catatan": catatan})
    return f"public.hrd_m2_putuskan({literal(data)}::jsonb)"


def sql_tutup(data):
    # Tanggal di JSON diubah bersama tanggal SQL oleh uji_ekuivalen_tutup.
    data = literal(json.dumps(data).replace(data["bulan"], "2026-12-01"))
    return f"""
      SAVEPOINT uji_tutup;
      SELECT to_json(public.hrd_p54_tutup(DATE '2026-12-01',pg_temp.p87_uid('owner'),
         hrd.p54_tanda(DATE '2026-12-01',hrd.p54_masukan(DATE '2026-12-01')), {data}::jsonb));
      ROLLBACK TO uji_tutup;
    """


def skenario(tutup=None):
    cek_owner = """
    DO $$
    BEGIN
      IF (SELECT count(*) FROM jsonb_array_elements(public.hrd_m2_daftar('{}')) a
        WHERE a->>'jenis' = 'izin' AND a->>'status' = 'Menunggu HRD'
          AND a->>'tanggal' LIKE '2026-12-%' AND a->>'nama' LIKE 'CONTOH P87%'
          AND a->>'nomor' LIKE 'CONTOH P87%' AND a->'bukti' = '[]') <> 2
        OR coalesce((public.hrd_m2_daftar(jsonb_build_object('id','PK1')) #>> '{0,nama}'),'')
          <> 'CONTOH P87 01' THEN RAISE EXCEPTION 'P87_UJI_DAFTAR'; END IF;
    END $$;
    """.replace("PK1", PK[0])
    putusan = f"""
    DO $$ BEGIN
      BEGIN
        PERFORM {putuskan(PK[1], "Ditolak", "   ")};
        RAISE EXCEPTION USING ERRCODE = 'XX000', MESSAGE = 'P87_UJI_ALASAN';
      EXCEPTION WHEN raise_exception THEN
        IF SQLERRM <> 'Isi putusan dan catatan yang valid. Catatan wajib saat menolak.' THEN RAISE; END IF;
      END;
      PERFORM {putuskan(PK[0], "Disetujui")};
      PERFORM {putuskan(PK[1], "Ditolak", "Alasan uji")};
      IF (SELECT array_agg(a->>'status' ORDER BY a->>'nomor') FROM jsonb_array_elements(public.hrd_m2_daftar('{{}}')) a
          WHERE a->>'nomor' LIKE 'CONTOH P87%') IS DISTINCT FROM ARRAY['Disetujui','Ditolak'] THEN
        RAISE EXCEPTION 'P87_UJI_BACA_ULANG';
      END IF;
    END $$;
    RESET ROLE;
    DO $$ BEGIN
      IF (SELECT count(*) FROM hrd.pengajuan_riwayat h JOIN p87_rencana r ON r.pengajuan_id = h.pengajuan_id
        JOIN hrd.pengajuan a ON a.id = h.pengajuan_id
        WHERE h.aksi = a.status AND h.pelaku = pg_temp.p87_uid('owner') AND h.waktu = a.diperiksa) <> 2
        OR (SELECT count(*) FROM hrd.pengajuan_riwayat h JOIN p87_rencana r ON r.pengajuan_id = h.pengajuan_id) <> 2
      THEN RAISE EXCEPTION 'P87_UJI_RIWAYAT'; END IF;
    END $$;
    """
    tolak_peran = f"""
    DO $$ BEGIN
      BEGIN
        PERFORM {putuskan(PK[0], "Disetujui")};
        RAISE EXCEPTION 'P87_UJI_AKSES_TULIS';
      EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    END $$;
    RESET ROLE;
    """
    baca_terbatas = """
    DO $$ BEGIN
      IF EXISTS (SELECT FROM jsonb_array_elements(public.hrd_m2_daftar('{}')) a
        WHERE a->>'nomor' LIKE 'CONTOH P87%') THEN RAISE EXCEPTION 'P87_UJI_AKSES_BACA'; END IF;
    END $$;
    """
    awal = masuk("owner") + """
      SELECT set_config('p87.uji_beranda',coalesce(public.hrd_p48_dashboard()#>>'{pengajuan,izin}','0'),true) \\g /dev/null
      RESET ROLE;
      CREATE TEMP TABLE p87_tanda_awal AS
        SELECT hrd.p54_tanda(DATE '2026-12-01',hrd.p54_masukan(DATE '2026-12-01')) AS tanda;
    """
    beranda = """
      DO $$ BEGIN
        IF coalesce((public.hrd_p48_dashboard()#>>'{pengajuan,izin}')::integer,0)
          <> current_setting('p87.uji_beranda')::integer + DELTA THEN RAISE EXCEPTION 'P87_UJI_BERANDA'; END IF;
      END $$;
    """
    basi = """
      DO $$ BEGIN
        BEGIN
          PERFORM public.hrd_p54_tutup(DATE '2026-12-01',pg_temp.p87_uid('owner'),
            (SELECT tanda FROM p87_tanda_awal),jsonb_build_object('bulan',DATE '2026-12-01',
              'orang','[]'::jsonb,'temuan','{}'::jsonb,'tidakTampil','[]'::jsonb));
          RAISE EXCEPTION USING ERRCODE = 'XX000', MESSAGE = 'P87_UJI_TANDA_BASI';
        EXCEPTION WHEN raise_exception THEN
          IF SQLERRM <> 'Sumber periode berubah. Buka ulang peringatan sebelum menutup.' THEN RAISE; END IF;
        END;
      END $$;
    """
    return "\n".join([
        awal, snapshot("awal"), sql_tutup(tutup["awal"]) if tutup else "",
        p87.sql("isi"), status("terisi"), snapshot("isi"), p87.sql("isi"), status("sudah_lengkap"),
        basi if tutup else "",
        masuk("owner"), cek_owner, beranda.replace("DELTA","2"), "RESET ROLE;",
        masuk("crew"), baca_terbatas, tolak_peran, masuk("finance"), baca_terbatas, tolak_peran,
        masuk("inventory"), """DO $$ BEGIN
          BEGIN PERFORM public.hrd_m2_daftar('{}'); RAISE EXCEPTION 'P87_UJI_AKSES_DAFTAR';
          EXCEPTION WHEN insufficient_privilege THEN NULL; END;
        END $$;""", tolak_peran,
        masuk("owner"), putusan, masuk("owner"), beranda.replace("DELTA","0"), "RESET ROLE;",
        cek_dalam_transaksi(), snapshot("putus"), sql_tutup(tutup["putus"]) if tutup else "",
        p87.sql("isi"), status("sudah_lengkap"), p87.sql("hapus"), status("ada_putusan"),
        """
        DO $$ BEGIN
          IF pg_temp.p87_jejak() - 'hrd.pengajuan_riwayat'
            IS DISTINCT FROM (SELECT (data->'jejak') - 'hrd.pengajuan_riwayat' FROM p87_jejak_uji)
            OR (SELECT coalesce(jsonb_agg(to_jsonb(h) ORDER BY h.id),'[]') FROM hrd.pengajuan_riwayat h
              WHERE NOT EXISTS (SELECT FROM p87_rencana r WHERE r.pengajuan_id = h.pengajuan_id))
              IS DISTINCT FROM (SELECT data FROM p87_audit_uji)
            THEN RAISE EXCEPTION 'P87_UJI_DAMPAK_PUTUS'; END IF;
        END $$;
        """,
    ])


class Pagar(unittest.TestCase):
    def test_sebelum_koneksi(self):
        with patch.object(p87, "staging") as db, redirect_stdout(StringIO()):
            for argv, env in (
                ([], GITHUB), (["isi", "--uji"], GITHUB), (["diagnosis"], GITHUB),
                (["isi"], {**GITHUB, "GITHUB_REF": "refs/heads/codex/p87"}),
                (["isi"], {**GITHUB, "GITHUB_EVENT_NAME": "push"}),
                (["isi"], {**GITHUB, "GITHUB_WORKFLOW_REF": "uji/ssn/.github/workflows/lain.yml@refs/heads/main"}),
                (["isi"], {**GITHUB, "GITHUB_RUN_ATTEMPT": "2"}),
                (["hapus"], {**GITHUB, "GITHUB_RUN_ATTEMPT": "2"}),
                (["cek"], {}),
            ):
                self.assertEqual(p87.main(argv, env), 1)
            db.assert_not_called()
        self.assertEqual(p87.aksi_github(["cek"], {**GITHUB, "GITHUB_RUN_ATTEMPT": "2"}), "cek")

    def test_tujuan_tls_dan_log(self):
        from data_contoh import wallet
        ref = wallet.STAGING["project_id"]
        env = {**GITHUB, "STAGING_PROJECT_REF": ref, "STAGING_DB_CA": "CA sintetis", "PATH": "/usr/bin"}
        # URL tiruan hanya dipakai oleh subprocess yang di-mock.
        url = f"postgresql://postgres:{uuid4().hex}@db.{ref}.supabase.co/postgres"
        env["STAGING_DB_URL"] = url + "?sslmode=require"
        raw = json.dumps(dict.fromkeys(p87.HITUNG, 0) | dict.fromkeys(p87.PAGAR, True) | {"status": "cek"})
        with (
            patch.object(p87.shutil, "which", return_value="/usr/bin/psql"),
            patch.object(p87.subprocess, "run") as run,
        ):
            for ganti in (
                {"STAGING_PROJECT_REF": "ref-sintetis-lain"},
                {"STAGING_DB_CA": ""},
                {"STAGING_DB_URL": "postgresql://host-tiruan.invalid/postgres"},
                {"STAGING_DB_URL": url + "?host=lain.invalid"},
                {"STAGING_DB_URL": url + "?sslmode=disable"},
            ):
                with self.assertRaisesRegex(p87.Ditolak, "^tujuan_tidak_valid$"):
                    p87.staging("cek", {**env, **ganti})
            run.assert_not_called()
            run.return_value = subprocess.CompletedProcess([], 0, raw, "")
            self.assertTrue(p87.staging("cek", env)["aman"])
            panggil = run.call_args
            self.assertEqual(panggil.kwargs["env"]["PGSSLMODE"], "verify-full")
            self.assertEqual(panggil.kwargs["env"]["PGGSSENCMODE"], "disable")
            self.assertTrue(panggil.kwargs["env"]["PGSSLROOTCERT"].endswith("/root.crt"))
            self.assertIn("READ ONLY", panggil.kwargs["input"])
            self.assertNotIn("://", " ".join(panggil.args[0]))
            for kode, out, err, pesan in (
                (2, "", "SSL certificate DETAIL-TIRUAN", "verifikasi_tls_gagal"),
                (3, "", "ERROR: DETAIL-TIRUAN", "transaksi_gagal"),
                (3, "", "ERROR:  40001\nDETAIL-TIRUAN", "data_berubah_atau_terkunci"),
                (0, '{"data":"DETAIL-TIRUAN"}', "", "hasil_tidak_valid"),
            ):
                hasil = StringIO()
                run.return_value = subprocess.CompletedProcess([], kode, out, err)
                with redirect_stdout(hasil):
                    self.assertEqual(p87.main(["cek"], env), 1)
                self.assertEqual(json.loads(hasil.getvalue()), {"status": pesan})


class Supabase(unittest.TestCase):
    def setUp(self):
        if not (JALUR == "1" or (JALUR in ("ci", "ci2") and os.environ.get("GITHUB_ACTIONS") == "true")):
            self.fail("Pilih Supabase lokal jalur 1 atau jalur CI untuk integrasi P87.")
        self.psql = ["docker", "exec", "-i", "supabase_db_ssn-ck-jalur-" + JALUR,
                     "psql", "-XqAtw", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
                     "-U", "postgres", "-d", "postgres"]

    def db(self, query, galat=None):
        hasil = subprocess.run(self.psql, input=query, capture_output=True, text=True, timeout=80)
        if galat:
            self.assertNotEqual(hasil.returncode, 0, "Transaksi uji seharusnya batal.")
            self.assertTrue(galat in hasil.stderr, f"DB lokal tidak mengembalikan penolakan {galat}.")
            return []
        kode = re.search(r"^ERROR: +([A-Z0-9]{5}): (P87_(?:UJI|ROLLBACK)[a-zA-Z0-9_]*$)?", hasil.stderr, re.M)
        label = " ".join(bagian for bagian in kode.groups() if bagian) if kode else "psql"
        self.assertEqual(hasil.returncode, 0, "DB lokal gagal / " + label)
        return [json.loads(baris) for baris in hasil.stdout.splitlines() if baris]

    def kosong(self):
        hasil, = self.db(p87.kueri("cek"))
        p87.hasil_aman(json.dumps(hasil))
        self.assertEqual((hasil["karyawan"], hasil["pengajuan"], hasil["cocok"]), (0, 0, 0))
        return hasil

    def init(self):
        return p87.kueri("isi").split(p87.sql("isi"), 1)[0]

    def dalam_jendela(self, sql, waktu="2026-12-14 12:00+07"):
        # Hanya query fixture, bukan program workflow atau fungsi migrasi.
        return sql.replace("clock_timestamp() AT TIME ZONE", f"TIMESTAMPTZ '{waktu}' AT TIME ZONE")

    def ekuivalen_tutup(self, sql):
        return (sql.replace("2027-01", "P87-BULAN-BERIKUT")
                   .replace("2026-11", "2026-09").replace("2026-12", "2026-10")
                   .replace("P87-BULAN-BERIKUT", "2026-11"))

    def fixture(self):
        proses = subprocess.run(["node", "--input-type=module", "-e", """
          import { masukanOutlet } from './packages/domain/test/p53-fixture.mjs';
          import { alamatUji } from './tests/local-auth.mjs';
          const { outlet, ck } = masukanOutlet().tarif.umum;
          const akun = ["owner","finance","crew","inventory"].map(p => [p, alamatUji("qa-p87-" + p)]);
          console.log(JSON.stringify({ outlet, ck, akun }));
        """], capture_output=True, text=True, check=True)
        data = json.loads(proses.stdout)
        outlet, ck = (literal(json.dumps(data[k])) for k in ("outlet", "ck"))
        akun = ", ".join(f"({literal(peran)},{literal(alamat)})" for peran, alamat in data["akun"])
        return (f"INSERT INTO hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) VALUES (DATE '2026-12-01',{outlet},{ck});\n"
                + p87.sql("uji_fixture").replace("/* IDENTITAS_QA */", akun) + "\n")

    def rekap(self, jejak):
        hasil = subprocess.run(["node", str(ROOT / "scripts/data-contoh/p87_uji_rekap.mjs")],
                              input=json.dumps(jejak), capture_output=True, text=True, timeout=15)
        self.assertEqual(hasil.returncode, 0, "Hitungan domain atau kelayakan pembanding tidak cocok.")
        return json.loads(hasil.stdout)

    def test_putusan_owner_rekap_dan_tutup(self):
        awal = self.kosong()
        fixture = self.init() + self.fixture()
        query = self.dalam_jendela(fixture + skenario() + "\nROLLBACK;")
        hasil = self.db(query)
        cek, = [baris for baris in hasil if baris.get("status") == "cek"]
        self.assertEqual((cek["aman"], cek["cocok"], cek["menunggu"], cek["tertahan"]), (True, 4, 0, 0))
        self.rekap(hasil)
        self.assertEqual(self.kosong(), awal)
        self.assertEqual(self.db("""
          SELECT to_json(hrd.batas_banding(DATE '2026-12-01') = TIMESTAMPTZ '2027-01-03 00:00+07');
        """), [True])
        self.db("SELECT hrd.p54_jaga_tenggat_tutup(DATE '2026-12-01',TIMESTAMPTZ '2026-12-31 23:59:59+07');",
                galat="Periode hanya bisa ditutup")
        self.db("""SELECT hrd.p54_jaga_tenggat_tutup(DATE '2026-12-01',TIMESTAMPTZ '2027-01-03 00:00+07') \\g /dev/null
        """)
        pembanding = self.rekap(self.db(self.ekuivalen_tutup(query)))
        sudah = self.ekuivalen_tutup(self.dalam_jendela(fixture + skenario(pembanding) + "\nROLLBACK;"))
        self.assertEqual(len([baris for baris in self.db(sudah) if isinstance(baris, str)]), 2)
        self.assertEqual(self.kosong(), awal)

    def test_cek_dan_hapus_bersih(self):
        awal = self.kosong()
        self.assertEqual(self.kosong(), awal)
        isi = p87.kueri("isi")
        if not awal["jendela"]:
            isi = self.dalam_jendela(isi)
        try:
            hasil, = self.db(isi)
            self.assertEqual(hasil["status"], "terisi")
            self.assertEqual((hasil["menunggu"], hasil["cocok"]), (2, 4))
            cek, = self.db(p87.kueri("cek"))
            self.assertEqual((cek["menunggu"], cek["cocok"]), (2, 4))
            ulang, = self.db(isi)
            self.assertEqual(ulang, {**hasil, "status": "sudah_lengkap"})
        finally:
            hasil, = self.db(p87.kueri("hapus"))
            self.assertEqual(hasil["status"], "terhapus")
        self.assertEqual(self.kosong(), awal)
        ulang, = self.db(p87.kueri("hapus"))
        self.assertEqual(ulang["status"], "sudah_kosong")

    def test_prasyarat_dan_rujukan(self):
        isi, hapus = p87.sql("isi"), p87.sql("hapus")
        tabel_uji = "CREATE TABLE hrd.p87_uji_rujukan(id text REFERENCES hrd.karyawan ON DELETE CASCADE);"
        awal, sisa = self.init().split(p87.INISIASI, 1)
        query = [awal + p87.INISIASI, tabel_uji, sisa, self.fixture()]
        for setup, alasan in (
            ("UPDATE hrd.outlet SET aktif = false WHERE id = '01';", "lokasi_tidak_tersedia"),
            ("""INSERT INTO hrd.p54_periode_tutup (bulan, ditutup_oleh, tanda_sumber, snapshot, sumber)
                VALUES (DATE '2026-12-01', pg_temp.p87_uid('owner'), 'uji', '{}', '{}');""", "periode_tutup"),
            ("INSERT INTO hrd.karyawan(id,outlet_id,nama_lengkap,jabatan) VALUES ('P87-01','01','Benturan','Staff');", "benturan"),
            ("ALTER TABLE hrd.pengajuan DISABLE TRIGGER p54_kunci_pengajuan;", "pemicu_berubah"),
        ):
            query.extend(["SAVEPOINT pagar;", setup, isi, status(alasan), "ROLLBACK TO pagar;"])
        query.extend([isi, status("terisi"), "SAVEPOINT contoh;",
            "UPDATE hrd.karyawan SET akun_id = pg_temp.p87_uid('finance') WHERE id = 'P87-01';",
            isi, status("akun_tertaut"), hapus, status("akun_tertaut"), "ROLLBACK TO contoh;",
            "INSERT INTO hrd.p87_uji_rujukan VALUES ('P87-01');",
            isi, status("rujukan_asing"), hapus, status("rujukan_asing"), "ROLLBACK;"])
        self.db(self.dalam_jendela("\n".join(query)))
        for waktu in ("2026-12-06 23:59:59+07", "2027-01-01 00:00+07"):
            self.db(self.dalam_jendela(self.init() + isi + status("di_luar_jendela") + "ROLLBACK;", waktu))
        self.kosong()

    def test_cek_rujukan_pasca_isi(self):
        self.kosong()
        awal, sisa = self.init().split(p87.INISIASI, 1)
        buat = """
          CREATE TABLE hrd.p87_uji_fk (
            kiri text REFERENCES hrd.karyawan(id) ON DELETE CASCADE,
            kanan text REFERENCES hrd.karyawan(id)
          );
        """
        isi, hapus = p87.sql("isi"), p87.sql("hapus")
        cek = cek_dalam_transaksi()
        susun = [awal + p87.INISIASI, buat, sisa, isi, status("terisi"), cek]
        for setup in (
            "INSERT INTO hrd.karyawan_rahasia(karyawan_id) VALUES ('P87-01');",
            """INSERT INTO hrd.gaji_tarif_karyawan(berlaku_mulai,karyawan_id)
               VALUES (DATE '2026-12-01','P87-01');""",
            "INSERT INTO hrd.p87_uji_fk(kiri) VALUES ('P87-01');",
            "INSERT INTO hrd.p87_uji_fk(kanan) VALUES ('P87-02');",
        ):
            susun.extend(["SAVEPOINT fk;", setup, cek, "ROLLBACK TO fk;"])
        susun.extend(["INSERT INTO hrd.p87_uji_fk(kiri) VALUES ('P87-01');", cek,
                      isi, status("rujukan_asing"), hapus, status("rujukan_asing"), "ROLLBACK;"])
        hasil = self.db(self.dalam_jendela("\n".join(susun)))
        self.assertEqual(len(hasil), 6)
        for i, baris in enumerate(hasil):
            p87.hasil_aman(json.dumps(baris))
            self.assertEqual((baris["cocok"], baris["menunggu"]), (4, 2))
            self.assertEqual((baris["aman"], baris["tertahan"]), (i == 0, 0 if i == 0 else 4))
        self.kosong()

    def test_outlet_commit_sebelum_kunci(self):
        awal = self.kosong()
        self.assertTrue(awal["lokasi"])
        query = self.dalam_jendela(p87.kueri("isi")).removesuffix("COMMIT;\n")
        persiapan, kunci, sisa = query.partition("LOCK TABLE hrd.karyawan")
        self.assertTrue(kunci)
        with subprocess.Popen(self.psql, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              stderr=subprocess.PIPE, text=True) as sesi:
            try:
                sesi.stdin.write(persiapan + "\n\\echo siap\n")
                sesi.stdin.flush()
                self.assertEqual(sesi.stdout.readline().strip(), "siap")
                self.db("UPDATE hrd.outlet SET aktif = false WHERE id = '01';")
                hasil, _ = sesi.communicate(kunci + sisa + "\nROLLBACK;\n", timeout=20)
                self.assertEqual(sesi.returncode, 0, "Transaksi harus membaca outlet terbaru dan menolak isi.")
                baca = p87.hasil_aman(hasil)
                self.assertEqual((baca["status"], baca["lokasi"], baca["pengajuan"]),
                                 ("lokasi_tidak_tersedia", False, 0))
            finally:
                if sesi.poll() is None:
                    sesi.communicate("ROLLBACK;\n", timeout=15)
                self.db("UPDATE hrd.outlet SET aktif = true WHERE id = '01';")
        self.assertEqual(self.kosong(), awal)

    def test_rollback_tengah_dan_selisih(self):
        awal = self.kosong()
        isi = p87.kueri("isi")
        for marker, injeksi, galat in (
            ("  INSERT INTO hrd.pengajuan", "  RAISE EXCEPTION 'P87_UJI_TENGAH';\n", "P87_UJI_TENGAH"),
            ("  PERFORM pg_temp.p87_jaga_dampak", "  UPDATE hrd.outlet SET aktif = false WHERE id = '01';\n",
             "P87_ROLLBACK_DAMPAK"),
        ):
            self.assertEqual(isi.count(marker), 1)
            self.db(self.dalam_jendela(isi.replace(marker, injeksi + marker)), galat)
            self.assertEqual(self.kosong(), awal)

    def test_transaksi_berbarengan(self):
        awal = self.kosong()
        with subprocess.Popen(self.psql, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              stderr=subprocess.PIPE, text=True) as sesi:
            try:
                sesi.stdin.write("BEGIN; SET LOCAL idle_in_transaction_session_timeout = '12s';\n"
                                 "UPDATE hrd.outlet SET aktif = NOT aktif WHERE id = '01';\n"
                                 "SELECT to_json('siap'::text);\n")
                sesi.stdin.flush()
                self.assertEqual(json.loads(sesi.stdout.readline()), "siap")
                self.db(self.dalam_jendela(p87.kueri("isi")), galat="could not obtain lock")
            finally:
                sesi.communicate("ROLLBACK;\n", timeout=15)
        self.assertEqual(self.kosong(), awal)


if __name__ == "__main__":
    unittest.main(verbosity=2)

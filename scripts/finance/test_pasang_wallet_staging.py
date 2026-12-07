import contextlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlsplit


spec = importlib.util.spec_from_file_location("pasang_wallet", Path(__file__).with_name("pasang-wallet-staging.py"))
pasang = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pasang)
REF = pasang.STAGING["project_id"]
DB = f"postgresql://postgres:contoh@db.{REF}.supabase.co/postgres?sslmode=require"
ENV = {"STAGING_PROJECT_REF": REF, "STAGING_DB_URL": DB, "SUPABASE_ACCESS_TOKEN": "akses-contoh",
       "STAGING_DB_CA": "/uji/ca.pem"}


class PasangWallet(unittest.TestCase):
    def test_menolak_ref_dan_alamat_di_luar_staging_sebelum_memasang(self):
        for ubah in (
            {"STAGING_PROJECT_REF": "x" * 20},
            {"STAGING_DB_URL": DB.replace(REF, "x" * 20)},
            {"STAGING_DB_URL": DB.replace("sslmode=require", "hostaddr=127.0.0.1")},
            {"STAGING_DB_URL": DB.replace("/postgres?", ":6543/postgres?")},
        ):
            with self.subTest(ubah=ubah), patch.dict(pasang.os.environ, ENV | ubah, clear=True), \
                    patch.object(pasang.sys, "argv", ["skrip", "pasang"]), patch.object(pasang, "pasang_edge") as edge, \
                    patch.object(pasang, "pasang_vault") as vault:
                with self.assertRaises(SystemExit):
                    pasang.main()
                edge.assert_not_called()
                vault.assert_not_called()

    def test_edge_dan_vault_menerima_rahasia_yang_sama_tanpa_tampil_di_output(self):
        cetak = io.StringIO()
        with patch.dict(pasang.os.environ, ENV, clear=True), patch.object(pasang.sys, "argv", ["skrip", "pasang"]), \
                patch.object(pasang, "build_opener") as http, patch.object(pasang, "cari_psql", return_value="/uji/psql"), \
                patch.object(pasang.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, stderr="")) as psql, \
                contextlib.redirect_stdout(cetak):
            pasang.main()
        request = http.return_value.open.call_args.args[0]
        self.assertEqual(request.full_url, f"https://api.supabase.com/v1/projects/{REF}/secrets")
        edge = {r["name"]: r["value"] for r in json.loads(request.data)}
        self.assertEqual(edge["WALLET_MODE"], "mati")
        self.assertEqual(edge["WALLET_APP_URL"], pasang.STAGING["auth"]["site_url"])
        pemicu = edge["WALLET_CRON_SECRET"]
        self.assertGreaterEqual(len(pemicu), 43)
        args, opts = psql.call_args
        self.assertNotIn(pemicu, str(args))
        self.assertNotIn(pemicu, str(opts["env"]))
        self.assertIn(f"wallet_cron_secret\t{pemicu}\n", opts["input"])
        self.assertIn(f"wallet_project_url\thttps://{REF}.supabase.co\n", opts["input"])
        self.assertEqual(opts["env"]["PGSSLMODE"], "verify-full")
        self.assertEqual(opts["env"]["PGSSLROOTCERT"], ENV["STAGING_DB_CA"])
        self.assertEqual((opts["stdout"], opts["stderr"]), (subprocess.DEVNULL, subprocess.PIPE))
        self.assertNotIn(pemicu, cetak.getvalue())

    def test_ca_kosong_menolak_aksi_db_sebelum_menghubungi_layanan(self):
        for aksi in ("pasang", "status", "tahan", "nyalakan", "pulihkan"):
            with self.subTest(aksi=aksi), patch.dict(pasang.os.environ, ENV | {"STAGING_DB_CA": " \n"}, clear=True), \
                    patch.object(pasang.sys, "argv", ["skrip", aksi]), patch.object(pasang, "jalankan") as jalankan:
                with self.assertRaisesRegex(SystemExit, "DB / TLS: secret repo STAGING_DB_CA kosong"):
                    pasang.main()
                jalankan.assert_not_called()
        with patch.dict(pasang.os.environ, ENV | {"STAGING_DB_CA": ""}, clear=True), \
                patch.object(pasang.sys, "argv", ["skrip", "matikan"]), patch.object(pasang, "jalankan") as jalankan:
            pasang.main()
            jalankan.assert_called_once_with("matikan", REF, ENV["SUPABASE_ACCESS_TOKEN"], {})

    def test_edge_melaporkan_status_http_atau_tls_tanpa_detail(self):
        kasus = (
            ("status", HTTPError(DB, 403, "isi-rahasia-contoh", None, io.BytesIO(b"isi-rahasia-contoh")),
             "Edge secret API / baca: HTTP 403"),
            ("pasang", URLError(pasang.ssl.SSLCertVerificationError(DB)), "Edge secret API / tulis / TLS: SSLCertVerificationError"),
        )
        for aksi, kegagalan, hasil in kasus:
            if isinstance(kegagalan, HTTPError):
                self.addCleanup(kegagalan.close)
            with self.subTest(aksi=aksi), patch.dict(pasang.os.environ, ENV, clear=True), \
                    patch.object(pasang.sys, "argv", ["skrip", aksi]), patch.object(pasang, "build_opener") as http, \
                    patch.object(pasang, "psql") as db:
                http.return_value.open.side_effect = kegagalan
                with self.assertRaises(SystemExit) as galat:
                    pasang.main()
                self.assertEqual(str(galat.exception), f"Aksi {aksi} gagal di {hasil}.")
                db.assert_not_called()

    def test_psql_melaporkan_tahap_dan_jenis_tanpa_mencetak_stderr(self):
        kasus = (
            ("pasang", 2, "SSL error: certificate verify failed", "Koneksi DB / TLS: verifikasi atau negosiasi gagal"),
            ("tahan", 2, "password authentication failed", "Koneksi DB: autentikasi ditolak"),
            ("status", 2, "Connection refused", "Koneksi DB / psql: kode keluar 2"),
            ("pasang", 3, "ERROR:  3F000", "Vault / pasang: SQLSTATE 3F000"),
            ("tahan", 3, "ERROR:  P0001", "DB / tahan antrean: SQLSTATE P0001"),
            ("status", 3, "ERROR:  42P01", "DB / baca status antrean: SQLSTATE 42P01"),
        )
        for aksi, kode, stderr, hasil in kasus:
            respons = subprocess.CompletedProcess([], kode, stderr=f"{stderr}\n{DB}\nisi-rahasia-contoh")
            with self.subTest(aksi=aksi, kode=kode), patch.dict(pasang.os.environ, ENV, clear=True), \
                    patch.object(pasang.sys, "argv", ["skrip", aksi]), patch.object(pasang, "rahasia_edge", return_value={}), \
                    patch.object(pasang, "cari_psql", return_value="/uji/psql"), \
                    patch.object(pasang.subprocess, "run", return_value=respons):
                with self.assertRaises(SystemExit) as galat:
                    pasang.main()
                self.assertEqual(str(galat.exception), f"Aksi {aksi} gagal di {hasil}.")

    def test_psql_homebrew_ditemukan_di_luar_path_runner(self):
        dengan_libpq = "/opt/homebrew/opt/libpq@17/bin/psql"
        with patch.object(pasang.sys, "platform", "darwin"), \
                patch.object(pasang.shutil, "which", side_effect=[None, dengan_libpq]) as cari:
            self.assertEqual(pasang.cari_psql("/usr/bin:/bin"), dengan_libpq)
            cari.assert_called_with("psql", path="/opt/homebrew/opt/libpq@17/bin")
        with patch.object(pasang.sys, "platform", "linux"), patch.object(pasang.shutil, "which", return_value=None):
            with self.assertRaisesRegex(pasang.GalatTahap, "^Koneksi DB / psql: FileNotFoundError$"):
                pasang.psql({"PATH": "/usr/bin:/bin"}, "select 1")

    def test_nyalakan_memerlukan_sesi_tahan_dan_nol_siap_kirim(self):
        daftar = {"WALLET_MODE": pasang.hashlib.sha256(b"mati").hexdigest(),
                  "WALLET_CRON_SECRET": "digest-contoh", "WALLET_APP_URL": "digest-aplikasi"}
        status = {"sesi_tes": True, "siap_kirim": 0, "pekerja_aktif": False, "tes_dibuat": False}
        for perubahan in ({"siap_kirim": 1}, {"sesi_tes": False}, {"tes_dibuat": True}, {"pekerja_aktif": True}):
            with patch.object(pasang, "rahasia_edge", return_value=daftar) as edge, \
                    patch.object(pasang, "psql", return_value=json.dumps(status | perubahan)):
                with self.assertRaises(SystemExit):
                    pasang.jalankan("nyalakan", REF, "uji", {})
                edge.assert_called_once_with(REF, "uji")
        with patch.object(pasang, "rahasia_edge", return_value=daftar) as edge, \
                patch.object(pasang, "psql", side_effect=[json.dumps(status), "digest-contoh"]), \
                contextlib.redirect_stdout(io.StringIO()):
            pasang.jalankan("nyalakan", REF, "uji", {})
        edge.assert_called_with(REF, "uji", {"WALLET_MODE": "nyata"})

    def test_status_hanya_menampilkan_mode_dan_ringkasan_antrean(self):
        cetak = io.StringIO()
        with patch.object(pasang, "rahasia_edge", return_value={
            "WALLET_MODE": pasang.hashlib.sha256(b"nyata").hexdigest(), "WALLET_CRON_SECRET": "digest-contoh",
        }), patch.object(pasang, "psql", return_value='{"siap_kirim": 0, "tertahan": 2}'), contextlib.redirect_stdout(cetak):
            pasang.jalankan("status", REF, "uji", {})
        self.assertEqual(json.loads(cetak.getvalue()), {"mode": "nyata", "siap_kirim": 0, "tertahan": 2})

    def test_pulihkan_ditolak_jika_mode_aktif_dan_matikan_tanpa_koneksi_db(self):
        with patch.object(pasang, "rahasia_edge", return_value={
            "WALLET_MODE": pasang.hashlib.sha256(b"nyata").hexdigest(),
        }) as edge, patch.object(pasang, "psql") as db, contextlib.redirect_stdout(io.StringIO()):
            with self.assertRaisesRegex(SystemExit, "Matikan mode"):
                pasang.jalankan("pulihkan", REF, "uji", {})
            pasang.jalankan("matikan", REF, "uji", {})
        db.assert_not_called()
        edge.assert_called_with(REF, "uji", {"WALLET_MODE": "mati"})

    def test_diagnosa_hanya_membaca_dan_mencetak_ringkasan(self):
        ringkasan = {"baris_pengaturan": 1, "token_id_terisi": False, "nama_secret_ada": True,
                     "akun_diizinkan": 1, "pemilik_bisa_create_secret": True}
        cetak = io.StringIO()
        with patch.dict(pasang.os.environ, ENV, clear=True), patch.object(pasang.sys, "argv", ["skrip", "diagnosa"]), \
                patch.object(pasang, "psql", return_value=json.dumps(ringkasan | {"rahasia": DB})) as db, \
                patch.object(pasang, "rahasia_edge") as edge, patch.object(pasang, "build_opener") as http, \
                contextlib.redirect_stdout(cetak):
            respons = http.return_value.open.return_value.__enter__.return_value
            respons.read.return_value = json.dumps({"result": [{"sqlstate": "23505", "event_message": DB}]})
            pasang.main()
        edge.assert_not_called()
        self.assertEqual(db.call_count, 1)
        self.assertTrue(db.call_args.args[1].startswith("BEGIN READ ONLY;"))
        request = http.return_value.open.call_args.args[0]
        self.assertEqual(request.get_method(), "GET")
        self.assertEqual(urlsplit(request.full_url).path, f"/v1/projects/{REF}/analytics/endpoints/logs")
        kueri = parse_qs(urlsplit(request.full_url).query)["sql"][0]
        self.assertIn("fin_simpan_pengaturan_wallet", kueri)
        self.assertNotIn("event_message", kueri)
        self.assertEqual(json.loads(cetak.getvalue()), ringkasan | {"galat_simpan_terakhir": {
            "log_tersedia": True, "sqlstate": "23505", "pesan": "Konflik nilai unik.",
        }})

    def test_diagnosa_log_gagal_tidak_meneruskan_badan_respons(self):
        with patch.object(pasang, "build_opener") as http:
            respons = http.return_value.open.return_value.__enter__.return_value
            respons.read.side_effect = [
                json.dumps({"error": DB}),
                json.dumps({"result": [{"sqlstate": DB}]}),
            ]
            self.assertEqual(pasang.galat_simpan_terakhir(REF, "uji"), {
                "log_tersedia": False, "sqlstate": None, "pesan": "Logs API / baca SQLSTATE: kueri ditolak",
            })
            self.assertEqual(pasang.galat_simpan_terakhir(REF, "uji"), {
                "log_tersedia": True, "sqlstate": None, "pesan": None,
            })


if __name__ == "__main__":
    unittest.main()

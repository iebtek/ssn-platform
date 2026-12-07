import contextlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch


spec = importlib.util.spec_from_file_location("pasang_wallet", Path(__file__).with_name("pasang-wallet-staging.py"))
pasang = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pasang)
REF = pasang.STAGING["project_id"]
DB = f"postgresql://postgres:contoh@db.{REF}.supabase.co/postgres?sslmode=require"
ENV = {"STAGING_PROJECT_REF": REF, "STAGING_DB_URL": DB, "SUPABASE_ACCESS_TOKEN": "akses-contoh"}


class PasangWallet(unittest.TestCase):
    def test_menolak_ref_dan_alamat_di_luar_staging_sebelum_memasang(self):
        for ubah in (
            {"STAGING_PROJECT_REF": "x" * 20},
            {"STAGING_DB_URL": DB.replace(REF, "x" * 20)},
            {"STAGING_DB_URL": DB.replace("sslmode=require", "hostaddr=127.0.0.1")},
            {"STAGING_DB_URL": DB.replace("/postgres?", ":6543/postgres?")},
        ):
            with self.subTest(ubah=ubah), patch.dict(pasang.os.environ, ENV | ubah, clear=True), \
                    patch.object(pasang.sys, "argv", ["skrip"]), patch.object(pasang, "pasang_edge") as edge, \
                    patch.object(pasang, "pasang_vault") as vault:
                with self.assertRaises(SystemExit):
                    pasang.main()
                edge.assert_not_called()
                vault.assert_not_called()

    def test_edge_dan_vault_menerima_rahasia_yang_sama_tanpa_tampil_di_output(self):
        cetak = io.StringIO()
        with patch.dict(pasang.os.environ, ENV, clear=True), patch.object(pasang.sys, "argv", ["skrip"]), \
                patch.object(pasang, "build_opener") as http, patch.object(pasang.subprocess, "run") as psql, \
                contextlib.redirect_stdout(cetak):
            pasang.main()
        request = http.return_value.open.call_args.args[0]
        self.assertEqual(request.full_url, f"https://api.supabase.com/v1/projects/{REF}/secrets")
        edge = {r["name"]: r["value"] for r in json.loads(request.data)}
        self.assertEqual(edge["WALLET_MODE"], "")
        self.assertEqual(edge["WALLET_APP_URL"], pasang.STAGING["auth"]["site_url"])
        pemicu = edge["WALLET_CRON_SECRET"]
        self.assertGreaterEqual(len(pemicu), 43)
        args, opts = psql.call_args
        self.assertNotIn(pemicu, str(args))
        self.assertNotIn(pemicu, str(opts["env"]))
        self.assertIn(f"wallet_cron_secret\t{pemicu}\n", opts["input"])
        self.assertIn(f"wallet_project_url\thttps://{REF}.supabase.co\n", opts["input"])
        self.assertEqual(opts["env"]["PGSSLMODE"], "verify-full")
        self.assertEqual((opts["stdout"], opts["stderr"]), (subprocess.DEVNULL, subprocess.DEVNULL))
        self.assertNotIn(pemicu, cetak.getvalue())

    def test_status_gagal_tidak_membocorkan_detail(self):
        with patch.dict(pasang.os.environ, ENV, clear=True), patch.object(pasang.sys, "argv", ["skrip"]), \
                patch.object(pasang, "pasang_edge", side_effect=OSError("isi-rahasia-contoh")), \
                patch.object(pasang, "pasang_vault") as vault:
            with self.assertRaisesRegex(SystemExit, "^Pemasangan Edge Staging gagal") as galat:
                pasang.main()
            self.assertNotIn("isi-rahasia-contoh", str(galat.exception))
            vault.assert_not_called()


if __name__ == "__main__":
    unittest.main()

"""Pasang rahasia pemicu Wallet hanya pada proyek Staging yang tercatat di repo."""

import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
from urllib.parse import parse_qsl, unquote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


ROOT = Path(__file__).resolve().parents[2]
STAGING = json.loads((ROOT / "scripts/auth-staging/supabase/config.json").read_text())["remotes"]["staging"]


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


def koneksi_db(alamat, ref, ca):
    db = urlsplit(alamat)
    direct = db.hostname == f"db.{ref}.supabase.co" and db.username == "postgres"
    pooler = re.fullmatch(r"[a-z0-9-]+\.pooler\.supabase\.com", db.hostname or "") and db.username == f"postgres.{ref}"
    opsi_tls = parse_qsl(db.query, keep_blank_values=True)
    if not (
        db.scheme in ("postgres", "postgresql") and (direct or pooler)
        and db.port in (None, 5432) and db.path == "/postgres" and not db.fragment and db.password
        and opsi_tls in ([], [("sslmode", "require")], [("sslmode", "verify-ca")], [("sslmode", "verify-full")])
    ):
        raise ValueError("URL database bukan koneksi langsung atau session pooler ssn-staging.")
    return {
        "PGHOST": db.hostname, "PGPORT": "5432", "PGUSER": db.username, "PGDATABASE": "postgres",
        "PGPASSWORD": unquote(db.password), "PGSSLMODE": "verify-full", "PGSSLROOTCERT": ca or "system",
        "PGCONNECT_TIMEOUT": "10",
    }


def pasang_edge(ref, akses, pemicu):
    # Semua nilai dikirim lewat HTTPS. Respons API dapat berisi detail sensitif.
    isi = {
        "WALLET_MODE": "",
        "WALLET_CRON_SECRET": pemicu,
        "WALLET_APP_URL": STAGING["auth"]["site_url"],
    }
    request = Request(
        f"https://api.supabase.com/v1/projects/{ref}/secrets",
        data=json.dumps([{"name": nama, "value": nilai} for nama, nilai in isi.items()]).encode(),
        headers={"Authorization": f"Bearer {akses}", "Content-Type": "application/json"},
        method="POST",
    )
    with build_opener(NoRedirect()).open(request, timeout=30):
        pass


def pasang_vault(env, ref, pemicu):
    # COPY memasukkan data di luar teks perintah SQL. Psql hanya menerima stdin,
    # tanpa echo, tanpa riwayat, dan tanpa menampilkan keluaran server.
    sql = f"""BEGIN;
CREATE TEMP TABLE wallet_setup (nama text, nilai text) ON COMMIT DROP;
COPY wallet_setup FROM STDIN;
wallet_project_url\thttps://{ref}.supabase.co
wallet_cron_secret\t{pemicu}
\\.
DO $$
DECLARE
  r record;
  k uuid;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('ssn-wallet-staging-setup'));
  FOR r IN SELECT * FROM pg_temp.wallet_setup LOOP
    SELECT id INTO k FROM vault.secrets WHERE name = r.nama;
    IF k IS NULL THEN
      PERFORM vault.create_secret(r.nilai, r.nama);
    ELSE
      PERFORM vault.update_secret(k, r.nilai);
    END IF;
  END LOOP;
END
$$;
COMMIT;
"""
    subprocess.run(
        ["psql", "-X", "-q", "-w", "-v", "ON_ERROR_STOP=1"],
        input=sql, text=True, env=env, check=True, timeout=45,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def main():
    ref = os.environ.get("STAGING_PROJECT_REF")
    if len(sys.argv) != 1 or ref != STAGING["project_id"]:
        sys.exit("Jalankan tanpa argumen dan isi STAGING_PROJECT_REF dengan ref ssn-staging dari repo.")
    akses = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if not akses:
        sys.exit("SUPABASE_ACCESS_TOKEN belum tersedia di lingkungan proses.")
    try:
        pg = koneksi_db(os.environ.get("STAGING_DB_URL", ""), ref, os.environ.get("STAGING_DB_CA"))
    except ValueError:
        sys.exit("STAGING_DB_URL harus cocok dengan koneksi langsung atau session pooler ssn-staging.")

    pemicu = secrets.token_urlsafe(32)
    # Kirim hanya konfigurasi koneksi yang tervalidasi ke psql.
    env = {"PATH": os.environ.get("PATH", os.defpath), **pg}
    try:
        pasang_edge(ref, akses, pemicu)
    except Exception:
        sys.exit("Pemasangan Edge Staging gagal. Periksa izin Management API dan ulangi pemasangan sebelum tes.")
    try:
        pasang_vault(env, ref, pemicu)
    except (OSError, subprocess.SubprocessError):
        sys.exit("Pemasangan Vault Staging gagal. Mode Edge dikosongkan. Periksa psql, koneksi TLS, dan akses Vault, lalu ulangi.")
    print("Rahasia pemicu Edge dan Vault Staging terpasang. Pengiriman Wallet dalam mode mati.")


if __name__ == "__main__":
    main()

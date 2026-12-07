"""Pasang rahasia pemicu Wallet hanya pada proyek Staging yang tercatat di repo."""

import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import ssl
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
        "PGPASSWORD": unquote(db.password), "PGSSLMODE": "verify-full", "PGSSLROOTCERT": ca or ssl.get_default_verify_paths().cafile or "system",
        "PGCONNECT_TIMEOUT": "10",
    }


def rahasia_edge(ref, akses, isi=None):
    body = None if isi is None else json.dumps([
        {"name": nama, "value": nilai} for nama, nilai in isi.items()
    ]).encode()
    request = Request(
        f"https://api.supabase.com/v1/projects/{ref}/secrets",
        data=body,
        headers={"Authorization": f"Bearer {akses}", "Content-Type": "application/json"},
        method="GET" if isi is None else "POST",
    )
    with build_opener(NoRedirect()).open(request, timeout=30) as respons:
        if isi is None:
            return {item["name"]: item["value"] for item in json.load(respons)}
    return None


def mode_edge(daftar):
    digest = daftar.get("WALLET_MODE")
    if digest is None:
        return "mati"
    for mode in ("", "mati", "tiruan", "nyata"):
        if digest == hashlib.sha256(mode.encode()).hexdigest():
            return mode or "mati"
    return "tidak diketahui"


def pasang_edge(ref, akses, pemicu):
    rahasia_edge(ref, akses, {
        "WALLET_MODE": "mati",
        "WALLET_CRON_SECRET": pemicu,
        "WALLET_APP_URL": STAGING["auth"]["site_url"],
    })


def psql(env, sql, baca=False):
    respons = subprocess.run(
        ["psql", "-X", "-qAt", "-w", "-v", "ON_ERROR_STOP=1"],
        input=sql, text=True, env=env, check=True, timeout=45,
        stdout=subprocess.PIPE if baca else subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    return respons.stdout if baca else None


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
    psql(env, sql)


SIAP = """SELECT count(*) FROM fin.pembayaran WHERE status_wallet='belum_tercatat'
AND transaksi_wallet_id IS NULL AND wallet_coba_pada<=now()"""

STATUS = f"""SELECT json_build_object(
  'siap_kirim', ({SIAP}),
  'tertahan', (SELECT count(*) FROM fin.wallet_jadwal_ditahan),
  'sesi_tes', EXISTS(SELECT FROM fin.wallet_tes_staging),
  'tes_dibuat', EXISTS(SELECT FROM fin.wallet_tes_staging WHERE pembayaran_tes IS NOT NULL),
  'pekerja_aktif', EXISTS(SELECT FROM fin.pengaturan_wallet WHERE pekerja_sampai>now())
);"""

KUNCI = """BEGIN;
SET LOCAL lock_timeout='5s';
LOCK TABLE fin.pembayaran IN SHARE ROW EXCLUSIVE MODE;
DO $$
BEGIN
  IF EXISTS(SELECT FROM fin.pengaturan_wallet WHERE pekerja_sampai>now()) THEN
    RAISE EXCEPTION 'Pekerja Wallet masih aktif';
  END IF;
END $$;
"""

TAHAN = KUNCI + """INSERT INTO fin.wallet_tes_staging DEFAULT VALUES ON CONFLICT DO NOTHING;
INSERT INTO fin.wallet_jadwal_ditahan(pembayaran_id,coba_pada)
SELECT p.id,p.wallet_coba_pada FROM fin.pembayaran p CROSS JOIN fin.wallet_tes_staging t
WHERE p.status_wallet='belum_tercatat' AND p.transaksi_wallet_id IS NULL
  AND p.id IS DISTINCT FROM t.pembayaran_tes
ON CONFLICT DO NOTHING;
UPDATE fin.pembayaran p SET wallet_coba_pada='infinity'
FROM fin.wallet_jadwal_ditahan j WHERE p.id=j.pembayaran_id AND p.wallet_coba_pada<>'infinity';
COMMIT;"""

PULIHKAN = KUNCI + """DELETE FROM fin.wallet_tes_staging;
UPDATE fin.pembayaran p SET wallet_coba_pada=j.coba_pada
FROM fin.wallet_jadwal_ditahan j WHERE p.id=j.pembayaran_id
  AND p.status_wallet='belum_tercatat' AND p.transaksi_wallet_id IS NULL
  AND p.wallet_coba_pada='infinity';
DELETE FROM fin.wallet_jadwal_ditahan;
COMMIT;"""


def jalankan(aksi, ref, akses, env):
    if aksi == "matikan":
        rahasia_edge(ref, akses, {"WALLET_MODE": "mati"})
        print("Mode Wallet: mati.")
        return

    if aksi == "pasang":
        pemicu = secrets.token_urlsafe(32)
        pasang_edge(ref, akses, pemicu)
        pasang_vault(env, ref, pemicu)
        print("Rahasia pemicu Edge dan Vault Staging terpasang. Mode Wallet: mati.")
        return

    daftar = rahasia_edge(ref, akses)
    mode = mode_edge(daftar)
    status = json.loads(psql(env, STATUS, baca=True)) if aksi in ("status", "nyalakan") else None
    if aksi == "status":
        print(json.dumps({"mode": mode, **status}))
        return

    if mode != "mati":
        sys.exit("Matikan mode Wallet sebelum mengubah antrean atau memulai tes.")
    if aksi == "tahan":
        psql(env, TAHAN)
    elif aksi == "pulihkan":
        psql(env, PULIHKAN)
    elif aksi == "nyalakan":
        if status["siap_kirim"] != 0 or not status["sesi_tes"] or status["tes_dibuat"] or status["pekerja_aktif"]:
            sys.exit("Nyalakan ditolak. Perlu sesi tahan baru, siap_kirim = 0, dan tidak ada pekerja aktif.")
        digest_vault = psql(env, """SELECT encode(sha256(convert_to(decrypted_secret,'UTF8')),'hex')
FROM vault.decrypted_secrets WHERE name='wallet_cron_secret';""", baca=True).strip()
        if not digest_vault or digest_vault != daftar.get("WALLET_CRON_SECRET") or not daftar.get("WALLET_APP_URL"):
            sys.exit("Pemasangan pemicu belum lengkap. Jalankan aksi pasang dahulu.")
        rahasia_edge(ref, akses, {"WALLET_MODE": "nyata"})
    print(f"Aksi {aksi} berhasil.")


def main():
    ref = os.environ.get("STAGING_PROJECT_REF")
    aksi = sys.argv[1] if len(sys.argv) == 2 else ""
    if ref != STAGING["project_id"]:
        sys.exit("Ref tujuan harus cocok dengan ssn-staging di repo.")
    if aksi not in {"pasang", "tahan", "nyalakan", "matikan", "pulihkan", "status"}:
        sys.exit("Pilih aksi Wallet Staging yang tersedia.")
    akses = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if not akses:
        sys.exit("SUPABASE_ACCESS_TOKEN belum tersedia.")
    env = {}
    if aksi != "matikan":
        try:
            pg = koneksi_db(os.environ.get("STAGING_DB_URL", ""), ref, os.environ.get("STAGING_DB_CA"))
        except ValueError:
            sys.exit("STAGING_DB_URL harus cocok dengan koneksi langsung atau session pooler ssn-staging.")
        env = {"PATH": os.environ.get("PATH", os.defpath), **pg}

    try:
        jalankan(aksi, ref, akses, env)
    except Exception:
        # Jangan tampilkan keluaran PostgreSQL atau badan respons dari Management API.
        sys.exit(f"Aksi {aksi} gagal. Periksa izin, koneksi TLS, dan apakah masih ada pekerja aktif.")


if __name__ == "__main__":
    main()

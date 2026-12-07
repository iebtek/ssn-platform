"""Pasang rahasia pemicu Wallet hanya pada proyek Staging yang tercatat di repo."""

from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import ssl
import subprocess
import sys
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener


ROOT = Path(__file__).resolve().parents[2]
STAGING = json.loads((ROOT / "scripts/auth-staging/supabase/config.json").read_text())["remotes"]["staging"]


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


class GalatTahap(Exception):
    """Pesan dibuat hanya dari label tetap dan kode galat yang aman."""


@contextmanager
def diagnosis(tahap):
    try:
        yield
    except GalatTahap:
        raise
    except HTTPError as galat:
        kode = galat.code
        jenis = f"HTTP {kode}" if type(kode) is int and 100 <= kode <= 599 else "HTTPError"
        raise GalatTahap(f"{tahap}: {jenis}") from None
    except Exception as galat:
        sebab = galat.reason if isinstance(galat, URLError) else galat
        if isinstance(sebab, ssl.SSLError):
            tahap += " / TLS"
        jenis = type(sebab).__name__ if isinstance(sebab, Exception) else type(galat).__name__
        raise GalatTahap(f"{tahap}: {jenis}") from None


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
        "PGPASSWORD": unquote(db.password), "PGSSLMODE": "verify-full", "PGSSLROOTCERT": ca,
        "PGCONNECT_TIMEOUT": "10",
    }


def rahasia_edge(ref, akses, isi=None):
    tahap = "Edge secret API / baca" if isi is None else "Edge secret API / tulis"
    with diagnosis(tahap):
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


def cari_psql(path):
    ditemukan = shutil.which("psql", path=path)
    if ditemukan:
        return ditemukan
    if sys.platform == "darwin":
        for formula in ("libpq@17", "postgresql@17", "libpq"):
            ditemukan = shutil.which("psql", path=f"/opt/homebrew/opt/{formula}/bin")
            if ditemukan:
                return ditemukan
    raise FileNotFoundError("psql")


def galat_psql(tahap, kode, stderr):
    # Stderr dapat memuat host, SQL, atau data COPY. Hanya keluarkan label tetap.
    if kode == 3:
        for sqlstate in ("42501", "42P01", "42703", "42883", "3F000", "55P03", "P0001"):
            if re.search(rf"^(?:ERROR|FATAL):\s+{sqlstate}[ \t]*$", stderr, re.MULTILINE):
                return GalatTahap(f"{tahap}: SQLSTATE {sqlstate}")
        return GalatTahap(f"{tahap}: galat SQL")
    pesan = stderr.lower()
    if any(tanda in pesan for tanda in ("certificate", "ssl error", "ssl syscall error", "sslrootcert", "does not support ssl")):
        return GalatTahap("Koneksi DB / TLS: verifikasi atau negosiasi gagal")
    if "password authentication failed" in pesan:
        return GalatTahap("Koneksi DB: autentikasi ditolak")
    if "could not translate host name" in pesan:
        return GalatTahap("Koneksi DB: DNS gagal")
    return GalatTahap(f"Koneksi DB / psql: kode keluar {kode}")


def psql(env, sql, baca=False, tahap="Kueri DB"):
    with diagnosis("Koneksi DB / psql"):
        respons = subprocess.run(
            [cari_psql(env["PATH"]), "-X", "-qAt", "-w", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=sqlstate"],
            input=sql, encoding="utf-8", errors="replace", env={**env, "LC_ALL": "C"}, check=False, timeout=45,
            stdout=subprocess.PIPE if baca else subprocess.DEVNULL, stderr=subprocess.PIPE,
        )
    if respons.returncode:
        raise galat_psql(tahap, respons.returncode, respons.stderr)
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
    psql(env, sql, tahap="Vault / pasang")


SIAP = """SELECT count(*) FROM fin.pembayaran WHERE status_wallet='belum_tercatat'
AND transaksi_wallet_id IS NULL AND wallet_coba_pada<=now()"""

STATUS = f"""SELECT json_build_object(
  'siap_kirim', ({SIAP}),
  'tertahan', (SELECT count(*) FROM fin.wallet_jadwal_ditahan),
  'sesi_tes', EXISTS(SELECT FROM fin.wallet_tes_staging),
  'tes_dibuat', EXISTS(SELECT FROM fin.wallet_tes_staging WHERE pembayaran_tes IS NOT NULL),
  'pekerja_aktif', EXISTS(SELECT FROM fin.pengaturan_wallet WHERE pekerja_sampai>now())
);"""

DIAGNOSA = """BEGIN READ ONLY;
SELECT json_build_object(
  'baris_pengaturan', (SELECT count(*) FROM fin.pengaturan_wallet),
  'token_id_terisi', EXISTS(SELECT FROM fin.pengaturan_wallet WHERE token_id IS NOT NULL),
  'nama_secret_ada', EXISTS(SELECT FROM vault.secrets WHERE name='ssn-fin-wallet'),
  'akun_diizinkan', (SELECT count(*) FROM fin.wallet_akun_diizinkan WHERE diizinkan),
  'pemilik_bisa_create_secret', COALESCE((
    SELECT has_schema_privilege(proowner, 'vault', 'USAGE')
      AND has_function_privilege(proowner, to_regprocedure('vault.create_secret(text,text,text,uuid)'), 'EXECUTE')
    FROM pg_proc WHERE oid=to_regprocedure('public.fin_simpan_pengaturan_wallet(jsonb)')
  ), false)
);
COMMIT;"""

LOG_SIMPAN = """SELECT log_attributes['parsed.sql_state_code'] AS sqlstate
FROM logs WHERE source = 'postgres_logs'
  AND log_attributes['parsed.error_severity'] IN ('ERROR', 'FATAL', 'PANIC')
  AND log_attributes['parsed.user_name'] = 'authenticator'
  AND match(log_attributes['parsed.query'], '(?i)fin_simpan_pengaturan_wallet')
ORDER BY timestamp DESC LIMIT 1"""

PESAN_SQLSTATE = {
    "23505": "Konflik nilai unik.",
    "42501": "Izin ditolak.",
    "P0001": "Aturan database menolak permintaan.",
    "P0002": "Baris yang diwajibkan tidak ditemukan.",
    "P0003": "Terlalu banyak baris.",
    "42883": "Fungsi database tidak ditemukan.",
    "55P03": "Kunci database tidak tersedia.",
    "57014": "Kueri database dibatalkan.",
    "XX000": "Galat internal database.",
}


def galat_simpan_terakhir(ref, akses):
    akhir = datetime.now(timezone.utc)
    parameter = urlencode({
        "sql": LOG_SIMPAN,
        "iso_timestamp_start": (akhir - timedelta(hours=24)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "iso_timestamp_end": akhir.strftime("%Y-%m-%dT%H:%M:%SZ"),
    })
    try:
        with diagnosis("Logs API / baca SQLSTATE"):
            request = Request(
                f"https://api.supabase.com/v1/projects/{ref}/analytics/endpoints/logs?{parameter}",
                headers={"Authorization": f"Bearer {akses}"},
            )
            with build_opener(NoRedirect()).open(request, timeout=30) as respons:
                data = json.load(respons)
            if data.get("error"):
                raise GalatTahap("Logs API / baca SQLSTATE: kueri ditolak")
            baris = data["result"]
            kode = baris[0].get("sqlstate") if baris else None
            if not isinstance(kode, str) or not re.fullmatch("[0-9A-Z]{5}", kode):
                return {"log_tersedia": True, "sqlstate": None, "pesan": None}
            return {"log_tersedia": True, "sqlstate": kode, "pesan": PESAN_SQLSTATE.get(kode, "Galat database.")}
    except GalatTahap as galat:
        return {"log_tersedia": False, "sqlstate": None, "pesan": str(galat)}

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
    if aksi == "diagnosa":
        with diagnosis("DB / baca diagnosa"):
            hasil = json.loads(psql(env, DIAGNOSA, baca=True, tahap="DB / baca diagnosa"))
        ringkasan = {k: hasil[k] for k in ("baris_pengaturan", "akun_diizinkan") if type(hasil.get(k)) is int}
        ringkasan.update({k: hasil[k] for k in ("token_id_terisi", "nama_secret_ada", "pemilik_bisa_create_secret")
                          if type(hasil.get(k)) is bool})
        print(json.dumps({**ringkasan, "galat_simpan_terakhir": galat_simpan_terakhir(ref, akses)}))
        return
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
    status = None
    if aksi in ("status", "nyalakan"):
        with diagnosis("DB / baca status antrean"):
            status = json.loads(psql(env, STATUS, baca=True, tahap="DB / baca status antrean"))
    if aksi == "status":
        print(json.dumps({"mode": mode, **status}))
        return

    if mode != "mati":
        sys.exit("Matikan mode Wallet sebelum mengubah antrean atau memulai tes.")
    if aksi == "tahan":
        psql(env, TAHAN, tahap="DB / tahan antrean")
    elif aksi == "pulihkan":
        psql(env, PULIHKAN, tahap="DB / pulihkan antrean")
    elif aksi == "nyalakan":
        if status["siap_kirim"] != 0 or not status["sesi_tes"] or status["tes_dibuat"] or status["pekerja_aktif"]:
            sys.exit("Nyalakan ditolak. Perlu sesi tahan baru, siap_kirim = 0, dan tidak ada pekerja aktif.")
        digest_vault = psql(env, """SELECT encode(sha256(convert_to(decrypted_secret,'UTF8')),'hex')
FROM vault.decrypted_secrets WHERE name='wallet_cron_secret';""", baca=True, tahap="Vault / periksa pemicu").strip()
        if not digest_vault or digest_vault != daftar.get("WALLET_CRON_SECRET") or not daftar.get("WALLET_APP_URL"):
            sys.exit("Pemasangan pemicu belum lengkap. Jalankan aksi pasang dahulu.")
        rahasia_edge(ref, akses, {"WALLET_MODE": "nyata"})
    print(f"Aksi {aksi} berhasil.")


def main():
    ref = os.environ.get("STAGING_PROJECT_REF")
    aksi = sys.argv[1] if len(sys.argv) == 2 else ""
    if ref != STAGING["project_id"]:
        sys.exit("Ref tujuan harus cocok dengan ssn-staging di repo.")
    if aksi not in {"pasang", "tahan", "nyalakan", "matikan", "pulihkan", "status", "diagnosa"}:
        sys.exit("Pilih aksi Wallet Staging yang tersedia.")
    akses = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if not akses:
        sys.exit("SUPABASE_ACCESS_TOKEN belum tersedia.")
    env = {}
    if aksi != "matikan":
        ca = os.environ.get("STAGING_DB_CA", "")
        if not ca.strip():
            sys.exit(f"Aksi {aksi} gagal di konfigurasi DB / TLS: secret repo STAGING_DB_CA kosong. Isi dengan sertifikat root ssn-staging.")
        try:
            pg = koneksi_db(os.environ.get("STAGING_DB_URL", ""), ref, ca)
        except ValueError:
            sys.exit(f"Aksi {aksi} gagal di konfigurasi DB: ValueError. Gunakan koneksi langsung atau session pooler ssn-staging.")
        env = {"PATH": os.environ.get("PATH", os.defpath), **pg}

    try:
        with diagnosis("Skrip Wallet Staging"):
            jalankan(aksi, ref, akses, env)
    except GalatTahap as galat:
        sys.exit(f"Aksi {aksi} gagal di {galat}.")


if __name__ == "__main__":
    main()

"""Sumber khusus dari fixture-config.jsonc, tujuan service Postgres 17 sekali pakai."""
from contextlib import redirect_stderr
from io import StringIO
import os
from pathlib import Path
import secrets
import subprocess as sp
import sys
import tempfile

from unittest.mock import patch

import backup
from pulih_baru import import_data

HERE = Path(__file__).resolve().parent
SOURCE = ["docker", "exec", "-i", "supabase_db_ssn-p6a-fixture",
          "psql", "-XqAtw", "-v", "ON_ERROR_STOP=1", "-U", "supabase_admin", "-d", "postgres"]


def action(name, env, *args, expected=None):
    result = sp.run([sys.executable, str(HERE / "backup.py"), name, *args],
                    env=env, capture_output=True, text=True)
    if expected:
        if result.returncode == 0 or result.stderr.strip() != expected:
            raise SystemExit("Skenario gagal memberi hasil yang keliru: " + expected)
        print("Ditolak sesuai harapan: " + expected, flush=True)
    elif result.returncode:
        raise SystemExit(result.stderr.strip())
    else:
        print(result.stdout.strip(), flush=True)


def check_missing_secrets():
    common = ["R2_BUCKET", "R2_ENDPOINT"]
    groups = {
        "backup": ["BACKUP_DATABASE_URL atau SUPABASE_STAGING_DB_URL", "AGE_RECIPIENT", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"],
        "restore": ["AGE_IDENTITY", "R2_READ_ACCESS_KEY_ID", "R2_READ_SECRET_ACCESS_KEY"],
    }
    for command, names in groups.items():
        action(command, {}, expected="GitHub Secret belum diisi: " + ", ".join(common + names))


def check_source_selection():
    primary = "BACKUP_DATABASE_URL"
    staging = "SUPABASE_STAGING_DB_URL"
    password = secrets.token_hex(24)
    host = "contoh.pooler.supabase.com"
    url = f"postgresql://postgres.contoh:{password}@{host}:5432/postgres"
    other = url.replace("postgres.contoh", "postgres.kedua")
    cases = [
        ({staging: other}, staging, ""),
        ({primary: url, staging: other}, primary, ""),
        ({primary: " \t" + url + "\r\n "}, primary, ""),
    ]
    for old, new, reason in (
        ("postgresql:", "https:", "Skema URL harus postgres atau postgresql"),
        (host, "contoh.invalid", "Host pooler tidak valid"),
        (":5432/", ":bukan-port/", "Port Session pooler harus 5432"),
        ("5432/postgres", "5432/lain", "Path database harus /postgres"),
        ("postgres.contoh", "", "User Session pooler harus menyertakan referensi project"),
        (password, "", "Kata sandi kosong"),
    ):
        cases.append(({primary: url.replace(old, new), staging: other}, staging,
                      f"::warning::{reason}. Hapus atau betulkan BACKUP_DATABASE_URL.\n"))
    for values, selected, warning in cases:
        log = StringIO()
        with patch.dict(os.environ, values, clear=True), redirect_stderr(log):
            connection = backup.source_env()
        user = "postgres.kedua" if selected == staging else "postgres.contoh"
        assert connection["PGUSER"] == user and connection["PGPASSWORD"] == password
        assert log.getvalue() == warning + f"Sumber cadangan: {selected}\n"

    with patch.dict(os.environ, {primary: url, staging: other}, clear=True), redirect_stderr(StringIO()):
        with patch.object(backup, "sql", side_effect=backup.Failure("Kueri PostgreSQL gagal")) as query:
            try:
                backup.backup(None)
            except backup.Failure as error:
                assert str(error) == "Kueri PostgreSQL gagal"
            else:
                raise AssertionError("Koneksi gagal seharusnya menghentikan cadangan")
            assert query.call_count == 1
    print("Pemilihan sumber, pesan format, dan kegagalan koneksi sesuai harapan.")


def check_command_errors():
    names = ("R2_ENDPOINT", "R2_BUCKET", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY",
             "BACKUP_DATABASE_URL", "SUPABASE_STAGING_DB_URL", "PGPASSWORD", "AGE_IDENTITY")
    env = {name: secrets.token_hex(16) for name in names}
    sensitive = " ".join(env.values())
    cases = [
        ("aws", f"error ({env['R2_BUCKET']}) {sensitive}", "aws exit 1"),
        ("aws", "An error occurred (403) when calling HeadObject", "aws exit 1, HTTP 403"),
        ("pg_dump", f"error: permission denied for table {sensitive}", "pg_dump exit 1, permission denied"),
        ("psql", f"FATAL: password authentication failed for {sensitive}",
         "psql exit 1, password authentication failed"),
        ("age", f"error: unknown recipient type {sensitive}", "age exit 1, unknown recipient type"),
    ]
    for code in ("SignatureDoesNotMatch", "InvalidAccessKeyId", "AccessDenied", "NoSuchBucket"):
        cases.append(("aws", f"An error occurred ({code}) when calling PutObject: {sensitive}",
                      "aws exit 1, " + code))
    cases.append(("aws", "An error occurred (AccessDenied) when calling PutObject: HTTP 403",
                  "aws exit 1, AccessDenied, HTTP 403"))
    # Nilai yang kebetulan menyerupai kode layanan juga harus tersamarkan.
    env["AWS_SESSION_TOKEN"] = "InvalidToken"
    cases.append(("aws", "An error occurred (InvalidToken) when calling PutObject", "aws exit 1"))
    for command, message, expected in cases:
        result = sp.CompletedProcess([command], 1, b"", (message + "\n" + sensitive).encode())
        with patch.object(backup.sp, "run", return_value=result):
            try:
                backup.run([command], "Gagal", env=env)
            except backup.Failure as error:
                assert str(error) == f"Gagal ({expected})"
            else:
                raise AssertionError("Proses gagal seharusnya menghentikan cadangan")
    print("Galat AWS, PostgreSQL dan age aman pada data contoh.")


def main(root):
    check_command_errors()
    check_source_selection()
    check_missing_secrets()
    # Hanya fixture lokal ini yang diisi. Tidak ada kredensial tetap di skrip.
    password = secrets.token_hex(32)
    seeded = backup.run(SOURCE, "Pemeriksaan fixture gagal",
                        input=b"SELECT to_regclass('p6a.contoh') IS NOT NULL;").strip() == b"t"
    fixture = "" if seeded else (HERE / "fixture.sql").read_text()
    backup.run(SOURCE, "Gagal menyiapkan sumber contoh", input=(
        "BEGIN; ALTER ROLE postgres PASSWORD '" + password + "';\n" +
        fixture + "\nCOMMIT;").encode())
    env = dict(os.environ, PGPASSWORD=password, LOCAL_STORE=str(root / "bucket"))
    for name in ("owner", "salah"):
        backup.run(["age-keygen", "-o", str(root / name)], "Gagal membuat pasangan uji")
    env["AGE_RECIPIENT"] = backup.run(["age-keygen", "-y", str(root / "owner")],
                                      "Kunci publik uji gagal").decode().strip()
    env["AGE_IDENTITY"] = (root / "owner").read_text()
    action("backup", env)
    action("restore", dict(env, AGE_IDENTITY=(root / "salah").read_text()),
           expected="Kunci/dekripsi gagal (age exit 1, no identity matched any of the recipients)")
    blob, = (root / "bucket" / "cadangan").glob("*.tar.age")
    with blob.open("r+b") as stream:
        original = stream.read(1)
        stream.seek(0)
        stream.write(bytes([original[0] ^ 1]))
    action("restore", env, expected="Checksum/ukuran cadangan berbeda")
    with blob.open("r+b") as stream:
        stream.write(original)
    action("restore", env)
    target = backup.drill_env()
    check = backup.sql("""
SELECT (SELECT count(*) FROM auth.users)=1 AND (SELECT count(*) FROM auth.identities)=1
  AND (SELECT count(*) FROM p6a.contoh)=2
  AND (SELECT relrowsecurity FROM pg_class WHERE oid='p6a.contoh'::regclass)
  AND has_table_privilege('p6a_pembaca','p6a.contoh','SELECT');
""", target)
    if check != "t":
        raise SystemExit("Data contoh, peran atau RLS gagal dipulihkan")
    files = root / "dibuka"
    action("unpack", env, "--directory", str(files))
    backup.sql("DELETE FROM p6a.contoh WHERE id=2;", target)
    action("verify", target, "--directory", str(files), expected="Jumlah baris atau daftar tabel berbeda")
    try:
        import_data(files, target)
    except backup.Failure as error:
        if str(error) != "Tabel tujuan berbeda atau sudah berisi data":
            raise
    else:
        raise SystemExit("Tujuan terisi seharusnya ditolak")
    backup.sql("TRUNCATE p6a.contoh, auth.users CASCADE;", target)
    print("Simulasi impor manual: " + import_data(files, target), flush=True)
    os.utime(blob, (0, 0))
    action("backup", env, expected="Periksa retensi R2: 1 objek berumur lebih dari 31 hari")


if __name__ == "__main__":
    os.umask(0o077)
    with tempfile.TemporaryDirectory() as tmp:
        main(Path(tmp))

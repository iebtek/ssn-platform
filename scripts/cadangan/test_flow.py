"""Sumber khusus dari fixture-config.jsonc, tujuan service Postgres 17 sekali pakai."""
import os
from pathlib import Path
import secrets
import subprocess as sp
import sys
import tempfile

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
        "backup": ["BACKUP_DATABASE_URL", "AGE_RECIPIENT", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"],
        "restore": ["AGE_IDENTITY", "R2_READ_ACCESS_KEY_ID", "R2_READ_SECRET_ACCESS_KEY"],
    }
    for command, names in groups.items():
        action(command, {}, expected="GitHub Secret belum diisi: " + ", ".join(common + names))


def main(root):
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
           expected="Kunci/dekripsi gagal")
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

"""Pendamping pemulihan manual ke project baru yang skemanya sudah disiapkan PM."""
from getpass import getpass
import json
import os
from pathlib import Path
import re
import sys
import tempfile

import backup


def import_data(directory, env):
    manifest = json.loads((directory / "manifest.json").read_bytes())
    history = backup.migration_history(env)
    if history != manifest["history"]:
        raise backup.Failure("Riwayat migrasi Auth/aplikasi tujuan berbeda")
    skip = {(schema, table) for schema, table, _ in history}
    expected_empty = [[s, t, n if (s, t) in skip else 0] for s, t, n in manifest["rows"]]
    if backup.counts(env) != expected_empty:
        raise backup.Failure("Tabel tujuan berbeda atau sudah berisi data")
    archive = str(directory / "database.dump")
    toc = backup.run(["pg_restore", "-l", archive], "Daftar arsip gagal").decode().splitlines()
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        # Ledger yang identik sudah dipasang oleh GoTrue dan migrasi aplikasi.
        ledger_entries = [f" TABLE DATA {s} {t} " for s, t in skip]
        entries = [line for line in toc if not any(entry in line for entry in ledger_entries)]
        listing = tmp / "daftar"
        listing.write_text("\n".join(entries) + "\n")
        data = tmp / "data.sql"
        backup.run(["pg_restore", "-a", "-O", "-x", "-L", str(listing), "-f", str(data), archive],
                   "Penyiapan data gagal")
        backup.run([*backup.PSQL, "--single-transaction", "-c", "SET session_replication_role=replica",
                    "-f", str(data)], "Impor gagal, transaksi dibatalkan", env=env)
    return backup.verify(manifest, env)


def main():
    directory = Path(input("Folder berisi manifest.json dan database.dump: ").strip()).expanduser()
    host = input("Host Session pooler dari project BARU: ").strip()
    ref = input("Project reference project BARU dari menu Settings: ").strip()
    if not re.fullmatch(r"[a-z0-9-]+\.pooler\.supabase\.com", host) or not re.fullmatch(r"[a-z0-9]+", ref):
        raise backup.Failure("Periksa host Session pooler dan project reference")
    if input("Ketik ulang project reference tujuan untuk mengisi database kosong: ").strip() != ref:
        raise backup.Failure("Tujuan belum cocok")
    env = dict(os.environ, PGHOST=host, PGUSER="postgres." + ref, PGPORT="5432",
               PGDATABASE="postgres", PGSSLMODE="require", PGPASSWORD=getpass("Kata sandi tujuan: "))
    print(import_data(directory, env))


if __name__ == "__main__":
    os.umask(0o077)
    try:
        main()
    except backup.Failure as error:
        sys.exit(str(error))
    except (ValueError, OSError, KeyError) as error:
        sys.exit(f"Pemulihan manual gagal ({type(error).__name__})")

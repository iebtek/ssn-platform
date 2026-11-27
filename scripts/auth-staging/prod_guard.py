"""Pemeriksaan offline sebelum membuka koneksi Prod."""
import os
import re
import sys
from urllib.parse import urlsplit

from apply import prod_ref


def check_database(address):
    ref = prod_ref()
    db = urlsplit(address)
    if not (db.scheme in ("postgres", "postgresql")
            and re.fullmatch(r"[a-z0-9-]+\.pooler\.supabase\.com", db.hostname or "")
            and db.username == f"postgres.{ref}" and db.port == 5432 and db.password
            and db.path == "/postgres" and db.query in ("", "sslmode=require", "sslmode=verify-full")
            and not db.fragment and address == address.strip()
            and not any(ch.isspace() for ch in address)):
        raise ValueError("Session pooler harus cocok dengan ref Prod.")


if __name__ == "__main__":
    try:
        prod_ref()
        if sys.argv[1] in ("migrasi", "cadangan"):
            check_database(os.environ.get("BACKUP_DATABASE_URL", ""))
        if sys.argv[1] in ("cadangan", "pulih") and os.environ.get("R2_BUCKET") != "ssn-cadangan-prod":
            raise ValueError("Bucket Prod tidak cocok.")
    except ValueError:
        sys.exit("Tujuan ditolak. Periksa ref, session pooler atau bucket Prod.")

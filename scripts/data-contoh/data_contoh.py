"""Jalankan P83 hanya pada proyek Staging yang tercatat di repo."""

import argparse
import importlib.util
import json
import os
from pathlib import Path
import sys

DIREKTORI = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location(
    "wallet_staging", DIREKTORI.parent / "finance/pasang-wallet-staging.py"
)
wallet = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wallet)


def koneksi_staging(env):
    ref = env.get("STAGING_PROJECT_REF")
    if ref != wallet.STAGING["project_id"]:
        raise ValueError("Ref tujuan harus cocok dengan ssn-staging di repo.")
    ca = env.get("STAGING_DB_CA", "")
    if not ca.strip():
        raise ValueError("Sertifikat root Staging belum tersedia.")
    try:
        pg = wallet.koneksi_db(env.get("STAGING_DB_URL", ""), ref, ca)
    except ValueError:
        raise ValueError("Alamat database Staging ditolak.") from None
    return {"PATH": env.get("PATH", os.defpath), **pg}, ref


def sql(nama):
    return (DIREKTORI / f"{nama}.sql").read_text(encoding="utf-8")


def jalankan_db(koneksi, perintah):
    baris = wallet.psql(koneksi, perintah, baca=True, tahap="Data contoh P83 / DB")
    try:
        return [json.loads(b) for b in baris.splitlines() if b]
    except ValueError:
        raise wallet.GalatTahap("Keluaran database tidak valid.") from None


def transaksi(aksi, perintah):
    awal = "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;" if aksi == "cek" else "BEGIN ISOLATION LEVEL SERIALIZABLE;"
    return f"{awal}\nSET LOCAL TIME ZONE 'Asia/Jakarta';\nSET LOCAL lock_timeout='5s';\n{perintah}\nCOMMIT;\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("aksi", choices=("cek", "isi", "hapus"))
    args = parser.parse_args()
    try:
        env, _ref = koneksi_staging(os.environ)
        for status in jalankan_db(env, transaksi(args.aksi, sql(args.aksi))):
            print(json.dumps(status, ensure_ascii=False))
    except (ValueError, wallet.GalatTahap) as galat:
        sys.exit(str(galat))
    except Exception:
        sys.exit("Operasi data contoh P83 gagal.")


if __name__ == "__main__":
    main()

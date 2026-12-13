"""Jalankan P83 hanya pada proyek Staging yang tercatat di repo."""

import argparse
from http.client import HTTPException
import importlib.util
import json
import os
from pathlib import Path
import re
import sys
from urllib.error import HTTPError

from foto import Storage

DIREKTORI = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location(
    "wallet_staging", DIREKTORI.parent / "finance/pasang-wallet-staging.py"
)
wallet = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wallet)


def pastikan_ref_staging(ref):
    if ref != wallet.STAGING["project_id"]:
        raise ValueError("Ref tujuan harus cocok dengan ssn-staging di repo.")
    return ref


def koneksi_staging(env):
    ref = pastikan_ref_staging(env.get("STAGING_PROJECT_REF"))
    ca = env.get("STAGING_DB_CA", "")
    if not ca.strip():
        raise ValueError("Sertifikat root Staging belum tersedia.")
    try:
        pg = wallet.koneksi_db(env.get("STAGING_DB_URL", ""), ref, ca)
    except ValueError:
        raise ValueError("Alamat database Staging ditolak.") from None
    return {"PATH": env.get("PATH", os.defpath), **pg}, ref


def ambil_kunci_storage(ref, akses):
    ref = pastikan_ref_staging(ref)
    if not akses.strip():
        raise ValueError("SUPABASE_ACCESS_TOKEN belum tersedia.")
    tahap = "Storage P83 / Management API"
    alamat = f"https://api.supabase.com/v1/projects/{ref}/api-keys?reveal=true"
    try:
        permintaan = wallet.Request(alamat, headers={"Authorization": f"Bearer {akses}"})
        with wallet.build_opener(wallet.NoRedirect()).open(permintaan, timeout=15) as respons:
            daftar = json.load(respons)
    except HTTPError as galat:
        galat.close()
        kode = galat.code
        detail = f"HTTP {kode}" if type(kode) is int and 100 <= kode <= 599 else "galat HTTP"
        raise wallet.GalatTahap(f"{tahap}: {detail}") from None
    except OSError:
        raise wallet.GalatTahap(f"{tahap}: koneksi gagal.") from None
    except (HTTPException, ValueError, RecursionError):
        raise wallet.GalatTahap(f"{tahap}: respons tidak valid.") from None

    if not isinstance(daftar, list) or not all(isinstance(baris, dict) for baris in daftar):
        raise wallet.GalatTahap(f"{tahap}: respons tidak valid.")
    pilihan = [
        baris.get("api_key") for baris in daftar
        if baris.get("name") == "service_role" and baris.get("type") in (None, "legacy")
    ]
    if len(pilihan) != 1 or not isinstance(pilihan[0], str):
        raise wallet.GalatTahap(f"{tahap}: kunci server Staging tidak tersedia.")
    kunci = pilihan[0]
    if not re.fullmatch(r"[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){2}", kunci):
        raise wallet.GalatTahap(f"{tahap}: respons tidak valid.")
    return kunci


def storage_staging(ref, env):
    ref = pastikan_ref_staging(ref)
    if env.get("GITHUB_ACTIONS") != "true" or env.get("GITHUB_REF") != "refs/heads/main":
        raise ValueError("Akses Storage Staging hanya tersedia pada GitHub Actions dari main.")
    kunci = ambil_kunci_storage(ref, env.get("SUPABASE_ACCESS_TOKEN", ""))
    print(f"::add-mask::{kunci}", flush=True)
    return Storage(f"https://{ref}.supabase.co", kunci)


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


def bentuk_sql(perintah):
    pilih = sql("kelayakan")
    return (perintah.replace("/* PERKIRAAN */", sql("perkiraan"))
        .replace("/* RENCANA */", sql("rencana"))
        .replace("/* REKAP */", sql("rekap"))
        .replace("/* KELAYAKAN ASAL */", pilih.replace("/* BATAS */", "batas"))
        .replace("/* KELAYAKAN KINI */", pilih.replace("/* BATAS */", "batas_baru")))


def isi_sql(izin):
    snapshot = "WITH /* RENCANA */, /* REKAP */ " + sql("kelayakan").replace("/* BATAS */", "batas")
    sebelum = "CREATE TEMP TABLE p83_sebelum ON COMMIT DROP AS " + snapshot + ";"
    sesudah = "CREATE TEMP TABLE p83_sesudah ON COMMIT DROP AS " + snapshot + ";"
    akhir = sesudah + sql("dampak").replace("/* IZIN */", "true" if izin else "false")
    return bentuk_sql(sql("isi").replace("/* SEBELUM */", sebelum).replace("/* SESUDAH */", akhir))


PERSIAPAN_ISI = """WITH /* PERKIRAAN */
SELECT json_build_object('periode_tutup',(SELECT bool_or(hrd.riwayat_periode_tertutup(bulan)) FROM bulan),
  'terdampak',(SELECT json_object_agg(to_char(b.bulan,'YYYY-MM'),coalesce(d.jumlah,0) ORDER BY b.bulan)
    FROM bulan b LEFT JOIN dampak d USING (bulan)),
  'outlet_nonaktif_dilewati',(SELECT count(*) FROM lokasi WHERE id<>'00' AND NOT aktif),
  'jalur',coalesce((SELECT json_agg(f.jalur ORDER BY f.jalur) FROM foto f WHERE NOT EXISTS (
    SELECT FROM storage.objects o WHERE (o.bucket_id,o.name)=('hrd-absensi',f.jalur)
  )),'[]'));"""

FOTO_LEPAS = """SELECT coalesce(json_agg(o.name ORDER BY o.name),'[]')
FROM storage.objects o WHERE o.bucket_id='hrd-absensi'
  AND split_part(o.name,'/',1)=md5('P83:foto')::uuid::text
  AND NOT EXISTS (SELECT FROM hrd.absen_kejadian a WHERE a.foto=o.name)
  AND NOT EXISTS (SELECT FROM hrd.freelance_absen a WHERE a.foto=o.name);"""


def jalankan(aksi, izin, db, storage=None):
    def baca(perintah):
        return db(transaksi("cek", bentuk_sql(perintah)))

    if aksi == "cek":
        return baca(sql("cek"))
    if aksi == "isi":
        [persiapan] = baca(PERSIAPAN_ISI)
        dilewati = persiapan["outlet_nonaktif_dilewati"]
        if persiapan["periode_tutup"]:
            return [{"status": "periode ditutup", "outlet_nonaktif_dilewati": dilewati}]
        terdampak = persiapan["terdampak"]
        if not izin and any(terdampak.values()):
            return [{"status": "dibatalkan", "terdampak": terdampak, "outlet_nonaktif_dilewati": dilewati}]

        foto_baru = set(persiapan["jalur"])
        storage.unggah(persiapan["jalur"])
        tersimpan = False
        try:
            hasil = db(transaksi("isi", isi_sql(izin)))
            tersimpan = hasil[0]["status"] == "terisi"
            return hasil
        finally:
            if not tersimpan and foto_baru:
                [lepas] = baca(FOTO_LEPAS)
                storage.hapus(sorted(foto_baru.intersection(lepas)))
    hasil = db(transaksi("hapus", bentuk_sql(sql("hapus"))))
    [jalur] = baca(FOTO_LEPAS)
    storage.hapus(jalur)
    return [*hasil, {"foto_dihapus": len(jalur)}]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("aksi", choices=("cek", "isi", "hapus"))
    parser.add_argument("--izinkan-terdampak", action="store_true")
    args = parser.parse_args()
    if args.izinkan_terdampak and args.aksi != "isi":
        parser.error("Izin dampak hanya berlaku untuk isi.")
    try:
        env, ref = koneksi_staging(os.environ)
        storage = None if args.aksi == "cek" else storage_staging(ref, os.environ)
        hasil = jalankan(args.aksi, args.izinkan_terdampak, lambda query: jalankan_db(env, query), storage)
        for status in hasil:
            print(json.dumps(status, ensure_ascii=False))
        if any(status.get("status") in {"dibatalkan", "periode ditutup"} for status in hasil):
            sys.exit(1)
    except (ValueError, wallet.GalatTahap) as galat:
        sys.exit(str(galat))
    except Exception:
        sys.exit("Operasi data contoh P83 gagal.")


if __name__ == "__main__":
    main()

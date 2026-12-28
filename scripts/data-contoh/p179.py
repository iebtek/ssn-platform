"""Data contoh gaji P179. Titik masuk Staging hanya dari workflow di main."""

import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from data_contoh import koneksi_staging, pastikan_ref_staging


DIREKTORI = Path(__file__).resolve().parent
AKSI = ("cek", "isi", "hapus")
STATUS = {
    "cek", "terisi", "sudah_lengkap", "terhapus", "sudah_kosong", "tertahan",
    "benturan", "periode_ditutup", "outlet_tidak_tersedia", "tarif_kosong",
    "denda_kosong", "jam_kerja_kosong", "prasyarat_gagal",
}
KUNCI_HASIL = {
    "status", "aman", "karyawan", "jadwal", "absen", "putusan", "penyesuaian",
    "rekening", "tarif_umum", "denda", "jam_kerja", "periode_terbuka",
    "rekap_sebelum", "rekap_sesudah", "karyawan_lama_terdampak", "tertahan",
    "jadwal_bisa_dihapus",
}
INISIASI = """
SET LOCAL search_path = pg_catalog, pg_temp;
SET LOCAL TIME ZONE 'Asia/Jakarta';
SET LOCAL lock_timeout = '4s';
SET LOCAL statement_timeout = '60s';
SET LOCAL idle_in_transaction_session_timeout = '10s';
SET LOCAL client_min_messages = error;
"""


class Ditolak(Exception):
    pass


def aksi_github(argv, env):
    aksi = argv[0] if len(argv) == 1 else None
    if aksi not in AKSI:
        raise Ditolak("aksi_tidak_valid")
    repo = env.get("GITHUB_REPOSITORY", "")
    sumber = repo + "/.github/workflows/p179-data-contoh-staging.yml@refs/heads/main"
    if (
        env.get("GITHUB_ACTIONS") != "true"
        or env.get("GITHUB_EVENT_NAME") != "workflow_dispatch"
        or env.get("GITHUB_REF") != "refs/heads/main"
        or not repo
        or env.get("GITHUB_WORKFLOW_REF") != sumber
    ):
        raise Ditolak("sumber_tidak_valid")
    percobaan = env.get("GITHUB_RUN_ATTEMPT", "")
    if not re.fullmatch(r"[1-9][0-9]*", percobaan) or (aksi != "cek" and percobaan != "1"):
        raise Ditolak("percobaan_tidak_valid")
    return aksi


def sql(nama):
    return (DIREKTORI / f"p179_{nama}.sql").read_text(encoding="utf-8").strip()


def kueri(aksi):
    if aksi not in AKSI:
        raise Ditolak("aksi_tidak_valid")
    if aksi == "cek":
        keadaan = sql("keadaan")
        return "\n".join((
            "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;", INISIASI,
            "WITH p179_rencana AS (" + sql("rencana") + "), p179_absen AS (" + sql("absen") + "),",
            "p179_keadaan AS (" + keadaan + ")",
            "SELECT to_jsonb(e) FROM p179_keadaan e;", "COMMIT;",
        )) + "\n"
    bagian = [
        "BEGIN ISOLATION LEVEL SERIALIZABLE;", INISIASI, sql("kunci"),
        "CREATE TEMP VIEW p179_rencana AS " + sql("rencana") + ";",
        "CREATE TEMP VIEW p179_absen AS " + sql("absen") + ";",
        "CREATE TEMP VIEW p179_keadaan AS " + sql("keadaan") + ";",
    ]
    if aksi == "cek":
        bagian.append("SELECT to_jsonb(e) FROM p179_keadaan e;")
    else:
        bagian.extend([
            "CREATE TEMP TABLE p179_hasil AS SELECT * FROM p179_keadaan WITH NO DATA;",
            sql(aksi),
            "SELECT to_jsonb(h) FROM p179_hasil h;",
        ])
    bagian.append("COMMIT;")
    return "\n".join(bagian) + "\n"


def hasil_aman(isi):
    try:
        hasil = json.loads(isi)
    except ValueError:
        raise Ditolak("hasil_tidak_valid") from None
    if (
        type(hasil) is not dict
        or set(hasil) != KUNCI_HASIL
        or type(hasil["status"]) is not str
        or hasil["status"] not in STATUS
        or type(hasil["aman"]) is not bool
        or any(type(hasil[k]) is not int or not 0 <= hasil[k] <= 1_000_000 for k in
               ("karyawan", "jadwal", "absen", "putusan", "penyesuaian", "rekap_sebelum",
                "rekap_sesudah", "karyawan_lama_terdampak", "tertahan"))
        or any(type(hasil[k]) is not bool for k in
               ("rekening", "tarif_umum", "denda", "jam_kerja", "periode_terbuka", "jadwal_bisa_dihapus"))
        or hasil["karyawan_lama_terdampak"] != 0
        or hasil["rekap_sesudah"] < hasil["rekap_sebelum"]
        or hasil["status"] not in ("terisi", "sudah_lengkap") and hasil["tertahan"] < 0
    ):
        raise Ditolak("hasil_tidak_valid")
    return hasil


def staging(aksi, env):
    try:
        pastikan_ref_staging(env.get("STAGING_PROJECT_REF"))
        ca = env.get("STAGING_DB_CA", "")
        if not ca.strip():
            raise ValueError
        with TemporaryDirectory(prefix="p179-ca-") as folder:
            berkas_ca = Path(folder) / "root.crt"
            berkas_ca.write_text(ca, encoding="utf-8")
            koneksi, _ = koneksi_staging({**env, "STAGING_DB_CA": str(berkas_ca)})
            psql = shutil.which("psql", path=koneksi["PATH"])
            if not psql:
                raise Ditolak("psql_tidak_tersedia")
            proses = subprocess.run(
                [psql, "-XqAtw", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=sqlstate"],
                input=kueri(aksi), text=True, encoding="utf-8", errors="replace",
                env={**koneksi, "LC_ALL": "C", "PGGSSENCMODE": "disable"},
                capture_output=True, timeout=120, check=False,
            )
    except ValueError:
        raise Ditolak("tujuan_tidak_valid") from None
    if proses.returncode != 0:
        if re.search(r"^(?:ERROR|FATAL):\s+(?:40001|40P01|55P03)\s*$", proses.stderr, re.M):
            raise Ditolak("data_berubah_atau_terkunci")
        if "certificate" in proses.stderr.lower() or "ssl" in proses.stderr.lower():
            raise Ditolak("verifikasi_tls_gagal")
        raise Ditolak("transaksi_gagal")
    return hasil_aman(proses.stdout)


def main(argv, env):
    try:
        aksi = aksi_github(argv, env)
        hasil = staging(aksi, env)
        print(json.dumps(hasil, sort_keys=True))
        if aksi == "cek":
            return 0 if hasil["aman"] else 1
        if aksi == "isi":
            return 0 if hasil["status"] in ("terisi", "sudah_lengkap") else 1
        return 0 if hasil["status"] in ("terhapus", "sudah_kosong") else 1
    except Ditolak as galat:
        print(json.dumps({"status": str(galat)}))
    except Exception:
        print('{"status":"pemeriksaan_gagal"}')
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:], os.environ))

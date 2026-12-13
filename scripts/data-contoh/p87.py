"""Pengajuan contoh P87. Titik masuk Staging hanya dari workflow di main."""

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
    "cek", "terisi", "sudah_lengkap", "terhapus", "sudah_kosong",
    "benturan", "akun_tertaut", "lokasi_tidak_tersedia", "periode_tutup",
    "di_luar_jendela", "rujukan_asing", "pemicu_berubah", "ada_putusan",
}
HITUNG = {"karyawan", "pengajuan", "menunggu", "cocok", "tertahan"}
PAGAR = {"lokasi", "terbuka", "jendela", "aman"}
INISIASI = """
SET LOCAL search_path = pg_catalog, pg_temp;
SET LOCAL TIME ZONE 'Asia/Jakarta';
SET LOCAL lock_timeout = '4s';
SET LOCAL statement_timeout = '30s';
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
    sumber = repo + "/.github/workflows/pengajuan-contoh-staging.yml@refs/heads/main"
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
    isi = (DIREKTORI / f"p87_{nama}.sql").read_text(encoding="utf-8").strip()
    if nama == "dampak":
        rumus = (DIREKTORI / "kelayakan.sql").read_text(encoding="utf-8").replace("/* BATAS */", "batas")
        isi = isi.replace("/* P87_KELAYAKAN */", rumus)
    return isi


def kueri(aksi):
    if aksi == "cek":
        return (
            "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\n" + INISIASI
            + sql("referensi") + "\n"
            + f"WITH p87_rencana AS ({sql('rencana')}), p87_keadaan AS ({sql('keadaan')}), "
              f"ringkasan AS ({sql('keamanan')})\n"
            + "SELECT to_jsonb(r) - ARRAY['tertaut','keadaan','pemicu','rujukan'] "
              "|| jsonb_build_object('status','cek','aman',p.aman,"
              "'tertahan', CASE WHEN p.aman THEN 0 ELSE r.karyawan + r.pengajuan END) "
              "FROM ringkasan r CROSS JOIN LATERAL (SELECT keadaan <> 'benturan' AND lokasi AND terbuka "
              "AND jendela AND pemicu AND NOT rujukan AS aman) p;\nCOMMIT;\n"
        )
    if aksi not in ("isi", "hapus"):
        raise Ditolak("aksi_tidak_valid")
    return (
        "BEGIN ISOLATION LEVEL SERIALIZABLE;\n" + INISIASI
        + sql("kunci") + "\n" + sql("referensi") + "\n"
        + f"CREATE TEMP VIEW p87_rencana AS {sql('rencana')};\n"
        + f"CREATE TEMP VIEW p87_keadaan AS {sql('keadaan')};\n"
        + f"CREATE TEMP VIEW p87_keamanan AS {sql('keamanan')};\n"
        + "\n".join(sql(nama) for nama in ("persiapan", "dampak", aksi, "laporan"))
        + "\nCOMMIT;\n"
    )


def hasil_aman(isi):
    hasil = json.loads(isi)
    if (
        type(hasil) is not dict
        or hasil.keys() != HITUNG | PAGAR | {"status"}
        or hasil["status"] not in STATUS
        or any(type(hasil[k]) is not int or not 0 <= hasil[k] <= 1_000_000 for k in HITUNG)
        or any(type(hasil[k]) is not bool for k in PAGAR)
        or hasil["menunggu"] > hasil["pengajuan"]
        or hasil["cocok"] > hasil["pengajuan"] + hasil["karyawan"]
        or hasil["tertahan"] > hasil["pengajuan"] + hasil["karyawan"]
    ):
        raise Ditolak("hasil_tidak_valid")
    return hasil


def staging(aksi, env):
    try:
        pastikan_ref_staging(env.get("STAGING_PROJECT_REF"))
        ca = env.get("STAGING_DB_CA", "")
        if not ca.strip():
            raise ValueError
        with TemporaryDirectory(prefix="p87-ca-") as folder:
            berkas_ca = Path(folder) / "root.crt"
            berkas_ca.write_text(ca, encoding="utf-8")
            koneksi, _ = koneksi_staging({**env, "STAGING_DB_CA": str(berkas_ca)})
            psql = shutil.which("psql", path=koneksi["PATH"])
            if not psql:
                raise Ditolak("psql_tidak_tersedia")
            proses = subprocess.run(
                [psql, "-XqAtw", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=sqlstate"],
                input=kueri(aksi), text=True, encoding="utf-8", errors="replace",
                env={**koneksi, "LC_ALL": "C", "PGGSSENCMODE": "disable"}, capture_output=True, timeout=90, check=False,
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
        return 0 if aksi == "cek" or hasil["aman"] else 1
    except Ditolak as galat:
        print(json.dumps({"status": str(galat)}))
    except Exception:
        print('{"status":"pemeriksaan_gagal"}')
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:], os.environ))

"""Data contoh Alur 4 P90. Titik masuk Staging hanya dari workflow di main."""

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
STATUS = {"cek", "terisi", "sudah_lengkap", "terhapus", "sudah_kosong",
          "tertahan", "bulan_terkunci", "prasyarat_gagal"}
HITUNG = {"karyawan", "maintenance", "checkpoint", "lonceng", "cocok", "tertahan"}
PAGAR = {"lokasi", "slot", "terbuka", "aman"}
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
    sumber = repo + "/.github/workflows/contoh-alur4-staging.yml@refs/heads/main"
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
    isi = (DIREKTORI / f"p90_{nama}.sql").read_text(encoding="utf-8").strip()
    return isi.replace("/* RUJUKAN */", sql("rujukan")) if nama == "keadaan" else isi


def ringkasan(status, aman, tertahan):
    return (
        "SELECT to_jsonb(e) - ARRAY['benturan','kosong','lengkap','pemicu','rujukan','lewat'] "
        f"|| jsonb_build_object('status',{status},'aman',{aman},'tertahan',{tertahan}) FROM p90_keadaan e"
    )


def kueri(aksi):
    nama_view = ("rencana", "slot", "pemicu", "keadaan")
    referensi = sql("referensi") + "\n"
    if aksi == "cek":
        cte = ",\n".join(f"p90_{nama} AS ({sql(nama)})" for nama in nama_view)
        aman = "pemicu AND NOT rujukan AND terbuka AND (lengkap OR (kosong AND lokasi AND slot AND lewat))"
        tertahan = f"CASE WHEN {aman} THEN 0 ELSE karyawan + maintenance + checkpoint + lonceng END"
        return (
            "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;\n" + INISIASI + referensi
            + f"WITH {cte}\n" + ringkasan("'cek'", aman, tertahan) + ";\nCOMMIT;\n"
        )
    if aksi not in ("isi", "hapus"):
        raise Ditolak("aksi_tidak_valid")
    pandangan = "\n".join(f"CREATE TEMP VIEW p90_{nama} AS {sql(nama)};" for nama in nama_view)
    hasil = ringkasan("h.status", "h.aman", "h.tertahan")
    return (
        "BEGIN ISOLATION LEVEL SERIALIZABLE;\n" + INISIASI + sql("kunci") + "\n" + referensi
        + pandangan + "\n"
        + "CREATE TEMP TABLE p90_hasil (status text, aman boolean, tertahan bigint) ON COMMIT DROP;\n"
        + sql("dampak") + "\n" + sql(aksi) + "\n"
        + hasil + " CROSS JOIN p90_hasil h;\nCOMMIT;\n"
    )


def hasil_aman(isi):
    try:
        hasil = json.loads(isi)
    except ValueError:
        raise Ditolak("hasil_tidak_valid") from None
    if (
        type(hasil) is not dict
        or hasil.keys() != HITUNG | PAGAR | {"status"}
        or type(hasil["status"]) is not str
        or hasil["status"] not in STATUS
        or any(type(hasil[k]) is not int or not 0 <= hasil[k] <= 1_000_000 for k in HITUNG)
        or any(type(hasil[k]) is not bool for k in PAGAR)
        or hasil["cocok"] > hasil["karyawan"] + hasil["maintenance"] + hasil["checkpoint"]
        or hasil["tertahan"] > hasil["karyawan"] + hasil["maintenance"] + hasil["checkpoint"] + hasil["lonceng"]
    ):
        raise Ditolak("hasil_tidak_valid")
    return hasil


def staging(aksi, env):
    try:
        pastikan_ref_staging(env.get("STAGING_PROJECT_REF"))
        ca = env.get("STAGING_DB_CA", "")
        if not ca.strip():
            raise ValueError
        with TemporaryDirectory(prefix="p90-ca-") as folder:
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
        return 0 if hasil["aman"] else 1
    except Ditolak as galat:
        print(json.dumps({"status": str(galat)}))
    except Exception:
        print('{"status":"pemeriksaan_gagal"}')
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:], os.environ))

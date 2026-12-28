"""Data contoh gaji P179. Titik masuk Staging hanya dari workflow di main."""

import asyncio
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
    "denda_kosong", "jam_kerja_kosong", "dibatalkan",
}
ALASAN = {
    "", "alpa_contoh", "benturan", "berkah_hasil_cron", "jadwal_berubah", "karyawan_lama_terdampak",
    "karyawan_riwayat", "p57_salin_rekening", "pembayaran", "periode_ditutup", "periode_tanpa_absen_sah_memadai",
    "rekap_contoh_berbeda",
    "riwayat_penyesuaian", "rujukan_asing",
}
KUNCI_HASIL = {
    "status", "aman", "bulan", "karyawan", "jadwal", "absen", "putusan", "penyesuaian",
    "rekening", "tarif_umum", "denda", "jam_kerja", "periode_terbuka",
    "rekap_sebelum", "rekap_sesudah", "karyawan_lama_terdampak", "karyawan_pindah_tidak_tampil", "cakupan_tarif", "tertahan",
    "jadwal_bisa_dihapus", "jadwal_tertahan", "alasan",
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
    bagian = [
        "BEGIN ISOLATION LEVEL SERIALIZABLE;", INISIASI, sql("kunci"),
        "SET LOCAL p179.simulasi = '" + ("on" if aksi == "cek" else "off") + "';",
        "CREATE TEMP TABLE p179_rencana AS " + sql("rencana") + ";",
        "CREATE TEMP VIEW p179_absen AS " + sql("absen") + ";",
        "CREATE TEMP VIEW p179_keadaan AS " + sql("keadaan") + ";",
        "CREATE TEMP TABLE p179_hasil AS SELECT * FROM p179_keadaan WITH NO DATA;",
    ]
    if aksi == "hapus":
        bagian.extend((sql("hapus"), "SELECT jsonb_build_array(to_jsonb(h),null,null) FROM p179_hasil h;"))
    else:
        bagian.extend((
            sql("rekap"), sql("isi"),
            "SELECT jsonb_build_array(to_jsonb(h),s.data,CASE WHEN h.status='terisi' "
            "THEN (SELECT data FROM p179_potret) END) FROM p179_hasil h CROSS JOIN p179_sebelum s;",
        ))
    return "\n".join(bagian) + "\n"


async def jalankan(aksi, perintah, env=None, query=None):
    proses = await asyncio.create_subprocess_exec(
        *perintah, stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE, env=env, limit=32 * 1024 * 1024,
    )
    try:
        async with asyncio.timeout(120):
            proses.stdin.write((query or kueri(aksi)).encode())
            await proses.stdin.drain()
            baris = await proses.stdout.readline()
            if not baris:
                galat = (await proses.stderr.read()).decode(errors="replace")
                if re.search(r"^(?:ERROR|FATAL):\s+(?:40001|40P01|55P03)\s*$", galat, re.M):
                    raise Ditolak("data_berubah_atau_terkunci")
                if "certificate" in galat.lower() or "ssl" in galat.lower():
                    raise Ditolak("verifikasi_tls_gagal")
                raise Ditolak("transaksi_gagal")
            hasil, sebelum, sesudah = json.loads(baris)
            hasil = hasil_aman(hasil)
            if sebelum is not None:
                banding = subprocess.run(
                    ["node", str(DIREKTORI / "p179_banding.mjs")],
                    input=json.dumps([sebelum, sesudah]), text=True, capture_output=True,
                    timeout=20, env={"PATH": (env or os.environ).get("PATH", os.defpath)},
                )
                if banding.returncode:
                    raise Ditolak("perbandingan_gagal")
                beda = json.loads(banding.stdout)
                for k in ("rekap_sebelum", "rekap_sesudah", "karyawan_lama_terdampak",
                          "karyawan_pindah_tidak_tampil", "cakupan_tarif"):
                    hasil[k] = beda[k]
                if sesudah is not None:
                    if beda["karyawan_lama_terdampak"] > 0:
                        hasil.update(status="dibatalkan", aman=False, alasan="karyawan_lama_terdampak")
                    elif beda["alpa_contoh"] > 0:
                        hasil.update(status="dibatalkan", aman=False, alasan="alpa_contoh")
                    elif not beda["gaji_contoh"] or beda["rekap_sesudah"] != beda["rekap_sebelum"] + 1:
                        hasil.update(status="dibatalkan", aman=False, alasan="rekap_contoh_berbeda")
                    elif aksi == "cek":
                        hasil["status"] = "cek"
            hasil = hasil_aman(hasil)
            simpan = (aksi, hasil["status"]) in {("isi", "terisi"), ("hapus", "terhapus")}
            sisa, _ = await proses.communicate(b"COMMIT;\n" if simpan else b"ROLLBACK;\n")
            if proses.returncode or sisa.strip():
                raise Ditolak("transaksi_gagal")
            return hasil
    finally:
        if proses.returncode is None:
            try:
                proses.kill()
            except ProcessLookupError:
                pass
            await proses.communicate()


def hasil_aman(isi):
    try:
        hasil = json.loads(isi) if isinstance(isi, str) else isi
    except ValueError:
        raise Ditolak("hasil_tidak_valid") from None
    if (
        type(hasil) is not dict
        or set(hasil) != KUNCI_HASIL
        or type(hasil["status"]) is not str
        or hasil["status"] not in STATUS
        or type(hasil["aman"]) is not bool
        or (hasil["bulan"] is not None and (
            type(hasil["bulan"]) is not str or not re.fullmatch(r"[0-9]{4}-(?:0[1-9]|1[0-2])-01", hasil["bulan"])
        ))
        or any(type(hasil[k]) is not int or not 0 <= hasil[k] <= 1_000_000 for k in
               ("karyawan", "jadwal", "absen", "putusan", "penyesuaian", "rekap_sebelum",
                "rekap_sesudah", "karyawan_lama_terdampak", "karyawan_pindah_tidak_tampil",
                "cakupan_tarif", "tertahan", "jadwal_tertahan"))
        or any(type(hasil[k]) is not bool for k in
               ("rekening", "tarif_umum", "denda", "jam_kerja", "periode_terbuka", "jadwal_bisa_dihapus"))
        or type(hasil["alasan"]) is not str
        or hasil["alasan"] not in ALASAN
        or (hasil["status"] in ("terisi", "sudah_lengkap") and (hasil["karyawan_lama_terdampak"] != 0 or hasil["karyawan_pindah_tidak_tampil"] != 0))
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
            perintah = [psql, "-XqAtw", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=sqlstate"]
            return asyncio.run(jalankan(
                aksi, perintah, {**koneksi, "LC_ALL": "C", "PGGSSENCMODE": "disable"},
            ))
    except ValueError:
        raise Ditolak("tujuan_tidak_valid") from None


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

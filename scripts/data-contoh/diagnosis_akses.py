"""Periksa akses metadata Staging lewat kode HTTP saja."""

from contextlib import closing
from hashlib import sha256
from http.client import HTTPException, HTTPSConnection
import json
import os
from pathlib import Path
import re
import ssl


KONFIGURASI = Path(__file__).resolve().parents[1] / "auth-staging/supabase/config.json"
# Sidik ref Staging yang disetujui untuk P85. Runner tidak perlu menerima ref sebagai env.
SIDIK_REF_STAGING = "62ac483876dfe3816c05d2d721bc6b71de0cc7cc0ae910e8a2c917d13fed00e8"


def lapor(tahap, kategori, kode=None):
    http = f" HTTP {kode}" if type(kode) is int and 100 <= kode <= 599 else ""
    print(f"{tahap}{http} {kategori}", flush=True)


def cek_metadata(tahap, jalur, akses, tls):
    try:
        # HTTPSConnection tidak mengikuti pengalihan atau memakai proxy dari env.
        with closing(HTTPSConnection("api.supabase.com", timeout=10, context=tls)) as koneksi:
            koneksi.request("GET", jalur, headers={
                "Authorization": f"Bearer {akses}",
                "Accept": "application/json",
                "Connection": "close",
            })
            with closing(koneksi.getresponse()) as respons:
                kode = respons.status
    except OSError:
        lapor(tahap, "koneksi_gagal")
        return False
    except HTTPException:
        lapor(tahap, "respons_tidak_valid")
        return False
    except Exception:
        lapor(tahap, "penyebab_belum_diketahui")
        return False

    if type(kode) is not int or not 100 <= kode <= 599:
        lapor(tahap, "respons_tidak_valid")
        return False
    if 300 <= kode <= 399:
        kategori = "pengalihan_ditolak"
    elif 500 <= kode <= 599:
        kategori = "galat_layanan"
    else:
        kategori = {
            200: "diterima", 401: "autentikasi_ditolak", 403: "akses_ditolak_penyebab_belum_diketahui",
            429: "batas_permintaan",
        }.get(kode, "penyebab_belum_diketahui")
    lapor(tahap, kategori, kode)
    return kode == 200


def jalankan(env):
    if (
        env.get("GITHUB_ACTIONS") != "true" or env.get("GITHUB_REF") != "refs/heads/main"
        or env.get("GITHUB_EVENT_NAME") != "workflow_dispatch"
    ):
        lapor("persiapan", "lingkungan_ditolak")
        return 1
    try:
        ref = json.loads(KONFIGURASI.read_text(encoding="utf-8"))["remotes"]["staging"]["project_id"]
    except (OSError, ValueError, KeyError, TypeError, RecursionError):
        lapor("persiapan", "konfigurasi_tidak_valid")
        return 1
    if (
        not isinstance(ref, str) or not re.fullmatch(r"[a-z0-9]{20}", ref)
        or sha256(ref.encode("ascii")).hexdigest() != SIDIK_REF_STAGING
    ):
        lapor("persiapan", "ref_ditolak")
        return 1
    akses = env.get("SUPABASE_ACCESS_TOKEN", "")
    if not akses.strip():
        lapor("persiapan", "akses_kosong")
        return 1
    if not re.fullmatch(r"[!-~]+", akses):
        lapor("persiapan", "konfigurasi_tidak_valid")
        return 1

    # Validasi sertifikat dan nama host tanpa mengaktifkan berkas log kunci TLS.
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    tls.load_default_certs()
    proyek = f"/v1/projects/{ref}"
    hasil_proyek = cek_metadata("metadata_proyek", proyek, akses, tls)
    hasil_kunci = cek_metadata("metadata_kunci", proyek + "/api-keys?reveal=false", akses, tls)
    return 0 if hasil_proyek and hasil_kunci else 1


def main():
    try:
        return jalankan(os.environ)
    except Exception:
        lapor("persiapan", "penyebab_belum_diketahui")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

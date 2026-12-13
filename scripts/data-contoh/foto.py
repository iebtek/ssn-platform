"""Buat dan kelola gambar contoh di namespace P83 pada Supabase Storage."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import md5
import json
import re
from struct import pack
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import HTTPRedirectHandler, Request, build_opener
from uuid import UUID

AWAL = str(UUID(md5(b"P83:foto", usedforsecurity=False).hexdigest()))
POLA = re.compile(re.escape(AWAL) + r"/(?:freelance/)?[a-f0-9-]{36}\.jpg")
BUCKET = "hrd-absensi"
HURUF = {
    "C": ("01110","10001","10000","10000","10000","10001","01110"),
    "O": ("01110","10001","10001","10001","10001","10001","01110"),
    "N": ("10001","11001","11001","10101","10011","10011","10001"),
    "T": ("11111","00100","00100","00100","00100","00100","00100"),
    "H": ("10001","10001","10001","11111","10001","10001","10001"),
}


def buat_gambar():
    """JPEG monokrom. Setiap blok 8×8 memakai satu warna untuk teks CONTOH."""
    def segmen(kode, isi):
        return bytes((255, kode)) + pack(">H", len(isi) + 2) + isi

    baris = ["0" * 39] + [
        "00" + "0".join(HURUF[huruf][y] for huruf in "CONTOH") + "00" for y in range(7)
    ] + ["0" * 39]
    bit, awal = [], 0
    for piksel in "".join(baris):
        dc = -104 if piksel == "1" else 104
        beda = dc - awal
        lebar = abs(beda).bit_length()
        bit.append(f"{lebar:04b}")
        if lebar:
            nilai = beda if beda > 0 else (1 << lebar) - 1 + beda
            bit.append(f"{nilai:0{lebar}b}")
        bit.append("0")
        awal = dc
    data = "".join(bit)
    data += "1" * (-len(data) % 8)
    bita = bytes(int(data[i:i + 8], 2) for i in range(0, len(data), 8)).replace(b"\xff", b"\xff\x00")
    return (
        b"\xff\xd8" + segmen(0xdb, bytes([0] + [8] * 64))
        + segmen(0xc0, pack(">BHHBBBB", 8, len(baris) * 8, len(baris[0]) * 8, 1, 1, 0x11, 0))
        + segmen(0xc4, bytes([0, 0, 0, 0, 12] + [0] * 12 + list(range(12))))
        + segmen(0xc4, bytes([0x10, 1] + [0] * 16))
        + segmen(0xda, bytes([1, 1, 0, 0, 63, 0])) + bita + b"\xff\xd9"
    )


class TanpaPengalihan(HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


class Storage:
    def __init__(self, asal, kunci):
        if not kunci.strip():
            raise ValueError("SUPABASE_SERVICE_ROLE_KEY kosong. Konfigurasi Staging menunggu keputusan Owner.")
        self.alamat = asal + "/storage/v1/object/" + BUCKET
        self.header = {"Authorization": "Bearer " + kunci, "apikey": kunci}

    def permintaan(self, metode, akhiran, data, jenis):
        try:
            req = Request(self.alamat + akhiran, data, method=metode, headers={
                **self.header, "Content-Type": jenis, "x-upsert": "false",
            })
            with build_opener(TanpaPengalihan()).open(req, timeout=15):
                return
        except HTTPError as galat:
            raise ValueError(f"Storage P83 gagal (HTTP {galat.code}).") from None
        except OSError:
            raise ValueError("Storage P83 tidak dapat dihubungi.") from None

    def unggah(self, jalur):
        self.validasi(jalur)
        gambar = buat_gambar()
        with ThreadPoolExecutor(max_workers=12) as pool:
            for _ in pool.map(lambda p: self.permintaan("POST", "/" + quote(p), gambar, "image/jpeg"), jalur):
                pass

    def hapus(self, jalur):
        self.validasi(jalur)
        for i in range(0, len(jalur), 100):
            batch = json.dumps({"prefixes": jalur[i:i + 100]}).encode()
            self.permintaan("DELETE", "", batch, "application/json")

    @staticmethod
    def validasi(jalur):
        if not all(isinstance(p, str) and POLA.fullmatch(p) for p in jalur):
            raise ValueError("Nama berkas di luar namespace P83.")

"""Pilih langkah CI dari seluruh perubahan cabang terhadap main."""
import json
import os
from pathlib import Path
import re
import subprocess


APP = "apps/web/app/"
CK = APP + "central-kitchen/"
HO = APP + "head-office/"
OUTLET = APP + "outlet/"
ABSEN = ("p46-",)
GAJI = ("p52-", "p101-")
AKSES_AKUN = ("p59-", "akses.spec.ts", "p15a-", "p21b-")
KARYAWAN = AKSES_AKUN + ("p15b-", "p22-", "p28-", "p32-", "p14a-")
ONBOARDING = ("p22-", "p28-", "p15b-")
DOKUMEN = ("p15b-", "p22b-dokumen", "p24-", "p29-", "p30-")
PENGAJUAN = ("p35-", "p37-")
MAINTENANCE = ("p36-",)
CHECKPOINT = (
    "p38-", "p42-", "p91-alur4.spec.ts", "p91-checkpoint-aman.spec.ts",
    "p91-checkpoint-luar.spec.ts", "p91-lebar-rute.spec.ts", "p91-pagination.spec.ts",
    "p91-panel-pengambilan.spec.ts", "p91-rute-benturan.spec.ts", "p91-rute-koreksi.spec.ts",
    "p91-tujuan-checkpoint.spec.ts",
)
WALLET = ("p14c-", "p37-wallet", "p40-", "p44-")
WALLET_EDGE = (
    "p14c-3-kirim-wallet.spec.ts", "p14c-5-label-wallet.spec.ts", "p37-wallet.spec.ts",
    "p40-kompensasi-wallet.spec.ts", "p44-wallet-hapus.spec.ts", "p57-wallet.spec.ts",
    "p58-transfer.spec.ts",
)
FOLDER_WALLET_EDGE = "supabase/functions/wallet-kirim/"
WALLET_TIRUAN = "scripts/finance/wallet-tiruan.mjs"
ACUAN = ("p8a-", "p11c-", "p9k-", "p9m-acuan", "p9o-")
PRODUKSI = ("p8b-", "p11d-", "p11l-", "p12a-", "p13c-", "p9m-log", "p9v-", "p9y-")
PENJUALAN = ("p8f-", "p11e-", "p12f-")
PEMBELIAN = ("p4-", "faktur.spec.ts", "alur-", "p13e-", "p14b-", "p14z3-")
STOK = ("p5-", "alur-")
AREA = {
    CK + "bahan-baku/": ("p3-", "satuan-bahan.spec.ts"),
    CK + "supplier/": ("p3-", "satuan-bahan.spec.ts"),
    CK + "contoh-komponen/": ("p3a-fondasi.spec.ts",),
    CK + "purchase-order/": PEMBELIAN,
    CK + "faktur-pembelian/": PEMBELIAN,
    CK + "inventori-stok/": STOK + ("p9r-", "p9u-", "p10c-"),
    CK + "stok-opname/": STOK + ("p12c-", "p10a-", "p13a-", "p13b-"),
    CK + "stok-terbuang/": STOK + ("p6k-",),
    CK + "acuan-packing/": ACUAN,
    CK + "acuan-produksi/": ACUAN,
    CK + "data-pembeli/": PENJUALAN,
    CK + "harga-produk/": PENJUALAN + ("p8h4-",),
    CK + "penjualan-ke-outlet/": PENJUALAN,
    CK + "log-produksi/": PRODUKSI,
    CK + "rencana-produksi/": PRODUKSI,
    HO + "ambil-barang/": CHECKPOINT,
    HO + "atur-rute/": CHECKPOINT,
    HO + "broadcast/": ("p15b-", "p21f-", "p35-lonceng"),
    HO + "checkpoint/": CHECKPOINT,
    HO + "komponen-gaji/": GAJI,
    HO + "data-karyawan/": KARYAWAN,
    HO + "dokumen/": DOKUMEN,
    HO + "kompensasi/": PENGAJUAN + WALLET,
    HO + "laporan-checkpoint/": CHECKPOINT,
    HO + "laporan-pembayaran/": WALLET,
    HO + "maintenance/": MAINTENANCE,
    HO + "tugas-maintenance/": MAINTENANCE,
    HO + "onboarding/": ONBOARDING,
    HO + "pembayaran-supplier/": PEMBELIAN + WALLET,
    HO + "pengaturan-gaji/": GAJI,
    HO + "pengaturan-wallet/": WALLET,
    HO + "pengguna/": AKSES_AKUN,
    HO + "sumber-dokumen/": DOKUMEN,
    HO + "verifikasi-pengajuan/": PENGAJUAN,
    OUTLET + "absen/": ABSEN,
    OUTLET + "banding/": PENGAJUAN,
    OUTLET + "data-diri/": KARYAWAN,
    OUTLET + "kompensasi/": PENGAJUAN + WALLET,
    OUTLET + "lapor-kerusakan/": MAINTENANCE,
    OUTLET + "onboarding/": ONBOARDING,
    OUTLET + "onboarding-tim/": ONBOARDING,
    OUTLET + "panduan/": DOKUMEN + ONBOARDING,
    OUTLET + "pengajuan-saya/": PENGAJUAN,
    OUTLET + "pengumuman/": ("p15b-", "p21f-", "p35-lonceng"),
    OUTLET + "perizinan/": PENGAJUAN,
    OUTLET + "spk/": DOKUMEN + ONBOARDING,
    APP + "_hrd/absensi/": ABSEN,
    APP + "masuk/pendaftar/": KARYAWAN,
    "packages/domain/src/hrd/absensi.": ABSEN,
    "packages/domain/src/hrd/tarif-gaji.": GAJI,
    "tests/p59-aksi-karyawan.ts": ("p15a-", "p15b-", "p21b-", "p22-", "p28-"),
}
MIGRASI = {
    "hrd_absensi": ABSEN,
    "hrd_hasil_absen": ABSEN,
    "hrd_tarif_gaji": GAJI,
    "hrd_riwayat_akses": AKSES_AKUN,
    "hrd_terakhir_masuk": AKSES_AKUN,
    "hrd_peran_akun_tertaut": AKSES_AKUN,
    "hrd_maintenance": MAINTENANCE,
    "hrd_pemberitahuan_maintenance": MAINTENANCE,
    "hrd_retensi_foto_maintenance": MAINTENANCE,
    "hrd_pengajuan_m2": PENGAJUAN,
    "hrd_wallet_kompensasi": PENGAJUAN + WALLET,
    "hrd_pembaruan_onboarding": ONBOARDING,
    "hrd_progres_onboarding": ONBOARDING,
    "hrd_sumber_dokumen": DOKUMEN,
    "hrd_dokumen_dan_versi_spk": DOKUMEN,
    "hrd_antrean_sinkron_dokumen": DOKUMEN,
    "hrd_sinkron_atomik": DOKUMEN,
    "hrd_pemberitahuan": ("p35-", "p36-", "p37-"),
    "hrd_akses_kompensasi": PENGAJUAN + WALLET,
    "hrd_rute_logistik": CHECKPOINT,
    "hrd_checkpoint": CHECKPOINT,
    "hrd_pengambilan_faktur": CHECKPOINT + PEMBELIAN,
    "hrd_ambil_barang": CHECKPOINT,
    "hrd_laporan_checkpoint": CHECKPOINT,
    "hrd_retensi_foto_logistik": CHECKPOINT,
    "hrd_titik_gps": CHECKPOINT,
    "ck_p4": PEMBELIAN,
    "ck_daftar_faktur": PEMBELIAN,
    "ck_p5": STOK,
    "ck_terbuang": STOK,
    "ck_opname": STOK,
    "ck_jadwal_opname": STOK,
    "ck_acuan": ACUAN + PRODUKSI,
    "ck_rencana": PRODUKSI,
    "ck_log_rpc": PRODUKSI,
    "ck_penjualan": PENJUALAN,
    "ck_pembeli": PENJUALAN,
    "fin_wallet": WALLET,
}
TES_SQL = {
    "bug12_pulihkan_akun": AKSES_AKUN,
    "undangan": AKSES_AKUN,
    "p15a_akses": AKSES_AKUN,
    "p59_riwayat_akses": AKSES_AKUN,
    "p59_terakhir_masuk": AKSES_AKUN,
}
BERSAMA = ("bersama-komponen.spec.ts", "akses-peran-ck.spec.ts", "ck-tema-gelap.spec.ts")
NAVIGASI = ("area.spec.ts", "gaya.spec.ts")
WORKSPACES = APP + "gaya/workspaces.ts"
TIPE_DB = "packages/db/src/database.types.generated.ts"


def dokumentasi(path):
    return path.startswith("docs/") or path.endswith(".md")


def diff(base):
    return subprocess.check_output([
        "git", "diff", "--name-only", "--no-renames", "-z", base,
    ]).decode(errors="surrogateescape").split("\0")


def pola_spec(path):
    migrasi = re.fullmatch(r"supabase/migrations/\d{14}_(.+)\.sql", path)
    if migrasi:
        nama = migrasi[1] + "_"
        for modul in sorted(MIGRASI, key=len, reverse=True):
            if nama.startswith(modul + "_"):
                return MIGRASI[modul]
        return ()
    tes_sql = re.fullmatch(r"supabase/tests/([^/]+)\.test\.sql", path)
    if tes_sql:
        nama = tes_sql[1]
        nomor = re.match(r"(p\d+[a-z\d]*)_", nama)
        return TES_SQL.get(nama, (nomor[1] + "-",) if nomor else ())
    if re.fullmatch(r"tests/[^/]+\.spec\.ts", path):
        return (path.removeprefix("tests/"),)
    if path == WALLET_TIRUAN or path.startswith(FOLDER_WALLET_EDGE):
        return WALLET_EDGE
    if "/_bersama/" in path:
        return ()
    for folder, awalan in AREA.items():
        if path.startswith(folder):
            return awalan
    return ()


def pilih_spec(paths, tersedia):
    modul = set()
    ada_layar = False
    ada_migrasi = any(path.startswith("supabase/migrations/") for path in paths)
    for path in paths:
        if not path or dokumentasi(path) or path == WORKSPACES:
            continue
        # Tipe hasil generate mengikuti migrasi dalam diff. Perubahan tipe saja diuji penuh.
        if path == TIPE_DB and ada_migrasi:
            continue
        cocok = {nama for nama in tersedia if nama.startswith(pola_spec(path))}
        if not cocok:
            # Jalur bersama atau tanpa pemetaan yang bisa dibuktikan tetap diuji penuh.
            return []
        modul.update(cocok)
        ada_layar |= path.startswith(APP)
    if WORKSPACES in paths:
        if not ada_layar:
            return []
        modul.update(NAVIGASI)
    return ["tests/" + nama for nama in sorted((modul | set(BERSAMA)).intersection(tersedia))]


def select(ref, before=None):
    if not ref.startswith("refs/heads/codex/"):
        if before and ref == "refs/heads/main" and re.fullmatch(r"[a-f0-9]{40}", before):
            punya_before = subprocess.run(
                ["git", "cat-file", "-e", before + "^{commit}"], stderr=subprocess.DEVNULL,
            ).returncode == 0
            if punya_before:
                paths = [path for path in diff(before + "..HEAD") if path]
                if paths and all(map(dokumentasi, paths)):
                    return False, False, False, False, []
        return True, True, True, True, []
    paths = diff("origin/main...HEAD")
    code = db = web = backup = False
    for path in paths:
        if not path or dokumentasi(path):
            continue
        code = True
        backup |= path.startswith(("scripts/cadangan/", "scripts/ci/")) or path in {
            ".github/workflows/prod.yml", ".github/workflows/cadangan.yml", ".github/workflows/uji-pulih.yml", ".github/workflows/ci.yml",
        }
        shared = path.startswith(("packages/db/", "packages/domain/", "scripts/ci/")) or path in {
            ".github/workflows/ci.yml", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
        }
        db |= shared or path.startswith(("supabase/", "scripts/ck/", "scripts/data-contoh/"))
        web |= shared or path.startswith(("apps/web/", "packages/", "tests/", "supabase/migrations/")) or path in {
            ".env.example", "turbo.json", "tsconfig.base.json", "playwright.config.ts", "wrangler.jsonc",
        }
        web |= path.startswith(FOLDER_WALLET_EDGE) or path in {
            WALLET_TIRUAN, "scripts/lokal/port.mjs",
        }
        web |= re.fullmatch(r"supabase/tests/[^/]+\.test\.sql", path) is not None
    tersedia = {path.name for path in Path("tests").glob("*.spec.ts")}
    specs = pilih_spec(paths, tersedia) if web else []
    return code, db, web, backup, specs


if __name__ == "__main__":
    checks = select(os.environ["GITHUB_REF"], os.environ.get("PUSH_BEFORE"))
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        for name, enabled in zip(("code", "db", "web", "backup"), checks):
            print(f"{name}={str(enabled).lower()}", file=output)
        print("specs=" + json.dumps(checks[-1]), file=output)

# BUG-79 · Halaman detail Bahan Baku dan Supplier CK belum punya tombol Hapus

**Tujuan:** Owner dan Manager bisa menghapus data dari halaman yang sedang dibuka, tanpa kembali ke daftar untuk mencari barisnya lagi.

Status: **dikerjakan dalam [BUG-80](BUG-80-popup-hapus-ikuti-hub.md)** (Owner 129 A, 23 Des 2026). Temuan Owner 23 Des 2026 saat meninjau mockup Bahan Baku Outlet. Bukan penghalang, karena Hapus di daftar sudah ada.

## Cara melihat
1. Central Kitchen, menu **Bahan Baku**, masuk sebagai Owner atau Manager. Di kolom Aksi ada ikon Hapus.
2. Klik ikon Ubah untuk membuka detailnya. Bilah bawah hanya berisi Batal dan Simpan.
3. Menu **Supplier**: dari kode, keadaannya sama.

Ditemukan dari kode `origin/main`, belum dicoba di Staging.

## Hasil diminta
- Tombol **Hapus** di bilah bawah halaman detail: garis merah, sisi kiri, terpisah dari Batal dan Simpan (Hub, `docs/panduan/design-system/tombol-aksi.html`).
- Hanya Owner dan Manager, sama dengan Hapus di daftar. Tidak tampil di formulir tambah.
- Memakai dialog konfirmasi dan fungsi server yang sudah ada (`ck_hapus_bahan`, `ck_hapus_supplier`). Syarat hapus tidak berubah.
- Bila masih dipakai, dialog menampilkan daftar penyebab dan tautannya, sama dengan di daftar.
- Sesudah berhasil: kembali ke daftar dengan satu pesan "<nama> dihapus."

## Acuan kode
- `apps/web/app/central-kitchen/bahan-baku/form.tsx`, `BilahAksi` sekitar baris 363; `bahan-baku/page.tsx` baris 76.
- `apps/web/app/central-kitchen/supplier/page.tsx` sekitar baris 154.
- Dialog dan daftar penyebab: `apps/web/app/central-kitchen/_bersama/induk.tsx`, fungsi `hapus` dan `DialogHapus`.
- Contoh Hapus di detail: `apps/web/app/central-kitchen/acuan-packing/page.tsx` baris 201.

## Cara uji Owner
Sebagai Owner atau Manager, buka satu bahan yang stoknya masih ada lalu tekan Hapus: ditolak dan penyebabnya disebut. Buat bahan percobaan, buka detailnya, lalu Hapus: kembali ke daftar dan bahannya hilang. Ulangi untuk Supplier.

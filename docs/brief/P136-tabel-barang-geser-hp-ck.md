# P136 · Tabel barang geser di HP untuk Central Kitchen (cabang `codex/p136`)

**Tujuan:** di HP, tabel barang Central Kitchen digeser ke samping seperti modul Outlet, bukan kartu per barang.

Status: **LOCK P136 oleh Owner 24 Des 2026** (keputusan 162 A, semua menu), sampai Staging. Tanpa Production. Mulai setelah P132 dan P134 masuk `main`, karena keduanya menyentuh berkas yang sama.

## Cara uji Owner (Staging, di HP)
1. Buka formulir PO, Faktur Pembelian, Penjualan ke outlet, Rencana Produksi, Log Produksi, Stok Opname, Stok Terbuang, Acuan Produksi, dan Acuan Packing.
2. Geser tabel barangnya. Nama barang diam di kiri, tombol hapus diam di kanan, dan isian jumlah terlihat tanpa menggeser.
3. Isi jumlah, simpan, lalu buka lagi. Angkanya sama.

## Acuan
- Gambar yang disetujui Owner (165 A), data buatan: [awal](../modul/central-kitchen/referensi-tabel-geser-hp/awal-360.png), [digeser](../modul/central-kitchen/referensi-tabel-geser-hp/geser-360.png), [galat](../modul/central-kitchen/referensi-tabel-geser-hp/galat-360-gelap.png).
- Aturan: `docs/panduan/design-system/tabel.html`, baris "HP".
- Gaya kolom beku yang sudah ada: `purchase-order/isian.css`.

## Bacaan (cukup ini)
Di `apps/web/app/central-kitchen/`:
- `_bersama/kartu-barang-hp.{tsx,css}` dan `_bersama/tabel-dasar.tsx`.
- Pemakai: `purchase-order/isian-pembelian.tsx` (PO dan Faktur), `penjualan-ke-outlet/page.tsx`, `rencana-produksi/tampilan.tsx` (`TabelProduksi`, juga dipakai `log-produksi/form-log.tsx`), `stok-opname/isian-stok.tsx` (Opname dan Terbuang), `acuan-produksi/{form,detail}.tsx`, `acuan-packing/page.tsx`.
- Tes: `tests/cek-kartu-barang-hp.ts` beserta pemakainya (`p8a`, `p8b`, `p8f`, `p10f`, `p11d`).

## Hasil diminta
1. Satu komponen tabel geser bersama menggantikan `KartuBarangHP`; tidak ada gaya per layar yang menyalin hal yang sama.
2. Di HP: kolom Barang beku di kiri, tombol hapus beku di kanan bila ada, dan isian jumlah utama terlihat penuh di 360 px tanpa menggeser. Area sentuh minimal 44 px.
3. Popup pemilih barang ikut digeser; kotak centang dan nama barang tetap terlihat.
4. Pesan galat per baris terbaca tanpa menggeser. Saat simpan gagal, baris bermasalah terlihat.
5. Bila isian jumlah harus pindah urutan kolom, lakukan hanya di HP. Urutan fokus keyboard mengikuti urutan yang terlihat.
6. Setelah pemakainya habis, hapus `KartuBarangHP`, `LabelBarangHP`, dan CSS-nya. Perbarui Hub (`tabel.html`, `index.html`): pengecualian layar lama selesai.

## Batas
- Tampilan laptop, hitungan, stok, harga, hak akses, database, dan cetakan tidak berubah.
- Hak lihat harga per peran tetap sama, termasuk pada kolom yang baru terlihat saat digeser.
- Token dan komponen yang ada; tanpa warna atau radius baru.

## Tes
- Ganti `cekKartuBarangHP` dengan pemeriksaan tabel geser: wadah bisa digeser, kolom pertama tetap di tempat, isian jumlah berada di dalam layar 360 px, halaman tidak ikut bergeser. Pemeriksaan lain di tes lama tidak dilemahkan.
- 360, 390, dan 1280 px, terang dan gelap, Chromium dan WebKit. Isi, hapus, galat, dan simpan untuk tiap menu.

## Laporan
Berkas yang berubah, tes yang dijalankan, gambar 360 tiap menu, dan yang belum teruji (termasuk geser jari di HP asli).

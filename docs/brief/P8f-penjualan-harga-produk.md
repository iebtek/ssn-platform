# P8f — Grup menu Penjualan: Harga Produk + Penjualan ke Outlet

> Brief PM, 29 Nov 2026. Keputusan: PRD **180–188** (juga 67, 73, 117, 164, 174). **Mockup wajib (100%)**: `docs/modul/produksi-ck/referensi-owner-p8f/mockup-penjualan.html`. Harga Produk dan Penjualan tetap prototipe (data contoh); **Data Pembeli memakai database**.
> Nama di brief ini mengikuti PRD 187: menu **Penjualan** (dulu "Penjualan ke Outlet"), kolom **Harga Jual** (dulu "Harga Outlet"). Rute boleh tetap `penjualan-ke-outlet/` agar tautan lama tidak putus; judul dan menu memakai nama baru.
> Agent: C#3, cabang `codex/p8f` dari `origin/main` setelah P8e3 digabung. Jalur Supabase 3.
> Wilayah: `penjualan-ke-outlet/**`, folder baru `harga-produk/**` dan `data-pembeli/**`, migrasi + tes SQL Data Pembeli, `purchase-order/cetak.tsx` (kop), `_bersama/` (komponen kop cetak), `apps/web/app/gaya/workspaces.ts` (menu), `tests/p8f-*`, dan tes lama P8c yang terdampak.

## 1. Menu (PRD 183)
- Grup baru **Penjualan** di menu CK, berisi **Harga Produk** dan **Penjualan ke Outlet**. Penjualan ke Outlet dipindah dari letaknya sekarang.
- Breadcrumb mengikuti grup baru.

## 2. Harga Produk (baru)
Halaman daftar dengan pola daftar CK yang ada (`TabelCK`, cari, kolom, pagination bersama), lebar penuh.

**Isi**
- Semua barang yang bisa dijual (PRD 180): setiap varian Kemasan jual Produk, ditambah Bahan Baku bertanda "Bisa dijual ke Outlet".
- Sub Produk tidak tampil.

**Kolom**
- Nama barang, dengan jenis kecil di bawahnya (Produk / Bahan Baku, U27).
- Satuan.
- Modal.
- **Harga Outlet**, berupa isian angka yang bisa diubah dan memakai pemformat angka bersama.
- **Margin** (Rp dan %), terhitung dari harga − modal. Merah bila harga di bawah modal.

**Simpan**
- Mengubah harga menandai baris berubah.
- Bilah bawah: **Batal · Simpan perubahan**, dengan jumlah baris berubah. Pola `Ringkasan` fase 1 di HP.
- Barang tanpa harga tampil "Belum ada harga" (netral) dan tetap bisa diisi.

**Akses**
- Semua peran CK boleh melihat dan mengubah (PRD 183).

**Filter**
- Jenis (Produk / Bahan Baku) dan kategori, mengikuti pola filter yang ada.

## 3. Penjualan ke Outlet (ubah P8c)
- Barang yang bisa dipilih sama dengan Harga Produk (PRD 180). Sub Produk Adonan Wonton dihapus dari pilihan.
- **Harga awal baris** diambil dari Harga Produk, dan tetap bisa diubah per baris (PRD 73). Bila barang belum punya harga, isian harga kosong dan wajib diisi sebelum Final.
- **Stok kurang saat Final** (PRD 182): tidak ditolak.
  - Dialog konfirmasi Final menampilkan daftar barang yang kurang, dengan angka: "Stok [barang] tersisa 10, dijual 15 → stok menjadi −5".
  - Tombol konfirmasi: **Tetap Final**.
- Alur tetap Draf → Final → Void (PRD 181). Pembayaran tidak ada (PRD 184).
- **Cetak = satu Nota dengan harga** (PRD 185). Pastikan tidak ada pilihan Surat Jalan; judul cetakan "Nota Penjualan".
- **Wonton**: varian jual "[Contoh] Wonton Plastik isi 10 pcs" (sama dengan data C#1 P8e1). Wonton per pcs tidak bisa dipilih langsung.

## 4. Data Pembeli (PRD 186, database)
- Menu **Data Utama › Data Pembeli**, salin pola **Supplier** apa adanya:
  - daftar, form, isian (nama, telepon, alamat, kota, catatan, status);
  - akses per peran, RLS, RPC, uji akses.
- Migrasi baru `ck.pembeli` mengikuti pola tabel supplier. Mockup layar 7 (daftar: Nama, Telepon, Kota, Status) dan layar 8 (form, isian dan tanda * opsional persis Supplier).
- Hanya pembeli Aktif yang muncul di pilihan Penjualan; pembeli yang sudah dipakai Penjualan tidak bisa dihapus, hanya dinonaktifkan.
- Penjualan memilih **Pembeli** dari data ini (prototipe: daftar contoh "Outlet Contoh 1–3" + "Pembeli Umum Contoh", sambungan ke tabel menyusul saat integrasi).
- Semua label "Outlet" di Penjualan menjadi "Pembeli": form, kolom daftar, filter, Nota.

## 5. Kop cetak Snara Food (PRD 188)
- Buat komponen kop cetak bersama di `_bersama/` berisi logo `referensi-owner-p8f/logo-snara-food.png` (salin ke folder aset web), nama **SNARA FOOD**, dan sub "Central Kitchen", seperti mockup layar 6.
- Pakai di Nota Penjualan dan cetak PO sekarang. Kartu resep (C#1) dan cetak Log (C#2) memakai komponen ini setelah P8e1/P8e2 digabung; PM yang menjadwalkan.
- Tanda tangan Nota: **Diserahkan** · **Diterima**.

## Data contoh
- Ikuti `penjualan-ke-outlet/contoh.ts`.
- Ganti "Produk kemasan" dan "Produksi" menjadi jenis **Produk**.
- Tambah "[Contoh] Wonton Plastik isi 10 pcs" (harga Rp15.000, stok 20), dan hapus Wonton per pcs dari katalog jual.
- Simpan katalog harga di satu modul data contoh yang dipakai kedua halaman, supaya harga yang diubah di Harga Produk terlihat di Penjualan dalam sesi yang sama.

## Kriteria selesai
- Typecheck, lint, unit, build.
- `test:e2e:cepat` untuk spec baru `tests/p8f-*` di jalur 3, yang mencakup:
  - ubah harga → Simpan → harga baru jadi harga awal di Penjualan baru;
  - Final dengan stok kurang menampilkan dialog berangka, lalu stok minus;
  - Sub Produk tidak bisa dipilih;
  - 360 px tanpa geser samping;
  - pagination satu baris.
- Tangkapan 360 + 1280 di `qa-screenshot/p8f/`. QA/DEV di `docs/modul/produksi-ck/QA-P8f.md` / `DEV-P8f.md`.
- Commit, push, lapor singkat, berhenti. PM yang menjalankan CI.

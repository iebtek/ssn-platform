# DEV P171-B · Daftar Outlet, Bahan Baku, dan Inventori Stok

Cabang: `codex/p171-b` · Tanpa migrasi database. Wilayah `P171-A` (`outlet/_produk/`, menu produk, urutan menu) dan `P173` tidak disentuh.

## Ringkasan perubahan (satu commit per butir)

1. **Daftar Outlet** (`498bed3c`)
   - [apps/web/app/outlet/daftar-outlet/form.tsx](../../../apps/web/app/outlet/daftar-outlet/form.tsx)
     - Judul `KepalaDetail` menjadi `Buat Outlet` (baru) atau `Ubah Outlet` (ubah) (audit 34).
     - Dropdown `Status` tetap tampil saat belum lengkap dengan opsi `Buka` dinonaktifkan (audit 31).
     - Nilai awal `radius` di form dan ringkasan riwayat memakai `formatNumber` (audit 35).
     - Tombol `Baca titik` memakai ukuran bawaan (36 px) agar sejajar dengan isian `Tautan Google Maps` (audit 52).
   - [apps/web/app/outlet/daftar-outlet/page.tsx](../../../apps/web/app/outlet/daftar-outlet/page.tsx)
     - Radius pada kolom `Lokasi` berformat angka Indonesia (`formatNumber`) (audit 35).
     - Kolom `Kode` digabung ke bawah `Nama Outlet` (tabel ringkas); cari dan urut tetap membaca `o.kode`.
   - [tests/p146-outlet.spec.ts](../../../tests/p146-outlet.spec.ts)
     - Asersi lama `combobox Status` tersembunyi (`toHaveCount(0)`) diubah menjadi terlihat dengan opsi `Buka` dinonaktifkan dan judul `Buat Outlet` / `Ubah Outlet`.

2. **Bahan Baku** (`38f3c6a1`)
   - [apps/web/app/outlet/bahan-baku/form.tsx](../../../apps/web/app/outlet/bahan-baku/form.tsx)
     - Menambah kolom `Harga modal (Rp)` per satuan (audit 36). Nilai tersimpan dari outlet di navbar dikali faktor konversi. Untuk Semua Outlet, nilai tampil jika seragam di seluruh outlet yang berlaku. Nilai kosong tampil sebagai “—” dan perbedaan tampil sebagai “Beda per outlet”.
     - `placeholder` stok minimum per outlet memakai `formatNumber(Number(minStok || 0))` (audit 37).
     - Mode baca saja pada tabel `Pengaturan outlet` menampilkan kotak `Angka` nonaktif untuk stok minimum dan satuan `/{satuanDasar}` di samping harga awal seperti mockup (audit 39).
     - Menghapus `jenis="acuan"` pada `BilahAksi` agar `Jumlah satuan` dan tombol `Batal / Simpan` satu baris di laptop (audit 55).
   - [apps/web/app/outlet/bahan-baku/page.tsx](../../../apps/web/app/outlet/bahan-baku/page.tsx)
     - Kolom `SKU` digabung ke bawah `Nama` (tabel ringkas); pencarian tetap membaca `nama` dan `sku`.
   - [apps/web/app/outlet/_bersama/sel-outlet.tsx](../../../apps/web/app/outlet/_bersama/sel-outlet.tsx)
     - Ringkasan berubah dari daftar kode menjadi `n outlet` (atau `Semua outlet`). Popover dan `aria-label` tetap menampilkan daftar lengkap.
   - [apps/web/app/outlet/bahan-baku/pilih-barang-ck.tsx](../../../apps/web/app/outlet/bahan-baku/pilih-barang-ck.tsx)
     - Kolom `SKU` digabung ke bawah `Nama` (tabel ringkas), `colSpan` kosong menjadi 5; cari dan `aria-label` radio tetap membaca SKU.

3. **Inventori Stok** (`8c70b8d0`)
   - [apps/web/app/outlet/inventori-stok/page.tsx](../../../apps/web/app/outlet/inventori-stok/page.tsx)
     - Parameter `dari` dan `sampai` dibawa di URL saat membuka Detail Stok. URL diterapkan jika kedua tanggal kalender sah dan `dari` tidak melewati `sampai`.
     - Kartu `Informasi stok` menghapus baris `Outlet` yang berulang, menampilkan `Sumber` sesuai nilai (`CK` / `Supplier luar`), dan harga modal kosong setelah detail selesai dimuat tampil sebagai `Rp0` (audit 40).
     - Saat data detail belum tersedia, judul dan kartu `Informasi stok` tetap tampil. Identitas memakai data daftar jika tersedia. Stok sekarang dan modal tampil sebagai “—” sampai data detail masuk. Kerangka muat atau pesan galat tampil di bagian pergerakan (audit 56).
     - Nomor dokumen tetap teks biasa (audit 9) karena halaman `faktur-pembelian`, `kirim-mutasi`, `terima-mutasi`, `stok-terbuang`, dan `stok-opname` di workspace `/outlet/` belum dibuat, dan `outlet_detail_stok` belum mengembalikan `nomor_dokumen` pada `kartu_stok` (tanpa migrasi).

## Kompatibilitas dengan cabang paralel

- Tidak mengubah baris yang disentuh `codex/p169-b` (`sumber-bahan` aria-invalid/aria-describedby dan placeholder `Alamat lengkap`).
- Penggabungan P170 dari `origin/main` mempertahankan pengaturan kolom Inventori dan perubahan pemilih `pilihan.tsx`.
- [Tabel Inventori bersama](../../../apps/web/app/central-kitchen/inventori-stok/tampilan.tsx) memakai gaya awal gerak hanya untuk kelompok yang dibuka lewat judul. Tabel yang dipasang ulang saat Cari, urut, atau filter langsung tampil pada lebar akhir. Aturan tercatat di [Design System](../../panduan/design-system/index.html).
- P169-B sudah masuk lewat penggabungan `origin/main` pada `a101245d`.

## Yang tidak diubah (sesuai keputusan Owner)

Tinggi Cari dan Kolom 36 px; nama bahan maks 30; popup "Buang perubahan?"; kode outlet khusus ditolak dan radius bulat; tautan `Lihat Detail Stok`; kunci satuan tertaut CK; `Monitor` mati pada bahan baru; label **Di bawah Min**; impor data awal tidak dibuat; teks yang merujuk menu belum dibuat.

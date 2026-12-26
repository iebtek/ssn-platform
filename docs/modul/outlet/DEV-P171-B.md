# DEV P171-B · Daftar Outlet, Bahan Baku, dan Inventori Stok

Cabang: `codex/p171-b` · Tanpa migrasi database. Wilayah `P171-A` (`outlet/_produk/`, menu produk, urutan menu) dan `P173` tidak disentuh.

## Ringkasan perubahan (satu commit per butir)

1. **Daftar Outlet** (`498bed3c`)
   - [apps/web/app/outlet/daftar-outlet/form.tsx](/Users/iebtek/Documents/claude-project/app.snara.id/.worktrees/p3/apps/web/app/outlet/daftar-outlet/form.tsx)
     - Judul `KepalaDetail` menjadi `Buat Outlet` (baru) atau `Ubah Outlet` (ubah) (audit 34).
     - Dropdown `Status` tetap tampil saat belum lengkap dengan opsi `Buka` dinonaktifkan (audit 31).
     - Nilai awal `radius` di form dan ringkasan riwayat memakai `formatNumber` (audit 35).
     - Tombol `Baca titik` memakai ukuran bawaan (36 px) agar sejajar dengan isian `Tautan Google Maps` (audit 52).
   - [apps/web/app/outlet/daftar-outlet/page.tsx](/Users/iebtek/Documents/claude-project/app.snara.id/.worktrees/p3/apps/web/app/outlet/daftar-outlet/page.tsx)
     - Radius pada kolom `Lokasi` berformat angka Indonesia (`formatNumber`) (audit 35).
     - Kolom `Kode` digabung ke bawah `Nama Outlet` (tabel ringkas); cari dan urut tetap membaca `o.kode`.
   - [tests/p146-outlet.spec.ts](/Users/iebtek/Documents/claude-project/app.snara.id/.worktrees/p3/tests/p146-outlet.spec.ts)
     - Asersi lama `combobox Status` tersembunyi (`toHaveCount(0)`) diubah menjadi terlihat dengan opsi `Buka` dinonaktifkan dan judul `Buat Outlet` / `Ubah Outlet`.

2. **Bahan Baku** (`38f3c6a1`)
   - [apps/web/app/outlet/bahan-baku/form.tsx](/Users/iebtek/Documents/claude-project/app.snara.id/.worktrees/p3/apps/web/app/outlet/bahan-baku/form.tsx)
     - Menambah kolom `Harga modal (Rp)` per satuan (dikalikan faktor konversi dari `harga_modal` outlet berlaku pertama yang terisi) (audit 36). Catatan: karena `DataBahanOutlet` belum memiliki satu `harga_modal` global dan tidak ada migrasi, bila tiap outlet memiliki harga modal berbeda, kolom ini menampilkan harga modal dari outlet berlaku pertama yang tidak kosong.
     - `placeholder` stok minimum per outlet memakai `formatNumber(Number(minStok || 0))` (audit 37).
     - Mode baca saja pada tabel `Pengaturan outlet` menampilkan kotak `Angka` nonaktif untuk stok minimum dan satuan `/{satuanDasar}` di samping harga awal seperti mockup (audit 39).
     - Menghapus `jenis="acuan"` pada `BilahAksi` agar `Jumlah satuan` dan tombol `Batal / Simpan` satu baris di laptop (audit 55).
   - [apps/web/app/outlet/bahan-baku/page.tsx](/Users/iebtek/Documents/claude-project/app.snara.id/.worktrees/p3/apps/web/app/outlet/bahan-baku/page.tsx)
     - Kolom `SKU` digabung ke bawah `Nama` (tabel ringkas); pencarian tetap membaca `nama` dan `sku`.
   - [apps/web/app/outlet/_bersama/sel-outlet.tsx](/Users/iebtek/Documents/claude-project/app.snara.id/.worktrees/p3/apps/web/app/outlet/_bersama/sel-outlet.tsx)
     - Ringkasan berubah dari daftar kode menjadi `n outlet` (atau `Semua outlet`). Popover dan `aria-label` tetap menampilkan daftar lengkap.
   - [apps/web/app/outlet/bahan-baku/pilih-barang-ck.tsx](/Users/iebtek/Documents/claude-project/app.snara.id/.worktrees/p3/apps/web/app/outlet/bahan-baku/pilih-barang-ck.tsx)
     - Kolom `SKU` digabung ke bawah `Nama` (tabel ringkas), `colSpan` kosong menjadi 5; cari dan `aria-label` radio tetap membaca SKU.

3. **Inventori Stok** (`8c70b8d0`)
   - [apps/web/app/outlet/inventori-stok/page.tsx](/Users/iebtek/Documents/claude-project/app.snara.id/.worktrees/p3/apps/web/app/outlet/inventori-stok/page.tsx)
     - Parameter `dari` dan `sampai` dibawa di URL saat membuka Detail Stok dan disinkronkan kembali.
     - Kartu `Informasi stok` menghapus baris `Outlet` yang berulang, menampilkan `Sumber` sesuai nilai (`CK` / `Supplier luar`), dan harga modal kosong jatuh ke `Rp0` (audit 40).
     - Saat detail sedang memuat atau galat, `KepalaDetail` dan kartu `Informasi stok` tetap tampil memakai data baris dari daftar (`pratinjau`); kerangka muat atau kotak galat tampil di bagian `Pergerakan Stok` (audit 56).
     - Nomor dokumen tetap teks biasa (audit 9) karena halaman `faktur-pembelian`, `kirim-mutasi`, `terima-mutasi`, `stok-terbuang`, dan `stok-opname` di workspace `/outlet/` belum dibuat, dan `outlet_detail_stok` belum mengembalikan `nomor_dokumen` pada `kartu_stok` (tanpa migrasi).

## Kompatibilitas dengan cabang paralel

- Tidak mengubah baris yang disentuh `codex/p169-b` (`sumber-bahan` aria-invalid/aria-describedby dan placeholder `Alamat lengkap`).
- Tidak mengubah baris yang disentuh `codex/p170` (`kolomTampil` dan `KerangkaMuat` daftar inventori).
- `origin/main` sudah dicek saat pekerjaan berlangsung dan tidak ada commit baru di atas `121b03f9`.

## Yang tidak diubah (sesuai keputusan Owner)

Tinggi Cari dan Kolom 36 px; nama bahan maks 30; popup "Buang perubahan?"; kode outlet khusus ditolak dan radius bulat; tautan `Lihat Detail Stok`; kunci satuan tertaut CK; `Monitor` mati pada bahan baru; label **Di bawah Min**; impor data awal tidak dibuat; teks yang merujuk menu belum dibuat.

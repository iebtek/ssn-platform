# QA P171-B · Daftar Outlet, Bahan Baku, dan Inventori Stok

Semua tangkapan di bawah berformat **berdampingan (mockup kiri, hasil P171-B kanan)** dengan data buatan di `docs/modul/outlet/qa-screenshot/p171-b/`.

## Status per nomor audit dan tabel ringkas

| Nomor / Butir | Menu | Status | Bukti | Catatan / sebab bila belum |
|---|---|---|---|---|
| 9 | Inventori Stok / tautan nomor dokumen | Sebagian (sesuai brief) | `inventori-stok-detail-1280.png`, `-360.png` | Rentang `dari`/`sampai` sudah dibawa di URL. Nomor dokumen dibiarkan teks karena 5 halaman dokumen Outlet (`Faktur Pembelian`, `Kirim Mutasi`, `Terima Mutasi`, `Stok Terbuang`, `Stok Opname`) belum ada dan `kartu_stok` belum mengirim `nomor_dokumen` (tanpa migrasi). |
| 31 | Daftar Outlet / Status saat belum lengkap | Lolos | `daftar-outlet-form-1280.png`, `-360.png` | Dropdown `Status` terlihat, opsi `Buka` dinonaktifkan. |
| 34 | Daftar Outlet / judul form | Lolos | `daftar-outlet-form-1280.png`, `-360.png` | `Buat Outlet` saat baru, `Ubah Outlet` saat ubah. |
| 35 | Daftar Outlet / format angka radius | Lolos | `daftar-outlet-list-1280.png`, `-360.png` | Daftar menampilkan `1.250 m`, form awal menampilkan `1.250`. |
| 36 | Bahan Baku / kolom Harga modal (Rp) | Lolos | `bahan-baku-form-1280.png`, `-360.png` | Kolom tampil dan dihitung dari `harga_modal` outlet berlaku pertama dikali faktor konversi. |
| 37 | Bahan Baku / format stok minimum | Lolos | `bahan-baku-form-1280.png`, `-360.png` | Nilai dan `placeholder` kotak per outlet berformat ribuan (`1.250`). |
| 39 | Bahan Baku / detail baca saja | Lolos | `bahan-baku-baca-1280.png`, `-360.png` | Kotak stok minimum nonaktif, satuan `/{satuanDasar}` tampil di samping harga awal. |
| 40 | Inventori Stok / kartu Informasi stok | Lolos | `inventori-stok-detail-1280.png`, `-360.png` | Baris `Outlet` tidak diulang, `Sumber` tampil `CK`, modal kosong jatuh ke `Rp0`. |
| 52 | Daftar Outlet / tinggi Maps dan Baca titik | Lolos | `daftar-outlet-form-1280.png`, `-360.png` | Terukur `input=36 px`, `btn=36 px` di 1280 dan 360. |
| 55 | Bahan Baku / bilah bawah satu baris di laptop | Lolos | `bahan-baku-form-1280.png` | Terukur `yRingkas=862`, `ySimpan=862` (satu baris). |
| 56 | Inventori Stok / judul & kartu saat memuat/galat | Lolos | `inventori-stok-memuat-1280.png`, `-360.png`, `inventori-stok-galat-1280.png`, `-360.png` | Judul dan kartu `Informasi stok` tetap tampil memakai data daftar (`pratinjau`). |
| Ringkas 1 | Daftar Outlet / Kode di bawah Nama | Lolos | `daftar-outlet-list-1280.png`, `-360.png` | Tanpa kolom `Kode` terpisah; cari/urut tetap membaca kode. |
| Ringkas 2 | Bahan Baku / SKU di bawah Nama & `n outlet` | Lolos | `bahan-baku-list-1280.png`, `-360.png` | Tanpa kolom `SKU` terpisah; popover `SelOutlet` tetap menampilkan daftar lengkap. |
| Ringkas 3 | Popup barang CK / SKU di bawah Nama | Lolos | `bahan-baku-pilih-ck-1280.png`, `-360.png` | Tanpa kolom `SKU` terpisah; cari & label radio tetap membaca SKU. |

## Asersi tes yang diubah

| Berkas | Lama | Baru |
|---|---|---|
| `tests/p146-outlet.spec.ts` (Buat Outlet) | `expect(combobox Status).toHaveCount(0)` | `expect(heading "Buat Outlet").toBeVisible()`, `expect(combobox Status).toBeVisible()`, opsi `Buka` `toBeDisabled()` |
| `tests/p146-outlet.spec.ts` (Ubah Outlet) | `expect(combobox Status).toHaveCount(0)` | `expect(heading "Ubah Outlet").toBeVisible()`, `expect(combobox Status).toBeVisible()` |

## Hasil pengujian

- `tsc -p apps/web/tsconfig.json --noEmit`: **lulus** (0 galat).
- `eslint` pada seluruh berkas yang diubah: **lulus** (0 galat/peringatan).
- Unit test (`node --test` 6 berkas termasuk `produk-logika.test.mjs`): **54/54 lulus**.
- `next build` (static export `apps/web/out`): **lulus** (83/83 halaman).
- Verifikasi Playwright lokal (1280 dan 360, mockup di kiri dan hasil build P171-B di kanan dengan sesi fiktif dan RPC dicegat): **35/35 pemeriksaan lulus**.

## Yang belum diuji lokal

- Suite `tests/p146-outlet.spec.ts` dan `tests/p146-1b-bahan-stok.spec.ts` terhadap **Supabase lokal aktif** belum dijalankan (karena `storagePeran` memerlukan Supabase Auth Docker lokal; tidak dinyalakan agar ringan). Ketiga proyek Playwright tetap dijalankan di CI setelah push.
- Pengujian oleh Owner di Staging belum dilakukan.

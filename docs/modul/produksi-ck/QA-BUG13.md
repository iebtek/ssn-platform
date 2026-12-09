# QA BUG-13 — Pengukuran katalog satuan

Supabase lokal jalur 1 dari migrasi cabang, dengan 500 bahan fiktif dan tiga satuan per bahan. Pengukuran SQL sebagai Owner lokal melalui `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)`. Kueri memakai proyeksi dan urutan `satuanCK` untuk halaman pertama. Sampel kontrol menghilangkan hanya `harga_beli`. Setiap kombinasi diulang lima kali dan angka yang dibandingkan adalah median waktu eksekusi.

```sql
select id, bahan_id, satuan, urutan, konversi_ke_dasar, sku, status, harga_beli
from public.ck_bahan_satuan
order by bahan_id, urutan
limit 500;
```

Sampel awal 1.500 satuan menghasilkan 3.632,376 ms dengan harga dan 3,367 ms tanpa harga. Rencana dengan harga menyentuh 46.556 buffer bersama pada sampel pertama, dan menghasilkan 1.500 kandidat sebelum batas 500 baris.

## Pasangan sebelum dan sesudah

Pengukuran diulang sebelum dan sesudah migrasi pada katalog yang sama, 1.506 satuan setelah enam fixture browser ditambahkan. Kueri dan peran sama, tanpa browser yang sedang berjalan.

| Proyeksi halaman pertama | Median sebelum | Median sesudah |
| --- | ---: | ---: |
| Dengan harga beli | 1.901,233 ms | 3,937 ms |
| Tanpa harga beli | 4,304 ms | 2,680 ms |

Proyeksi berharga turun sekitar 483 kali. Rencana sesudah tetap menyeleksi 1.506 kandidat tetapi cek harga menjadi `InitPlan` dengan `loops=1`. Sampel pertama setelah perubahan menyentuh 87 buffer bersama. Perbedaan median antara sampel awal dan pasangan sebelum menunjukkan adanya variasi waktu lokal. Pembanding tanpa harga tetap dalam rentang beberapa milidetik.

Baseline WebKit 360, satu worker, tanpa retry, 0/6 lulus pada dua alur detail PO/Faktur (P14t dan P14x, tiga pengulangan per skenario). Snapshot saat gagal masih menunjukkan “Memuat dokumen…”. Ini mereproduksi hambatan pemuatan dengan katalog ramai tanpa perlu menjalankan beberapa suite CI bersamaan.

Pada build statis dan konfigurasi browser yang sama setelah migrasi, keenam pengulangan lulus. P14x lulus dalam 5,0–7,3 detik per skenario dan P14t dalam 10,1–13,3 detik. Durasi ini mencakup fixture dan interaksi, bukan waktu kueri. Data tambahan dari percobaan awal tetap berada di katalog saat pengujian sesudah migrasi. Asersi dan batas waktu tidak berubah.

## Regresi

- P14x, P14t, P14z3 dan P7k lulus 12/12 di Chromium 360, Chromium 1280, dan WebKit 360. Ditambah pengulangan sesudah migrasi, total 18/18.
- Inisialisasi ulang database kosong menerapkan migrasi sampai `20261209003100`. Seluruh SQL lulus 2.059/2.059 dari 51 berkas. Tes `undangan`, P14a, dan P14c-1 mencakup akses katalog dan harga bagi peran yang diizinkan, termasuk Finance baca saja, serta penolakan bagi peran di luar CK.
- Typecheck, lint, unit, dan ekspor statis Webpack lulus. Supabase jalur 1 dimatikan.
- Suite penuh CI setelah perubahan dan kinerja di Safari iPhone fisik belum diverifikasi.

## Tindak lanjut CI 48294556054

Dua alur yang gagal di CI, P7k dan P9t, lulus 4/4 pada WebKit 360 lokal sebelum perubahan lanjutan. Pengukuran lima kali memakai fixture 500 Faktur dan 500 saldo fiktif. Pembacaan saldo dibatasi pada ID yang dipakai oleh form. Kueri daftar Faktur memakai proyeksi dan urutan aplikasi.

| Kueri | Median sebelum | Median sesudah |
| --- | ---: | ---: |
| Daftar Faktur, 500 baris dengan kolom terlindungi, katalog sama | 397,006 ms | 6,914 ms |
| Saldo harga modal yang dibaca form Bahan Baku | 240,624 ms, semua bahan | 1,790 ms, satu bahan |

Pembanding daftar Faktur tanpa kolom terlindungi berada di 1,304–1,481 ms. Rencana sesudah menunjukkan cek izin sebagai `InitPlan`. Perbaikan Bahan Baku mengurangi data jaringan yang diminta dari satu halaman saldo menjadi paling banyak satu saldo, dan mengambil harga satuan hanya untuk bahan yang diedit.

Regresi sesudah perbaikan lanjutan lulus 15/15 di Chromium 360, Chromium 1280, dan WebKit 360. Cakupan meliputi P7k, P9t, P14x, akses harga dan nama lama P3. P7k juga memeriksa batas pembacaan harga satuan dan saldo pada permintaan jaringan. Typecheck, lint, unit, ekspor statis, serta seluruh SQL dari database kosong (2.059/2.059) lulus. Supabase jalur 1 dimatikan. Hasil CI penuh setelah push belum teruji.

## Verifikasi ulang CI 48305171977

P14z2 peraga Batal, dua skenario P9z, Satuan Bahan, dan P7k lulus sesuai cakupan per proyek, total 15/15 di Chromium 360, Chromium 1280, dan WebKit 360. Pengulangan terarah P11g Acuan Packing dan P11l Inventory lulus 2/2 di WebKit 360. Typecheck, lint, unit, serta build statis lulus. Supabase jalur 1 dimatikan. Suite penuh setelah push masih menunggu CI otomatis.

## Revisi peninjau kedua

- Tes kontrak kedua view lulus 38/38. Peran di luar CK mendapat nol baris. Owner, Manager, Inventory, Purchasing, dan Finance melihat harga beli dan total. Ringkasan dan selisih hanya terlihat untuk Owner, Manager, dan Purchasing. Simulasi izin harga mati dalam transaksi membuktikan harga beli dan total menjadi `NULL` pada baris yang masih terlihat. Seluruh SQL lulus 2.097/2.097.
- Cek langsung UI lokal sebagai Owner, melalui langkah browser terarah. Buka bahan fiktif dengan harga Rp15.000, ubah ke Rp17.500, simpan, lalu buka ulang bahan yang sama dari daftar tanpa reload. Respons harga untuk ID yang sama berhasil dan isian menampilkan Rp17.500. Berikutnya buka Buat Bahan Baku. Isian harga kosong dan tidak ada permintaan saldo atau harga satuan. Cek lulus di 360 dan 1280 Chromium serta WebKit 360.
- Pada mode buat, `page.tsx` memberi `useMuatDaftar` kunci `undefined`. `bacaCacheDaftar` tidak mengambil snapshot dan `segarkanCacheDaftar` langsung memanggil pemuat form tanpa menyimpan hasil form. Pemeriksaan izin harga tetap punya cache sendiri. Mode edit memakai kunci per ID dan cache dibersihkan oleh peristiwa simpan.
- Regresi Satuan Bahan dan P7k juga lulus di tiga proyek. Total 9/9 pemeriksaan browser. Typecheck, lint, unit, dan build lulus. Supabase jalur 1 dimatikan. CI otomatis setelah push belum diverifikasi.

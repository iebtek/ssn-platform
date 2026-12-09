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

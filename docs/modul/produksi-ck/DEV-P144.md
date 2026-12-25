# DEV P144 · Monitor, stok minimum, dan jadwal opname satu kesatuan

## Yang berubah

- **Form Bahan Baku** (`bahan-baku/form.tsx`, `jadwal.tsx`): kartu Persediaan satu baris di laptop, bersusun di HP. Monitor mati menyembunyikan Stok minimum dan Frekuensi opname. Nilai lama tetap tersimpan.
- **Jadwal opname** (`supabase/migrations/20261225000200_p144_monitor_jadwal_opname.sql`): `ck_opname_hari_ini` dan `ck.ck_beranda` hanya memasukkan bahan ber-Monitor menyala. Produk tidak berubah. Penjaga akses dan hak fungsi tetap.
- **Data lama** (migrasi yang sama): bahan belum dihapus, berjadwal (objek), dan Monitor mati dinyalakan sekali. `status_stok` bahan itu dihitung ulang dengan rumus yang sudah ada.
- **Tampilan Min**: Inventori Stok dan Beranda menampilkan "—" untuk bahan ber-Monitor mati.
- **Impor dan bahan baru**: tanpa perubahan kode. Bawaan Monitor memang sudah mati (diperiksa pgTAP).
- **Label** isian menjadi "Stok minimum (satuan)" mengikuti mockup, sebelumnya "Min (satuan)".

Tata letak meniru mockup `docs/modul/produksi-ck/referensi-p144/`. Tidak ada komponen bersama yang diubah, jadi hub design system tidak diubah.

## Jumlah bahan yang Monitornya dinyalakan

- Database lokal jalur 1 (sebelum reset): 40 bahan, 0 berjadwal, jadi **0** bahan.
- Uji naik versi (reset tanpa P144, isi 5 bahan contoh, jalankan migrasi): **3** bahan dinyalakan dan menjadi "Di bawah Min". Bahan terhapus dan tanpa jadwal tidak berubah.
- Jumlah di Staging belum diketahui. Migrasi mencetaknya sebagai `NOTICE`.

## Penyesuaian tes lama

`p13a`, `p13b`, `p3-data-induk`, `p7k`, `p9o`, `p10c`, dan `isian-angka-semua-menu`: data uji menyalakan Monitor atau memakai label baru. `p10c` kini mengharapkan "Min —" untuk bahan tanpa Monitor. Pemeriksaan tidak dilonggarkan.

## Sisa untuk PM

- `supabase/seed-p3a.sql` gagal di `ck_simpan_po` (pelaku seed berperan Inventory), juga tanpa P144. Akibatnya `pnpm jalur reset-jalur` berakhir galat, tetapi migrasi terpasang.
- Nomor migrasi `20261225000100` dipakai cabang `codex/p139`, jadi P144 memakai `20261225000200`.
- Jalur lokal 1 dipakai bersamaan dengan worktree `p139-helium` pada 25 Des (port dan database yang sama).
- `rencana-produksi/form-rencana.tsx:251` memakai lencana "Menipis" untuk bahan kurang dari rencana, bukan stok minimum. Tidak diubah.

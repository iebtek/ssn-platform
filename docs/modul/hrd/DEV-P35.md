# DEV P35 — Fondasi HRD M2 dan M3

## Pemberitahuan

Panggil dari transaksi RPC server yang sudah memvalidasi aksi bisnis. Fungsi mengembalikan jumlah akun aktif penerima. Pilih satu penerima akun atau satu peran.

```sql
perform hrd.buat_pemberitahuan('Periksa laporan', 'Laporan siap diperiksa.',
  '/head-office/maintenance/', akun => id_akun);
perform hrd.buat_pemberitahuan('Periksa pengajuan', 'Ada pengajuan baru.',
  '/head-office/verifikasi-pengajuan/', peran => 'hrd');
```

- Buat pesan dalam transaksi yang sama dengan aksi sumber. Gunakan judul 1–120 karakter, teks 1–320 karakter, dan rute internal. Jangan sertakan data pribadi pada judul atau teks.
- Klien membaca lima pemberitahuan terbaru dan hitungan seluruh pemberitahuan yang belum dibaca melalui `hrd_pemberitahuan()`. `hrd_baca_pemberitahuan(id)` hanya menandai pesan milik sesi sendiri dan aman diulang.
- Lonceng menggabungkan hitungan dan baris pesan pribadi dengan pengumuman. Halaman **Lihat semua** tetap membuka arsip pengumuman.
- Tipe kedua RPC diambil dari hasil pembangkitan database lokal. Penggantian penuh tipe lama menghapus tipisasi JSON CK yang masih dipakai klien. Hanya tanda tangan baru yang disalin.

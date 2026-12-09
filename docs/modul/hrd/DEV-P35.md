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

## Pilihan banyak di TabelCK

Kirim `pilihan={{ ids, onChange, syarat, aksi }}` pada daftar yang memerlukan pilihan massal. Isi `row.pilihan = { label, alasan? }` pada setiap baris yang menampilkan centang. Jika `alasan` diisi, centang nonaktif dan alasannya tersedia melalui tooltip. ID aksi dan Pilih semua hanya mencakup baris yang memenuhi syarat pada hasil filter, termasuk hasil di halaman lain. Pemanggil menutup dialog dan mengosongkan pilihan setelah aksi berhasil. Pemeriksaan kelayakan di server tetap wajib.

Pola bilah mengikuti Maintenance dan Laporan CheckPoint pada `mtValidasi` dan `cpLaporan`. Tombol massal disediakan layar pemakai dalam fungsi `aksi(ids)`, dengan keputusan utama dan sekunder sesuai alur masing-masing.

## Tabel kartu di HP

Pola mengikuti tabel daftar CK. `TabelKartuRingkas` menggunakan kolom pertama dan Aksi beku, Status di posisi kedua bila ada, serta teks satu baris. `AksiKartuRingkas` menerima `ikon` dari `ikonAksi` untuk tampilan HP. Tinggi maksimum kerangka mengikuti tabel yang dibuka. Tabel dan teks aksi laptop dipertahankan.

## Sisa untuk PM

- Penjaga `apps/web/app/masuk/akses.tsx` sekarang memakai menu Owner sebagai katalog rute. Rute khusus Crew dan rute Tugas maintenance khusus Logistik memerlukan katalog terpisah. Menu serta rute Kompensasi Crew juga membutuhkan hak dari sesi berdasarkan jabatan aktif, melalui `masuk/akses.tsx` dan `masuk/sesi.ts`. Kedua berkas berada di luar daftar wilayah P35. Perubahan menu dan placeholder draf belum dirilis sebagai butir selesai.
- Pada HP, aksi lama memakai ikon bawaan Lihat kecuali pemanggil memberi jenis aksi. Penyesuaian jenis ikon serta penghapusan prop daftar HP lama di Faktur, Log Produksi, Stok Opname, dan Data Karyawan menunggu perluasan wilayah pemanggil.

## Perlu keputusan Owner

Belum ada perbedaan bisnis yang memerlukan keputusan Owner. Akses dan pilihan gaya mengikuti PRD serta mockup yang disetujui.

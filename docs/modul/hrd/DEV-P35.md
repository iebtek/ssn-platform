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

## Menu dan akses

- Katalog statis memakai `workspaces` untuk mengenali rute. Izin navigasi dan alamat langsung memakai `areaPeran` untuk sesi aktif. Crew tetap hanya punya Team Outlet. Daftar peran Head Office, termasuk Tugas maintenance untuk Logistik, mengikuti butir 3.
- `hrd_boleh_ajukan_kompensasi()` memeriksa Crew aktif yang tercatat sebagai SPV atau Wakil SPV tanpa mengirim data jabatan ke klien. Pintu sesi membaca hasilnya saat membuka aplikasi dan pemeriksaan berkala. Hak tersebut dipakai oleh menu dan penjaga rute Kompensasi Team Outlet. RPC bisnis P37 tetap wajib memeriksa hak saat pengajuan dibuat.
- Halaman sementara memakai `SegeraHadir` dan `alamatLama`. URL lama `/head-office/checkpoint-logistik/` tetap membuka placeholder CheckPoint dengan hak yang sama. Grup Inventory disisakan untuk P38.
- Ikon HP memakai `ikonAksi`: Buat faktur memakai nota, Lanjutkan memakai pensil, penambahan hasil masak/packing memakai plus, Tandai tidak perlu memakai X, dan Buka/Lihat/Cek harga memakai mata. Prop daftar HP lama sudah dibuang dari tujuh pemanggil tabel. Isi aksi, teks, dan ikon yang sudah ada di laptop dipertahankan.

## Sisa untuk PM

- P36, P37 dan P38 mengganti placeholder sesuai brief masing-masing. Aksi massal pada layar produksi M2/M3 diuji setelah ada pemakai.

## Perlu keputusan Owner

Tidak ada. Tautan CheckPoint lama dipertahankan untuk pengguna yang sudah menyimpannya.

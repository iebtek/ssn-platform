# QA P30 · Dokumen satu menu dan Panduan

Acuan visual dibuka di Chromium sebelum perubahan. Bukti memakai data fiktif, mode terang, serta kerangka aplikasi yang sudah ada. Filter Cari dan Kolom tetap mengikuti tabel bersama. Kolom status dan onboarding Dokumen tetap tersedia sesuai fitur P29. Tampilan aplikasi menyesuaikan kerangka workspace nyata, sementara mockup menggambarkan isinya dengan data dan navigasi contoh.

| Layar | HP 360 | Laptop 1280 |
| --- | --- | --- |
| Dokumen dan satu tempat Sinkron sekarang | [Banding](qa-screenshot/p30/banding-dokumen-360.png) | [Banding](qa-screenshot/p30/banding-dokumen-1280.png) |
| Kelola kategori dengan Kembali dan Ubah | [Banding](qa-screenshot/p30/banding-kategori-360.png) | [Banding](qa-screenshot/p30/banding-kategori-1280.png) |
| Panduan, belum sampai akhir | [Banding](qa-screenshot/p30/banding-baca-awal-360.png) | [Banding](qa-screenshot/p30/banding-baca-awal-1280.png) |
| Panduan, tombol sudah aktif | [Tangkapan](qa-screenshot/p30/baca-akhir-360.png) | [Tangkapan](qa-screenshot/p30/baca-akhir-1280.png) |
| Konfirmasi tercatat | [Tangkapan](qa-screenshot/p30/baca-tercatat-360.png) | [Tangkapan](qa-screenshot/p30/baca-tercatat-1280.png) |

## Pemeriksaan

- Menu Komunikasi hanya menampilkan Broadcast dan Dokumen. Rute lama membuka Kelola kategori dan mempertahankan izin Owner, HRD, dan Manager. Inventory tetap ditolak.
- Tabel kategori memakai ikon Ubah lebar 32 px dan pagination tersembunyi ketika baris sedikit. Tambah dan Ubah memakai dialog P29. Uji link, perlindungan Template SPK, dan nonaktifkan kategori tetap diperiksa oleh tes regresi. Hasil Sinkron sekarang muncul hanya dari halaman Dokumen.
- Panduan memeriksa batas lebar 720 px, judul bagian 20 px, tinggi baris 28 px pada isi 16 px, kartu Contoh, dan lebar halaman tanpa gulir samping. Tombol mati sebelum akhir, aktif saat gulir mencapai akhir, serta hilang setelah RPC berhasil. Uji menahan pemuatan ulang untuk memastikan hanya satu konfirmasi keluar. Cap waktu muncul setelah server mengembalikannya.
- Tinjauan kedua menemukan peluang konfirmasi ganda selama pemuatan ulang, tata letak tabel HP, dan status sinkron tanpa ikon. Putaran revisi mencakup ketiganya.

## Hasil dan batas uji

Typecheck, lint, unit, dan build lulus. Di Supabase jalur 3, P30, P24, P22 dan P29 lulus 24 kasus. P15b lulus 6 kasus pada build yang sama. Keduanya mencakup Chromium 360, Chromium 1280, dan WebKit 360 dengan satu worker. QA sempat menemukan judul panjang bertumpuk dengan aksi di HP, lalu memakai pemotongan teks tabel CK dan mengulang alur edit P15b di ketiga profil.

Bilah HP mengikuti pola CK satu tombol selebar bilah. Mockup menggambar tombol pendek, serta memadatkan kerangka dan menghilangkan beberapa filter. Status pada aplikasi memakai ikon dan warna standar. Bukti perbandingan menunjukkan perbedaan tersebut.

Sinkron diuji dengan respons Drive contoh yang dicegat. Drive nyata, Staging, perangkat fisik, dan CI penuh belum diuji dalam tugas ini.

## Revisi PM

- Panduan pendek memiliki tinggi isi sama dengan tinggi area baca. Tanpa menggulir, **Saya paham** aktif dan petunjuk akhir terlihat.
- Panduan panjang memeriksa bahwa hanya **Contoh:** yang menjadi blok contoh. Kalimat “Contoh penerapan” tetap utuh pada paragraf biasa. Lebar kartu baca tepat 720 px di Chromium 1280 dan memenuhi area isi pada 360 px. Teks isi berukuran 16 px dengan tinggi baris 28 px.
- Kelola kategori memakai varian outline dengan garis tepi. Sinkron sekarang memakai latar warna utama tema dan ikon RefreshCw. Tes mengunci urutan kolom Dokumen, kolom yang disembunyikan pada HP, serta enam kolom kategori dengan gulir internal.
- Fixture “Template tanpa link” tetap `template_spk: true`. Sakelar Sumber Template SPK tetap tercentang dan terkunci, dan tombol Nonaktifkan tetap mati.
- [Tangkapan Dokumen HP 360](qa-screenshot/p30/dokumen-360.png) · [Tangkapan Kelola kategori HP 360](qa-screenshot/p30/kategori-360.png)

P30 dan P24 lulus **18/18** di Chromium 360/1280 dan WebKit 360. Typecheck, lint, unit, dan build lulus. CI ulang, Staging, Drive nyata, dan perangkat fisik belum diverifikasi pada putaran ini.

## CI 48294562850 percobaan 1

Penjaga bilah Panduan gagal konsisten di kedua profil Chromium, termasuk retry. Build sebelum perbaikan mereproduksi selisih persisnya di lokal: **524,5 px pada 360** dan **536 px pada 1280** dari dasar area kerja. Kolom baca yang hanya setinggi isinya tidak memberi ruang bagi bilah untuk menempel di bawah. Perbaikan mengembalikan pembungkus form CK dan membuat kolom baca mengisi ruang vertikal yang tersisa. Tes P30 dokumen pendek sekarang juga mengukur bilah dengan pemeriksaan P14z yang sama.

Suite CI berhenti pada batas 45 menit. Playwright mulai dengan dua worker, load satu menit 16,96, dan 102 kasus belum berjalan. Selain dua kegagalan Panduan, sembilan kasus WebKit di alur CK gagal dan enam kasus lain lulus saat retry.

Build perbaikan lulus typecheck, lint, unit, dan build. P30 dan penjaga bilah lulus **14 kasus** dengan satu skip bawaan penjaga Chromium. Kesembilan kegagalan WebKit CK lulus saat diulang tanpa retry di jalur 3. Penyebab masing-masing kegagalan CK di runner belum terbukti. Peninjau kedua tidak menemukan penghalang baru.

Bukti bilah dokumen pendek di dasar layar tersedia di [HP 360](qa-screenshot/p30/baca-pendek-360.png) dan [laptop 1280](qa-screenshot/p30/baca-pendek-1280.png). CI ulang dan Staging belum diverifikasi.

## CI 48304306839 percobaan 1

Suite selesai 38,7 menit dengan 1 kegagalan akhir, 3 kasus lulus saat retry, 1.246 lulus, dan 98 skip. Regresi bilah Panduan dari run sebelumnya tidak muncul lagi. Satu kegagalan akhir terjadi dua kali di WebKit 360 saat label **Belum tercatat** belum ditemukan di detail Faktur Lunas. Log tidak menunjukkan apakah detail Faktur atau respons informasi pembayaran yang terlambat. Tidak ada perubahan kode CK atau Wallet pada P30. Kelambatan detail CK dilacak terpisah di [BUG-13](../../brief/bug/BUG-13-ck-webkit-lambat-ci.md).

Semua pengulangan lokal memakai satu worker tanpa retry. Kasus Faktur Lunas dengan Wallet tiruan, bilah PO/Faktur, dan galat stok minus masing-masing lulus tiga kali di WebKit 360. Kasus isian Min dan dua penjaga bilah Panduan lulus di Chromium 360 dan 1280. Kegagalan Wallet tidak terulang, sehingga putaran ini hanya memperbarui bukti QA.

Hasil akhir putaran ini **15 tes browser lulus**, termasuk dua penjaga bilah dan dua pemeriksaan dokumen pendek. Typecheck, lint, unit, dan build lulus. CI ulang dan Staging belum diuji.

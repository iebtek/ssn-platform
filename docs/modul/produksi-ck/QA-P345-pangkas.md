# QA langkah 15b · Pangkas tes layar CK

Pengukuran dilakukan pada laptop yang sama dengan Supabase lokal jalur 1, satu pekerja, dan tanpa percobaan ulang. Waktu adalah jumlah waktu nyata Playwright untuk build alamat aplikasi lama terisi dan kosong. Waktu build dipisahkan dari pengukuran. Kedua pengukuran memakai data uji jalur yang sama. Data bertambah selama tes transaksi.

| Proyek | Sebelum (`d8dc178`) | Sesudah |
| --- | ---: | ---: |
| Chromium 360 | 72 | 59 |
| Chromium 1280 | 97 | 50 |
| WebKit 360 | 72 | 47 |
| **Skenario terdaftar** | **241** | **156** |

Sebelum pemangkasan, 215 skenario lulus dan 26 dilewati menurut cakupan konfigurasi. Waktu total 18,90 menit (1.130,22 detik suite utama dan 3,86 detik varian alamat kosong).

Sesudah pemangkasan, pengukuran tunggal mencatat 151 lulus, 2 dilewati, dan 3 gagal di WebKit. Dua salinan uji batas waktu dilewati karena durasi sebenarnya diperiksa sekali di Chromium 1280. Waktu total 16,78 menit (999,32 detik suite utama dan 7,18 detik varian alamat kosong). Jumlah skenario terdaftar turun 85 (35,3%). Pengukuran sesudah lebih singkat 2 menit 8 detik. Tiga skenario berhenti di tengah alur, jadi selisih ini belum menjadi durasi suite yang seluruhnya lulus.

Tiga kegagalan mencakup daftar Bahan Baku yang masih memuat, pindah dari PO ke Faktur saat formulir tujuan belum tampil, serta pesan sukses Void yang belum muncul saat baris Faktur dimuat ulang. Uji ulang terarah dipisahkan dari stopwatch.

Ketiga skenario lulus pada uji ulang WebKit setelah tes menunggu kondisi layar yang sesuai. P4 juga memerlukan penantian respons pemuatan ulang baris setelah Void. Pesan sukses dan hasil transaksi tetap diperiksa. Suite penuh diukur sekali sesudah pemangkasan.

## Pemeriksaan pendukung

- Typecheck, lint, unit, dan build lokal lulus. Tiga tes pemilihan cakupan CI lulus.
- Cek Catatan dokumen Stok lulus di Chromium 360, Chromium 1280, dan WebKit 360 dengan syarat isian tetap nonaktif.
- Seluruh 327 pemeriksaan SQL dari sembilan berkas lulus. Tes fixture database meluluskan 80 kasus dengan dua yang dilewati sesuai fixture. Uji dua Faktur bersamaan lulus.
- Inventaris tes dan daftar penilaian tampilan owner ada di [DEV-P345-pangkas.md](DEV-P345-pangkas.md). Tidak ada perubahan layar yang memerlukan tangkapan baru.
- Staging, login Google sungguhan, dan iPhone fisik belum diperiksa.

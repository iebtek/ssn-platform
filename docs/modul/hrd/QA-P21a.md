# QA P21a — Akses dan pendaftaran HRD

| Kriteria | Bukti |
| --- | --- |
| Hubungkan akun dengan Gmail lama | Playwright memeriksa nama dan kode acak di respons. HRD menyetujui karyawan yang dipilih. Pemeriksa login mengembalikan `AKSES_DICABUT` untuk Gmail lama dan pelamar baru masuk Team Outlet. |
| Halaman sukses dan foto | Playwright memeriksa tiga langkah, ikon penyegaran, Keluar, pembesaran foto, dan penghapusan foto pilihan. |
| Nama bank atau e-wallet | Playwright memeriksa pesan penolakan pada formulir dan penolakan langsung dari server. Tes domain mencakup huruf Unicode, spasi dan nomor dengan nol awal. |
| Lonceng dan pengingat | Finance yang terhubung membuka pengingat, melihat satu pesan belum dibaca, membaca serta mengonfirmasi, lalu melihat angka hilang. Pesan untuk akun lain tertutup. |
| Batas akses | Finance terhubung dapat membuka Panduan, Data diri dan Onboarding serta Head Office. Finance tanpa hubungan tidak melihat lonceng. Server hanya mengembalikan data diri akun yang sedang masuk dan menolak data HRD orang lain. |
| Menu Pengguna | Sidebar Owner dan HRD tidak menampilkan Pengguna. Penjaga akses mengizinkan alamat lama untuk peran yang punya Data Karyawan. Halaman lama tetap membatasi aksi undangan ke Owner. Finance ditolak. |

## Hasil lokal

- Typecheck, lint, tes unit, dan build lulus. Empat spec HRD dan akses lulus 48 kasus di Chromium HP, Chromium laptop, dan WebKit HP. Dua spec diulang setelah pemeriksaan Ganti foto dan ukuran kolom ditambahkan, dengan 18 kasus lulus.
- Database bersih lulus 1.714 tes SQL dengan dua tes HRD yang disesuaikan pada salinan sementara. Berkas repo `supabase/tests/p15a_akses.test.sql` dan `supabase/tests/p15b_komunikasi.test.sql` masih memakai ID kandidat internal, mengecualikan Gmail lama, atau memakai nomor rekening berhuruf. Kedua berkas SQL tersebut berada di luar wilayah `tests/**` dalam brief dan masih gagal bila dijalankan apa adanya.

## Tangkapan lokal

| Layar | HP 360 px | Laptop 1280 px |
| --- | --- | --- |
| Sukses | [HP](qa-screenshot/p21a/sukses-360.png) | [Laptop](qa-screenshot/p21a/sukses-1280.png) |
| Foto | [HP](qa-screenshot/p21a/foto-360.png) | [Laptop](qa-screenshot/p21a/foto-1280.png) |
| Lonceng | [HP](qa-screenshot/p21a/lonceng-360.png) | [Laptop](qa-screenshot/p21a/lonceng-1280.png) |

CI cabang, login Google sungguhan, Staging, perangkat fisik, dan pengalihan P21b belum diverifikasi.

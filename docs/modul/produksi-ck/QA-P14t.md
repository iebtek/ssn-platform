# QA P14t — Bilah aksi HP

Pengujian memakai Supabase lokal jalur 2 dengan basis data bersih dan penyimpanan foto untuk skenario Stok Terbuang. Ada 26 pasang tangkapan [sebelum](qa-screenshot/p14t/sebelum/) dan [sesudah](qa-screenshot/p14t/sesudah/) di Chromium 360 px. Nama berkas sama untuk tiap pasangan.

| Kriteria | Bukti |
| --- | --- |
| Bilah bersama | Penjaga statis memeriksa posisi sticky bawah dan penggunaan nama komponen lama di sumber aplikasi. |
| Tidak ada tombol setengah sendirian | Chromium dan WebKit 360 mengukur kotak tombol di setiap bilah. Tes membandingkan lebar, ketinggian baris, dan posisi pasangan. |
| Void PO | Pada 360, Void hanya terlihat setelah membuka Lainnya. Pada 1280, Void terlihat langsung. Keduanya membuka dialog yang masih mewajibkan alasan. |
| Aksi merusak | P12h memeriksa ikon serta varian merah Void dan Hapus di menu HP. Regresi transaksi tetap memeriksa stok dan perubahan status. |
| Laptop | P12h memeriksa urutan, ikon, tombol utama, ukuran ringkasan, dan posisi Void tunggal. P13d memeriksa lebar form. |
| Peraga | Faktur Contoh gaya menyimpan draf dan final. Fokus berpindah ke ringkasan setelah simpan final. |
| Inventori Stok | Detail dibuka dan tidak menampilkan bilah aksi bawah. |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Regresi 29 spes di Chromium 360, Chromium 1280, dan WebKit 360 menghasilkan 305 lulus, 9 dilewati sesuai proyek, serta 5 gagal pada putaran pertama. Empat kasus P11o lulus pada uji ulang setelah tes memilih Void lewat Lainnya di HP. Kasus impor P3 di WebKit lulus pada uji ulang dengan pencarian Bahan Baku yang menunggu daftar siap dan memeriksa baris hasil. P3 dan cek simpan Faktur Contoh gaya yang diperluas lulus lagi di ketiga proyek (6 tes).

Safari di perangkat fisik, CI cabang, dan pratinjau Staging belum diverifikasi.

## Uji ulang setelah CI 47239481435

Suite penuh Chromium 360, Chromium 1280, dan WebKit 360 selesai dalam 33,7 menit dengan 871 lulus, 57 dilewati sesuai proyek, dan tanpa kegagalan atau jeda akibat tidur. Tiga skenario aplikasi lama tanpa alamat lulus pada build terpisah seperti di CI. Regresi menu PO dan penghadang pembacaan draf P9t lulus. Typecheck, lint, unit, dan build lulus. Penyebab jeda di runner tercatat di [DEV-P14t](DEV-P14t.md). CI untuk commit perbaikan belum diverifikasi.

# QA P9b — Sesi berakhir setelah 24 jam

| Kriteria | Skenario |
| --- | --- |
| Buka kembali pada 23 j 59 m dan 24 j 1 m | Jam palsu Playwright menyediakan waktu aktivitas lama. Sesi tetap aktif sebelum batas. Setelah batas, halaman Masuk menampilkan pesan yang ditetapkan. |
| Tab terbuka diam sampai batas | Jam dipercepat saat dua tab sudah aktif. Tab yang mencapai batas keluar dan tab kedua kehilangan sesi Supabase yang sama. |
| Aktivitas, pembatasan penulisan, dan kembali terlihat | Ketikan dalam menit pertama tidak menulis penyimpanan lagi. Gulir sesudahnya menulis waktu baru. Tab yang kembali terlihat setelah lewat batas langsung keluar. |
| Login baru dan perpanjangan token | ID sesi baru memulai hitungan baru. Refresh token dan pengecekan peran berhasil tanpa mengubah waktu aktivitas. |
| Penyimpanan ditolak | Pembacaan dan penulisan catatan aktivitas diblokir satu per satu. Halaman tetap aktif tanpa galat JavaScript. |
| Layar HP dan laptop | Tes mengukur lebar halaman Masuk. [Tangkapan pesan 360 dan 1280 px](qa-screenshot/p9b/). |

Login Google sungguhan, Safari di perangkat fisik, dan CI belum diuji. Tes lokal memakai sesi Supabase QA.

Typecheck, lint, tes unit, dan build jalur 2 lolos. Spec P9b dan regresi akses lolos 16/16 di Chromium 360 dan 16/16 di Chromium 1280. Cek perpanjangan token diulang pada kedua ukuran dan lolos 2/2.

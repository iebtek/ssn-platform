# QA P13g — Regresi daftar Log Produksi

Pengujian memakai Supabase lokal jalur 2. Tidak ada perubahan SQL atau tangkapan layar baru karena tampilan siap pakai tetap mengikuti P13f.

- Uji WebKit 360 awal pada P11l, P9m Log, dan P13f menghasilkan 12 lulus. Pemeriksaan kartu dan daftar sama-sama memakai satu permintaan katalog saat halaman dibuka.
- Uji tambahan P13f menahan respons Rencana untuk daftar. Ringkasan kartu dapat selesai lebih dulu, sementara tabel tetap sibuk dan baru menampilkan baris Rencana setelah respons dilepas.
- Regresi 20 spec terkait Log di Chromium 360, Chromium 1280, dan WebKit 360 menghasilkan 303 lulus, 45 dilewati sesuai konfigurasi, dan 0 gagal.
- Lima ulangan WebKit 360 untuk P11o Manager, P11o Inventory, filter Void P9m, dan ikon status P8g1 menghasilkan 20 lulus. Putaran sebelumnya sempat menemukan alasan Void Nota kosong pada skenario Manager. Putaran akhir menjalankan langkah input yang diperbaiki.
- P11l juga lulus setelah perubahan input Void diuji kembali di Chromium 360 dan 1280. Empat lulus dan dua dilewati sesuai konfigurasi.
- Typecheck, lint, unit, dan build lulus.

CI setelah push dan Safari pada perangkat fisik belum diverifikasi.

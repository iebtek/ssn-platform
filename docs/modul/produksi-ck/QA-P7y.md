# QA P7y · Coba lagi saat periksa akses

| Pemeriksaan | Hasil |
| --- | --- |
| Build lama, WebKit 360 | Tes lama lulus 20/20 dari akar dan 20/20 dari CK. Probe setelah event fokus menunjukkan permintaan otomatis berjalan sebelum klik. Abort pada WebKit tercatat sebagai `TypeError: Load failed` dan menampilkan pesan koneksi. |
| Build P7y, WebKit 360 | Lulus 20/20 dari akar dan 20/20 dari CK. |
| Build P7y, Chromium 360 | Lulus 20/20 dari akar dan 20/20 dari CK. |
| Seluruh `tests/akses.spec.ts` | Lulus 21/21 di tiga proyek. Termasuk penolakan refresh token, akses tamu Outlet, dan satu pemeriksaan berkala yang gagal saat pengguna sudah aktif. |
| Pemeriksaan kode | Typecheck, lint, tes unit, dan build lulus. Suite unit repo mencatat 88 lulus dan 2 dilewati. |

Tes memicu fokus dan perubahan visibilitas saat pesan koneksi tampil. Tes memeriksa bahwa klik Coba lagi memulai permintaan yang berhasil, halaman tujuan tampil dengan peran yang benar, dan pesan koneksi hilang. Pengulangan memakai satu pekerja dan tanpa retry. Detail penyebab ada di [DEV-P7y.md](DEV-P7y.md).

Belum diuji di iPhone fisik, Staging, atau lewat login Google sungguhan.
